import * as T from 'three'
import {materials} from '../../surface.js'
import {finish} from '../../../pipeline/finish.js'
import {Deck,tau} from '../tour/kit.js'
import {blade,bladeCaster,spinner,anemometer} from './rotor.js'
import {mast} from './tower.js'
import {yard,service,accessRoad} from './service.js'
import {socketRig,streamer} from './sock.js'
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const ease=x=>(x=clamp(x,0,1),x*x*(3-2*x))
const period=tau/3
const points=Object.freeze({
 base:[0,0,0],entry:[0,.063,4.818],door:[0,.727,1.843],supply:[5.074,.063,2.733],
 terminal:[-4.476,.063,1.514],windsock:[-4.922,5.272,-1.721],road:[0,.063,17],hub:[0,52,3.812],beacon:[.871,54.461,-4.017],windCup:[.812,55.061,-2.134]
})
for(const point of Object.values(points))Object.freeze(point)
const solid=(id,x,z,w,d,h)=>Object.freeze({id,x,z,w,d,y:0,h})
const fixed=[
 solid('wind.shaft',0,0,4.384,4.384,50.35),
 solid('wind.steps',0,3.106,1.602,2.162,1.746),
 solid('wind.box',5.074,-.334,3.976,5.037,3.55),
 solid('wind.terminal',-4.476,-1.041,2.173,2.979,5.468)
]
const road=[solid('wind.sign',-2.871,7.266,.271,.276,2.547)]
for(const x of [-2.013,2.013])for(const z of [7.92,11.996,16.074])road.push(solid('wind.marker',x,z,.191,.191,.569))
export const windSpec=Object.freeze({
 name:'白汐风电 / 峰线机组',h:72.25,w:40.4,d:23.6,hub:52,radius:20,diameter:40,baseRadius:2.2,
 roadWidth:3.8,deck:.063,anchors:points,colliders:Object.freeze([...fixed,...road]),noRoad:Object.freeze(fixed)
})

