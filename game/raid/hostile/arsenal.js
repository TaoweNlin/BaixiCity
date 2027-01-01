import {BufferAttribute,BufferGeometry,Group,Mesh,MeshStandardMaterial,Vector3} from 'three'
import {makeProps} from '../../tps/props.js'
import {MeshoptSimplifier as simplify} from '../../actors/cast/shared/lib/meshopt_simplifier.js'

// The player's exact 08 and 09 masters own the stock, trigger, magazine,
// ejection port, material bank and muzzle. Keep seams between authored
// parts, and reduce only the individual hard-surface shells.
const pause=()=>globalThis.scheduler?.yield?.()??new Promise(done=>setTimeout(done,0))
const codes={guard:'08',elite:'09'}
const owner=new WeakMap()
let local
async function simplifyPart(source){
 const raw=source.attributes.position.array
 const ids=source.index.array
 const pieces=[]
 let t=performance.now(),count=0
 for(const {vertex,vertices,start,count:n} of source.userData.parts){
   const src=ids.subarray(start,start+n)
   const sub=src.map(v=>v-vertex)
   const pos=raw.subarray(3*vertex,3*(vertex+vertices))
   const limit=Math.min(n,Math.max(42,3*Math.floor(n*.059)))
   const [ix]=simplify.simplify(sub,pos,3,limit,.00165,['ErrorAbsolute'])
   pieces.push({ix,vertex});count+=ix.length
   if(performance.now()-t>2.9){await pause();t=performance.now()}
 }
 const index=new Uint32Array(count)
 let cursor=0
 for(const {ix,vertex} of pieces)for(let i=0;i<ix.length;i++)index[cursor++]=ix[i]+vertex
 const [lookup,size]=simplify.compactMesh(index)
 const g=new BufferGeometry()
 g.name=source.name.replace('青岚','断潮')
 for(const [name,attr] of Object.entries(source.attributes)){
   const a=attr.array,n=attr.itemSize
   const target=new a.constructor(size*n)
   for(let i=0;i<lookup.length;i++)if(lookup[i]!==0xffffffff){
     const k=lookup[i]*n,j=i*n
     for(let c=0;c<n;c++)target[k+c]=a[j+c]
   }
   g.setAttribute(name,new BufferAttribute(target,n,attr.normalized))
   if(performance.now()-t>2.9){await pause();t=performance.now()}
 }
 // Re-key only the issued colour strips. Packed AO, finish, UVs, normal
 // maps and all of the metal/cloth response stay on the original shader.
 const paint=g.attributes.color,slot=g.attributes.finish
 for(let i=0;i<size;i++){
   const key=slot.getX(i)
   if(key===208||key===232||key===138)paint.setXYZ(i,.939,.04,.067)
 }
 g.setIndex(new BufferAttribute(size<65535?new Uint16Array(index):index,1))
 g.boundingBox=source.boundingBox;g.boundingSphere=source.boundingSphere
 return g
}
async function load(bank,rank){
 const id=codes[rank]
 const [model]=await Promise.all([bank.preload(id),simplify.ready])
 const body=await simplifyPart(model.body.geometry)
 const mag=await simplifyPart(model.mag.geometry)
 // Do not inherit the player's weapon-summon or thermal uniforms.
 const mat=new MeshStandardMaterial({vertexColors:true})
 mat.name='断潮 / '+id+' · 烤蓝与纤维'
 const uniforms=new Float32Array([1,0,1,0,model.muzzle.z,model.muzzle.y,0,0])
 mat.userData.zxProgram={...model.body.material.userData.zxProgram,
   dynamic(buffer){buffer.set(uniforms,16)}}
 const origin=new Vector3(0,-model.muzzle.y,0)
 const offset=v=>v.clone().add(origin)
 return {id,body,mag,mat,origin,muzzle:offset(model.muzzle),casing:offset(model.casing),
   seat:offset(model.magazine),stock:offset(model.stock),support:offset(model.support)}
}
export function arsenal(props){
 const source=props??(local??=makeProps({root:new Group()}))
 if(owner.has(source)){
   const record=owner.get(source)
   record.users++;return record
 }
 const current=new Map(),pending=new Map()
 let disposed=false
 function retire(model){model.body.dispose();model.mag.dispose();model.mat.dispose()}
 function ensure(rank){
    if(!codes[rank])return Promise.resolve()
    if(!pending.has(rank))pending.set(rank,load(source,rank).then(result=>{
     if(disposed){retire(result);return null}
     current.set(rank,result);return result
    }).catch(e=>{pending.delete(rank);throw e}))
    return pending.get(rank)
 }
 function equip(rig){
    if(!codes[rig.rank])return
    const install=model=>{
      if(!model||rig.released||rig.rifle)return
      rig.rifle=model
      for(const [mount,section] of [[16,'body'],[18,'mag']]){
        const o=new Mesh(model[section],model.mat)
        o.name='断潮 / '+model.id+' · '+section
        o.position.copy(model.origin);o.castShadow=true;o.receiveShadow=true
        rig.parts[mount].add(o)
      }
    }
    const ready=current.get(rig.rank)
    if(ready)install(ready)
    else ensure(rig.rank).then(install)
 }
 function release(){
    if(disposed||--record.users>0)return
    owner.delete(source);disposed=true
    for(const model of current.values())retire(model)
    current.clear();pending.clear()
    if(source===local){source.dispose();local=null}
 }
 function stats(){
   const result={}
   for(const {id,body,mag} of current.values()){
     let bytes=0,triangles=0
     for(const g of [body,mag]){
       for(const a of [g.index,...Object.values(g.attributes)])bytes+=a.array.byteLength
       triangles+=g.index.count/3
     }
     result[id]={bytes,triangles}
   }
   return result
 }
 const record={users:1,equip,ensure,stats,release,warm:()=>Promise.all([ensure('guard'),ensure('elite')])}
 owner.set(source,record)
 return record
}
