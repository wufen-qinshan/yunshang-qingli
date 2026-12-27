"""V105 local campus evidence registry. Shared geographic bridge; raw imagery never served."""
from pathlib import Path
import json,sqlite3,hashlib,time,math,asyncio,re,zipfile
from contextlib import closing
from aiohttp import web,ClientSession,ClientTimeout
from shapely.geometry import shape,mapping,box,Polygon,MultiPolygon
from shapely.ops import transform
from shapely import wkt,normalize
from shapely.errors import ShapelyError
from tools.geo75 import forward,inverse
BASE=Path(__file__).resolve().parent
E0=475707.04144567606;N0=4069202.323485743
DX=.756;DY=.7558185404339863;W=1650;H=1521
EXTENT=box(E0,N0-H*DY,E0+W*DX,N0)
LIMIT=1_500_000
STATES={'candidate','reviewed','dismissed'}
SERVICES={'geo105':('http://127.0.0.1:8801/','V105 GeoAI'),'scene105':('http://127.0.0.1:8802/scene105.html','V105 三维证据'),'geo78':('http://127.0.0.1:8799/','SAM2.1'),'change79':('http://127.0.0.1:8800/','AdaptFormer')}
def grid(e,n):return [(e-E0)/DX,(N0-n)/DY]
def geog(e,n):
 lat,lon=inverse(e,n);return lon,lat
def project(lon,lat):return forward(lat,lon)
def xy_transform(fn):
 def f(a,b,z=None):
  try:
   pairs=[fn(float(x),float(y)) for x,y in zip(a,b)]
   return [p[0] for p in pairs],[p[1] for p in pairs]
  except TypeError:return fn(float(a),float(b))
 return f
def clean_text(v,maxlen=100):
 return ''.join(c for c in str(v) if c.isprintable()).strip()[:maxlen]
def validate_coordinates(geom,crs):
 if not isinstance(geom,dict) or geom.get('type') not in ('Polygon','MultiPolygon'):raise ValueError('只接受 Polygon / MultiPolygon')
 coords=geom.get('coordinates');count=0
 def visit(p):
  nonlocal count
  if not isinstance(p,(tuple,list)) or not p:raise ValueError('无效坐标')
  if type(p[0]) in (int,float):
   if len(p)!=2 or not all(type(v) in (int,float) and math.isfinite(v) for v in p):raise ValueError('只接受有限二维坐标')
   count+=1
   if count>40000:raise ValueError('单斑块顶点过多')
   if crs=='EPSG:4326' and not (101<=p[0]<=103 and 36<=p[1]<=37):raise ValueError('经纬度超出校园附近：禁止将其他地区结果冒充校园数据')
  else:
   for v in p:visit(v)
 visit(coords)
 return shape(geom)
def polygon(raw,crs):
 g=validate_coordinates(raw,crs)
 if g.is_empty or not g.is_valid or g.area<=0:raise ValueError('斑块为空或拓扑无效')
 if crs=='EPSG:4326':g=transform(xy_transform(project),g)
 elif crs!='EPSG:4543':raise ValueError('须明确选择 EPSG:4543 或 EPSG:4326')
 if not g.is_valid or not EXTENT.buffer(.05).covers(g):raise ValueError('斑块超出校园正射范围或转换后无效')
 return g
def seed_observations(reg):
 source=BASE/'work/geoai78/results'
 for n,label in [('library','图书馆屋顶候选'),('residence','书院C屋顶候选'),('sports','体育馆屋顶候选')]:
  p=source/(n+'-roof-EPSG4543.wkt')
  if not p.is_file():continue
  g=wkt.loads(p.read_text(encoding='utf8'))
  if not g.is_valid or not EXTENT.buffer(.05).covers(g):continue
  reg.insert_one(g,label,'V78 · SAM2.1 · 单期屋顶掩膜','segmentation','exact projected pixel outline; not surveyed',None)
