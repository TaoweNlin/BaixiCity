import {arbor} from './arbor.js'
import {plantBed} from '../pipeline/understory.js'
import {seeded,foot} from './kit.js'
import {streetAd,board} from './signals.js'
import {bin,bench,guardRail,shell,streetlight as lamp,vending as dispenser} from '../../assets/street/furniture.js'
export {bin,bench,guardRail,bollard,trafficLight,signalColors,catenary} from '../../assets/street/furniture.js'
const ads={streetAd,board},ink=0x243449
export function streetlight(b,o){return lamp(b,o,ads)}
export function vending(b,o){return dispenser(b,o,ads)}
export function tree(b,{seed=3,size=1,box=true,lite=false}={}){
 if(box){
  b.put(shell,0,.17,0,1.51,.32,1.51,0x8996a4,'concrete')
  b.box(0,.34,0,1.36,.043,1.36,0x47443b,'grate')
  b.solid(0,0,1.45,1.45,.39,0,'planter')
 }else b.solid(0,0,.28,.28,3,0,'tree')
 foot(b,0,0,2.89,2.94)
 arbor(b.at(0,box?.354:0,0),{kind:'elm',seed,size:.629*size,lod:lite?1:0,collision:false,pit:false})
}
export function hedge(b,{w=3,seed=77,lod=0}={}){
 b.box(0,.212,0,w,.41,.81,0x93999e,'concrete')
 b.box(0,.335,0,w+.055,.16,.84,ink,'metal')
 b.box(0,.303,.429,w-.06,.028,.018,0xffcf72,'neon')
 for(const s of [-1,1]){
   b.box(0,.443,s*.392,w+.052,.068,.056,ink,'metal')
   b.box(s*(w*.5-.002),.443,0,.056,.068,.73,ink,'metal')
   if(!lod)b.box(0,.478,s*.392,w+.04,.009,.047,0x7b867c,'metal')
 }
 plantBed(b.at(0,.436,0),{kind:'hedge',length:w-.055,depth:.728,seed,lod,mulch:true})
 b.solid(0,0,w,.88,.72,0,'plant')
}
export function streetCorner(b,{seed=11}={}){
 const p=seeded(seed)
 tree(b.at(-3.65,0,0),{seed})
 bench(b.at(-1.65,0,0),{shade:seed%3})
 streetlight(b.at(.02,0,-.27),{flag:false})
 guardRail(b.at(-1.78,0,-.663),{length:2.66})
 bin(b.at(.641,0,.22))
 vending(b.at(2.14,0,-.04),{tint:p.pick([0xbd4227,0x148795,0x33658f])})
 hedge(b.at(4,0,0),{seed,w:2.06})
}
