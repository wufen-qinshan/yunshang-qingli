"""V105 geospatial change pipeline. Local files only; no geolocation invented."""
from pathlib import Path
import os,sys,io,hashlib,json,csv,zipfile,time,platform,math
ROOT=Path(__file__).resolve().parents[2]; WORK=ROOT/'work/v105-geo'; DEPS=WORK/'deps'
if DEPS.is_dir():sys.path.insert(0,str(DEPS))
sys.path.insert(1,str(ROOT/'tools'))
os.environ['PROJ_NETWORK']='OFF'
import numpy as np
import rasterio as rio
from rasterio.io import MemoryFile
from rasterio.enums import Resampling
from rasterio.warp import reproject,transform_geom
from rasterio.features import shapes,rasterize
from rasterio.transform import Affine
from shapely.geometry import shape,mapping
from shapely import make_valid
from PIL import Image
MAX_FILE=20*1024*1024; MAX_DIM=1024; MIN_DIM=32; MAX_PATCHES=15000
MODELS={'id':'deepang/adaptformer-LEVIR-CD','revision':'240df917623a3563431709a4cd621d9f739c8789','checkpoint_sha256':'32a543900a391fcb9b974956cfc96811261f7c6ad4b6393e6907910d99b42e04','source':'https://huggingface.co/deepang/adaptformer-LEVIR-CD/tree/240df917623a3563431709a4cd621d9f739c8789','purpose':'building change detector trained on LEVIR-CD; no independent campus accuracy validation','model_card_license':'MIT (model card); benchmark imagery separately academic-only'}

def digest(data):return hashlib.sha256(data).hexdigest()
def require(ok,message):
 if not ok:raise ValueError(message)
def affine_list(s):return [float(x) for x in list(s)[:6]]
def determinant(s):return abs(s.a*s.e-s.b*s.d)
def check_data(data):require(isinstance(data,(bytes,bytearray)) and 0<len(data)<=MAX_FILE,'GeoTIFF must be at most 20 MiB')
def read_tiff(data,bands=None):
 check_data(data)
 with MemoryFile(data) as mem,mem.open() as ds:
  require(ds.driver=='GTiff' and ds.crs and ds.transform is not None,'GeoTIFF with embedded CRS and affine transform required')
  require(MIN_DIM<=min(ds.width,ds.height) and max(ds.width,ds.height)<=MAX_DIM,'Raster dimensions must be 32–1024 pixels per side; clip larger rasters first')
  require(ds.transform!=Affine.identity() and math.isfinite(determinant(ds.transform)) and determinant(ds.transform)>0,'Valid non-identity geotransform required')
  require(ds.tags().get('AREA_OR_POINT','Area')!='Point','PixelIsPoint not supported; normalize to PixelIsArea first')
  if bands is None:bands=[1,2,3] if ds.count>=3 else [1,1,1]
  require(isinstance(bands,(list,tuple)) and len(bands)==3 and all(type(x)==int and 1<=x<=ds.count for x in bands),'Three valid 1-based RGB band numbers required')
  require(all(np.dtype(ds.dtypes[i-1]).kind in 'uif' for i in bands),'Selected bands must contain real numeric samples')
  arr=ds.read(list(bands),out_dtype='float32',masked=True); valid=(~np.ma.getmaskarray(arr)).all(axis=0)&np.isfinite(arr.data).all(axis=0)
  a=np.asarray(arr.filled(np.nan),np.float32);a[:,~valid]=np.nan
  unit=None
  if ds.crs.is_projected:
   try:unit=float(ds.crs.linear_units_factor[1])
   except Exception:pass
  meta={'sha256':digest(data),'bytes':len(data),'width':ds.width,'height':ds.height,'band_count':ds.count,'rgb_bands_1_based':list(bands),'dtypes':list(ds.dtypes),'crs':ds.crs.to_string(),'epsg':ds.crs.to_epsg(),'crs_wkt':ds.crs.to_wkt(),'projected':bool(ds.crs.is_projected),'linear_unit_to_m':unit,'affine':affine_list(ds.transform),'bounds':list(ds.bounds),'area_or_point':ds.tags().get('AREA_OR_POINT','Area'),'nodata':[float(x) if x is not None and math.isfinite(x) else None for x in ds.nodatavals],'valid_pixels':int(valid.sum())}
  return a,valid,meta,ds.crs,ds.transform