class Registry:
 def __init__(self,db,bundle,seed=True):
  self.db=Path(db);self.db.parent.mkdir(parents=True,exist_ok=True)
  with zipfile.ZipFile(bundle) as z:
   self.places=json.loads(z.read('places.json'));walk=z.read('walk.js').decode('utf8')
   match=re.search(r'const entrances=(\[[^\n]+\])',walk);assert match,'missing route entrances'
   self.entrances=[tuple(map(float,v.split(','))) for v in json.loads(match.group(1))];assert len(self.entrances)==len(self.places)
  with closing(self.connect()) as c:
   c.execute('CREATE TABLE IF NOT EXISTS evidence(id TEXT PRIMARY KEY, label TEXT NOT NULL, source TEXT NOT NULL, kind TEXT NOT NULL, source_note TEXT NOT NULL, geom TEXT NOT NULL, area REAL NOT NULL, state TEXT NOT NULL CHECK(state IN ("candidate","reviewed","dismissed")), review_note TEXT NOT NULL DEFAULT "", revision INTEGER NOT NULL DEFAULT 0, created REAL NOT NULL, updated REAL NOT NULL)')
   c.commit()
  if seed:seed_observations(self)
 def connect(self):
  c=sqlite3.connect(self.db,timeout=5);c.row_factory=sqlite3.Row;return c
 def insert_one(self,g,label,source,kind,note,conn=None):
  ident=hashlib.sha256(normalize(g).wkb+source.encode('utf8')+kind.encode('ascii')).hexdigest()[:24]
  own=conn is None;c=conn or self.connect()
  try:
   now=time.time()
   c.execute('INSERT OR IGNORE INTO evidence(id,label,source,kind,source_note,geom,area,state,created,updated) VALUES(?,?,?,?,?,?,?,?,?,?)',(ident,label,source,kind,note,g.wkt,float(g.area),'candidate',now,now))
   if own:c.commit()
  finally:
   if own:c.close()
  return ident
 def import_collection(self,doc,crs,kind,job_id=None):
  if kind not in ('change','segmentation','reference'):raise ValueError('必须声明斑块类型')
  if crs not in ('EPSG:4543','EPSG:4326'):raise ValueError('选择正确的坐标参考')
  if not isinstance(doc,dict) or doc.get('type')!='FeatureCollection':raise ValueError('只接受 GeoJSON FeatureCollection')
  f=doc.get('features')
  if not isinstance(f,list) or not 1<=len(f)<=50:raise ValueError('每批 1–50 个斑块')
  parsed=[]
  for i,feature in enumerate(f):
   if not isinstance(feature,dict) or feature.get('type')!='Feature':raise ValueError('不是合法要素')
   g=polygon(feature.get('geometry'),crs)
   prop=feature.get('properties') or {}
   if not isinstance(prop,dict):raise ValueError('非法属性')
   label=clean_text(prop.get('label') or prop.get('name') or ('变化斑块 '+str(prop.get('patch_id')) if prop.get('patch_id') is not None else '导入斑块 '+str(i+1)),80)
   source='V105 GeoAI · '+job_id if job_id else '用户导入 · '+crs
   note='WGS84经纬度近似转换至CGCS2000，未做局部基准转换' if crs=='EPSG:4326' else '原始EPSG:4543平面坐标'
   if job_id:note='用户提供双期影像；任务散列已校验；非现场核验；'+note
   parsed.append((g,label,source,kind,note))
  with closing(self.connect()) as c:
   c.execute('BEGIN IMMEDIATE')
   if c.execute('SELECT count(*) FROM evidence').fetchone()[0]+len(parsed)>500:raise ValueError('台账最多500条记录')
   ids=[self.insert_one(*v,c) for v in parsed];c.commit()
  return ids
 def row(self,row,detail=False):
  r=dict(row);g=wkt.loads(r.pop('geom'));rp=g.representative_point();e,n=rp.x,rp.y
  x,y=grid(e,n);dist=lambda p:math.hypot((self.entrances[int(p['id'][1:])][0]-x)*DX,(self.entrances[int(p['id'][1:])][1]-y)*DY);near=min(self.places,key=dist);d=dist(near)
  r.update({'area':round(r['area'],3),'point':{'e':e,'n':n,'x':x,'y':y,'lon':geog(e,n)[0],'lat':geog(e,n)[1]},'nearest':{'id':near['id'],'name':near['name'],'distance_m':round(d,1)},'gis_url':f'/gis76.html?x={x:.6f}&y={y:.6f}&source=twin105','scene_url':f'/explore.html?place={near["id"]}&evidence={r["id"]}'})
  if detail:
   # Preview rings are simplified with topology preserved; exact WKT and area remain unchanged.
   simple=g.simplify(.25,preserve_topology=True)
   polys=[simple] if simple.geom_type=='Polygon' else simple.geoms
   rings=[]
   for poly in polys:
    for ring in (poly.exterior,*poly.interiors):
     coords=[grid(e,n) for e,n in ring.coords]
     if len(coords)>2000:raise ValueError('预览几何过复杂')
     rings.append(coords)
   r['rings']=rings
  return r
 def get(self,ident):
  if not re.fullmatch(r'[0-9a-f]{24}',str(ident)):return None
  with closing(self.connect()) as c:row=c.execute('SELECT * FROM evidence WHERE id=?',(ident,)).fetchone()
  return self.row(row,True) if row else None
 def list(self):
  with closing(self.connect()) as c:rows=c.execute('SELECT * FROM evidence ORDER BY created DESC,id DESC LIMIT 500').fetchall()
  return [self.row(r) for r in rows]
 def review(self,ident,state,note,revision):
  if state not in STATES or type(revision)!=int or revision<0 or not isinstance(note,str) or len(note)>400:raise ValueError('无效审核参数')
  if not re.fullmatch(r'[0-9a-f]{24}',str(ident)):raise ValueError('无效编号')
  with closing(self.connect()) as c:
   cur=c.execute('UPDATE evidence SET state=?,review_note=?,revision=revision+1,updated=? WHERE id=? AND revision=?',(state,clean_text(note,400),time.time(),ident,revision));c.commit()
   if cur.rowcount!=1:raise RuntimeError('记录已更新或不存在；请刷新后重试')
  return self.get(ident)
 def export(self):
  with closing(self.connect()) as c:rows=c.execute('SELECT * FROM evidence ORDER BY id').fetchall()
  features=[]
  for row in rows:
   r=dict(row);g=wkt.loads(r.pop('geom'));geo=transform(xy_transform(geog),g)
   prop={k:r[k] for k in ('id','label','source','kind','source_note','state','review_note','revision')}
   prop.update(area_m2=round(r['area'],3),source_crs='EPSG:4543',coordinate_note='Approximate geographic CGCS2000/WGS84 representation, no local datum transformation')
   features.append({'type':'Feature','geometry':mapping(geo),'properties':prop})
  return {'type':'FeatureCollection','features':features}
 def export_wkt(self):
  with closing(self.connect()) as c:rows=c.execute('SELECT id,label,geom,area,state FROM evidence ORDER BY id').fetchall()
  return {'crs':'EPSG:4543','features':[dict(r) for r in rows]}
