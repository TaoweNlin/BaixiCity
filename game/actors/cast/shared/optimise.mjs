// Meshoptimizer 0.24.0 is shared by the editor and the background city generator. One index
// remap transports all six facial keys, per-pixel shading data and skin.
import {MeshoptSimplifier as reducer} from './lib/meshopt_simplifier.js'
import * as T from 'three'

const tiers=[
 {face:14300,trim:13900,paint:43500,hair:27500,metal:1270,detail:7600},
 {face:3250,trim:3680,paint:10050,hair:5600,metal:320,detail:2400},
 {face:820,trim:1040,paint:2500,hair:2360,metal:150,detail:380}
]
export const prepare=reducer.ready
function seamAware(g,type,lod){
 const a=g.attributes,n=a.position.count
 const face=type==='face',lids=type==='trim',hair=type==='hair'
 const lock=new Uint8Array(n)
 const closed=g.morphAttributes.position?.[2]?.array
 const stride=closed?9:10
 const packed=new Float32Array(n*stride)
 const weights=[.006,.006,.006,.014,.014,.014,...(closed?[.19,.19,.19]:[.004,.004,.003,.003])]
 if(lids)weights.splice(3,3,.035,.028,.021)
 if(hair)weights.splice(3,3,.024,.021,.018)
 for(let i=0;i<n;i++){
    const k=stride*i,j=3*i
    packed[k]=a.normal.array[j];packed[k+1]=a.normal.array[j+1];packed[k+2]=a.normal.array[j+2]
    for(let t=0;t<3;t++)packed[k+3+t]=Math.sqrt(Math.max(0,a.color.array[j+t]))
    if(closed){
       for(let q=0;q<3;q++)packed[k+6+q]=closed[j+q]*5
       if(face&&lod===0&&Math.abs(closed[j+1])>.01)lock[i]=1
    }else{
       for(let t=0;t<4;t++)packed[k+6+t]=a.skinWeight.getComponent(i,t)
       if(!lod&&a.position.getY(i)<.0022)lock[i]=1
    }
 }
 return {lock,stride,packed,weights}
}
export function reduce(batch,lod,budget=null,collect=null){
 const {g,type,bind}=batch
 const target=budget??tiers[lod][type]
 const {lock,stride,packed,weights}=seamAware(g,type,lod)
 // A smooth silhouette can still carry a very narrow stripe. Its colour
 // boundary is a design landmark even if its geometric error is near zero.
 for(const r of batch.ranges){
   if(/^(Socks\.|.*[Ss]tripes?|.*[Bb]arrette\.)/.test(r.name))lock.fill(1,r.start,r.start+r.count)
   if(type==='hair'&&lod>0){
      lock[r.start+r.count-1]=lock[r.start+r.count-2]=1
      lock[r.start+Math.floor(r.count*.48)]=1
   }
 }
 if(lod<2){
   if(lod===0&&['paint','metal','detail','trim'].includes(type)){
      const shade=g.attributes.color.array
      const ix=g.index.array
      for(let t=0;t<ix.length;t++){
         const i=ix[t],j=ix[t%3===2?t-2:t+1]
         const a=i*3,b=j*3
         const d=Math.max(Math.abs(shade[a]-shade[b]),Math.abs(shade[a+1]-shade[b+1]),Math.abs(shade[a+2]-shade[b+2]))
         if(d>.23)lock[j]=lock[i]=1
      }
   }
 }
 const src=Uint32Array.from(g.index.array)
 const [ix,residual]=src.length<=target*3?[src,0]:reducer.simplifyWithAttributes(src,g.attributes.position.array,3,packed,stride,weights,lock,target*3,.16,[])
 const ids=Uint32Array.from(ix)
 const [lookup,n]=reducer.compactMesh(ids)
 if(collect)collect(batch,lookup,n)
 const m=new T.BufferGeometry()
 m.name=g.name
 function take(source){
    const w=source.itemSize
    const dest=new source.array.constructor(w*n)
    for(let i=0;i<lookup.length;i++){
       const j=lookup[i]
       if(j===0xffffffff)continue
       for(let k=0;k<w;k++)dest[j*w+k]=source.array[i*w+k]
    }
    const attr=new T.BufferAttribute(dest,w,source.normalized)
    attr.name=source.name
    return attr
 }
 for(const [k,a] of Object.entries(g.attributes))m.setAttribute(k,take(a))
 if(g.morphAttributes.position){
    m.morphAttributes.position=g.morphAttributes.position.map(take)
    m.morphTargetsRelative=true
 }
 m.setIndex(new T.BufferAttribute(n>65534?ids:new Uint16Array(ids),1))
 m.computeBoundingSphere()
 const p=m.attributes.position
 let collapsed=0
 for(let i=0;i<ids.length;i+=3){
    const a=ids[i]*3,b=ids[i+1]*3,c=ids[i+2]*3,P=p.array
    const x=P[b]-P[a],y=P[b+1]-P[a+1],z=P[b+2]-P[a+2]
    const X=P[c]-P[a],Y=P[c+1]-P[a+1],Z=P[c+2]-P[a+2]
    const area=(y*Z-z*Y)**2+(z*X-x*Z)**2+(x*Y-y*X)**2
    if(!(area>1.e-29))collapsed++
 }
 return {g:m,type,bind,stats:{type,vertices:n,triangles:ids.length/3,initial:src.length/3,collapsed,error:residual}}
}
