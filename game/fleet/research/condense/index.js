import * as T from 'three'
import {createVehicle} from '../../index.js'
import {reveal} from '../../../pipeline/detail.js'
import {portion63} from '../../../pipeline/vehicle-lod.js'
import {groundShadow} from '../../shadow.js'
import {castHull} from '../../caster.js'
import {roadMaterial} from './surface.js'
import {standard,distant,plainSedan,choosePaint,condensedKinds,condensedSizes} from './models.js'
export {condensedKinds,condensedSizes}

const defaultEye={x:0,y:0,z:0}
const clear=Object.freeze([])
const word='BX / district traffic'
const dim=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide})
dim.name='BX / traffic cast'
const vacant=new T.MeshBasicMaterial({visible:false})
const pow=x=>x*x

// Segments grow only when a type exceeds its previous peak, and are
// retained across crossings. Geometry and material identity are shared.
function lane(root,geo,mat,tile,shadow=false,plain=false){
 const parts=[]
 let index=0,active=null,total=0
 function extend(){
  const part=new T.InstancedMesh(geo,mat,tile)
  part.name=(shadow?'影 / ':plain?'贴地 / ':'')+geo.name
  part.userData.gi=false;part.frustumCulled=false;part.visible=false;part.count=0
  part.instanceMatrix.setUsage(T.DynamicDrawUsage)
  if(!plain&&!shadow)part.userData.afWeights=new Float32Array(tile)
  if(!plain&&!shadow)part.instanceColor=new T.InstancedBufferAttribute(new Float32Array(tile*3),3).setUsage(T.DynamicDrawUsage)
  if(shadow){part.castShadow=true;part.userData.shadowOnly=true}
  else if(plain){part.renderOrder=-4;part.userData.skipTide=true}
  else part.receiveShadow=true
  parts.push(part);root.add(part)
  return part
 }
 function start(){
  index=0;total=0
  for(const p of parts)p.count=0
  active=parts[0]
 }
 function append(m,c,flags,share=0){
  if(!active||active.count>=tile)active=parts[active?++index:0]??extend()
  const i=active.count++
  // Preserve all sixteen entries including affine zeros. Keep the full
  // precision transform for the separate contact pass until its own upload.
  const e=m.elements,a=active.instanceMatrix.array,o=i*16
  a[o]=e[0];a[o+1]=e[1];a[o+2]=e[2];a[o+3]=e[3]
  a[o+4]=e[4];a[o+5]=e[5];a[o+6]=e[6];a[o+7]=e[7]
  a[o+8]=e[8];a[o+9]=e[9];a[o+10]=e[10];a[o+11]=e[11]
  a[o+12]=e[12];a[o+13]=e[13];a[o+14]=e[14];a[o+15]=e[15]
  if(active.instanceColor){
    // The weight for stochastic handoff has its own float in the GPU record.
    active.userData.afWeights[i]=share
    const rgb=active.instanceColor.array,t=i*3
    rgb[t]=(flags+c.r*.9375)/16;rgb[t+1]=c.g;rgb[t+2]=c.b
  }
  total++
 }
 function upload(){
  for(const p of parts){
   p.visible=p.count>0
   if(p.visible){
    p.instanceMatrix.needsUpdate=true
    if(p.instanceColor)p.instanceColor.needsUpdate=true
   }
  }
 }
 function dispose(){
  for(const p of parts){p.removeFromParent();p.dispose()}
 }
 return {parts,geo,start,append,upload,dispose,get count(){return total}}
}