const cache=new Map()
function geometry(level,name,make){
 const b=new Deck(level)
 make(b)
 const g=b.geometry()
 g.name='风塔 / '+name+' / '+level
 return g
}
function lease(road){
 let q=cache.get(road)
 if(!q){
  const f=materials(0x127e82,0xf57541)
  const paving=finish('granite',{projection:'meterUV',vertexColors:true})
  const ground=yard(road)
  ground.name='风塔 / 检修道'
  const levels=[0,1,2].map(n=>({
   base:geometry(n,'机脚',b=>{service(b);if(road)accessRoad(b)}),
   tower:geometry(n,'锥段与机舱',mast),blade:geometry(n,'翼型',blade),
   hub:geometry(n,'整流罩',spinner)
  }))
  const cup=geometry(0,'风杯',anemometer)
  const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.869,side:T.DoubleSide})
  cloth.name='BX / ripstop'
  q={f,paving,ground,levels,cup,holder:socketRig(),cloth,count:0,
   caster:geometry(2,'翼型影',bladeCaster)}
  cache.set(road,q)
 }
 q.count++
 return {data:q,drop(){
  if(--q.count>0)return
  for(const batch of q.levels)for(const g of Object.values(batch))g.dispose()
  q.cup.dispose();q.caster.dispose();q.ground.dispose();q.holder.dispose();q.cloth.dispose();q.f.release()
  cache.delete(road)
 }}
}
const dim=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide})
dim.name='BX tower silhouette'
const cut={high:[108,315],medium:[83,244],low:[56,173]}
function pivot(parent,name,point){
 const node=new T.Group()
 parent.add(node);node.name=name
 if(point)node.position.fromArray(point)
 return node
}
function mesh(parent,g,m,instanced=false){
 const o=instanced?new T.InstancedMesh(g,m,3):new T.Mesh(g,m)
 if(instanced){
  o.instanceMatrix.setUsage(T.DynamicDrawUsage)
  o.boundingSphere=new T.Sphere(new T.Vector3(),20.231)
 }
 o.name=g.name;o.userData.gi=false;o.receiveShadow=true
 parent.add(o)
 return o
}
function speedAt(wind){
 const cutIn=ease((wind-1.71)/1.91),cutOut=1-ease((wind-18.973)/4.664)
 return Math.min(2.206,wind*.217)*cutIn*cutOut
}
export function createWindTurbine({seed=1,road=true,quality='high'}={}){
 const root=new T.Group()
 root.name=windSpec.name+' / '+seed;root.userData.gi=false
 const frame=pivot(root,'风塔 / 塔筒摆振')
 const shaft=pivot(frame,'风塔 / 仰角',points.hub)
 shaft.rotation.x=-.049
 const rotor=pivot(shaft,'风塔 / 叶轮')
 const anchors={hub:shaft}
 for(const [key,p] of Object.entries(points)){
  if(key==='hub'||key==='road'&&!road)continue
  const parent=key==='base'||key==='road'||key==='entry'||key==='terminal'||key==='supply'||key==='windsock'?root:frame
  anchors[key]=pivot(parent,'风塔 / '+key,p)
 }
 const {data,drop}=lease(!!road)
 const shell=data.f.shell,levels=[]
 const ground=mesh(root,data.ground,data.paving)
 const cup=mesh(anchors.windCup,data.cup,shell)
 function elements(g,m){
  return {base:mesh(root,g.base,m),tower:mesh(frame,g.tower,m),hub:mesh(rotor,g.hub,m),blade:mesh(rotor,g.blade,m,true)}
 }
 for(const [j,group] of data.levels.entries()){
  const list=elements(group,shell)
  levels.push(list)
  for(const m of Object.values(list)){
   m.visible=j===0;m.castShadow=false
  }
 }
 const shadows=elements({...data.levels[2],blade:data.caster},dim)
 const casts=Object.values(shadows)
 for(const o of casts){
  o.name+=' / 影';o.visible=true;o.userData.shadowOnly=true;o.castShadow=true;o.receiveShadow=false
 }
 const phi=(Math.imul(seed|0,1103515245)>>>0)/4294967296*tau
 const sock=streamer(anchors.windsock,data,phi)
 const basis=(Math.sin(phi*37.18)*.5+.5)*period
 const site=.941+.117*(.5+.5*Math.sin(phi*6.941))
 const matrix=new T.Matrix4(),tilt=new T.Matrix4(),twist=new T.Matrix4()
 const centre=new T.Vector3()
 let age=0,last=null,omega=0,angle=basis,beta=0,power=0,liveTier=-1,alive=true
 function setTier(eye,range){
  let desired=0
  if(eye){
   if(root.parent)root.getWorldPosition(centre)
   else centre.copy(root.position)
   const d=Math.hypot(eye.x-centre.x,eye.z-centre.z,Math.max(0,Math.abs((eye.y??centre.y)-centre.y-26)-26))
   const m0=range[0]*(liveTier>0?.917:1),m1=range[1]*(liveTier>1?.923:1)
   desired=d>m1?2:d>m0?1:0
  }
  if(desired===liveTier)return
  for(let i=0;i<3;i++)for(const m of Object.values(levels[i]))m.visible=i===desired
  cup.visible=desired<2
  liveTier=desired
 }
 function update(dt=0,state={}){
  if(!alive)return
  age=state.clock??(age+dt)
  setTier(state.eye??state.player,cut[state.quality??quality]??cut.high)
  const wind=typeof state.wind==='number'?state.wind:state.wind?.speed
  const speed=clamp(Number.isFinite(wind)?wind:site*(6.821+.493*Math.sin(.229*age+.353*phi)+.254*Math.sin(.61*age+phi)),0,42)
  const target=speedAt(speed),reach=clamp(speed/11.812,0,1)
  const feather=.015+.278*ease((speed-9.71)/9.44)+1.124*(1-ease((speed-1.613)/2.17)+ease((speed-18.473)/5.527))
  if(last===null){
   omega=target;angle=(basis+age*omega)%tau
   beta=feather;power=reach
  }else{
   const h=clamp(age===last&&state.clock!==undefined?0:dt,0,.533)
   const lag=omega>target?1.951:2.713
   const fraction=1-Math.exp(-h/lag)
   // Integrate a first-order drivetrain analytically. Changing the wind
   // alters angular acceleration without resetting the blade azimuth.
   angle=(angle+target*h+(omega-target)*lag*fraction)%tau
   omega+=(target-omega)*fraction
   beta+=(feather-beta)*(1-Math.exp(-h*1.479))
   power+=(reach-power)*(1-Math.exp(-h*1.866))
  }
  last=age
  sock.update(age,power*11.812,liveTier)
  const q=Math.sin(1.388*age+phi)
  frame.rotation.x=-power*(.001382+.000747*q+.000296*Math.cos(2.362*age+phi))
  frame.rotation.z=power*(.000979*Math.cos(1.787*age+phi)+.00019*Math.sin(angle*3))
  rotor.rotation.z=-angle
  if(cup.visible)cup.rotation.y=(cup.rotation.y+Math.min(speed*1.253,14.2)*dt)%tau
  const current=levels[liveTier].blade
  for(let j=0;j<3;j++){
   const a=j*period
   const load=Math.sin(a-angle)
   const tiltX=power*(.0086+.00211*q+.00259*load)*-1
   matrix.makeRotationZ(a).multiply(tilt.makeRotationX(tiltX)).multiply(twist.makeRotationY(beta+load*.007*power))
   current.setMatrixAt(j,matrix)
   shadows.blade.setMatrixAt(j,matrix)
  }
  current.instanceMatrix.needsUpdate=true;shadows.blade.instanceMatrix.needsUpdate=true
  const dark=clamp(+state.night||0,0,1)
  // The farm shares one phase and one material so distant clusters batch.
  const pulse=Math.pow(.5+.5*Math.cos(age*tau/2.613),3)
  data.f.data.lamps.value.set(dark*.398,dark*(.076+.507*pulse),0,0)
  data.f.data.glow.value=.292+.551*dark
 }
 function stats(){
  const tier=levels[liveTier]
  let triangles=0,shadowTriangles=0
  for(const o of Object.values(tier))triangles+=o.geometry.index.count/3*(o.count??1)
  for(const o of casts)shadowTriangles+=o.geometry.index.count/3*(o.count??1)
  triangles+=ground.geometry.index.count/3+(cup.visible?cup.geometry.index.count/3+sock.triangles:0)
  return {tier:liveTier,rpm:omega*60/tau,pitch:beta,angle,triangles,shadowTriangles,draws:5+3*Number(cup.visible)}
 }
 function dispose(){
  if(!alive)return
  alive=false;root.removeFromParent()
  for(const list of levels)list.blade.dispose()
  shadows.blade.dispose();sock.dispose();drop()
 }
 update(0)
 // Delay the first wind sample until the caller supplies the ambient state.
 last=null
 return {root,frame,rotor,anchors,colliders:road?windSpec.colliders:windSpec.noRoad,update,stats,dispose}
}
