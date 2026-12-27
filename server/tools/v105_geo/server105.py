"""Isolated loopback-only V105 GeoAI research workbench."""
import argparse,base64,gc,json,mimetypes,re,threading,time,uuid,logging
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlparse
from pathlib import Path
from geo105 import ROOT,WORK,MAX_FILE,MODELS,align,run_pair,fixture_pair,write_json,digest
from PIL import Image
import numpy as np
from rasterio.errors import RasterioError
JOBS=WORK/'jobs';JOBS.mkdir(parents=True,exist_ok=True);WEB=ROOT/'live/v105-geo';LOCK=threading.Lock();MAX_BODY=58*1024*1024
FILES={'a.png','b.png','overlay.png','mask.png','change-mask.tif','probability.tif','aligned-a.tif','aligned-b.tif','patches.geojson','patches.csv','report.json','results.zip','benchmark.json'}

def predictor_context():
 from adapt79 import load,predict
 import torch
 if not torch.cuda.is_available():raise RuntimeError('CUDA is unavailable; no simulated result provided')
 engine=load()
 return engine,predict

def benchmark(d):
 from change79 import DATA,TEST,load_pair,counts,metrics
 manifest=json.loads((DATA/'manifest.json').read_text(encoding='utf8'));expected={x['file']:x['sha256'] for x in manifest['records']}
 engine,predict=predictor_context();rec=[];started=time.perf_counter();agg=np.zeros(4,np.int64)
 try:
  for name in TEST:
   hashes={k:digest((DATA/k/(name+'.png')).read_bytes()) for k in ('A','B','label')}
   if any(expected.get(k+'/'+name+'.png')!=v for k,v in hashes.items()):raise ValueError('Benchmark manifest SHA256 mismatch')
   a,b,g=load_pair(name);s,st=predict(engine,a,b);m=s>=.5;c=counts(m,g);agg+=c
   rec.append({'case':name,'inputs_sha256':hashes,'metrics':metrics(c),'model_changed_pixels':int(m.sum()),'truth_changed_pixels':int(g.sum()),'inference':st})
 finally:
  del engine;release_gpu()
 result={'job_id':d.name,'source_kind':'academic_benchmark','geo_link_eligible':False,'input_kind':'LEVIR-CD academic research only, five previously selected public test patches; not a new blind dataset and not campus imagery','model':MODELS,'threshold':.5,'dataset_revision':manifest['revision'],'benchmark_manifest_verified':True,'case_count':len(rec),'metrics':metrics(agg),'cases':rec,'elapsed_seconds':round(time.perf_counter()-started,3),'area_note':'Benchmark PNGs lack verified geographic registration; metrics in pixels, not GIS area.','license_note':'Use only locally for academic research; do not redistribute benchmark imagery or labels.'}
 d.mkdir(parents=True,exist_ok=False);write_json(d/'benchmark.json',result);return result

def release_gpu():
 try:
  import torch
  gc.collect()
  if torch.cuda.is_available():torch.cuda.empty_cache()
 except ImportError:pass

