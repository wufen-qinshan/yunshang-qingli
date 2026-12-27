"""V78 exact pixel-mask vectorization and approximate independent visual-reference evaluation."""
from pathlib import Path
import json,sys,math
import numpy as np
from PIL import Image,ImageDraw,TiffImagePlugin
from shapely.geometry import box,mapping,Polygon,MultiPolygon
from shapely.ops import unary_union,transform
from shapely.geometry.polygon import orient
from geo75 import inverse
ROOT=Path(__file__).resolve().parents[1]
WORK=ROOT/'work/geoai78';PRED=WORK/'predictions';OUT=WORK/'results'
def georef():
 with Image.open(ROOT/'model/source.tif') as im:
  t=im.tag_v2;keys=t[34735];epsg=next(keys[i+3] for i in range(4,len(keys),4) if keys[i]==3072)
  assert epsg==4543 and t[33922][:3]==(0.0,0.0,0.0)
  w,h=im.size;dx,dy,_=t[33550];_,_,_,e0,n0,_=t[33922]
  tags={k:t[k] for k in (33550,34735,34736,34737) if k in t}
 return dict(epsg=epsg,dx=dx,dy=dy,e0=e0,n0=n0,width=w,height=h),tags
def rectangles(mask):
 active={};rect=[]
 for y,row in enumerate(mask):
  padded=np.pad(row.astype(np.int8),(1,1));change=np.flatnonzero(np.diff(padded))
  runs={(int(a),int(b)) for a,b in zip(change[::2],change[1::2])}
  for key,start in list(active.items()):
   if key not in runs:rect.append((key[0],start,key[1],y));del active[key]
  for key in runs:active.setdefault(key,y)
 for key,start in active.items():rect.append((key[0],start,key[1],mask.shape[0]))
 return rect
def vectorize(mask,crop,g):
 x0,y0=crop[:2];e=g['e0']+x0*g['dx'];n=g['n0']-y0*g['dy']
 rs=rectangles(mask)
 assert rs,'empty mask'
 geom=unary_union([box(e+a*g['dx'],n-d*g['dy'],e+c*g['dx'],n-b*g['dy']) for a,b,c,d in rs])
 assert geom.is_valid and geom.geom_type in ('Polygon','MultiPolygon'),geom.geom_type
 area=int(mask.sum())*g['dx']*g['dy']
 assert abs(geom.area-area)<max(1e-5,area*1e-8),(geom.area,area)
 def conv(x,y,z=None):
  def unit(ea,no):
   lat,lon=inverse(float(ea),float(no));return lon,lat
  try:
   pts=[unit(ea,no) for ea,no in zip(x,y)]
   return tuple(v[0] for v in pts),tuple(v[1] for v in pts)
  except TypeError:return unit(x,y)
 geo=transform(conv,geom)
 geo=orient(geo,1.0) if geo.geom_type=='Polygon' else MultiPolygon([orient(x,1.0) for x in geo.geoms])
 assert geo.is_valid and not geo.is_empty
 return geom,geo,area,len(rs)
def reference_score(mask,reference):
 if reference is None:return None
 im=Image.new('1',(mask.shape[1],mask.shape[0]),0);ImageDraw.Draw(im).polygon(reference,fill=1)
 target=np.asarray(im,dtype=bool)
 a=mask.astype(bool)
 intersection=np.logical_and(a,target).sum();union=np.logical_or(a,target).sum()
 return dict(iou=round(float(intersection/union),4),reference_pixels=int(target.sum()),intersection_pixels=int(intersection),note='coarse manually read roof outline on this image; not independent campaign or surveyed label')
def save_outputs(mask,c,im,out):
 out.mkdir(parents=True,exist_ok=True);g,tags=georef();ident=c['id']
 x0,y0=c['crop'][:2];e=g['e0']+x0*g['dx'];n=g['n0']-y0*g['dy']
 geom,geo,area,rects=vectorize(mask,c['crop'],g)
 info=TiffImagePlugin.ImageFileDirectory_v2()
 for k,v in tags.items():info[k]=v
 info[33922]=(0.0,0.0,0.0,e,n,0.0)
 tiff=out/(ident+'-mask.tif');Image.fromarray(mask.astype(np.uint8)*255,'L').save(tiff,compression='tiff_deflate',tiffinfo=info)
 with Image.open(tiff) as read:
  assert read.size==(mask.shape[1],mask.shape[0]) and abs(read.tag_v2[33922][3]-e)<1e-6 and abs(read.tag_v2[33922][4]-n)<1e-6
  assert read.tag_v2[33550][:2]==tags[33550][:2]
  assert read.tag_v2[34735]==tags[34735]
  assert np.array_equal(np.asarray(read)>0,mask.astype(bool))
 props={'id':ident,'label':c['label'],'model':c['model'],'source_crs':'EPSG:4543','coordinates':'approximate WGS84 from CGCS2000 without local datum transformation','area_m2':round(area,3),'foreground_pixels':int(mask.sum()),'model_score':c['predicted_iou_scores'][c['selected']],'model_score_meaning':'predicted mask quality, not measured IoU','accuracy':'single prompt segmentation, not surveyed or classified automatically','source_tile_origin':[x0,y0]}
 collection={'type':'FeatureCollection','features':[{'type':'Feature','geometry':mapping(geo),'properties':props}]}
 (out/(ident+'.geojson')).write_text(json.dumps(collection,ensure_ascii=False),encoding='utf8')
 (out/(ident+'-EPSG4543.wkt')).write_text(geom.wkt,encoding='utf8')
 base=im.convert('RGBA');overlay=Image.new('RGBA',base.size,(24,175,225,0));overlay.putalpha(Image.fromarray(mask.astype(np.uint8)*110,'L'))
 comp=Image.alpha_composite(base,overlay)
 draw=ImageDraw.Draw(comp)
 if c.get('box'):draw.rectangle(c['box'],outline='#ffcc55',width=3)
 for (x,y),v in zip(c.get('points',[]),c.get('labels',[])):draw.ellipse((x-6,y-6,x+6,y+6),fill='#43fc8c' if v else '#ff5858',outline='white',width=2)
 comp.convert('RGB').save(out/(ident+'-overlay.jpg'),quality=92)
 return {**c,'area_m2':round(area,3),'polygon_count':1 if geom.geom_type=='Polygon' else len(geom.geoms),'mask_rectangles':rects,'manual_reference':reference_score(mask,c.get('reference')),'raster_verified':True,'polygon_valid':True,'geojson':ident+'.geojson','tiff':ident+'-mask.tif','overlay':ident+'-overlay.jpg'}
def main():
 OUT.mkdir(parents=True,exist_ok=True)
 results=[]
 for c in json.loads((PRED/'inference.json').read_text(encoding='utf8')):
  mask=(np.asarray(Image.open(PRED/(c['id']+'.png')).convert('L'))>0).astype(np.uint8)
  im=Image.open(WORK/'tiles'/(c['tile']+'.png'))
  r=save_outputs(mask,c,im,OUT);results.append(r)
  print('PASS georeferenced vector/mask',json.dumps({k:r[k] for k in ('id','area_m2','foreground_pixels','polygon_count','manual_reference')},ensure_ascii=True),flush=True)
 (OUT/'report.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf8')
if __name__=='__main__':main()
