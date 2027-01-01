import * as T from 'three'
import {Batch,K,tau,clamp} from '../surface.js'
import {garment,commuter} from './rider.js'

export const trikeFit=Object.freeze({
 cargo:true,front:1.024,radius:.312,tire:.127,
 pivot:[0,1.049,.816],grip:[.334,1.086,.599],
 pelvis:[0,.888,.111],shoulder:[.177,1.354,.233],ankle:[.174,.296,.397]
})
export const ebikeFit=Object.freeze({
 cargo:false,front:.618,radius:.322,tire:.071,
 pivot:[0,1.041,.391],grip:[.299,1.084,.263],
 pelvis:[0,.941,-.173],shoulder:[.174,1.393,-.033],ankle:[.147,.382,-.03],
 crank:[0,.294,.018],arm:.133
})
export function steeringRig(fit){
 const hub=[0,fit.radius,fit.front]
 const bar=fit.pivot
 const axis=new T.Vector3(...bar).sub(new T.Vector3(...hub)).normalize()
 return {hub,bar,axis}
}
const axes=[-1,1]
const length={sleeve:.332,lower:.307,thigh:.424,shin:.412}
const up=new T.Vector3(),along=new T.Vector3(),across=new T.Vector3()
const from=new T.Vector3(),goal=new T.Vector3(),joint=new T.Vector3(),pole=new T.Vector3()
const line=new T.Vector3(),span=new T.Vector3()
const m=new T.Matrix4()
// Two rigid links and a pole plane. Elbows point down and out, knees
// always stay forward. Do not interpolate a baked hand through a handle.
function bend(base,end,pole,L,R){
 line.subVectors(end,base)
 const d=Math.max(.0001,line.length())
 line.multiplyScalar(1/d)
 span.copy(pole).addScaledVector(line,-pole.dot(line))
 if(span.lengthSq()<1e-9)span.set(0,0,1).cross(line)
 const t=clamp((L*L-R*R+d*d)/(2*d),0,L)
 joint.copy(base).addScaledVector(line,t)
 joint.addScaledVector(span.normalize(),Math.sqrt(Math.max(0,L*L-t*t)))
}
function link(a,c,l){
 up.subVectors(a,c)
 const d=up.length();up.multiplyScalar(1/Math.max(.0001,d))
 along.set(1,0,0).addScaledVector(up,-up.x).normalize()
 across.crossVectors(along,up)
 return m.makeBasis(along,up.multiplyScalar(d/l),across).setPosition(a)
}
function solve(fit,handle,phase,write,animatedOnly=false){
 const atPedal=!fit.cargo
 for(let i=0;i<2;i++){
  const s=axes[i]
  from.fromArray(fit.shoulder);from.x*=s
  goal.set(s*(fit.grip[0]-.012),fit.grip[1]+.007,fit.grip[2]-.054)
  if(handle)goal.sub(handle.position).applyQuaternion(handle.quaternion).add(handle.position)
  pole.set(.351*s,-1,-.121)
  bend(from,goal,pole,length.sleeve,length.lower)
  write('sleeve',i,link(from,joint,length.sleeve))
  write('lower',i,link(joint,goal,length.lower))
  // Cargo legs are already in the static chassis. The build above needs
  // those matrices, but no moving lower-limb slots exist in this rig.
  if(!atPedal&&animatedOnly)continue
  from.set(.097*s,fit.pelvis[1],fit.pelvis[2])
  goal.fromArray(fit.ankle);goal.x*=s
  if(atPedal){
   goal.y+=s*fit.arm*Math.cos(phase)
   goal.z+=s*fit.arm*Math.sin(phase)
  }
  pole.set(.059*s,-.024,1)
  bend(from,goal,pole,length.thigh,length.shin)
  write('thigh',i,link(from,joint,length.thigh))
  write('shin',i,link(joint,goal,length.shin))
  write('shoe',i,m.makeTranslation(goal.x,goal.y,goal.z))
 }
 if(atPedal){
  write('crank',0,m.makeRotationX(phase).setPosition(...fit.crank))
 }
}
function pedals(b,fit){
 for(const s of axes){
  b.rod([s*.057,0,0],[s*.102,0,0],.018,K.graphite,9)
  b.rod([s*.093,0,0],[s*.095,s*fit.arm,0],.016,K.metal,b.high?13:7,.012)
  b.rod([s*.095,s*fit.arm,0],[s*.172,s*fit.arm,0],.009,K.chrome,8)
  if(b.high)b.rod([s*.099,0,0],[s*.111,0,0],.012,K.black,8)
 }
 b.rod([-.079,0,0],[.079,0,0],.029,K.black,12)
 if(!b.far){
  b.rod([-.063,0,0],[-.061,0,0],.088,K.slate,b.high?38:16)
  b.ring(-.064,0,0,.082,.006,K.chrome,undefined,b.high?37:18,5)
  for(let i=0;i<5;i++){
   const a=i*tau/5
   b.rod([-.068,0,0],[-.071,.074*Math.cos(a),.074*Math.sin(a)],.008,K.graphite,7)
  }
 }
}

