// Render passes, animation callbacks, and GPU time are different quantities.
const percentile=(xs,p)=>xs.length?[...xs].sort((a,b)=>a-b)[Math.ceil(xs.length*p)-1]:null;
export function recordWindow(start,frame,quality){
 let prev=start,lastFrame=frame,duration=0,passes=0,painted=0,samples=[],calls=[],triangles=[],slow=0,lastQuality=quality;
 const levels=new Set([quality]);
 return function sample(now,render,level){
  if(!Number.isFinite(now)||now<=prev)return null;
  const dt=now-prev,delta=render.frame-lastFrame;
  if(!Number.isInteger(delta)||delta<0)throw Error('render counter reset');
  duration=now-start;prev=now;lastFrame=render.frame;lastQuality=level;
  levels.add(level);samples.push(dt);if(dt>50)slow++;
  if(delta){passes+=delta;painted++;calls.push(render.calls);triangles.push(render.triangles);}
  if(duration<6000)return null;
  return {schema:'campus3d.render-window.v1',durationMs:Math.round(duration),
   samples:samples.length,drawnIntervals:painted,renderPasses:passes,
   drawnIntervalsPerSec:+(painted*1000/duration).toFixed(1),idleIntervals:samples.length-painted,
   intervalMedianMs:percentile(samples,.5),intervalP95Ms:percentile(samples,.95),
   intervalsOver50Ms:slow,lastPassCallsP95:percentile(calls,.95),lastPassTrianglesP95:percentile(triangles,.95),
   qualityStart:quality,qualityEnd:lastQuality,qualityLevels:[...levels]};
 };
}
