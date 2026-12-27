import * as T from './vendor/three.module.js'
import {student,defaults} from './student.js'
import {unit,elevation,canWalk} from './terrain.js'

// The rival uses the same metre-based clock as player movement. Offset from
// the centre line where possible, testing the offset against building footprints.
export function pacer(scene,terrain,path,story){
 const rider=student(true)
 rider.dress({...defaults,role:1,hair:1,coat:2,bag:2,hat:4})
 const pointer=new T.Mesh(new T.ConeGeometry(.22,.38,4).rotateX(Math.PI),new T.MeshBasicMaterial({color:0xff608c}))
 rider.root.add(pointer);pointer.position.y=2.28
 scene.add(rider.root)
 let last=0,where=[]
 const limit=(path.length-3.8-story.lead)/story.speed
 function tick(time,dt){
  const at=Math.min(path.length,story.lead+story.speed*time)
  const [x,y]=path.at(at),[a,b]=path.at(Math.max(0,at-2)),[c,d]=path.at(Math.min(path.length,at+2))
  const yaw=Math.atan2(c-a,b-d)
  const u=x+Math.cos(yaw)*1.66,v=y+Math.sin(yaw)*1.66
  where=canWalk(terrain,u,v)?[u,v]:[x,y]
  rider.root.visible=true
  rider.root.position.set((where[0]-825)*unit,.022+elevation(...where)*unit,(where[1]-760.5)*unit)
  rider.pose(dt,Math.max(0,at-last),yaw,false,time,story.mode)
  last=at
  return at
 }
 function radar(ctx){
  if(!where.length)return
  ctx.beginPath();ctx.arc(...where,8,0,Math.PI*2);ctx.fillStyle='#fe377a';ctx.strokeStyle='white';ctx.lineWidth=3;ctx.fill();ctx.stroke()
 }
 return {tick,radar,limit,hide(){rider.root.visible=false},dispose(){
  scene.remove(rider.root);rider.dispose();pointer.geometry.dispose();pointer.material.dispose()
 }}
}
