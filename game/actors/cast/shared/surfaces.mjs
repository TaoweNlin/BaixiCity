import {groupMesh} from '../assemble.js'
import {stamp} from './colour.mjs'
import {reduce} from './optimise.mjs'
const budgets={
 face:[10400,2630,778],trim:[10100,2850,919],anatomy:[5740,1550,416],hair:[17100,4880,1910],
 pins:[1360,370,94],coats:[16900,5170,1230],bottoms:[17000,5110,1260],optics:[978,371,112]
}
export function renderParts(kit,rig,key,collect){
 const bag={}
 for(const b of kit.parts){
   if(!b.count)continue
   const t=b.material==='ink'?'trim':['face','hair'].includes(b.material)?b.material:'paint'
   ;(bag[t]??=[]).push(b)
 }
 return Object.entries(bag).map(([kind,parts])=>{
    const budget=(budgets[kind]??budgets[key==='hair'?'pins':key])[kit.lod]
    const big=stamp(groupMesh(kit,rig,kind,parts),kit)
    big.g.name+=' / '+key
    const small=reduce(big,kit.lod,budget,collect)
    if(small.stats.collapsed)throw Error('Degenerate triangles after processing '+key)
    return small
 })
}
