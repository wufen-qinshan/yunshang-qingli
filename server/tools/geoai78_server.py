"""Local-only V78 prompt segmentation laboratory. No aerial uploads, external APIs or public listener."""
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlparse
import argparse,json,re,threading,uuid,time,math,mimetypes,gc
from PIL import Image
import torch
from sam78_infer import CASES,WORK,MODEL,load,predict,CHECKPOINT,REVISION
from sam78_vector import save_outputs
ROOT=Path(__file__).resolve().parents[1]
WEB=ROOT/'geoai78';RESULT=WORK/'live-results';RESULT.mkdir(parents=True,exist_ok=True)
PRESETS={c['tile']:c for c in CASES}
LOCK=threading.Lock();ENGINE=None;LAST=0;TIMER=None
def unload():
 global ENGINE
 ENGINE=None;gc.collect()
 if torch.cuda.is_available():torch.cuda.empty_cache()
def idle():
 if LOCK.acquire(blocking=False):
  try:
   if ENGINE is not None and time.monotonic()-LAST>=299:unload()
  finally:LOCK.release()
def touch():
 global LAST,TIMER
 LAST=time.monotonic()
 if TIMER:TIMER.cancel()
 TIMER=threading.Timer(300,idle);TIMER.daemon=True;TIMER.start()
def validate(body):
 tile=body.get('tile')
 if tile not in PRESETS:raise ValueError('Unknown tile')
 points=body.get('points',[]);labels=body.get('labels',[]);box=body.get('box')
 number=lambda x:type(x) in (int,float) and math.isfinite(x)
 if not isinstance(points,list) or not isinstance(labels,list) or len(points)!=len(labels) or len(points)>32:raise ValueError('Invalid points')
 for p,v in zip(points,labels):
  if not isinstance(p,list) or len(p)!=2 or not all(number(a) and 0<=a<1024 for a in p) or type(v)!=int or v not in (0,1):raise ValueError('Invalid point or label')
 if box is not None:
  if not isinstance(box,list) or len(box)!=4 or not all(number(a) and 0<=a<=1024 for a in box) or not (box[0]+3<box[2] and box[1]+3<box[3]):raise ValueError('Invalid selection box')
 if not box and 1 not in labels:raise ValueError('At least a box or a positive point is required')
 return tile,box,points,labels
