import {upperPond,flowerSlope,lowerPond} from './oriole.js'
import {Build} from '../../library/kit.js'
import {ground} from '../plan.js'
import {cedarCourt,spaCourt} from './moonwalk.js'
import {crescents} from './spring.js'
import {orchardCourt,morningCourt} from './harvest.js'

const parks=[
 ['林檎园',-529,-665,42,orchardCourt],
 ['山泉石坪',-709,-611,17,morningCourt],
 ['汤庭北园',-445,-676,42,spaCourt],
 ['杉池石庭',-442,-649,55,cedarCourt],
 ['清泉上塘',-777,-546,39,upperPond],
 ['花漾花坡',-746,-540,31,flowerSlope],
 ['镜面下塘',-759,-485,45,lowerPond],
 ['听泉看台',-764,-468,15,crescents]
]
export function parkland(town){
 for(const [tag,x,z,radius,draw]of parks){
   const make=lod=>{
      const b=new Build()
      draw(b,lod)
      return b.finish({name:'浅坂 · '+tag+' / '+lod})
   }
   town.store(town.cells.add({id:'qiansaka.estate.'+tag,x,z,y:ground(x,z)+1.012,
      radius,high:52,mid:137,reach:382,base:2,make}))
 }
}