def align(a_bytes,b_bytes,bands_a=None,bands_b=None,resampling='bilinear'):
 require(resampling in ('bilinear','nearest'),'Resampling must be bilinear or nearest')
 a,va,ma,ca,ta=read_tiff(a_bytes,bands_a);b,vb,mb,cb,tb=read_tiff(b_bytes,bands_b)
 require(ma['projected'] and ma['linear_unit_to_m'] is not None and abs(ma['linear_unit_to_m']-1)<1e-8,'Reference A must have a projected metre CRS, e.g. EPSG:32647; pre-project geographic A. B may have another CRS.')
 same=ca==cb and ta.almost_equals(tb,precision=1e-8) and a.shape==b.shape
 if same: dest=b.copy();v=vb.copy()
 else:
  dest=np.full_like(a,np.nan);v=np.zeros(va.shape,np.uint8)
  for i in range(3):reproject(b[i],dest[i],src_transform=tb,src_crs=cb,src_nodata=np.nan,dst_transform=ta,dst_crs=ca,dst_nodata=np.nan,resampling=getattr(Resampling,resampling),num_threads=1)
  reproject(vb.astype(np.uint8),v,src_transform=tb,src_crs=cb,src_nodata=0,dst_transform=ta,dst_crs=ca,dst_nodata=0,resampling=Resampling.nearest,num_threads=1);v=v.astype(bool)
 overlap=va&v&np.isfinite(dest).all(axis=0);n=int(overlap.sum());require(n>=MIN_DIM*MIN_DIM,'Insufficient valid common overlap (at least 1024 pixels)')
 fraction=n/max(int(va.sum()),1)
 # Keep exact uint8 sensor values; normalize other numeric bands with one pooled stretch per channel.
 stretch=[];ar=np.zeros(a.shape,np.uint8);br=np.zeros(a.shape,np.uint8)
 direct=all(ma['dtypes'][i-1]=='uint8' for i in ma['rgb_bands_1_based']) and all(mb['dtypes'][i-1]=='uint8' for i in mb['rgb_bands_1_based'])
 for i in range(3):
  if direct:lo,hi=0.,255.
  else:
   pool=np.concatenate([a[i,overlap],dest[i,overlap]]);lo,hi=map(float,np.percentile(pool,[2,98]));
   if hi<=lo:hi=lo+1.
  stretch.append({'lo':lo,'hi':hi});ar[i,overlap]=np.rint(np.clip((a[i,overlap]-lo)/(hi-lo)*255,0,255)).astype(np.uint8);br[i,overlap]=np.rint(np.clip((dest[i,overlap]-lo)/(hi-lo)*255,0,255)).astype(np.uint8)
 # Fill invalid pixels with same shared RGB means to avoid artificial bright/dark nodata differences; exclude from all products.
 for i in range(3):
  fill=int(round(float(np.concatenate([ar[i,overlap],br[i,overlap]]).mean())));ar[i,~overlap]=fill;br[i,~overlap]=fill
 pix=determinant(ta);notes=['Grid alignment based on supplied spatial metadata, not an independent image-registration or orthorectification check.','Only pixels valid in both dates analyzed. Nodata edges may still affect model context.','Areas are projected-grid planimetric estimates, not survey measurements.','RGB false-color bands and cross-sensor differences may degrade LEVIR-trained model; common stretch is not atmospheric correction.']
 if fraction<.5:notes.append('Less than half of reference A valid pixels overlap.')
 report={'a':ma,'b':mb,'target_crs':ca.to_string(),'target_affine':affine_list(ta),'width':ma['width'],'height':ma['height'],'pixel_area_m2':pix,'grid_was_identical':bool(same),'resampling_b':resampling if not same else 'none','valid_overlap_pixels':n,'overlap_fraction_of_a_valid':fraction,'overlap_fraction_of_target_grid':n/overlap.size,'stretch_method':'native uint8' if direct else 'joint A+B 2nd/98th percentile per channel over overlap','rgb_stretch':stretch,'notes':notes}
 return ar,br,overlap,ca,ta,report

