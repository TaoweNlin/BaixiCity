// Qingyu Pier. Local Y=0 is the platform surface, not the bottom of its fascia.
// +Z faces the water and the tram. Only fixtures, columns and railings block.
import {installOcclusion} from '../../pipeline/occlusion.js'
import {shadowPatch} from '../../library/kit.js'
import {Forge,streetMaterial} from '../streetside/forge.js'
import {Signs} from './graphics.js'
import {columns,pillar,canopy,beams} from './roof.js'
import {pavement,deck,fence} from './platform.js'
import {equipment,marquee} from './equipment.js'

export const stopSpecs=Object.freeze({
 name:'晴屿栈桥',w:36,d:8,h:3.95,doors:[-3.8,3.8],entrance:[0,0,-4],edge:4
})
const bank=new Map()
export function stopPrefab(lod,arch,seed){
 const key=(arch?'rib-':'stop-')+lod
 if(bank.has(key))return bank.get(key)
 const model=new Forge(lod>0,seed&1),signs=new Signs()
 if(arch)pillar(model,signs,lod)
 else{
   deck(model,signs,lod)
   fence(model,lod)
   canopy(model,signs,lod)
   beams(model,lod)
   equipment(model,signs,lod)
   marquee(model,signs,lod)
 }
 const shapes=model.done()
 shapes.signage=signs.finish()
 if(shapes.main)shapes.main.name='qingyu.'+key
 if(shapes.pane)shapes.pane.name='qingyu.glass.'+key
 if(shapes.signage)shapes.signage.g.name='qingyu.signs.'+key
 bank.set(key,shapes)
 return shapes
}
function place(b,p,lod){
 if(p.main)b.put(lod?p.main:installOcclusion(p.main),0,0,0,1,1,1,0xffffff,streetMaterial(false,lod))
 if(p.pane)b.put(p.pane,0,0,0,1,1,1,0xffffff,streetMaterial(true))
 if(p.signage)b.put(p.signage.g,0,0,0,1,1,1,0xffffff,p.signage.m)
 for(const bounds of p.boxes)b.solid(...bounds)
 if(!lod&&typeof document!=='undefined'){
   for(const [x,z,w,d,a] of p.shadows)b.plane(x,.012,z,w,d,0xffffff,shadowPatch(),a,-Math.PI/2)
 }
}
export function buildStop(b,{seed=7,lod=0}={}){
 lod=Math.min(2,Math.max(0,lod|0))
 pavement(b,lod)
 place(b,stopPrefab(lod,false,seed),lod)
 const rib=stopPrefab(lod,true,seed)
 for(const x of columns)place(b.at(x,0,0),rib,lod)
 return stopSpecs
}