function makeSlot(pool,asset){
 const v=createVehicle({kind:pool.kind==='sedan'?'taxi':pool.kind,seed:1})
 const cabins=[]
 for(const entry of v.lod.levels){
  const body=entry.object.getObjectByName('BX base')
  if(!body)throw Error('Vehicle source missing body')
  const original=body.geometry
  const occupant=original.groups[1]?.count??0
  if(pool.kind==='sedan'){
   let cut=asset.cuts.get(original)
   if(!cut){
    cut=plainSedan(original);asset.cuts.set(original,cut)
    if(occupant){
     const bodyCount=cut.index.count-occupant
     cut.addGroup(0,bodyCount,0);cut.addGroup(bodyCount,occupant,1)
    }
   }
   body.geometry=cut
  }
  if(occupant)cabins.push(body)
 }
 const skin=v.lod.levels[0].object.getObjectByName('BX base').material
 const slot={v,paint:skin.bxVehicle.body.value,key:null,stamp:0,cabins,skin,empty:[skin,vacant],parked:false}
 pool.slots.push(slot)
 return slot
}
function flags(p,night,blink){
 let k=(p.lights??(night&&p.parked!==true))?1:0
 if(p.brake)k|=2
 if(blink){
  let signal=p.signal
  if(signal==null){
   const steer=p.steer??0
   signal=steer>.114?'left':steer<-.114?'right':null
  }
  if(signal==='both'||signal==='left')k|=4
  if(signal==='both'||signal==='right')k|=8
 }
 return k
}

