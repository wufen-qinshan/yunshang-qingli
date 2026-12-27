// Stamps are derived from the same meshes as the map. Stadia, gates and square have symbolic marks.
export function seal(p,shape,date,idea){
 const n=Number(p.id.slice(1)),key=String(n+1).padStart(2,'0')
 const ink=['#78e9d1','#90caff','#fed49a','#dda7fd','#a7ebfc'][n%5]
 function draw(ctx,s){
  ctx.save();ctx.scale(s,s);ctx.translate(200,200);ctx.rotate((n%5-2)*.045)
  ctx.strokeStyle=ctx.fillStyle=ink;ctx.lineWidth=4;ctx.textAlign='center'
  const ring=(r,a=0,b=6.284)=>{ctx.beginPath();ctx.arc(0,0,r,a,b);ctx.stroke()}
  ring(192);ctx.lineWidth=1.8;ring(183)
  ctx.lineWidth=3
  for(let i=0;i<60;i++){ctx.rotate(Math.PI/30);ctx.fillRect(-1.5,-179,3,i%5===0?13:6)}
  ctx.font='bold 30px Microsoft YaHei';ctx.fillText(p.name,0,-111)
  ctx.font='bold 22px monospace';ctx.fillText('QINGLI  /  '+key,0,130)
  if(shape){
   const paths=shape.type==='Polygon'?[shape.coordinates]:shape.coordinates
   const all=paths.flat(2),xs=all.map(p=>p[0]),ys=all.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys)
   const k=Math.min(197/(x1-x0),170/(y1-y0))
   for(const poly of paths){
    ctx.beginPath()
    for(const ring of poly){ring.forEach(([x,y],i)=>i?ctx.lineTo((x-(x0+x1)/2)*k,(y-(y0+y1)/2)*k):ctx.moveTo((x-(x0+x1)/2)*k,(y-(y0+y1)/2)*k));ctx.closePath()}
    ctx.globalAlpha=.25;ctx.fill('evenodd');ctx.globalAlpha=1;ctx.stroke()
   }
   if(n===22){ring(44);ring(36)}
  }else if(n===33){for(let i=0;i<8;i++){ctx.rotate(Math.PI/4);ring(80,.08,.7);ring(64,.08,.7);ctx.fillRect(-2,30,4,21)}ring(22)}
  else if(n===24||n===25){for(let i=0;i<4;i++){ctx.beginPath();ctx.roundRect(-65+i*7,-90+i*7,130-i*14,180-i*14,65-i*7);ctx.stroke()}ring(26);ctx.fillRect(-43,-1,86,2)}
  else{
   ctx.lineWidth=7;ctx.stroke(new Path2D('M-112 72H112M-96 65L-85 -28H-56V-60H56V-28H85L96 65M-55 64V-31M55 64V-31M-27 65V7A27 27 0 0 1 27 7V65M-46 -76H46'))
   ctx.font='bold 20px system-ui';ctx.fillText(['南','南一','东','西'][n-29],0,46)
  }
  ctx.restore()
 }
 const c=document.createElement('canvas');c.width=c.height=240;c.className='seal151';c.setAttribute('aria-label',idea)
 draw(c.getContext('2d'),.6)
 if(!date)return c
 const a=document.createElement('button');a.className='saveSeal';a.title='保存'+p.name+'纪念章';a.setAttribute('aria-label',a.title);a.append(c)
 a.onclick=()=>{
  const card=document.createElement('canvas');card.width=1080;card.height=1350
  const g=card.getContext('2d'),sky=g.createLinearGradient(0,0,1040,1300)
  sky.addColorStop(0,'#183859');sky.addColorStop(1,'#071625');g.fillStyle=sky;g.fillRect(0,0,1080,1350)
  g.strokeStyle=ink;g.strokeRect(55,55,970,1240);g.fillStyle=ink;g.textAlign='center';g.font='30px Microsoft YaHei';g.fillText('云 上 青 理    /    校 园 足 迹',540,166)
  g.save();g.translate(190,245);draw(g,1.75);g.restore()
  g.font='bold 54px Microsoft YaHei';g.fillStyle='white';g.fillText(idea,540,1075)
  g.font='30px monospace';g.fillStyle=ink;g.fillText(new Date(date).toLocaleDateString()+'    /    '+key+' OF 34',540,1197)
  card.toBlob(blob=>{if(!blob)return;const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=p.name+'-校园足迹.png';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),4000)})
 }
 return a
}