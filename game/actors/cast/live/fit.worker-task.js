import {materialize,buffers,packTemplate} from './page.js'
import {personalize} from '../variety/dye.js'
import {fitChannels} from '../../research/mesh.js'

// Rest meshes are shared across customers. Only newly allocated attributes
// leave this worker, so the next customer can reuse the same raw template.
const pages=new Map(),shelf=new Map()
function clothes(key,slot){
 const k=key+'#'+slot
 let src=shelf.get(k)
 if(!src){
    src=materialize(pages.get(key),slot)
    shelf.set(k,src)
 }
 return src
}
function fitOne(template,person){
 const {g,type}=personalize(template,person)
 const a=g.attributes,base=template.g.attributes
 const fit={name:template.g.name,type,count:a.position.count,indices:g.index.count,
   color:a.color.array,channels:fitChannels(g,type)}
 if(a.position.array!==base.position.array){
    const sphere=g.boundingSphere
    fit.position=a.position.array
    if(a.normal.array!==base.normal.array)fit.normal=a.normal.array
    fit.ball=[sphere.center.x,sphere.center.y,sphere.center.z,sphere.radius]
    fit.morphs=g.morphAttributes.position?.map(m=>m.array)
 }
 g.dispose()
 return fit
}
export function fitOrder({key,id,person,cuts,supply}){
 try{
   for(const p of supply)pages.set(p.key,p)
   const pieces=[],warm=[]
   for(let i=0;i<cuts.length;i++){
      const [name,slot,cold]=cuts[i],batch=clothes(name,slot)
      if(cold){
         const parts=packTemplate(batch)
         const bytes=[...buffers(parts)].reduce((n,b)=>n+b.byteLength,0)
         warm.push({i,parts,bytes})
      }
      for(const part of batch)pieces.push(fitOne(part,person))
   }
   const links=[...buffers(pieces)]
   postMessage({key,id,pieces,warm,bytes:links.reduce((n,b)=>n+b.byteLength,0)},links.concat([...buffers(warm)]))
 }catch(e){postMessage({key,id,error:String(e)})}
}