export function createCondensedFleet({
 capacity=160,maxNear=6,near=35,middle=84,far=260,segment=32
}={}){
 if(!(capacity>0&&near>=0&&middle>=near&&far>=middle))throw RangeError('Invalid traffic ranges')
 const cap=Math.max(1,Math.trunc(capacity))
 const count=Math.min(cap,Math.max(0,Math.trunc(maxNear)))
 const tile=Math.min(cap,Math.max(8,Math.trunc(segment)))
 const root=new T.Group()
 root.name=word;root.userData.gi=false
 const paint=roadMaterial(),asset={cuts:new Map()}
 const footprint=groundShadow('traffic',{w:1,l:2.4},[{x:.428,r:.17,w:.13,z:.721},{x:.428,r:.17,w:.13,z:-.721}])
 const contact=lane(root,footprint.obj.geometry,footprint.obj.material,tile,false,true)
 const lanes=[contact],registry=Object.create(null)
 for(const kind of condensedKinds){
  const {g,axles}=standard(kind),f=distant(kind,axles)
  // Keep a slightly inscribed shadow hull. Including badges, windows
  // and wheel lettering needlessly repeats the long-range lighting pass.
  const hull=castHull(g,condensedSizes[kind],14,8)
  hull.name='交通投影 / '+kind
  const mid=lane(root,g,paint.m,tile),long=lane(root,f,paint.m,tile),shade=lane(root,hull,dim,tile,true)
  lanes.push(mid,long,shade)
  registry[kind]={kind,mid,long,shade,size:condensedSizes[kind],slots:[]}
 }
 let alive=true
 const rows=Array.from({length:cap},()=>({key:null,p:null,tier:3,near:false,c:new T.Color(),rgb:null}))
 const chosen=Array(2*count),previous=[],active=[],present=[]
 const nearStart=near+1.56,nearEnd=Math.min(nearStart+Math.max(5,near*.19),middle)
 const midStart=middle+2.74,midEnd=Math.min(midStart+Math.max(12,middle*.21),far)
 const farEnd=far+Math.max(20,far*.103)
 let scaleSq=1,cut=true,lastX=0,lastY=0,lastZ=0
 const position=new T.Vector3(),rotation=new T.Euler(),quaternion=new T.Quaternion()
 const unit=new T.Vector3(1,1,1),scale=new T.Matrix4(),matrix=new T.Matrix4(),belt=new T.Matrix4()
 const visual={clock:0,speed:0,steer:0,lights:false,brake:false,signal:null}
 const meters={submitted:0,near:0,middle:0,far:0,hidden:0,overflow:0}
 let stamp=0,time=0,n=0,eligible=0,clockStep=0,night=false,blink=false,eye=defaultEye
 function prewarm(kinds=condensedKinds){
  if(!alive||!count)return 0
  const seen=Object.create(null)
  let built=0
  for(const key of typeof kinds==='string'?[kinds]:kinds){
   const k=typeof key==='object'?key.kind:key
   const pool=registry[k]
   if(!pool)continue
   const required=seen[k]=(seen[k]??0)+1
   if(pool.slots.length<Math.min(count,required)){makeSlot(pool,asset);built++}
  }
  return built
 }
 function begin(dt=0,state={}){
  if(!alive)return
  stamp++;clockStep=dt;time=state.clock??time+dt
  night=!!state.night;blink=time%1<.5;eye=state.eye??state.player??defaultEye
  scaleSq=1/pow(state.optical||1)
  cut=stamp===1||pow(eye.x-lastX)+pow((eye.y??0)-lastY)+pow(eye.z-lastZ)>pow(32)
  lastX=eye.x;lastY=eye.y??0;lastZ=eye.z
  n=0;eligible=0;present.length=0
  for(const k in meters)meters[k]=0
  for(const q of lanes)q.start()
 }
 function submit(p){
  if(!alive||!p)return
  meters.submitted++
  if(n===cap){meters.overflow++;return}
  const row=rows[n++]
  const x=p.x-eye.x,z=p.z-eye.z,y=(p.y??0)-(eye.y??0)
  const distance=x*x+z*z+y*y,d=distance*scaleSq
  // A hidden row still occupies its original input index. Invalidate the
  // hysteresis state, but avoid all colour, binding and signal work.
  if(!Number.isFinite(d)||p.visible===false||d>=pow(farEnd)){
   row.tier=3;meters.hidden++;return
  }
  const key=p.id??p,pool=registry[p.kind??'hatch']
  if(!pool){row.tier=3;meters.hidden++;return}
  const same=row.key===key&&row.pool===pool
  row.near=false;row.slot=null;row.p=p;row.key=key;row.pool=pool
  row.d=distance;row.metric=d
  present.push(row)
  const rgb=p.color??choosePaint(pool.kind,p.seed)
  if(rgb!==row.rgb||rgb?.isColor){row.c.set(rgb);row.rgb=rgb}
  row.flags=flags(p,night,blink)
  row.tier=d<=pow(middle+(same&&row.tier===1?2.74:0))?1:2
  if(!count||d>=pow(nearEnd))return
  let taken=null
  for(const slot of previous)if(slot.key===key&&slot.pool===pool){taken=slot;break}
  row.slot=taken
  const score=row.score=d*(taken?.895:1)
  if(eligible===count&&score>=chosen[count-1].score)return
  let j=Math.min(eligible,count-1)
  while(j>0&&chosen[j-1].score>score){chosen[j]=chosen[j-1];j--}
  chosen[j]=row
  if(eligible<count)eligible++
 }
 function end(){
  if(!alive)return
  // Reserve continuing bindings before allocating slots to newcomers.
  for(let i=0;i<eligible;i++){
   const r=chosen[i]
   r.near=true
   if(r.slot)r.slot.stamp=stamp
  }
  // At a crowded junction an incoming vehicle can displace a slot
  // before its distance band ends. Let the departing slot finish its fade.
  let retained=eligible
  if(!cut&&eligible===count&&count)for(let i=0;i<present.length&&retained<count*2;i++){
    const r=present[i],old=r.slot
    if(!r.near&&old&&old.stamp!==stamp&&old.blend>0){
      r.near=true;old.stamp=stamp;chosen[retained++]=r
    }
  }
  active.length=0
  const ramp=Math.max(1/120,Math.min(.08,clockStep))/.181
  for(let i=0;i<retained;i++){
   const row=chosen[i],p=row.p,pool=row.pool
   let slot=row.slot
   const acquired=!slot
   if(acquired){
    for(const item of pool.slots)if(item.stamp!==stamp){slot=item;break}
    slot??=makeSlot(pool,asset)
    slot.key=row.key;slot.pool=pool;slot.stamp=stamp
   }
   const v=slot.v
   const d=Math.sqrt(row.metric)
   // A normal entry begins at the outermost end of the physical ramp.
   // During a camera cut there is no visible frame to interpolate from.
   const held=i<eligible
   slot.blend=held?(cut||acquired&&d>nearStart?1:Math.min(1,(acquired?0:slot.blend)+ramp)):Math.max(0,slot.blend-ramp)
   row.share=portion63(reveal(slot.blend)*(1-reveal((d-nearStart)/Math.max(.01,nearEnd-nearStart))))
   if(row.share<=0){slot.key=null;v.root.removeFromParent();row.near=false;continue}
   v.lod.userData.bxShare=row.share
   active.push(slot)
   if(slot.parked!==(p.parked===true)){
    slot.parked=p.parked===true
    for(const body of slot.cabins)body.material=slot.parked?slot.empty:slot.skin
   }
   if(acquired)v.root.visible=true
   if(!v.root.parent)root.add(v.root)
   v.root.position.set(p.x,p.y??0,p.z)
   v.root.rotation.set(p.pitch??0,p.yaw??0,p.roll??0,'YXZ')
   slot.paint.copy(row.c)
   visual.clock=time;visual.speed=p.speed??0;visual.steer=p.steer??0
   visual.brake=!!p.brake;visual.lights=!!(row.flags&1);visual.signal=p.signal??null
   if(acquired){v.update(0,visual);v.update(.097,visual)}
   v.update(clockStep,visual)
  }
  for(const slot of previous)if(slot.stamp!==stamp){
   slot.key=null;slot.v.root.removeFromParent()
  }
  previous.length=0
  for(const slot of active)previous.push(slot)
  meters.near=active.length
  for(let i=0;i<present.length;i++){
   const row=present[i]
   if(row.near&&row.share===1)continue
   const pool=row.pool,p=row.p
   quaternion.setFromEuler(rotation.set(p.pitch??0,p.yaw??0,p.roll??0,'YXZ'))
   matrix.compose(position.set(p.x,p.y??0,p.z),quaternion,unit)
   if(row.near){
     pool.mid.append(matrix,row.c,row.flags,-row.share)
     continue // Near slot still owns both the contact and the shadow hull.
   }
   if(row.metric<=pow(midStart))pool.mid.append(matrix,row.c,row.flags)
   else if(row.metric<pow(midEnd)){
     const k=portion63(1-reveal((Math.sqrt(row.metric)-midStart)/(midEnd-midStart)))
     if(k>0)pool.mid.append(matrix,row.c,row.flags,k)
     if(k<1)pool.long.append(matrix,row.c,row.flags,-k)
   }else if(row.metric>pow(far)){
     const k=portion63(1-reveal((Math.sqrt(row.metric)-far)/(farEnd-far)))
     if(k>0)pool.long.append(matrix,row.c,row.flags,k)
   }else pool.long.append(matrix,row.c,row.flags)
   if(row.tier===1)meters.middle++
   else meters.far++
   if(row.d<165*165){
    pool.shade.append(matrix)
    scale.makeScale(pool.size.w*1.461,1,pool.size.l*1.318)
    scale.elements[13]=.024
    contact.append(belt.multiplyMatrices(matrix,scale))
   }
  }
  for(const q of lanes)q.upload()
  return meters
 }
 function update(dt,state={}){
  if(!alive)return
  begin(dt,state)
  for(const p of state.cars??clear)submit(p)
  return end()
 }
 function nearRoot(car){
  if(!alive||!car)return null
  const key=car.id??car
  for(const slot of active)if(slot.key===key)return slot.v.root
  return null
 }
 function stats(){
  let slots=0,triangles=0,shadows=0,batches=0,segments=0
  for(const k of condensedKinds){
   const {mid,long,shade,slots:list}=registry[k]
   slots+=list.length
   shadows+=shade.count*shade.geo.index.count/3
   for(const q of [mid,long]){
    triangles+=q.count*q.geo.index.count/3
    if(q.count)batches++
   }
  }
  for(const lane of lanes)segments+=lane.parts.length
  return {...meters,slots,segments,batches,triangles,shadows}
 }
 function dispose(){
  if(!alive)return
  alive=false
  root.removeFromParent()
  for(const lane of lanes)lane.dispose()
  for(const kind of condensedKinds){
   const pool=registry[kind]
   for(const slot of pool.slots)slot.v.dispose()
   pool.mid.geo.dispose();pool.long.geo.dispose();pool.shade.geo.dispose()
  }
  for(const g of asset.cuts.values())g.dispose()
  footprint.release();paint.release();root.clear()
  for(const p of rows){p.key=p.p=p.slot=p.pool=p.rgb=null}
  previous.length=0;active.length=0;chosen.length=0;present.length=0;asset.cuts.clear()
 }
 // A near slot is detached while free. Let the GPU cache see the source
 // meshes without changing its visibility, assignment or suspension state.
 function visitMoulds(visit){
   for(const kind of condensedKinds){
     const first=registry[kind].slots[0]
     if(first)first.v.root.traverse(visit)
   }
 }
 return {root,update,begin,submit,end,prewarm,visitMoulds,stats,nearRoot,dispose}
}
