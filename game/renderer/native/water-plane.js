import * as T from 'three'
import {WaterPlane as EnginePlane,PlanarConsumers,waterSpan,seesBelow,reverseView} from '@arcforge2/water'
import {framePlanes} from './frame.js'
export {waterSpan,seesBelow}

// The city uses the surveyed inner-bay ramp, which does not match the generic
// centre-based far-plane ramp. Keep that selector, share the engine's buffers,
// reflection targets, mirror camera, frustum math and actual reflection pass.
const clip=new T.Box3(),tmp=new T.Matrix4(),eye=new T.Vector3(),inv=new T.Matrix4()
const clamp=(a,lo,hi)=>Math.min(hi,Math.max(lo,a))
export class WaterPlane extends EnginePlane{
 constructor(engine){
  super(engine)
  this.consumers=new PlanarConsumers(engine)
 }
 restore(engine){
  this.consumers.dispose()
  super.restore(engine)
  this.consumers=new PlanarConsumers(engine??this.device,{resources:this._resources})
 }
 dispose(){
  this.consumers.dispose()
  super.dispose()
 }
 checkConsumers(encoder,targets,streams,timer,frame){
  // Rear view can render to the same target even on dry land. Only use
  // receiver suppression for the normal opaque-water reflection path.
  if(!this.enabled||this.rear||!(this.opt[1]>0)||frame.settings.debug||frame.debugView||
     frame.settings.planarConsumers===false)return false
  return this.consumers.encode(encoder,targets,streams.planarCommands?.(),timer)
 }
 prepare(f,city){
  const settings=f.settings
  const allowed=f.quality!=='low'&&settings.reflections&&settings.planar!==false&&(!settings.debug||settings.debug===19)
  this.rear=allowed&&!!f.cam.userData.driverView&&settings.rear!==false
  if(this.rear)return reverseView(this,f,f.cam.userData.driverView)
  const waterVisible=allowed&&seesBelow(f)
  const far=f.quality==='high'?156:105
  let dist=Infinity,height=null,strength=0
  if(waterVisible){
   const sources=city.waters||(city.ring?.water?[city.ring.water]:[])
   for(const sheet of sources){
    if(!sheet?.visible)continue
    sheet.updateWorldMatrix(true,false)
    const g=sheet.geometry
    if(!g.boundingBox)g.computeBoundingBox()
    clip.copy(g.boundingBox).applyMatrix4(sheet.matrixWorld)
    const y=clip.max.y
    clip.min.y-=.076;clip.max.y+=.076
    if(y+.15>f.eye.y||!f.frustum.intersectsBox(clip))continue
    const d=clip.distanceToPoint(f.eye)
    if(d>=dist)continue
    const [radius,fade]=waterSpan(far,f.eye.y-y,f.proj.elements[5])
    if(d>=radius)continue
    const coverage=clamp((radius-d)/fade,0,1)
    strength=coverage*coverage*(3-2*coverage)
    dist=d;height=y
   }
  }
  // The original dynamic water sheets cover the near shore. The wider
  // estuary shares their sea datum and sees the real metropolitan geometry.
  const amount=clamp(Math.max((f.eye.y-39)/29,(Math.abs(f.eye.x-91)-741)/101,(-f.eye.z-948)/134),0,1)
  const longView=waterVisible&&f.eye.y>.05&&city?.district?.metro&&amount>.001
  if(longView&&strength<.998){
    clip.min.set(-4590,-1.1,-918);clip.max.set(5470,-.524,1610)
    const weight=amount*amount*(3-2*amount)
    if(f.frustum.intersectsBox(clip)&&strength<weight){
      const k=strength/weight
      height=-.86+((height??-.86)+.86)*k*k*(3-2*k)
      strength=weight
    }
  }
  this.enabled=strength>.001
  this.opt.set([height??0,strength,1/this.w,1/this.h])
  this.device.queue.writeBuffer(this.params,0,this.opt)
  if(!this.enabled)return
  // Invert handedness once in the reflected view. Raster orientation is
  // compensated by the reflection pipeline, preserving the authored normals.
  tmp.makeScale(1,-1,1).setPosition(0,2*height,0)
  this.view.multiplyMatrices(f.view,tmp)
  this.vp.multiplyMatrices(f.proj,this.view)
  this.planes=framePlanes(this.vp)
  const u=this.values
  u.set(f.data)
  this.vp.toArray(u,0)
  inv.copy(this.vp).invert().toArray(u,16)
  this.vp.toArray(u,32)
  this.view.toArray(u,48)
  eye.copy(f.eye).applyMatrix4(tmp).toArray(u,144)
  u[147]=height
  u.set([this.w,this.h,1/this.w,1/this.h],168)
  this.device.queue.writeBuffer(this.uniform,0,u)
 }
}