def b64(v):
 if not isinstance(v,str) or len(v)>4*((MAX_FILE+2)//3):raise ValueError('Maximum raster size 20 MiB')
 try:return base64.b64decode(v,validate=True)
 except (ValueError,TypeError) as e:raise ValueError('Invalid base64 raster') from e

def read_pair(v):
 fixture=bool(v.get('fixture',False))
 return (*fixture_pair(),True) if fixture else (b64(v.get('a')),b64(v.get('b')),False)

class Handler(BaseHTTPRequestHandler):
 server_version='QingliGeo105';protocol_version='HTTP/1.1'
 def setup(self):super().setup();self.request.settimeout(60)
 def secure(self):return self.headers.get('Host')==self.server.host
 def headers_base(self,code,ctype,length,attachment=None):
  self.send_response(code);self.send_header('Content-Type',ctype);self.send_header('Content-Length',str(length));self.send_header('Cache-Control','no-store');self.send_header('X-Content-Type-Options','nosniff');self.send_header('Referrer-Policy','no-referrer');self.send_header('X-Frame-Options','DENY');self.send_header('Content-Security-Policy',"default-src 'self'; img-src 'self' blob:; style-src 'self'; script-src 'self'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");self.send_header('Connection','close');self.close_connection=True
  if attachment:self.send_header('Content-Disposition',f'attachment; filename="{attachment}"')
  self.end_headers()
 def respond(self,value,code=200):
  data=json.dumps(value,ensure_ascii=False,allow_nan=False).encode();self.headers_base(code,'application/json; charset=utf-8',len(data));self.wfile.write(data)
 def file(self,p,attachment=False):
  if not p.is_file():return self.respond({'error':'Not found'},404)
  mime={'.geojson':'application/geo+json','.json':'application/json','.tif':'image/tiff','.csv':'text/csv; charset=utf-8','.zip':'application/zip','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.html':'text/html; charset=utf-8'}.get(p.suffix,mimetypes.guess_type(p.name)[0] or 'application/octet-stream')
  self.headers_base(200,mime,p.stat().st_size,p.name if attachment else None)
  with p.open('rb') as f:
   while b:=f.read(65536):self.wfile.write(b)
 def do_GET(self):
  if not self.secure():return self.respond({'error':'Loopback host required'},403)
  p=urlparse(self.path).path
  if p=='/':return self.file(WEB/'index.html')
  if p in ('/app.js','/style.css'):return self.file(WEB/p[1:])
  if p=='/api/status':return self.respond({'version':'105','model':MODELS,'state':'busy' if LOCK.locked() else 'ready','scope':'local only','max_dimension':1024,'max_file_mib':20})
  m=re.fullmatch(r'/job/([0-9a-f]{24})/([a-z0-9.-]+)',p)
  if m and m[2] in FILES:
   d=JOBS/m[1]
   if not (d/'report.json').is_file() and not (d/'benchmark.json').is_file():return self.respond({'error':'Not found'},404)
   return self.file(d/m[2],m[2] not in ('a.png','b.png','overlay.png','mask.png'))
  return self.respond({'error':'Not found'},404)
 def do_POST(self):
  if not self.secure() or self.headers.get('Origin')!='http://'+self.server.host:return self.respond({'error':'Local origin only'},403)
  if self.path not in ('/api/audit','/api/run','/api/benchmark'):return self.respond({'error':'Not found'},404)
  if not LOCK.acquire(False):return self.respond({'error':'Another analysis is running'},409)
  engine=None
  try:
   length=int(self.headers.get('Content-Length','0'))
   if not 0<length<=MAX_BODY:return self.respond({'error':'Invalid request size'},400)
   if self.headers.get('Content-Type','').split(';')[0]!='application/json':return self.respond({'error':'JSON required'},400)
   v=json.loads(self.rfile.read(length));
   if not isinstance(v,dict):raise ValueError('Invalid request')
   if self.path=='/api/benchmark':result=benchmark(JOBS/uuid.uuid4().hex[:24]);return self.respond(result)
   a,b,fixture=read_pair(v);opt=v.get('options',{})
   if not isinstance(opt,dict):raise ValueError('Invalid options')
   if self.path=='/api/audit':
    *_,meta=align(a,b,opt.get('bands_a'),opt.get('bands_b'),opt.get('resampling','bilinear'));return self.respond({'alignment':meta,'fixture':fixture})
   # Fail before allocating GPU for invalid user options or spatial metadata.
   threshold=opt.get('threshold',.5);min_pixels=opt.get('min_pixels',4)
   if type(threshold) not in (int,float) or not .05<=threshold<=.95 or type(min_pixels)!=int or not 1<=min_pixels<=10000:raise ValueError('Invalid threshold or minimum patch')
   align(a,b,opt.get('bands_a'),opt.get('bands_b'),opt.get('resampling','bilinear'))
   engine,predict=predictor_context();result=run_pair(JOBS/uuid.uuid4().hex[:24],a,b,opt,lambda x,y:predict(engine,x,y),fixture=fixture);return self.respond(result)
  except (ValueError,TypeError,KeyError,OverflowError,RasterioError) as e:return self.respond({'error':str(e)},400)
  except Exception as e:
   logging.exception('V105 analysis failed');self.respond({'error':'Analysis failed; no simulated result was returned. Check local service log.'},500)
  finally:
   if engine is not None:del engine;release_gpu()
   LOCK.release()

def main():
 p=argparse.ArgumentParser();p.add_argument('--port',type=int,default=8801);a=p.parse_args();s=ThreadingHTTPServer(('127.0.0.1',a.port),Handler);s.host='127.0.0.1:'+str(a.port);print('V105 GeoAI http://'+s.host,flush=True)
 try:s.serve_forever()
 finally:s.server_close()
if __name__=='__main__':main()


