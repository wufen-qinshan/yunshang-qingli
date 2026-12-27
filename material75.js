// Deterministic procedural mineral aggregate. The albedo atlas remains intact.
// Bump is a simulation material, not a photograph or measured pavement relief.
import * as T from './vendor/three.module.js'
export function roadBump75(){
 const c=document.createElement('canvas');c.width=c.height=256
 const ctx=c.getContext('2d'),data=ctx.createImageData(256,256)
 let seed=7501
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const k=4*(y*256+x),grain=rnd()
  const v=Math.round(120+grain*80+12*Math.sin(x*.17)*Math.sin(y*.21))
  data.data[k]=data.data[k+1]=data.data[k+2]=v;data.data[k+3]=255
 }
 ctx.putImageData(data,0,0)
 const t=new T.CanvasTexture(c);t.colorSpace=T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
 return t
}
