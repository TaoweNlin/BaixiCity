import {fixedInstances} from '../pipeline/world-updates.js'
import * as T from 'three'
import {forestBatches} from './forest-batches.js'
import {cookCrown} from '../actors/research/canopy/index.js'
import {sapwood} from '../actors/research/foliage/bark.js'
import {leafSurface} from '../pipeline/sprigs.js'
import {cookTree} from '../pipeline/botany.js'

// Keep the real per-bough cutout and the actual outer support points of
// each scaffold at kilometre ranges. The top plane is still a folded
// patch, so a view directly down is never a cross or a single rectangle.
const cache=new Map()
function kernel(t){
 const k=t.kind+':'+t.variant
 let data=cache.get(k)
 if(data)return data
 const {geometry,material,stats}=cookCrown(t.kind,t.variant)
 const horizon=new T.BufferGeometry()
 for(const [name,v] of Object.entries(geometry.attributes))horizon.setAttribute(name,v)
 const indices=[]
 const panel=(a,b,c,d)=>indices.push(a,b,d,d,b,c)
 const {groups,layers}=stats
 for(let j=0;j<groups;j++){
    const u=j*9
    panel(u,u+2,u+8,u+6)
 }
 const other=layers-1-groups
 for(let j=0;j<other;j+=3){
    const u=9*groups+j*6
    panel(u,u+2,u+5,u+3)
 }
 const i=9*groups+6*other
 for(const a of [0,5])for(const b of [0,5]){
    const base=i+(a>0?4:0)+(b>0?1:0)
    const w=b>0?2:1,h=a>0?8:4
    panel(base,base+w,base+w+h,base+h)
 }
 const trunk=i+16
 for(const a of [0,1,2,3]){
    const b=(a+1)%4
    panel(trunk+a,trunk+b,trunk+12+b,trunk+12+a)
 }
 horizon.setIndex(indices)
 horizon.boundingSphere=geometry.boundingSphere.clone()
 horizon.name='远林 · '+k
 const low=material.clone()
 low.name=material.name;low.alphaTest=.15
 data={material,geometry,horizon,low}
 cache.set(k,data)
 return data
}

function branch(b,t,lod){
 const {x,y,z,kind,variant,yaw,tint,sx,sy,sz}=t
 const {bark,leaves,spec}=cookTree(kind,variant,lod)
 b.put(bark,x,y,z,sx,sy,sz,spec.pink?0xd8b5a2:0xc2b097,sapwood(spec.pink),0,yaw)
 b.put(leaves,x,y,z,sx,sy,sz,tint,leafSurface(),0,yaw)
}
function detailed(b,t){
 const a=kernel(t)
 b.put(a.geometry,t.x,t.y,t.z,t.sx,t.sy,t.sz,t.tint,a.material,0,t.yaw)
}
function mount(scene,name,build){
 const g=build.finish({name}).root
 for(const m of g.children)m.userData.skipTide=true
 fixedInstances(g)
 scene.add(g)
 return g
}
export function woodland(town,clusters,points,outer){
 return forestBatches(town.cells.scene,clusters,points,{branch,detailed,kernel,mount,outer})
}
