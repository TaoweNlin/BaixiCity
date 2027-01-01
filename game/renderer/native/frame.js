import * as T from 'three'
import {extractFrustumPlanes as framePlanes} from '@arcforge2/render-graph'
export {framePlanes}
import {applyGrade,sun,grades} from '../../pipeline/sky-state.js'
import {DistrictLight} from '../../pipeline/district-light.js'
import {exposure} from '../../pipeline/finish.js'
import {frameFloats} from './abi.js'
import {upload} from './device.js'
const V=(...q)=>new T.Vector3(...q),M=()=>new T.Matrix4()
const reverseZ=M().set(1,0,0,0,0,1,0,0,0,0,-.5,.5,0,0,0,1)
const coord=(i,b)=>{let k=0,s=1/b;for(;i>0;i=Math.floor(i/b)){k+=(i%b)*s;s/=b}return k}
const hom=(v)=>new T.Color(...v)
const ambient={
 day:[[.42,.65,1.06],[.277,.23,.203]],
 gold:[[.4,.465,.86],[.387,.208,.151]],
 night:[[.122,.312,.413],[.068,.098,.154]]
}
const offset=V(),mid=V(),eye=V(),target=V(),oldDir=V()
export function makeShadow(camera,direction,focus,size,resolution){
 const desired=target.copy(focus)
 const radius=size*.5
 eye.copy(desired).addScaledVector(direction,249)
 const view=M().lookAt(eye,desired,new T.Vector3(0,1,0)).setPosition(eye).invert()
 // The shadow texel grid is anchored in world space, not the player's stride.
 const q=resolution/size
 view.elements[12]=Math.round(view.elements[12]*q)/q
 view.elements[13]=Math.round(view.elements[13]*q)/q
 const proj=M().makeOrthographic(-radius,radius,radius,-radius,1,521,T.WebGPUCoordinateSystem)
 return proj.multiply(view)
}
export class Frame{
 constructor(device,scene,cam,tune,quality){
  this.d=device;this.scene=scene;this.cam=cam;this.settings=tune;this.quality=quality
  this.vp=M();this.invVP=M();this.prevVP=M();this.view=M();this.proj=M();this.invProj=M()
  this.eye=V();this.axis=V();this.sun=V();this.key=new T.Color();this.sky=new T.Color();this.bounce=new T.Color()
  this.uniform=upload(device,'Frame · 全局视图',frameFloats*4)
  this.data=new Float32Array(frameFloats)
  this.regions=new DistrictLight(tune)
  this.districtUniform=upload(device,'Volumes · 区域光照与调色',this.regions.data.byteLength)
  this.frameIndex=0;this.time=0;this.night=0;this.evening=0;this.history=false;this.jitter=new T.Vector2();this.previous=this.jitter.clone()
  this.frustum=new T.Frustum()
  this.switchTime('day')
 }
 switchTime(mode){
  this.grade=applyGrade(mode,{scene:this.scene})
  this.sun.copy(sun.value)
  const g=grades[this.grade]
  this.key.set(g.key[0]).multiplyScalar(g.key[1])
  this.sky.copy(hom(ambient[this.grade][0]));this.bounce.copy(hom(ambient[this.grade][1]))
  this.night=+(this.grade==='night');this.evening=+(this.grade==='gold')
  exposure.damp.value=this.night?.64:this.evening?.194:.114
  this.fog=new T.Color(g.fog);this.density=g.density
  this.history=false
 }
 reset(){this.history=false}
 prepare(w,h,clock,shadowSize,actor=null){
  const {cam,data:u,settings:t}=this
  this.width=w;this.height=h;this.dt=Math.min(.117,Math.max(0,clock-this.time));this.time=clock
  cam.updateMatrixWorld(true)
  oldDir.copy(this.axis);cam.getWorldDirection(this.axis)
  const teleported=cam.far!==this.lastFar||cam.position.distanceToSquared(this.eye)>Math.max(4.2,(actor?.status==='air'?108:45)*this.dt)**2||this.axis.dot(oldDir)<.841||Math.abs(cam.fov-(this.lastFov??cam.fov))>1.9
  if(teleported)this.history=false
  this.lastFov=cam.fov;this.lastFar=cam.far
  this.prevVP.copy(this.vp);this.previous.copy(this.jitter)
  this.eye.setFromMatrixPosition(cam.matrixWorld)
  this.proj.multiplyMatrices(reverseZ,cam.projectionMatrix)
  const index=this.frameIndex%16+1
  if(t.taa&&t.debug===0)this.jitter.set((coord(index,2)-.5)/w,(coord(index,3)-.5)/h)
  else this.jitter.set(0,0)
  this.proj.elements[8]-=2*this.jitter.x;this.proj.elements[9]+=2*this.jitter.y
  this.view.copy(cam.matrixWorldInverse)
  this.vp.multiplyMatrices(this.proj,this.view)
  this.invVP.copy(this.vp).invert();this.invProj.copy(this.proj).invert()
  this.frustum.setFromProjectionMatrix(this.vp,T.WebGPUCoordinateSystem)
  if(!this.history){this.prevVP.copy(this.vp);this.previous.copy(this.jitter)}
  offset.copy(this.axis);offset.y*=.22
  const widths=t.shadowWidths||[24,84,292]
  // Retain the fixed uniform layout. In mobile mode there is only one
  // real light matrix, one culling volume and one allocated map layer.
  this.cascades=widths.slice(0,this.shadowCount??3).map((width,k)=>makeShadow(cam,this.sun,mid.copy(this.eye).addScaledVector(offset,width*(k===0?.223:.268)),width,shadowSize))
  this.planes=[this.vp,...this.cascades].map(framePlanes)
  while(this.cascades.length<3){this.cascades.push(this.cascades[0]);this.planes.push(this.planes[1])}
  let off=0
  for(const m of [this.vp,this.invVP,this.prevVP,this.view,this.proj,this.invProj,...this.cascades]){m.toArray(u,off);off+=16}
  for(const v of [this.eye,this.sun,this.key,this.sky,this.bounce,this.fog]){v.toArray(u,off);off+=4}
  u[off-1]=this.density*(cam.userData.scope?.608:1)
  u[147]=t.volume?t.airDensity??1:0
  u[151]=t.bloomStrength??.24
  u[155]=t.adapt==null?1:+t.adapt
  u[159]=t.color??1
  u[163]=t.sharpen??.21
  u.set([w,h,1/w,1/h,clock,this.night,this.evening,this.frameIndex,this.jitter.x,this.jitter.y,this.previous.x,this.previous.y,
   cam.near,cam.far,this.dt,+this.history,t.wet??exposure.damp.value,+t.shadows,+t.ao,+t.gi,
   t.exposure??1,+t.reflections,+t.bloom,t.debug??0],off)
  this.pressure(actor)
  if(cam.userData.bxPosts)u.set(cam.userData.bxPosts,216)
  else u.fill(0,216,224)
  const wthr=this.weather
  if(wthr){
    const shade=wthr.cloud,drizzle=wthr.rain,wet=wthr.wet,field=wthr.sheet
    u[224]=drizzle;u[225]=wet;u[226]=shade;u[227]=wthr.umbrella
    u[228]=field.left||0;u[229]=field.top||0
    u[230]=actor?.pilot?1.713:actor?.cabin?2.27:0
    u[231]=+wthr.covered
    if(wet>0)u[184]+=(1.-u[184])*(wet*.93)
    if(shade>.001){
      const clouded=this.night?[.033,.066,.134]:this.evening?[.346,.322,.427]:[.436,.555,.693]
      for(let i=0;i<3;i++){
        u[152+i]*=1.-shade*(this.night?.48:.815)
        u[156+i]*=1.-shade*(this.night?.133:.163)
        u[160+i]*=1.-shade*.194
        u[164+i]+=(clouded[i]-u[164+i])*shade
      }
      u[167]*=1.+shade*1.445
    }
  }else u.fill(0,224)
  const lens=cam.userData.lens
  if(lens)u.set(lens,232);else u.fill(0,232)
  u.set([cam.userData.blur||0,cam.userData.run||0,cam.userData.boost||0,+!!cam.userData.distortion],236)
  u.set([cam.userData.pressure||0,cam.userData.burst||0,cam.userData.airX||0,cam.userData.airY||0],240)
  if(cam.userData.sight)cam.userData.sight.toArray(u,244)
  else u.fill(0,244)
  u[248]=+(t.forms!==false);u[249]=+(t.transfer!==false)
  u[250]=+(t.virtualGround!==false);u[251]=+(t.worldGI!==false)
  u.set([+(t.parallax!==false),+(t.layers!==false),+(t.localShadows!==false&&!!t.shadows),0],252)
  this.regions.prepare(this.eye,this.grade,this.dt,wthr?.cloud??0)
  this.d.queue.writeBuffer(this.districtUniform,0,this.regions.data,0,this.regions.used)
  this.d.queue.writeBuffer(this.uniform,0,u)
 }
 pressure(a){
   const u=this.data
   if(!a||!Number.isFinite(a.x)||!Number.isFinite(a.z)){u.fill(0,192);return}
   const driving=a.status==='drive',ride=a.status==='ride'
   const head=driving?1.383:ride?.489:.064
   const width=driving?1.215:ride?.708:.52
   const sx=Math.sin(a.yaw||0)*head,sz=Math.cos(a.yaw||0)*head
   const x=a.x+sx,z=a.z+sz,y=a.y||0
   const discontinuity=!this.history||u[195]!==Math.fround(width)||(x-u[192])**2+(z-u[194])**2>7.2
   u.copyWithin(204,192,204)
   u[192]=x;u[193]=y;u[194]=z;u[195]=width
   const trailing=discontinuity?1:1-Math.exp(-this.dt*(driving?8.16:10.32))
   const fade=discontinuity?1:1-Math.exp(-this.dt*(driving?4.871:6.219))
   u[196]+=(a.x-sx-u[196])*trailing
   u[197]+=(y-u[197])*trailing
   u[198]+=(a.z-sz-u[198])*trailing
   u[199]=width*.946
   for(let i=0;i<3;i++)u[200+i]+=(u[196+i]-u[200+i])*fade
   u[203]=width*.731
   if(discontinuity)u.copyWithin(204,192,204)
 }
 end(){this.frameIndex++;this.history=true}
 dispose(){this.districtUniform.destroy();this.uniform.destroy()}
}