export function mountCommuter(b,g,bar,fit,variant){
 commuter(b,g,bar,fit,variant)
 const moving={},baked={}
 const fields=['sleeve','lower','thigh','shin','shoe']
 if(!fit.cargo)fields.push('crank')
 for(const name of fields){
  const part=new Batch(b.far,false,b.detail)
  if(name==='crank')pedals(part,fit)
  else garment(part,name,fit,variant,length[name])
  const geometry=part.geometry()
  if(b.far||fit.cargo&&['thigh','shin','shoe'].includes(name))baked[name]=geometry
  else moving[name]=geometry
 }
 const p=new T.Vector3(),r=new T.Quaternion(),scl=new T.Vector3()
 solve(fit,null,.713,(name,i,matrix)=>{
  if(!baked[name])return
  matrix.decompose(p,r,scl)
  b.geo(baked[name],p.x,p.y,p.z,null,r,scl.toArray())
 })
 for(const geometry of Object.values(baked))geometry.dispose()
 return {fit,moving,axis:steeringRig(fit)}
}

// Only the links move; rider, helmet, hands, bike and luggage remain in the
// same two static paint/glass batches. Pairs reuse instance matrices in LOD1.
export function attachCommuter(chassis,carrier,high,medium,material){
 const {fit,moving}=high,rig={}
 const entries=[]
 for(const [name,geometry] of Object.entries(moving)){
  const count=name==='crank'?1:2
  const attach=(root,geo,stream)=>{
   const pair=new T.InstancedMesh(geo,material,count)
   if(stream)pair.instanceMatrix=stream
   else pair.instanceMatrix.setUsage(T.DynamicDrawUsage)
   pair.name='BX articulated '+name
   pair.castShadow=pair.receiveShadow=true
   pair.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1.267)
   root.add(pair);entries.push(pair)
   return pair
  }
  const pair=attach(chassis,geometry)
  attach(carrier,medium.moving[name],pair.instanceMatrix)
  rig[name]=pair
 }
 let phase=.713,cadence=0
 const matrices=Object.values(rig)
 function write(name,index,matrix){rig[name]?.setMatrixAt(index,matrix)}
 function publish(handle){
   solve(fit,handle,phase,write,true)
   for(const mesh of matrices)mesh.instanceMatrix.needsUpdate=true
 }
 return {
  publish,
  update(dt,handle,speed,brake,present=true){
   if(!fit.cargo){
    const rate=!brake&&speed>.124?Math.min(8.671,1.567*speed):0
    cadence+=(rate-cadence)*(1-Math.exp(-dt*(brake?18:8)))
    phase=(phase+dt*cadence)%tau
   }
   if(present)publish(handle)
  },
  dispose(){for(const mesh of entries)mesh.dispose()}
 }
}
