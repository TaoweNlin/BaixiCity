import * as T from 'three'
import {clamp,damp,lerp} from '@arcforge2/core'
// A driver's presentation is an index-only selection of their live skin.
// Dynamic streams, inverse binds, hand IK and costume details are shared.
// A view switch never writes into a character asset or another actor's rig.
const cache=new WeakMap()
function cockpitSubset(mesh){
 const g=mesh.geometry
 if(cache.has(g))return cache.get(g)
 const {skinIndex:j,skinWeight:w,position:p,fiber}=g.attributes
 if(!j||!w||fiber){cache.set(g,null);return null}
 const use=mesh.skeleton.bones.map(b=>/^(?:Right|Left)(?:UpperArm|LowerArm|Hand|Elbow|Radius|Index|Middle|Ring|Little|Thumb|UpperLeg|LowerLeg|Knee|Foot)/.test(b.name))
 const n=p.count,visible=new Uint8Array(n)
 for(let i=0;i<n;i++){
  let k=0
  for(let a=0;a<4;a++)if(use[j.getComponent(i,a)])k+=w.getComponent(i,a)
  if(k>.26&&p.getY(i)<1.501)visible[i]=1
 }
 const full=g.index?.array,idx=[]
 for(let i=0;i<(full?.length??n);i+=3){
  const a=full?full[i]:i,b=full?full[i+1]:i+1,c=full?full[i+2]:i+2
  if(visible[a]&&visible[b]&&visible[c])idx.push(a,b,c)
 }
 if(!idx.length){cache.set(g,null);return null}
 const subset=new T.BufferGeometry()
 subset.name='驾驶位 · '+g.name
 for(const [k,v] of Object.entries(g.attributes))subset.setAttribute(k,v)
 subset.morphAttributes=g.morphAttributes
 subset.morphTargetsRelative=g.morphTargetsRelative
 subset.setIndex(idx)
 subset.boundingSphere=g.boundingSphere
 subset.boundingBox=g.boundingBox
 cache.set(g,subset)
 const release=()=>{g.removeEventListener('dispose',release);subset.dispose();cache.delete(g)}
 g.addEventListener('dispose',release)
 return subset
}
export function driverHands(root,render){
 const restore=[]
 root.traverseVisible(m=>{
   if(!m.isMesh)return
   restore.push([m,m.geometry,m.visible])
   const driver=m.isSkinnedMesh?cockpitSubset(m):null
   if(driver)m.geometry=driver
   else m.visible=false
 })
 try{return render()}
 finally{for(const [m,g,visible] of restore){m.geometry=g;m.visible=visible}}
}
const up=new T.Vector3(0,1,0),tmp=new T.Vector3(),ahead=new T.Vector3(),left=new T.Vector3()
export function seatCamera(cam){
 const initial=cam.near
 let pitch=0,yaw=0,idle=0,last=null,manual=false,lean=0
 function inputs(dt,d){
   manual=d.manual
   idle=manual?0:idle+dt
   yaw=clamp(yaw-d.dx,-1.283,1.283)
   pitch=clamp(pitch+d.dy,-.476,.48)
 }
 function reset(){
   if(last){cam.near=initial;cam.up.copy(up);cam.updateProjectionMatrix()}
   cam.userData.driverView=null
   last=null;pitch=yaw=idle=lean=0
 }
 function aim(dt,car,state){
   const q=car.model.cockpit
   const bike=state.status==='ride'
   if(last!==q){reset();last=q}
   cam.userData.driverView=q
   if(!manual&&idle>.923&&state.speed>.34){
     yaw=lerp(yaw,0,damp(3.39,dt));pitch=lerp(pitch,0,damp(2.947,dt))
   }
   const goal=clamp(state.turn*(bike?.066:.099),-.167,.167)
   lean=lerp(lean,goal,damp(7.78,dt))
   q.eye.getWorldPosition(cam.position)
   q.target.getWorldPosition(ahead).sub(cam.position).normalize()
   // Keep a stable horizon. Slight roll only follows the motorbike lean.
   cam.up.copy(up)
   if(bike){
    tmp.set(0,1,0).transformDirection(q.eye.parent.matrixWorld)
    cam.up.lerp(tmp,.193).normalize()
   }
   ahead.applyAxisAngle(up,yaw+lean)
   left.crossVectors(cam.up,ahead).normalize()
   ahead.applyAxisAngle(left,pitch)
   cam.lookAt(ahead.add(cam.position))
   cam.near=q.near
   cam.fov=q.fov+clamp((1.02-cam.aspect)*22.6,0,17.8)+clamp(state.speed/27,0,1)*3.42
   cam.updateProjectionMatrix()
 }
 return {aim,inputs,reset}
}
