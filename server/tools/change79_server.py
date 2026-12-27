"""V79 loopback-only change-detection UI: official benchmark and local file pairs."""
from pathlib import Path
from http.server import ThreadingHTTPServer
from urllib.parse import urlparse
import json,re,threading,time,uuid,io,base64,gc,argparse
import numpy as np
from PIL import Image,TiffImagePlugin
import torch
from geoai78_server import Handler as Base
from change79 import ROOT,WORK,DATA,OUT,DEV,TEST,load_pair,counts,metrics,overlay,scores,load as sam_load
from adapt79 import load as adapt_load,predict
WEB=ROOT/'change79';JOBS=WORK/'jobs';JOBS.mkdir(parents=True,exist_ok=True)
LOCK=threading.Lock();ENGINE=None;LAST=0;TIMER=None
def unload():
 global ENGINE
 ENGINE=None;gc.collect()
 if torch.cuda.is_available():torch.cuda.empty_cache()
def release_idle():
 if LOCK.acquire(False):
  try:
   if time.monotonic()-LAST>=299:unload()
  finally:LOCK.release()
def touch():
 global LAST,TIMER
 LAST=time.monotonic()
 if TIMER:TIMER.cancel()
 TIMER=threading.Timer(300,release_idle);TIMER.daemon=True;TIMER.start()
def decode(s):
 if not isinstance(s,str) or len(s)>12_000_000:raise ValueError('Image too large')
 data=base64.b64decode(s,validate=True)
 if len(data)>8_000_000:raise ValueError('Maximum file size 8 MB')
 try:
  src=Image.open(io.BytesIO(data))
  if src.format not in ('PNG','JPEG','TIFF') or min(src.size)<32 or max(src.size)>1024:raise ValueError('PNG/JPEG/TIFF only, 32–1024 pixels')
  if src.mode not in ('RGB','RGBA','L','P'):raise ValueError('RGB, palette or 8-bit grayscale only')
  if getattr(src,'n_frames',1)!=1:raise ValueError('Single-page image only')
  if src.getexif().get(274,1)!=1:raise ValueError('Normalize image orientation before comparison')
  tags={k:src.tag_v2[k] for k in (33550,33922,34264,34735,34736,34737) if k in src.tag_v2} if src.format=='TIFF' else {}
  im=src.convert('RGB');im.load()
  return im,tags
 except (OSError,Image.DecompressionBombError):raise ValueError('Invalid raster')
def geo_pair(a,b):
 if not a and not b:return None
 if a!=b:raise ValueError('Georeferenced grids differ; reproject/resample before comparison')
 if 34264 in a or not all(k in a for k in (33550,33922,34735)):raise ValueError('Only identical north-up GeoTIFF grids with CRS are supported')
 scale=a[33550];tie=a[33922];keys=a[34735];directory={keys[j]:keys[j+3] for j in range(4,len(keys),4) if keys[j+1]==0 and keys[j+2]==1}
 if len(scale)!=3 or scale[0]<=0 or scale[1]<=0 or len(tie)!=6 or tie[:3]!=(0.,0.,0.) or directory.get(1025)!=1:raise ValueError('PixelIsArea, origin tiepoint and positive scale required')
 if directory.get(3072)!=4543:raise ValueError('Georeferenced custom pairs currently support EPSG:4543 only; other CRS must be converted first')
 return a
