import * as T from 'three'
import {Shape,sides,pi,sin,cos,mix} from './shape.js'
import {torso,head,neck,foot,tarsus} from './anatomy.js'
import {folded,tail,arm,hand,wrist} from './feathers.js'
import {clamp,smooth,ramp} from './colony.js'

import {plumage} from './plumage.js'
let cache
function createPart(lod,name,make){
 const b=new Shape(lod)
 make(b)
 if(!b.pos.length)return null
 const geometry=b.finish(name)
 const shaded=name==='neck'
 const material=shaded?cache.neck:cache.soft
 return {geometry,material}
}
function parts(lod){
 const items={}
 const part=(name,fn)=>items[name]=createPart(lod,name,fn)
 part('core',b=>{
  torso(b)
  if(lod){
   b.append(tail,0,-9,-66)
   b.hull([[-13,16,25,23],[36,41,39,37],[81,68,25,30]],lod===2?5:8,0x47727e)
   b.append(head,0,80,77)
  }
 })
 if(!lod){
  part('head',head);part('neck',neck);part('tail',tail)
 }
 if(lod<2){part('feet',foot);part('legs',tarsus)}
 part('mantle',folded)
 for(const s of sides){
  part('arm'+s,b=>{
   arm(b,s)
   if(lod===1)b.append(o=>hand(o,s),126*s,3,0)
  })
  if(!lod)part('hand'+s,b=>hand(b,s))
 }
 return items
}
function plumeMat(name,roughness,metalness){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,side:T.DoubleSide})
 mat.name='City / pigeon '+name
 return mat
}
function contact(){
 const n=48,a=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const d=(y*n+x)*4,u=(x+.5)/n*2-1,v=(y+.5)/n*2-1
   const m=Math.exp(-4.26*(u*u+v*v))
   const toes=Math.exp(-33.6*((Math.abs(u)-.209)**2+v*v))
   a[d]=a[d+1]=a[d+2]=255
   a[d+3]=Math.round(247*(.577*m+.303*toes))
 }
 const map=new T.DataTexture(a,n,n,T.RGBAFormat)
 map.needsUpdate=true;map.minFilter=T.LinearFilter;map.magFilter=T.LinearFilter
 const material=new T.MeshBasicMaterial({map,color:0x101727,depthWrite:false,transparent:true,opacity:.857})
 material.name='City / pigeon contact'
 const geometry=new T.PlaneGeometry(.306,.417).rotateX(-pi*.5)
 geometry.name='巷鸽 / 接地'
 return {geometry,material}
}
export function lease(){
 if(!cache){
   cache={soft:plumeMat('contour',.714,.008),neck:plumeMat('gorget',.462,.139),foot:contact(),texture:plumage(),shadow:new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}),refs:0}
   cache.soft.map=cache.neck.map=cache.texture
   cache.levels=[0,1,2].map(parts)
 }
 cache.refs++
 return cache
}
export function release(){
 if(--cache.refs>0)return
 for(const tier of cache.levels)for(const obj of Object.values(tier))obj?.geometry.dispose()
 cache.foot.geometry.dispose();cache.foot.material.map.dispose();cache.foot.material.dispose()
 cache.soft.dispose();cache.neck.dispose();cache.texture.dispose();cache.shadow.dispose()
 cache=null
}