def read_geo_job(ident,job_root=None):
 if not re.fullmatch(r'[0-9a-f]{24}',str(ident)):raise ValueError('无效 GeoAI 任务码')
 root=(Path(job_root) if job_root else BASE/'work/v105-geo/jobs').resolve()
 directory=(root/ident).resolve()
 if not directory.is_relative_to(root) or not directory.is_dir():raise ValueError('GeoAI 任务不存在')
 rp=(directory/'report.json').resolve();gp=(directory/'patches.geojson').resolve()
 if not rp.is_relative_to(directory) or not gp.is_relative_to(directory) or not rp.is_file() or not gp.is_file():raise ValueError('任务成果尚不可用')
 if rp.stat().st_size>LIMIT or gp.stat().st_size>LIMIT:raise ValueError('文件过大；请在GeoAI端筛选斑块后再导入')
 report=json.loads(rp.read_text(encoding='utf8'))
 if report.get('job_id')!=ident or report.get('source_kind')!='user_geotiff' or report.get('geo_link_eligible') is not True:raise ValueError('此任务不是可入库的用户GeoTIFF变化结果；学术或合成测试不可冒充校园结果')
 data=gp.read_bytes()
 meta=next((x for x in report.get('outputs',[]) if x.get('file')=='patches.geojson'),None)
 if not meta or meta.get('bytes')!=len(data) or meta.get('sha256')!=hashlib.sha256(data).hexdigest():raise ValueError('GeoAI输出散列不匹配')
 doc=json.loads(data);features=doc.get('features')
 if doc.get('type')!='FeatureCollection' or not isinstance(features,list) or not 1<=len(features)<=50 or len(features)!=report.get('patches',{}).get('retained_patches'):raise ValueError('任务斑块数不一致或超出1–50条限制')
 area=0.
 for f in features:
  if f.get('type')!='Feature':raise ValueError('非合法GeoJSON要素')
  area+=polygon(f.get('geometry'),'EPSG:4326').area
 return doc,{'job_id':ident,'count':len(features),'area_m2':round(area,3),'source_kind':'user_geotiff','note':'用户提供的影像与地理元数据，任务输出散列已核验，未做现场核验；所有斑块均在校园图幅内。'}