def output_tif(path,array,crs,transform,nodata=None,valid=None):
 if array.ndim==2:array=array[None,:,:]
 with rio.Env(GDAL_TIFF_INTERNAL_MASK=True):
  with rio.open(path,'w',driver='GTiff',width=array.shape[2],height=array.shape[1],count=array.shape[0],dtype=array.dtype,crs=crs,transform=transform,nodata=nodata,compress='deflate') as dst:
   dst.write(array)
   if valid is not None:dst.write_mask(valid.astype(np.uint8)*255)
   dst.update_tags(AREA_OR_POINT='Area',SOURCE='V105 local model workflow; projected model estimates')

def polygon_parts(g):
 if g.geom_type=='Polygon':return [g]
 if g.geom_type in ('MultiPolygon','GeometryCollection'):return [p for x in g.geoms for p in polygon_parts(x)]
 return []
def vectorize(scores,valid,threshold,min_pixels,transform,crs):
 require(scores.shape==valid.shape and np.isfinite(scores[valid]).all(),'Invalid probability grid')
 require(type(threshold) in (int,float) and .05<=threshold<=.95,'Threshold must be 0.05–0.95')
 require(type(min_pixels)==int and 1<=min_pixels<=10000,'Minimum patch must be 1–10000 pixels')
 raw=(scores>=threshold)&valid;retained=np.zeros(valid.shape,bool);pix=determinant(transform);candidates=[];total_patches=0
 for g,_ in shapes(raw.astype(np.uint8),mask=raw,transform=transform,connectivity=4):
  total_patches+=1;require(total_patches<=MAX_PATCHES,'Too many patches; increase threshold or clip the scene')
  poly=shape(g);poly=poly if poly.is_valid else make_valid(poly);parts=polygon_parts(poly)
  if not parts:continue
  from shapely.geometry import MultiPolygon
  clean=parts[0] if len(parts)==1 else MultiPolygon(parts)
  n=int(round(clean.area/pix));
  if n>=min_pixels:candidates.append((mapping(clean),n,clean))
 features=[];rows=[]
 if candidates:
  labels=rasterize([(geom,i+1) for i,(geom,_,_) in enumerate(candidates)],out_shape=valid.shape,transform=transform,fill=0,dtype='int32');retained=(labels>0)&raw
  # Verify each GIS polygon equals its source contributing pixel footprint, one-to-one.
  ids=labels[retained];nums=np.bincount(ids,minlength=len(candidates)+1);sums=np.bincount(ids,weights=scores[retained],minlength=len(candidates)+1)
  for i,(geom,n,g) in enumerate(candidates,1):
   require(nums[i]==n and g.is_valid,'Vector-to-raster patch consistency failed')
   lonlat=transform_geom(crs,'EPSG:4326',geom,precision=8);p={'patch_id':i,'pixels':int(n),'area_m2':round(n*pix,6),'perimeter_projected_m':round(g.length,6),'mean_model_score':round(float(sums[i]/n),6),'centroid_easting_m':round(g.centroid.x,6),'centroid_northing_m':round(g.centroid.y,6),'source_crs':crs.to_string(),'threshold':threshold,'status':'predicted change, not confirmed real-world change'}
   features.append({'type':'Feature','id':i,'properties':p,'geometry':lonlat});rows.append(p)
  require(int(retained.sum())==sum(x['pixels'] for x in rows),'Raster/vector area total mismatch')
 summary={'raw_changed_pixels':int(raw.sum()),'retained_changed_pixels':int(retained.sum()),'raw_changed_area_m2':float(raw.sum()*pix),'retained_changed_area_m2':float(retained.sum()*pix),'detected_patches':total_patches,'retained_patches':len(rows),'minimum_patch_pixels':min_pixels,'connectivity':4,'polygon_reconstruction_exact':True,'change_fraction_of_valid_overlap':float(retained.sum()/valid.sum())}
 return retained,{'type':'FeatureCollection','features':features},rows,summary

