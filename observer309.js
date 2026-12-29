import * as T from './vendor/three.module.js'

// One continuous wrap. Seam below the arm, front at 1/4 and back at 3/4.
// Only the observer outfit needs this texture, so build it on first wear.
function weave(){
 const c=document.createElement('canvas')
 c.width=1536;c.height=768
 const g=c.getContext('2d'),ink='#112840',lake='#269f9e',snow='#eef3e6',gold='#ffc462'
 function line(points,color,width,fill=false){
  g.beginPath();g.moveTo(...points[0])
  for(const p of points.slice(1))g.lineTo(...p)
  if(fill){g.closePath();g.fillStyle=color;g.fill()}
  else{g.strokeStyle=color;g.lineWidth=width;g.stroke()}
 }
 function disc(x,y,r,color){g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
 g.fillStyle=ink;g.fillRect(0,0,1536,768)
 for(const centre of [384,1152]){
  g.save();g.translate(centre,0)
  g.fillStyle='#244566';g.fillRect(-384,120,768,356)
  for(const s of [-1,1]){
   g.save();g.scale(s,1)
   line([[0,123],[142,111],[384,146],[384,358],[188,288],[0,406]],lake,0,true)
   line([[0,146],[134,115],[384,131],[384,257],[213,207],[0,342]],snow,0,true)
   line([[0,354],[209,218],[384,271]],ink,6)
   line([[0,412],[190,294],[384,364]],'#7eebd6',3)
   line([[0,470],[380,346],[384,723],[0,723]],'#173551',0,true)
   line([[170,721],[263,484],[384,388],[384,724]],ink,0,true)
   line([[0,139],[130,93],[384,110]],ink,9)
   line([[0,149],[130,103],[384,120]],'#678aa3',3)
   if(centre===384){
    line([[91,682],[167,492]],'#0b1f32',17)
    line([[81,682],[157,492]],'#60949d',3)
    line([[166,491],[159,532]],gold,7)
   }
   g.restore()
  }
  g.restore()
 }
 // Front zip, contrast placket, stitched expedition badge and a short pull.
 g.fillStyle='#07192d';g.fillRect(364,0,40,768)
 g.fillStyle='#45667c';g.fillRect(375,0,18,768)
 for(let y=0;y<768;y+=8){g.fillStyle='#bbc9cf';g.fillRect(376,y,10,4);g.fillRect(383,y+4,9,4)}
 for(const s of [-1,1])line([[384+23*s,0],[384+23*s,744]],'#84b0b3',2)
 disc(514,348,55,ink);disc(514,348,47,gold);disc(514,348,43,ink)
 disc(528,330,8,gold)
 line([[480,364],[506,329],[518,345],[527,337],[547,364]],snow,6)
 line([[492,370],[535,370]],lake,5)
 line([[381,116],[386,199]],'#061423',18)
 line([[381,116],[386,199]],gold,11)
 line([[221,315],[319,376]],ink,13)
 line([[224,325],[321,384]],snow,3)
 // Ridge emblem between the shoulder blades, with contour stitching below.
 g.save();g.translate(1152,0)
 disc(0,429,137,ink);disc(0,429,129,'#71c5bd');disc(0,429,124,'#16304b')
 disc(39,385,32,gold)
 line([[-111,462],[-50,384],[-31,405],[3,359],[53,430],[72,413],[110,462]],snow,0,true)
 line([[-106,462],[-53,403],[-43,426],[-26,418],[2,384],[21,429],[29,416],[49,446],[66,433],[97,462]],lake,0,true)
 for(let j=0;j<5;j++){
  const points=[]
  for(let x=-1;x<=1;x+=.025)points.push([x*(95-j*10),470+j*13+Math.sin(x*6+j*.7)*4])
  line(points,j===0?snow:'#549fba',4)
 }
 g.restore()
 g.fillStyle='#0f2032';g.fillRect(0,0,1536,96);g.fillRect(0,717,1536,51)
 for(let i=0;i<1536;i+=6){g.fillStyle='#294059';g.fillRect(i,0,2,96);g.fillRect(i,724,2,44)}
 for(const y of [19,739]){g.fillStyle=lake;g.fillRect(0,y,1536,11);g.fillStyle=snow;g.fillRect(0,y+14,1536,5)}
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
 return texture
}
let shell
export function observer309(){
 if(shell)return shell
 const rows=[[.559,.113,.107],[.534,.112,.106],[.501,.127,.113],[.481,.173,.121],
  [.441,.218,.138],[.402,.234,.15],[.344,.233,.165],[.271,.222,.16],
  [.211,.207,.15],[.148,.209,.15],[.103,.216,.157],[.056,.21,.16],
  [.035,.203,.152],[.002,.202,.15],[-.004,.182,.128]]
 const points=[],uv=[],indices=[],colors=[]
 const sides=80
 for(const [i,[y,w,d]] of rows.entries())for(let j=0;j<=sides;j++){
  const a=(j/sides-.25)*2*Math.PI
  const folds=Math.sin(14*a+y*17)*.008+Math.cos(a*9-y*21)*.011
  const k=1+folds*(i<3?.11:i>9?1:.36)
  points.push(w*k*Math.sin(a),y,-d*k*Math.cos(a))
  uv.push(j/sides,(y+.004)/.563)
  const f=i===2||i===12?.74:i<2?.91:1+.07*Math.cos(a*9+y*19)
  colors.push(f,f,f)
  if(j<sides&&i<rows.length-1){
   const n=i*(sides+1)+j
   indices.push(n,n+1,n+sides+1,n+1,n+sides+2,n+sides+1)
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setIndex(indices);geometry.computeVertexNormals()
 const material=new T.MeshStandardMaterial({map:weave(),roughness:.88,vertexColors:true,side:T.DoubleSide})
 return shell={geometry,material}
}