class Handler(Base):
 server_version='QingliChange79'
 def do_GET(self):
  if not self.secure():return self.respond({'error':'Invalid host'},403)
  p=urlparse(self.path).path
  if p=='/':return self.serve_file(WEB/'index.html')
  if p in ('/style.css','/app.js'):return self.serve_file(WEB/p[1:])
  if p=='/api/report':return self.serve_file(OUT/'report.json')
  if p=='/api/status':return self.respond({'gpu':torch.cuda.get_device_name(0),'loaded':ENGINE is not None})
  parts=p.split('/')
  if len(parts)==4 and parts[1]=='benchmark' and parts[2] in ('A','B','label') and parts[3] in [n+'.png' for n in DEV+TEST]:return self.serve_file(DATA/parts[2]/parts[3])
  if len(parts)==4 and parts[1]=='results' and parts[2] in DEV+TEST and re.fullmatch(r'(sam|rgb|adapt)-(mask.png|overlay.jpg)',parts[3]):return self.serve_file(OUT/parts[2]/parts[3],attachment=parts[3].endswith('.png'))
  if len(parts)==4 and parts[1]=='job' and re.fullmatch(r'[a-f0-9]{24}',parts[2]) and parts[3] in ('mask.png','overlay.jpg','report.json','mask.tif'):return self.serve_file(JOBS/parts[2]/parts[3],attachment=parts[3]!='overlay.jpg')
  return self.respond({'error':'Not found'},404)
 def do_POST(self):
  global ENGINE
  if not self.secure() or self.headers.get('Origin')!='http://'+self.server.host:return self.respond({'error':'Local origin only'},403)
  if self.path not in ('/api/run','/api/release'):return self.respond({'error':'Not found'},404)
  if not LOCK.acquire(False):return self.respond({'error':'Another inference is running'},409)
  try:
   if self.path=='/api/release':unload();return self.respond({'loaded':False})
   length=int(self.headers.get('Content-Length','0'))
   if not 0<length<=24_100_000:return self.respond({'error':'Invalid request length'},400)
   v=json.loads(self.rfile.read(length));n=v.get('case');threshold=v.get('threshold',.5)
   if type(threshold) not in (float,int) or not .05<=threshold<=.95:return self.respond({'error':'Threshold 0.05–0.95'},400)
   if n in DEV+TEST:a,b,g=load_pair(n);tags=None;unit=.25
   elif n=='custom':
    a,ta=decode(v.get('a'));b,tb=decode(v.get('b'));g=None
    if a.size!=b.size:raise ValueError('Image dimensions differ; registration required')
    tags=geo_pair(ta,tb);unit=tags[33550][0]*tags[33550][1] if tags else None
   else:raise ValueError('Unknown case')
   if ENGINE is None:ENGINE=adapt_load()
   score,st=predict(ENGINE,a,b);m=(score>=threshold).astype(np.uint8)
   ident=uuid.uuid4().hex[:24];d=JOBS/ident;d.mkdir()
   Image.fromarray(m*255).save(d/'mask.png');overlay(b,m).save(d/'overlay.jpg',quality=94)
   result={'model':'AdaptFormer','case':n,'threshold':threshold,'foreground_pixels':int(m.sum()),'area_m2':round(int(m.sum())*unit,3) if unit is not None else None,'area_note':'Approximate benchmark GSD' if n!='custom' else 'EPSG:4543 projected pixel area' if tags else 'No spatial reference; pixel count only','metrics':metrics(counts(m,g)) if g is not None else None,**st}
   result['files']={k:'/job/'+ident+'/'+f for k,f in [('mask','mask.png'),('overlay','overlay.jpg'),('report','report.json')]}
   if tags:
    info=TiffImagePlugin.ImageFileDirectory_v2()
    for k,val in tags.items():info[k]=val
    Image.fromarray(m*255).save(d/'mask.tif',tiffinfo=info,compression='tiff_deflate')
    with Image.open(d/'mask.tif') as check:assert all(check.tag_v2[k]==val for k,val in tags.items()) and np.array_equal(np.asarray(check)>0,m>0)
    result['files']['tiff']='/job/'+ident+'/mask.tif'
   (d/'report.json').write_text(json.dumps(result,indent=2),encoding='utf8')
   touch();return self.respond(result)
  except (ValueError,TypeError) as e:return self.respond({'error':str(e)},400)
  except Exception as e:
   print('Inference error',type(e).__name__,str(e),flush=True);return self.respond({'error':'Inference failed; no simulated result'},500)
  finally:LOCK.release()
def main():
 p=argparse.ArgumentParser();p.add_argument('--port',type=int,default=8800);a=p.parse_args()
 srv=ThreadingHTTPServer(('127.0.0.1',a.port),Handler);srv.host='127.0.0.1:'+str(a.port)
 print('V79 http://'+srv.host,flush=True)
 try:srv.serve_forever()
 finally:srv.server_close();unload()
if __name__=='__main__':main()
