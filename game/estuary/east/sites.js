// Independent grounds are culled and streamed by their own footprint, not
// by the nearest tower. Geometry and contacts come from one builder.
import {Build} from '../../library/kit.js'
import {drawing,dimension} from '../plan.js'
import {training,acoustic} from './pools.js'
import {southCheck,northCheck,northFence,customsGate} from './control.js'

const waterSites={'P124':training,'P135':acoustic}
export const sites=drawing.spaces.filter(p=>waterSites[p.id]).map(p=>{
   const {w,d}=dimension(p.outline)
   return {...p,draw:waterSites[p.id],radius:Math.hypot(w,d)*.5+2,reach:582}
})
sites.push(
 {id:'release',name:'东屿登记闸',x:749,z:-1,radius:52,reach:601,draw:southCheck},
 {id:'guard',name:'北埠门岗',x:1051,z:-683,radius:25,reach:584,draw:northCheck},
 {id:'fence',name:'零担库蓝带',x:927,z:-650,radius:44,reach:487,draw:northFence},
 {id:'check',name:'查验岗亭',x:967,z:-545,radius:36,reach:548,draw:customsGate}
)
export function groundObject(b,site,lod){
 site.draw(b,site,lod)
 return true
}
export function siteCells(town){
 for(const site of sites){
   const make=lod=>{
      const b=new Build()
      groundObject(b,site,lod)
      return b.finish({name:site.name+' / '+lod})
   }
   const {x,z,radius,reach,id}=site
   town.store(town.cells.add({id:'yunport.'+id,x,z,radius,reach,y:2.713,high:66,mid:177,base:2,make}))
 }
}
