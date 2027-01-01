import {Batch,materials} from '../surface.js'
import {rig} from './rig.js'
import {sail,catamaran} from './vessels.js'
export {createWake} from './wake.js'
export {createTourBoat,createTourDock,tourSpec} from './tour/index.js'

const cache=new Map(),finishes=new Map()
export const marineSpecs=Object.freeze({
 catamaran:Object.freeze({name:'滨海双体渡轮',w:7.48,d:24,h:8.25}),
 sail:Object.freeze({name:'天蓝巡游帆船',w:3.22,d:9.36,h:12.46})
})
function meshes(kind,lod){
 const key=kind+lod
 if(cache.has(key))return cache.get(key)
 const b=new Batch(lod>0),glass=new Batch(false,true)
 if(kind==='catamaran')catamaran(b,glass,lod,true)
 else sail(b,glass,lod)
 const parts=[b,glass].map(batch=>{
  if(!batch.k.length)return null
  const geo=batch.geometry()
  if(kind==='catamaran')geo.translate(0,0,-.17).scale(1.037,1.086,1.10)
  return geo
 })
 cache.set(key,parts);return parts
}
function palette(kind,seed){
 const i=(seed>>>0)%3,key=kind+i
 if(finishes.has(key))return finishes.get(key)
 const ferry=kind==='catamaran'
 const paint=ferry?[0x1f5879,0x126b83,0x217e80][i]:[0x1495c4,0x228cbb,0x3d9bc3][i]
 const f=materials(paint,ferry?0xff8437:0xffca67)
 f.glass.name='glass';f.shell.name='BX / marine enamel'
 finishes.set(key,f);return f
}
export function buildMarine(b,{kind='catamaran',seed=1,lod=0}={}){
 if(!Object.hasOwn(marineSpecs,kind))throw Error('Unknown coastal model '+kind)
 const n=Math.max(0,Math.min(2,lod|0)),f=palette(kind,seed)
 const [body,glass]=meshes(kind,n)
 b.put(body,0,0,0,1,1,1,0xffffff,f.shell)
 if(glass)b.put(glass,0,0,0,1,1,1,0xffffff,f.glass)
 rig(b,kind,n)
 if(kind==='catamaran'){
  for(const s of [-1,1])b.solid(s*1.894,-.49,2.819,20.578,2.611,-.61,'ferry-hull')
  b.solid(0,-1.136,6.119,16.271,4.793,1.314,'ferry-saloon')
 }else b.solid(0,-.314,2.816,7.018,2.721,-.564,'sail-hull')
 return b
}