function makeBatch(root,data,count,contact=false){
 const m=new T.InstancedMesh(data.geometry,data.material,count)
 m.name=data.geometry.name
 m.frustumCulled=false;m.userData.gi=false
 m.receiveShadow=!contact
 m.count=0;m.visible=false
 m.instanceMatrix.setUsage(T.DynamicDrawUsage)
 if(!contact)m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 else {m.renderOrder=-4;m.userData.skipTide=true}
 root.add(m)
 return m
}
const coats=[
 [1,.987,1.04],[.489,.59,.768],[1.047,1.139,1.231],
 [1.27,.911,.819],[.698,.818,.876],[1.71,1.614,1.39],
 [.647,.701,.961],[.779,.801,.909]
]
const base=new T.Matrix4(),coreLocal=new T.Matrix4(),trunk=new T.Matrix4(),part=new T.Matrix4(),elbow=new T.Matrix4()
const scale=new T.Vector3(),v=new T.Vector3(),axis=new T.Vector3(),top=new T.Vector3()
const euler=new T.Euler(),q=new T.Quaternion(),up=new T.Vector3(0,1,0)
const colour=new T.Color(),headColour=new T.Color(),throat=new T.Color(),white=new T.Color(1,1,1)
const hip=new T.Vector3(),ankle=new T.Vector3(),hock=new T.Vector3(),rollAxis=new T.Vector3(),support=new T.Vector3(),toes=new T.Vector3()
function transform(out,parent,x,y,z,yaw=0,pitch=0,roll=0,w=1,h=1,d=1){
 q.setFromEuler(euler.set(pitch,yaw,roll,'YXZ'))
 out.compose(v.set(x,y,z),q,scale.set(w,h,d))
 if(parent)out.premultiply(parent)
}
function write(mesh,m,c=white){
 const n=mesh.count++
 mesh.setMatrixAt(n,m)
 if(mesh.instanceColor)mesh.setColorAt(n,c)
}
function frac(x){return x-Math.floor(x)}
function bone(mesh,a,b,width){
 axis.subVectors(b,a)
 const length=axis.length()
 q.setFromUnitVectors(up,axis.normalize())
 part.compose(a,q,scale.set(width,length,width)).premultiply(base)
 write(mesh,part)
}
function joint(mesh,pose,s,heel){
 hip.set(s*.0217,-.033,.003).applyMatrix4(pose)
 axis.subVectors(hip,heel)
 const d=axis.length()
 axis.normalize()
 // The intertarsal joint points back. The folded hock lifts against the
 // body as the free foot tucks towards the tail. No disconnected shanks.
 const projection=clamp((d*d+.039**2-.046**2)/(2*d),d*.164,d*.672)
 const offset=Math.sqrt(Math.max(0,.039**2-projection**2))
 rollAxis.set(0,axis.z,-axis.y).normalize()
 hock.copy(heel).addScaledVector(axis,projection).addScaledVector(rollAxis,offset)
 bone(mesh,heel,hock,1)
 bone(mesh,hock,hip,1.131)
}
export function rig(root,bank,lod,count){
 const batches={},all=[],near=!lod
 for(const [key,item]of Object.entries(bank.levels[lod])){
   const m=batches[key]=makeBatch(root,item,key==='legs'?count*4:key==='feet'?count*2:count)
   all.push(m)
 }
 if(lod<2){
  const m=batches.contact=makeBatch(root,bank.foot,count,true)
  all.push(m)
 }
 const {core,head,tail,neck,feet,legs,mantle,contact}=batches
 const proxies=[]
 if(near)for(const key of ['core','arm-1','arm1']){
   const g=bank.levels[2][key].geometry
   const caster=new T.InstancedMesh(g,bank.shadow,count)
   caster.name='鸽影 / '+key
   caster.instanceMatrix=batches[key].instanceMatrix
   caster.frustumCulled=false;caster.castShadow=true;caster.visible=false
   caster.userData.gi=false;caster.userData.shadowOnly=true
   root.add(caster)
   proxies.push([batches[key],caster])
 }
 function syncShadows(){
   for(const [source,m]of proxies){
    m.count=source.count
    m.visible=source.visible&&m.count>0
   }
 }
 function put(b,t,eye,night){
  const air=b.air,walk=b.walk,peck=b.hunger,ready=b.alarm,beat=b.beat
  const palette=coats[b.morph],flutter=b.stroke*(sin(beat)+.117*sin(2*beat-.42))
  colour.setRGB(palette[0],palette[1],palette[2])
  const footPhase=b.pace,gaitSin=sin(footPhase*pi*2),gaitY=cos(footPhase*pi*4)
  const breath=.00157*sin(t*3.869+b.phase)
  const y=.1116+breath-.015*peck-.0236*b.crouch+walk*.00364*gaitY-.0081*air*flutter
  const pitch=b.pitch+.041*walk+.334*peck+.039*air*flutter
  const roll=b.bank+.041*gaitSin*walk
  transform(base,null,b.x,b.y,b.z,b.yaw,0,0,b.size,b.size,b.size)
  transform(coreLocal,null,walk*gaitSin*.004,y,-.002,0,pitch,roll)
  trunk.multiplyMatrices(base,coreLocal)
  write(core,trunk,colour)
  if(head){
   // During most of a step the head stays nearly fixed in world space.
   // Local Z cancels the translation of the supporting foot. Make up the
   // distance with one fast thrust before the other leg accepts the load.
   const step=frac(footPhase*2+.063)
   const hold=(.344-step+smooth((step-.697)/.303))*b.stride*.5*walk
   const look=b.gaze*(1-.633*peck)+.451*b.bank
   const lookX=.01171*sin(look)+.0051*sin(t*2.17+b.phase)*(1-air-peck)
   const lookY=mix(.2001+.013*ready+breath+.0021*walk*gaitY-.021*b.crouch,.05451,peck)
   const lookZ=.0783+hold+.0624*peck+.0052*cos(t*.715+b.phase)-.003*b.crouch
   const H=mix(lookY,.156-.081*pitch-.006*flutter,air)
   const Z=mix(lookZ,.116+.013*pitch,air)
   const gaze=.041*air+.067*(1-peck)*sin(t*1.941+1.182*b.phase)+1.073*peck-.082*ready
   const tilt=(.079+.188*ready)*sin(t*2.076+b.phase)*Math.min(1,Math.abs(look))+.117*b.bank
   transform(part,base,lookX,H,Z,look,gaze,tilt)
   headColour.copy(white).lerp(colour,.593)
   write(head,part,headColour)
   // Solve the collar between the tilted breast and skull pivot. A changing
   // iridescent patch follows the angle of the viewer and the head turn.
   top.set(0,-.009,-.004).applyMatrix4(part)
   hip.set(0,.027,.042).applyMatrix4(trunk)
   axis.subVectors(top,hip)
   const length=axis.length()
   q.setFromUnitVectors(up,axis.normalize())
   const bearing=Math.atan2(eye.x-b.x,eye.z-b.z)-b.yaw
   const flash=.5+.5*sin(3.1*bearing-.8*look+.61*b.phase)
   const power=night?1.284:1
   throat.setRGB(.571+1.074*flash,1.241-.609*flash,1.139+.11*flash).multiplyScalar(power)
   part.compose(hip,q,scale.set(b.size,length/.067,b.size))
   write(neck,part,throat)
   const supportY=b.y/b.size+y-.007+.066*sin(pitch)-.013-.062*Math.abs(sin(roll))
   const limit=Math.asin(-clamp(supportY/.135,-.86,1))-pitch
   transform(part,trunk,0,-.007,-.066,0,Math.max(limit,-.111-.216*b.fan-.067*walk),-.103*roll,.714+.934*b.fan,1,1)
   write(tail,part,colour)
  }
  if(feet){
   for(const s of sides){
    const ph=frac(footPhase+(s<0?.5:0))
    const swing=clamp((ph-.536)/.464)
    const stepZ=ph<.536?.268-ph:.536*(smooth(swing)-.5)
    const lift=sin(swing*pi)**1.54
    const fold=b.foldLegs
    const angle=mix(.437*walk*lift*cos(pi*swing)-.166*b.flare*ramp(.003,.049,b.y),2.416,fold)
    support.set(s*.0143,-.031,-.0634).applyMatrix4(coreLocal)
    ankle.set(s*.0232,.00572+walk*.0183*lift,.0035+s*.0036+stepZ*b.stride*walk+.018*b.flare).lerp(support,fold)
    joint(legs,coreLocal,s,ankle)
    q.setFromEuler(euler.set(angle,.169*s,0,'YXZ'))
    toes.set(0,-.005,0).applyQuaternion(q).add(ankle)
    part.compose(toes,q,scale.set(1-.57*fold,1,1-.43*fold)).premultiply(base)
    write(feet,part)
   }
  }
  if(contact&&b.y<.701){
    const fade=1-ramp(.104,.701,b.y)
    transform(part,null,b.x,.0086,b.z,b.yaw,0,0,b.size*fade,1,b.size*fade)
    write(contact,part)
  }
  const o=b.open
  if(o<.7){
   const closed=1-ramp(.241,.904,o)
   transform(part,trunk,0,.009*o,.014*o,0,0,0,.255+.745*closed,.357+.643*closed,.243+.757*closed)
   write(mantle,part,colour)
  }
  if(o<.024)return
  // A leading shoulder stroke and a delayed carpal hinge give the
  // power stroke its extended silhouette and curl the recovery stroke.
  const launch=1-ramp(.038,.309,b.y)
  const flap=.118+.906*flutter+.279*b.flare
  const armRoll=Math.max(-.994+.917*launch,.176*launch+flap)
  const lag=b.stroke*(.351*sin(beat-1.151)-.245*cos(beat))
  const reach=.548+.452*o
  for(const s of sides){
   const yaw=s*(1.437*(1-o)+.073*cos(beat-.317)*b.stroke+.104*b.flare)
   const rise=armRoll*(.334+.666*o)+.016*s
   transform(elbow,trunk,s*.0346,.019,.0354,yaw,-.977*(1-o)+.113*b.stroke*cos(beat-.63),s*rise,reach,1,.294+.706*o)
   write(batches['arm'+s],elbow,colour)
   if(near){
     const turn=s*(.441*(1-o)+.117+.144*b.stroke*cos(beat-.922))
     transform(part,elbow,wrist*s,.002,0,turn,.05*flutter,s*(lag-.146+.229*launch),.287+.713*o,1,1)
     write(batches['hand'+s],part,colour)
   }
  }
 }
 function clear(){for(const m of all){m.count=0;m.visible=false}if(near)syncShadows()}
 function commit(){
  for(const m of all){
   m.visible=m.count>0
   if(!m.visible)continue
   m.instanceMatrix.needsUpdate=true
   if(m.instanceColor)m.instanceColor.needsUpdate=true
  }
  if(near)syncShadows()
 }
 function dispose(){
  for(const m of all){m.removeFromParent();m.dispose()}
  for(const [,m]of proxies){m.removeFromParent();m.dispose()}
 }
 return {put,clear,commit,dispose,all,proxies}
}