async def service_status():
 async def check(session,key,url,label):
  try:
   async with session.get(url,allow_redirects=False) as resp:return {'key':key,'label':label,'url':url,'online':resp.status==200}
  except Exception:return {'key':key,'label':label,'url':url,'online':False}
 async with ClientSession(timeout=ClientTimeout(total=2),trust_env=False) as session:return await asyncio.gather(*(check(session,k,*v) for k,v in SERVICES.items()))
def register(app,folder,bundle):
 reg=Registry(Path(folder)/'v105_evidence.sqlite3',bundle)
 async def overview(request):
  status=await service_status();items=await asyncio.to_thread(reg.list)
  statuses={s:sum(r['state']==s for r in items) for s in STATES}
  return web.json_response({'version':105,'crs':'EPSG:4543','resolution_m':.2,'source_images':1,'services':status,'states':statuses,'count':len(items),'limitations':['仅有一期校园正射','3D为模型近似，不是测绘成果','人工审核不是现场核验']},headers={'Cache-Control':'no-store'})
 async def listing(request):return web.json_response(await asyncio.to_thread(reg.list),headers={'Cache-Control':'no-store'})
 async def one(request):
  r=await asyncio.to_thread(reg.get,request.match_info['id'])
  if r is None:raise web.HTTPNotFound()
  return web.json_response(r,headers={'Cache-Control':'no-store'})
 async def import_features(request):
  try:
   if request.content_type!='application/json':raise ValueError('需 JSON')
   raw=await request.read()
   if len(raw)>LIMIT:raise ValueError('最大1.5MB')
   d=json.loads(raw)
   if not isinstance(d,dict):raise ValueError('非法请求')
   ids=await asyncio.to_thread(reg.import_collection,d.get('doc'),d.get('crs'),d.get('kind'))
   return web.json_response({'ids':ids})
  except (ValueError,TypeError,RecursionError,OverflowError,ShapelyError) as e:return web.json_response({'error':str(e)},status=400)
 async def review(request):
  try:
   raw=await request.read()
   if len(raw)>8192:raise ValueError('备注过长')
   d=json.loads(raw)
   if not isinstance(d,dict):raise ValueError('非法请求')
   return web.json_response(await asyncio.to_thread(reg.review,d.get('id'),d.get('state'),d.get('note'),d.get('revision')))
  except (ValueError,TypeError,RecursionError,OverflowError,ShapelyError) as e:return web.json_response({'error':str(e)},status=400)
  except RuntimeError as e:return web.json_response({'error':str(e)},status=409)
 async def preview_job(request):
  try:
   _,summary=await asyncio.to_thread(read_geo_job,request.match_info['id'])
   return web.json_response(summary)
  except (ValueError,TypeError,RecursionError,OverflowError,ShapelyError) as e:return web.json_response({'error':str(e)},status=400)
 async def import_job(request):
  try:
   raw=await request.read()
   if len(raw)>8192:raise ValueError('请求过大')
   d=json.loads(raw)
   if not isinstance(d,dict):raise ValueError('非法请求')
   ident=d.get('job_id');doc,_=await asyncio.to_thread(read_geo_job,ident)
   ids=await asyncio.to_thread(reg.import_collection,doc,'EPSG:4326','change',ident)
   return web.json_response({'ids':ids})
  except (ValueError,TypeError,RecursionError,OverflowError,ShapelyError) as e:return web.json_response({'error':str(e)},status=400)
 async def export(request):
  val=await asyncio.to_thread(reg.export if request.path.endswith('.geojson') else reg.export_wkt)
  fn='campus-evidence105.geojson' if request.path.endswith('.geojson') else 'campus-evidence105-EPSG4543.json'
  return web.json_response(val,headers={'Content-Disposition':f'attachment; filename="{fn}"','Cache-Control':'no-store'})
 app.router.add_get('/twin105/api/overview',overview)
 app.router.add_get('/twin105/api/evidence',listing)
 app.router.add_get('/twin105/api/evidence/{id}',one)
 app.router.add_post('/twin105/api/import',import_features)
 app.router.add_post('/twin105/api/review',review)
 app.router.add_get('/twin105/api/geo-job/{id}',preview_job)
 app.router.add_post('/twin105/api/import-job',import_job)
 app.router.add_get('/twin105/api/export.geojson',export)
 app.router.add_get('/twin105/api/export-wkt.json',export)
 return reg
