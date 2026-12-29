import * as T from './vendor/three.module.js'

// Only the low pass over the academic centre pool uses the mirrored camera.
// The other shots and economy mode keep the analytic water shading.
export function poolMirror311(water){
 const view=new T.PerspectiveCamera(),normal=new T.Vector3(0,1,0)
 const plane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4(),at=new T.Vector3()
 const uniforms=water.material.uniforms
 water.material.defines={POOL_CAMERA:1}
 uniforms.mirror311={value:null}
 uniforms.project311={value:new T.Matrix4()}
 uniforms.gain311={value:0}
 let target
 function release(){
  target?.dispose();target=null;uniforms.mirror311.value=null;uniforms.gain311.value=0
 }
 function update(renderer,scene,cam,focus){
  uniforms.gain311.value=0
  const p=cam.position
  if(!water.parent.visible||p.y>25||p.z<171||p.z>250||Math.abs(p.x-103)>41||focus.z>130)return
  if(!target)target=new T.WebGLRenderTarget(512,320,{generateMipmaps:false})
  const height=water.getWorldPosition(at).y
  view.position.copy(p);view.position.y=height*2-p.y
  at.copy(focus);at.y=2*height-at.y
  view.up.set(0,-1,0);view.lookAt(at);view.updateMatrixWorld()
  view.projectionMatrix.copy(cam.projectionMatrix)
  // Place the oblique near plane on the water to cut the terrain below it.
  plane.set(normal,-height-.025).applyMatrix4(view.matrixWorldInverse)
  clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
  const m=view.projectionMatrix.elements
  q.set(Math.sign(clip.x)/m[0],Math.sign(clip.y)/m[5],-1,(1+m[10])/m[14])
  const denom=clip.dot(q)
  if(Math.abs(denom)<1e-5)return
  clip.multiplyScalar(2/denom)
  m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+1;m[14]=clip.w
  view.projectionMatrixInverse.copy(view.projectionMatrix).invert()
  uniforms.project311.value.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse)
  const previous=renderer.getRenderTarget(),shadow=renderer.shadowMap.needsUpdate
  water.visible=false;renderer.shadowMap.needsUpdate=false
  try{
   renderer.setRenderTarget(target)
   renderer.render(scene,view)
  }finally{
   renderer.setRenderTarget(previous);water.visible=true
   renderer.shadowMap.needsUpdate=shadow
  }
  uniforms.mirror311.value=target.texture
  uniforms.gain311.value=1-T.MathUtils.smoothstep(p.y,10,25)
 }
 return {update,release}
}