class Handler(BaseHTTPRequestHandler):
 server_version='QingliGeoAI78'
 def secure(self):return self.headers.get('Host')==self.server.host
 def headers_common(self,status,mime,size,attachment=None):
  self.send_response(status);self.send_header('Content-Type',mime);self.send_header('Content-Length',str(size))
  self.send_header('Cache-Control','no-store');self.send_header('X-Content-Type-Options','nosniff');self.send_header('Referrer-Policy','no-referrer');self.send_header('X-Frame-Options','DENY')
  self.send_header('Content-Security-Policy',"default-src 'self'; img-src 'self' blob: data:; script-src 'self'; style-src 'self'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'")
  if attachment:self.send_header('Content-Disposition','attachment; filename="'+attachment+'"')
  self.end_headers()
 def respond(self,obj,status=200):
  b=json.dumps(obj,ensure_ascii=False).encode('utf8');self.headers_common(status,'application/json; charset=utf-8',len(b));self.wfile.write(b)
 def serve_file(self,path,attachment=False):
  if not path.is_file():return self.respond({'error':'File unavailable'},404)
  mime={'.tif':'image/tiff','.geojson':'application/geo+json','.wkt':'text/plain; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.html':'text/html; charset=utf-8'}.get(path.suffix,mimetypes.guess_type(path.name)[0] or 'application/octet-stream')
  data=path.read_bytes();self.headers_common(200,mime,len(data),path.name if attachment else None);self.wfile.write(data)
 def do_GET(self):
  if not self.secure():return self.respond({'error':'Invalid host'},403)
  p=urlparse(self.path).path
  if p=='/':return self.serve_file(WEB/'index.html')
  if p in ('/app.js','/style.css'):return self.serve_file(WEB/p[1:])
  if p=='/api/status':return self.respond({'model':'facebook/sam2.1-hiera-tiny','revision':REVISION,'gpu':torch.cuda.get_device_name(0) if torch.cuda.is_available() else None,'loaded':ENGINE is not None,'checkpoint_verified':(MODEL/'model.safetensors').is_file(),'trial_report':(WORK/'results/report.json').is_file()})
  if p=='/api/presets':return self.respond(CASES)
  if p.startswith('/tiles/'):
   name=p[len('/tiles/'):];return self.serve_file(WORK/'tiles'/name) if name in [x+'.png' for x in PRESETS] else self.respond({'error':'Unknown tile'},404)
  if p.startswith('/results/'):
   name=p[len('/results/'):]
   if not re.fullmatch(r'job-[a-f0-9]{12}-(?:overlay\.jpg|mask\.tif|EPSG4543\.wkt)',name) and not re.fullmatch(r'job-[a-f0-9]{12}\.geojson',name):return self.respond({'error':'Unknown output'},404)
   return self.serve_file(RESULT/name,attachment=not name.endswith('.jpg'))
  if p=='/api/trial':return self.serve_file(WORK/'results/report.json')
  return self.respond({'error':'Not found'},404)
 def do_POST(self):
  global ENGINE
  if not self.secure() or self.headers.get('Origin')!='http://'+self.server.host:return self.respond({'error':'Local origin only'},403)
  if self.path not in ('/api/predict','/api/release'):return self.respond({'error':'Not found'},404)
  if not LOCK.acquire(blocking=False):return self.respond({'error':'GPU job already running'},409)
  try:
   if self.path=='/api/release':unload();return self.respond({'loaded':False})
   length=int(self.headers.get('Content-Length','0'))
   if not 0<length<=24576:return self.respond({'error':'Invalid request size'},400)
   body=json.loads(self.rfile.read(length));tile,box,points,labels=validate(body)
   if not torch.cuda.is_available():return self.respond({'error':'CUDA unavailable; no result generated'},503)
   if ENGINE is None:ENGINE=load()
   im=Image.open(WORK/'tiles'/(tile+'.png')).convert('RGB')
   mask,stats=predict(*ENGINE,im,box,points,labels)
   if not 0<int(mask.sum())<mask.size:return self.respond({'error':'Empty or full-image mask; refine prompt'},422)
   preset=PRESETS[tile];c=dict(id='job-'+uuid.uuid4().hex[:12],tile=tile,label='人工提示目标候选',crop=preset['crop'],box=box,points=points,labels=labels,reference=None,model='facebook/sam2.1-hiera-tiny',revision=REVISION,checkpoint_sha256=CHECKPOINT,device=torch.cuda.get_device_name(0),**stats,foreground_pixels=int(mask.sum()))
   result=save_outputs(mask,c,im,RESULT);touch()
   result['files']={x:'/results/'+result[x] for x in ('geojson','tiff','overlay')};result['files']['wkt']='/results/'+c['id']+'-EPSG4543.wkt'
   return self.respond(result)
  except ValueError as e:return self.respond({'error':str(e)},400)
  except Exception as e:
   print('GeoAI inference error',type(e).__name__,str(e),flush=True)
   return self.respond({'error':'Inference failed; no artificial result generated','type':type(e).__name__},500)
  finally:LOCK.release()
 def log_message(self,*a):pass
def main():
 p=argparse.ArgumentParser();p.add_argument('--port',type=int,default=8799);a=p.parse_args()
 srv=ThreadingHTTPServer(('127.0.0.1',a.port),Handler);srv.host='127.0.0.1:'+str(a.port)
 print('Qingli GeoAI pilot http://'+srv.host,flush=True)
 try:srv.serve_forever()
 finally:srv.server_close();unload()
if __name__=='__main__':main()
