// All shape decisions happen here, with identical output on either thread.
// Bone indices and metre-space rest positions are data, never scene objects.
import * as T from 'three'
import {palette,pieces} from './tailor.js'
import {portrait} from './portrait.js'
import {locks} from './hair.js'
import {uniform} from './uniform.js'
import {carry} from './carry.js'
import {sleeves} from './sleeves.js'
import {hand} from './hands.js'
import {trousers} from './trousers.js'
import {shoes} from './footwear.js'
import {accessories} from '../city-life.js'
import {residentProps} from './props.js'
import {cutUmbrella} from './rain-cloth.js'
import {cutBouquet} from './florist.js'
export function bake(p,bones,lod){
 const b=palette({...p,seed:p.key,lod,detail:!lod},bones)
 const shell=uniform(b)
 trousers(b)
 for(const s of [-1,1]){
   sleeves(b,s);hand(b,s);shoes(b,s)
 }
 portrait(b);locks(b);carry(b,shell);accessories(b.trim);residentProps(b.trim)
 return pieces(b)
}
export function frameForWorker(profile,rig){
 const colours={},state={},bones={}
 for(const k of Object.keys(profile)){
    const v=profile[k]
    if(v?.isColor)colours[k]=v.toArray()
    else state[k]=v
 }
 for(const k of Object.keys(rig))bones[k]={i:rig[k].i}
 return {colours,state,bones}
}
export function wire(job){
 const {state,colours,bones,lod}=job
 for(const [k,v] of Object.entries(colours))state[k]=new T.Color().fromArray(v)
 const send=[]
 const exportAttr=a=>{
   send.push(a.array.buffer)
   return [a.array,a.itemSize,a.normalized]
 }
 const pieces=state.rainPattern?
   [{type:'rain',mesh:cutUmbrella(state.rainPattern,lod),bind:new T.Matrix4(),edge:false}]:
   state.bouquetKind?[{type:'bouquet',mesh:cutBouquet(state.bouquetKind,lod),bind:new T.Matrix4(),edge:false}]:
   bake(state,bones,lod)
 const geometry=pieces.map(({mesh:g,type,bind,edge})=>{
   const fields={}
   for(const [k,v] of Object.entries(g.attributes))fields[k]=exportAttr(v)
   const sphere=g.boundingSphere
   return {type,edge,name:g.name,bind:bind.toArray(),sphere:[...sphere.center.toArray(),sphere.radius],
     fields,index:exportAttr(g.index)}
 })
 return {geometry,send}
}
export function unwire(payload){
 const attr=([array,size,normalized])=>new T.BufferAttribute(array,size,normalized)
 return payload.map(({type,edge,name,bind,sphere,fields,index})=>{
   const mesh=new T.BufferGeometry()
   mesh.name=name
   for(const [k,v] of Object.entries(fields))mesh.setAttribute(k,attr(v))
   mesh.setIndex(attr(index))
   mesh.boundingSphere=new T.Sphere(new T.Vector3().fromArray(sphere),sphere[3])
   return {type,edge,mesh,bind:new T.Matrix4().fromArray(bind)}
 })
}