def write_json(path,value):path.write_text(json.dumps(value,ensure_ascii=False,indent=2,allow_nan=False),encoding='utf-8')
def write_csv(path,rows):
 fields=['patch_id','pixels','area_m2','perimeter_projected_m','mean_model_score','centroid_easting_m','centroid_northing_m','source_crs','threshold','status']
 with path.open('w',newline='',encoding='utf-8-sig') as f:
  w=csv.DictWriter(f,fieldnames=fields);w.writeheader();w.writerows(rows)
def create_zip(path,files):
 with zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED) as z:
  for x in files:z.write(x,x.name)

def run_pair(d,a,b,opt,predictor,fixture=False):
 t=time.perf_counter();ar,br,valid,crs,tf,meta=align(a,b,opt.get('bands_a'),opt.get('bands_b'),opt.get('resampling','bilinear'))
 im_a=Image.fromarray(ar.transpose(1,2,0));im_b=Image.fromarray(br.transpose(1,2,0));scores,stats=predictor(im_a,im_b)
 threshold=opt.get('threshold',.5);min_pixels=opt.get('min_pixels',4)
 mask,geodata,rows,summary=vectorize(scores,valid,threshold,min_pixels,tf,crs)
 d.mkdir(parents=True,exist_ok=False)
 im_a.save(d/'a.png');im_b.save(d/'b.png');visual=np.asarray(im_b).copy();visual[~valid]=[38,45,52];visual[mask]=(.35*visual[mask]+.65*np.array([241,67,66])).astype(np.uint8);Image.fromarray(visual).save(d/'overlay.png')
 png=np.zeros(valid.shape,np.uint8);png[mask]=255;Image.fromarray(png).save(d/'mask.png')
 tif=np.full(valid.shape,255,np.uint8);tif[valid]=mask[valid].astype(np.uint8);output_tif(d/'change-mask.tif',tif,crs,tf,255)
 score=np.full(valid.shape,-9999,np.float32);score[valid]=scores[valid];output_tif(d/'probability.tif',score,crs,tf,-9999.)
 output_tif(d/'aligned-a.tif',ar,crs,tf,valid=valid);output_tif(d/'aligned-b.tif',br,crs,tf,valid=valid)
 write_json(d/'patches.geojson',geodata);write_csv(d/'patches.csv',rows)
 models={**MODELS,'runtime':'pinned local safetensors, no simulated predictions'};report={'job_id':d.name,'source_kind':'synthetic_fixture' if fixture else 'user_geotiff','geo_link_eligible':not fixture and summary['retained_patches']>0,'input_kind':'synthetic registration software fixture; no real-world or accuracy claims' if fixture else 'user supplied spatial imagery; ground truth unavailable','model':models,'inference':stats,'alignment':meta,'threshold':threshold,'patches':summary,'metrics':None,'metrics_note':'No independently labeled ground truth for this pair; IoU/F1 unavailable.','runtime_versions':{'python':platform.python_version(),'numpy':np.__version__,'rasterio':rio.__version__,'gdal':rio.__gdal_version__},'elapsed_seconds':round(time.perf_counter()-t,3)}
 files=sorted(x for x in d.iterdir() if x.is_file());report['outputs']=[{'file':x.name,'bytes':x.stat().st_size,'sha256':digest(x.read_bytes())} for x in files];write_json(d/'report.json',report);create_zip(d/'results.zip',files+[d/'report.json']);return report

def fixture_pair():
 """Actual coordinate shifts and nodata for a deterministic synthetic software test, not campus history."""
 from rasterio.transform import from_origin
 h=w=256;yy,xx=np.indices((h,w));a=np.stack([((xx+yy*2)%140+45),((xx*2+yy)%125+55),((xx+yy)%100+60)]).astype(np.uint8);a[:,40:90,70:140]=np.array([150,175,190])[:,None,None]
 b0=a.copy();b0[:,110:164,90:172]=np.array([212,218,224])[:,None,None];b=np.zeros_like(a);b[:,:-6,:-8]=b0[:,6:,8:];t0=from_origin(535000,4059000,1,1);t1=from_origin(535008,4058994,1,1)
 def enc(v,t):
  with MemoryFile() as m:
   with m.open(driver='GTiff',width=w,height=h,count=3,dtype='uint8',crs='EPSG:32647',transform=t,nodata=0) as d:d.write(v)
   return m.read()
 return enc(a,t0),enc(b,t1)


