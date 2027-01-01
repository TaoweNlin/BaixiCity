import {vec} from './skeleton.js'
const empty=Object.freeze([]),origin=vec()
export function listLoads(value){
 if(!value)return empty
 return Array.isArray(value)?value:[value]
}
export function systemCenter(k,loads,out=vec(),tmp=vec()){
 out.copy(k.com)
 if(!loads?.length)return out
 let total=k.profile.mass
 out.multiplyScalar(total)
 for(const item of loads){
    if(!item||item.mass===0)continue
    const b=k.byName[item.body]
    if(!b||!Number.isFinite(item.mass)||item.mass<0)throw Error('Invalid attached mass')
    out.addScaledVector(k.point(b,item.at||origin,tmp),item.mass)
    total+=item.mass
 }
 return out.multiplyScalar(1/total)
}