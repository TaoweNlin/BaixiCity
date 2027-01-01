// Geometry is leased by design and resolution. The ten joint matrices
// animate the sprung ribs, runner, grip, collar and wrist loop per wearer.
import * as T from 'three'
import {ramp,material} from './tailor.js'
import {top,bend,length,runner,hinge,bones,radius,drop,cutUmbrella} from './rain-cloth.js'
import {queueShape} from './thread/bakery.js'
export {umbrellaPatterns} from './rain-cloth.js'
const matrix=new T.Matrix4(),twist=new T.Euler(),stationary=new T.Vector3(.026,-.107,-.039)
const fulcrum=new T.Vector3()
const cache=new Map()
let rentals=0
export function parasolStats(){
 let bytes=0,triangles=0
 for(const g of cache.values()){
    for(const a of Object.values(g.attributes))bytes+=a.array.byteLength
    bytes+=g.index.array.byteLength;triangles+=g.index.count/3
 }
 return {rentals,geometries:cache.size,triangles,bytes}
}
const idFor=(key,tier)=>'rain:'+key+tier
function ready(id,lod,parts){
 const g=parts[0].mesh
 if(!rentals||cache.has(id)){g.dispose();return}
 cache.set(id,g)
}
function fetchGeometry(k,lod,stream=false){
 const id=idFor(k,lod)
 if(cache.has(id))return cache.get(id)
 // When a storm starts, several outfits enter together. Perform one bake
 // per design on the existing resident worker while the pole telescopes.
 // A compact shell preserves the current open angle until delivery.
 if(stream&&lod<2&&queueShape(id,{rainPattern:k},{},lod,-14+lod,ready)){
    return cache.get(idFor(k,1))||fetchGeometry(k,2)
 }
 const g=cutUmbrella(k,lod)
 cache.set(id,g)
 return g
}
const brace=Math.hypot(radius(hinge)-.011,top-drop(hinge)-.0091-runner)
function station(bone,w,h){
 const m=bone.matrix.elements
 m[0]=m[10]=w;m[13]=h
 bone.matrixWorldNeedsUpdate=true
}
export class Parasol{
 constructor(parent,key,lod=0,stream=false){
   const group=this.root=new T.Group()
   const chain=this.chain=bones.map(name=>{
      const b=new T.Bone()
      b.name='parasol.'+name;b.matrixAutoUpdate=false
      group.add(b)
      return b
   })
   this.skeleton=new T.Skeleton(chain,chain.map(()=>matrix.clone()))
   this.night={value:0}
   this.key=key;this.lod=lod;this.last=-1
   this.rx=this.rz=this.vx=this.vz=0
   const mat=material('details',false,this.night)
   this.stream=stream
   this.mesh=new T.SkinnedMesh(fetchGeometry(key,lod,stream),mat)
   this.pending=!cache.has(idFor(key,lod))
   this.mesh.bind(this.skeleton,matrix)
   group.name='Baixi / '+key+' parasol'
   this.mesh.name='Rain / '+key
   this.mesh.frustumCulled=false;this.mesh.receiveShadow=true
   group.add(this.mesh)
   parent.add(group)
   rentals++
 }
 unfold(progress){
   if(this.last===progress)return
   this.last=progress
   const open=ramp(.367,.769,progress)
   const start=(1.-open)*1.47
   const angle=Math.max(.00001,open*bend)
   // Three nested tubes extend before the canopy fans out. In the
   // pocket phase the collapsed tip stays below the moving forearm.
   const reach=.192+.808*ramp(.186,.428,progress)
   const axial=(top-.124)*(1.-reach)
   const gather=.491+.509*reach
   const c=Math.cos(start),s=Math.sin(start)
   const target=top-axial
   station(this.chain[1],1.,-axial)
   // The grip and collar set pole length. The outer ribs use the two
   // nearest radial joints, and the rigid inner struts share a runner.
   for(let i=0;i<=5;i++){
      const t=.2*i,theta=start+t*angle
      const w=(Math.sin(theta)-s)*length/angle*gather
      const h=(c-Math.cos(theta))*length/angle*reach
      const lower=target-h
      const x=i?w/radius(t):c*gather
      station(this.chain[i+3],x,drop(t)-axial-h)
      if(i===2)station(this.chain[2],1.,lower-.0091-Math.sqrt(Math.max(.0001,(brace*reach)**2-(w-.011)**2))-runner)
   }
   this.root.scale.setScalar(Math.max(.0001,ramp(.043,.153,progress)))
 }
 swing(dt,x,z){
   if(this.lod!==0)return
   // The wrist loop hangs under gravity, lagging the handle on a bend.
   const n=Math.max(1,Math.ceil(Math.min(dt,.12)/.016)),h=Math.min(dt,.12)/n
   for(let i=0;i<n;i++){
      this.vx+=h*(159*(x-this.rx)-11.93*this.vx)
      this.vz+=h*(149*(z-this.rz)-11.43*this.vz)
      this.rx+=this.vx*h;this.rz+=this.vz*h
   }
   const b=this.chain[9]
   b.matrix.makeRotationFromEuler(twist.set(this.rx,0,this.rz,'ZXY'))
   fulcrum.copy(stationary).applyMatrix4(b.matrix).sub(stationary).negate()
   b.matrix.setPosition(fulcrum);b.matrixWorldNeedsUpdate=true
 }
 place(grip,rotation,progress,lod,night,cast){
   const {mesh,root}=this
   if(lod!==this.lod||this.pending){
      this.lod=lod;mesh.geometry=fetchGeometry(this.key,lod,this.stream)
      this.pending=!cache.has(idFor(this.key,lod))
   }
   mesh.userData.residentTier=lod
   mesh.castShadow=!!cast&&lod<2
   this.night.value=night||0
   this.unfold(progress)
   root.position.copy(grip);root.quaternion.copy(rotation)
 }
 dispose(){
   this.root.removeFromParent()
   this.skeleton.dispose();this.mesh.material.dispose()
   if(!--rentals){
     for(const g of cache.values())g.dispose()
     cache.clear()
   }
 }
}
