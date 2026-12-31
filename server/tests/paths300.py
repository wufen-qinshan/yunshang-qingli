"""Read-only navigation checks against the exact local app served by the launcher."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
ROOT=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel=__import__('os').getenv('CAMPUS_BROWSER') or None,args=['--no-proxy-server','--enable-unsafe-swiftshader'])
 p=b.new_page()
 p.goto('http://127.0.0.1:'+str(int(__import__('os').getenv('CAMPUS_TEST_PORT','8818')))+'/')
 report=p.evaluate("""async()=>{
  const [{plan,edges,entrances},{canWalk,unit,makeTrack},{instructions},terrain]=await Promise.all([
   import('./walk.js'),import('./terrain.js'),import('./navigation.js'),fetch('terrain.json').then(r=>r.json())
  ])
  const core=Qingli69.core,ids=core.campus.places.map(p=>p.id)
  const errors=[],mismatch=[],blocked=[],unsafe=[],asymmetric=[],timeDiff=[],badSteps=[]
  let count=0,worst=0,samples=0,detours=0,cuts=0,shifted=0
  const xy=k=>k.split(',').map(Number)
  for(const [key,e] of edges){
   const [x,y]=xy(e.a),[u,v]=xy(e.b)
   const n=Math.ceil(e.meters/.25)
   let bad=0
   for(let j=0;j<=n;j++){
    samples++
    if(!canWalk(terrain,x+(u-x)*j/n,y+(v-y)*j/n))bad++
   }
   if(bad)blocked.push({key,road:e.road,bad,total:n+1})
  }
  const obstacles=new Set(blocked.map(e=>e.key))
  for(const a of ids)for(const b of ids){
   if(a===b)continue
   const path=plan(a,b),map=core.route(a,b)
   if(!path||!map){errors.push([a,b]);continue}
   count++
   if(path.keys.some(k=>obstacles.has(k)))unsafe.push([a,b])
   if(path.via!==plan(b,a).via)asymmetric.push([a,b])
   if(path.minutes!==map.minutes)timeDiff.push([a,b,path.minutes,map.minutes])
   if(path.points.map(p=>p.join(',')).join(' ')!==map.shape.replaceAll(';',' '))shifted++
   if(map.steps.reduce((sum,s)=>sum+s.meters,0)!==map.meters)badSteps.push([a,b])
   let diff=Math.abs(path.meters-map.meters)
   worst=Math.max(diff,worst)
   if(diff>.51)mismatch.push([a,b,path.meters,map.meters])
   const f=makeTrack(path),g=instructions(path)
   for(const fraction of [0,.2,.5,.83,1]){
    const d=path.meters*fraction,q=g.project(...f(d))
    if(q.offset>.01||Math.abs(q.distance-d)>.01||!g.next(d)?.text||!g.road(d))errors.push([a,b,d])
   }
   const key=path.keys[Math.floor(path.keys.length/2)],detour=plan(a,b,new Set([key]))
   if(!detour)cuts++
   else if(detour.keys.includes(key)||detour.meters<path.meters-.001)errors.push([a,b,'closure'])
   else detours++
  }
  return {version:document.title,points:ids.length,count,segments:edges.size,samples,detours,cuts,worst,shifted,errors,mismatch,blocked,unsafe,asymmetric,timeDiff,badSteps}
 }""")
 # The connected edition loads native modules, unlike the Pages bundle.
 failures=[]
 p.on('pageerror', lambda e: failures.append(str(e)))
 p.goto('http://127.0.0.1:'+str(int(__import__('os').getenv('CAMPUS_TEST_PORT','8818')))+'/map.html?save=1')
 p.wait_for_selector('html[data-map303-drawn]', state='attached', timeout=60000)
 assert not failures, failures
 b.close()
assert 'V300' in report['version']
(ROOT/'work/v300').mkdir(parents=True,exist_ok=True)
out=ROOT/'work/v300'/'audit-routes.json'
out.write_text(json.dumps(report,ensure_ascii=False,indent=2),'utf8')
for k,v in report.items():print(k,len(v) if isinstance(v,list) else v,v[:3] if isinstance(v,list) else '')
assert report['count']==1122 and not report['errors']

if 'V180' not in report['version']:
 assert not any(report[x] for x in ['badSteps','unsafe','asymmetric','mismatch','timeDiff','shifted'])
