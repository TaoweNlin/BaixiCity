import * as T from 'three'
import {createCitizen} from '../../actors/cast/variety/people.js'
import {outfit} from './roster.js'
import {serviceKit} from './gloves.js'
import {settleInk} from './portrait.js'
import {shoeSupport} from './support.js'
import {forms,V,bones,profiles} from './forms.js'
import {wear} from './equipment.js'
import {armory} from './armory.js'
import {specialist} from './specialist.js'
import {compileModules} from './surface.js'

const I=new T.Matrix4(),blueprints=new Map()
const anchors=['hip','spine','chest','head',
 'arm-1','elbow-1','hand-1','arm1','elbow1','hand1',
 'thigh-1','knee-1','foot-1','thigh1','knee1','foot1']

// The workshop owns the body, rest transform, fit and pigment of every
// garment. Mounts and shot volumes read those same joints directly.
function socket({b,pos,q,key}){
 return {node:b,key,position:pos,quaternion:q,matrixWorld:b.matrixWorld,
   getWorldQuaternion:out=>b.getWorldQuaternion(out)}
}
function accessories(rank,F,coat,role){
 const tag=rank+(F?'.F':'.M')+coat+'.'+role
 let data=blueprints.get(tag)
 if(!data){
   const f=forms()
   wear(f,rank,F,coat,role)
   armory(f,rank)
   specialist(f,role,F)
   const [gear,lamps]=f.build()
   gear.name=profiles[rank].title+' · 武器和配件'
   lamps.name=profiles[rank].title+' · 信号源'
   data={users:0,geo:[gear,lamps],modules:compileModules(gear),materials:[
    new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.716,metalness:.116}),
    new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
   ]}
   blueprints.set(tag,data)
 }
 data.users++
 return data
}
export function retireUnused(){
 for(const [key,d] of blueprints){
   if(d.users)continue
   for(const r of [...d.geo,...d.materials])r.dispose()
   blueprints.delete(key)
 }
}

export function makeRig(actor,rank=actor.rank){
 const set=outfit(actor)
 const citizen=createCitizen(set)
 const {person,rig:body,root:group}=citizen
 const {map:m}=body
 const {F}=person
 const dimensions=person.body
 const role=actor.role||'rifle'
 const data=accessories(rank,F,person.coat,role)
 const soles=shoeSupport(citizen)
 const disposeInk=rank==='boss'?null:settleInk(citizen)
 const disposeKit=serviceKit(citizen,rank)
 const parts=anchors.map(name=>socket(m[name]))
 const gunScale=rank==='boss'?1:Math.min(1.01,(m.elbow1.offset.length()+m.hand1.offset.length())/.492)
 const bulk=dimensions.depth*(F?.89:1)*(rank==='boss'?1.05:1)
 const spec={...profiles[rank],scale:1,bulk,wide:dimensions.upper*(F?.86:1),gunScale,
   headRise:(citizen.height-m.head.rest.y)*.316}
 group.name='断潮 · '+spec.title+' / '+person.tag
 group.userData.hostile=rank
 for(let j=16;j<bones.length;j++){
   const mount=new T.Bone();mount.name=bones[j]
   parts.push(mount);group.add(mount)
 }
 parts.push(socket(m['toe-1']),socket(m.toe1))
 for(let i=16;i<=18;i++)parts[i].scale.setScalar(gunScale)
 // Only accessories use ungraded bind offsets. The actual bone objects in
 // these slots are the 67-joint civilian rig, including head and shoulders.
 const skeleton=new T.Skeleton(parts.map(o=>o.node??o),parts.map(()=>I))
 const meshes=data.geo.map((g,i)=>{
   const o=new T.SkinnedMesh(g,data.materials[i])
   o.name=group.name+(i?'.Q07.led':'.gear')
   o.frustumCulled=false;o.castShadow=!i;o.receiveShadow=!i
   o.userData.skipTide=true
   o.bind(skeleton,I)
   group.add(o)
   return o
 })
 // Compose parent links once after the combat pose is fully solved.
 body.useLocalOnly(true)
 function dispose(){
   if(this.released)return
   data.users--;this.released=true
   group.removeFromParent();disposeInk?.();disposeKit?.();citizen.dispose();skeleton.dispose()
 }
 return {group,parts,spec,skeleton,meshes,rank,role,modules:data.modules,body,citizen,person,soles,dispose}
}

export function jointWorld(rig,id,x=0,y=0,z=0,out=V()){
 return out.set(x,y,z).applyMatrix4(rig.parts[id].matrixWorld)
}
export function syncSockets(rig,actor){
 const {group,parts,spec}=rig
 rig.body.ensureLinks()
 group.updateMatrixWorld(true)
 jointWorld(rig,3,0,spec.headRise,.015,actor.head)
 jointWorld(rig,2,0,.025,0,actor.chest)
 if(rig.rifle)actor.muzzle.copy(rig.rifle.muzzle).applyMatrix4(parts[16].matrixWorld)
 else jointWorld(rig,16,0,0,spec.weapon,actor.muzzle)
 actor.shootDir.setFromMatrixColumn(parts[16].matrixWorld,2).normalize()
 const port=rig.rifle?.casing
 if(port)actor.casing.copy(port).applyMatrix4(parts[16].matrixWorld)
 else jointWorld(rig,16,-.059,.023,.018,actor.casing)
 jointWorld(rig,0,0,.027,0,actor.pelvis)
}
export function place(part,p,q){
 part.position.copy(p);part.quaternion.copy(q)
}
