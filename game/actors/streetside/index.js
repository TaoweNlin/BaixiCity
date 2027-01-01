import {installOcclusion} from '../../pipeline/occlusion.js'
import {shadowPatch} from '../../library/kit.js'
import {Forge,streetMaterial} from './forge.js'
import {streetSpecs} from './specs.js'
import {signal,bus,taxi,cycles} from './mobility.js'
import {kiosk,cafe,locker} from './commerce.js'
import {charger,works,utility,guard,planter} from './utility.js'
export {streetSpecs}
const make={signal,bus,taxi,cycles,kiosk,cafe,locker,charger,works,utility,guard,planter}
const bank=new Map()
// Bake only two paint variations, reusing both mesh and shader for all
// placements. Distant copies have their own hand-built silhouette model.
export function streetTemplate(kind,seed,lod){
 const low=lod>0,variant=Math.abs(seed|0)%2
 const key=kind+'-'+variant+'-'+Number(low)
 if(bank.has(key))return bank.get(key)
 const b=new Forge(low,variant)
 make[kind](b)
 const model=b.done()
 model.main.name='street.'+key
 if(model.pane)model.pane.name='street.glass.'+key
 bank.set(key,model)
 return model
}
export function buildStreetside(b,{kind='bus',seed=1,lod=0}={}){
 if(!Object.hasOwn(make,kind))throw Error('Unknown street fixture '+kind)
 const item=streetTemplate(kind,seed,lod)
 if(!lod)installOcclusion(item.main)
 b.put(item.main,0,0,0,1,1,1,0xffffff,streetMaterial(false,lod))
 if(item.pane)b.put(item.pane,0,0,0,1,1,1,0xffffff,streetMaterial(true))
 // Both detail levels must block the same area.
 for(const box of item.boxes)b.solid(...box)
 if(!lod&&typeof document!=='undefined'){
   for(const [x,z,w,d,yaw] of item.shadows)b.plane(x,.012,z,w,d,0xffffff,shadowPatch(),yaw,-Math.PI/2)
 }
 return streetSpecs[kind]
}
