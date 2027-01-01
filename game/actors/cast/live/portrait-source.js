import {foundation,pattern} from '../reference.js'

// Only the neutral controls consumed by the modeller cross the boundary.
// Keep the original actor and its GPU arrays in place, including on reload.
export function portraitSource(){
 const {face,eyes,ear,joints}=foundation()
 const read=g=>({
    position:g.attributes.position.array,color:g.attributes.color.array,index:g.index.array,
    keys:g.morphAttributes.position.map(a=>a.array)
 })
 const loops=new Uint16Array(Object.values(face.userData.faceloops).reduce((n,q)=>n+4*q.length,0))
 let i=0
 for(const rows of Object.values(face.userData.faceloops))for(const q of rows){
    if(q.length!==4)throw Error('Invalid portrait loop')
    loops.set(q,i);i+=4
 }
 const t=ear.index.array,index=[]
 const start=53536,end=55216
 for(let j=0;j<t.length;j+=3)if(t[j]>=start&&t[j]<end)index.push(t[j],t[j+1],t[j+2])
 return {
   face:read(face),eyes:read(eyes),loops,pattern,
   ear:{start,position:ear.attributes.position.array.slice(start*3,end*3),
       color:ear.attributes.color.array.slice(start*3,end*3),index:new Uint16Array(index)},
   joints:joints.map(b=>b.rest.toArray())
 }
}
