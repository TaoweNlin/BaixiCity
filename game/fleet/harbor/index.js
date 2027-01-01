import {seeded,container} from './common.js'
import {gantryBase,craneBase,warehouseBase,stacks,pipeBase,tankBase,shipBase,turbineBase} from './shapes.js'

import {pipe,tank} from './plant.js'
import {turbine,freighter} from './sea.js'
import {gantry,crane} from './lifts.js'
import {warehouse,yard} from './terminal.js'

// Store dimensions in metres. +Z faces the viewer, +Y is the top, and
// the vessel has its waterline at the same datum as the land assets.
const spec=(name,w,d,h)=>Object.freeze({name,w,d,h})
export const harborSpecs=Object.freeze({
 gantry:spec('集装箱岸桥',38,64,53),crane:spec('回转起重机',19,37,36),
 yard:spec('货场与叉车',30,24,9),warehouse:spec('东屿物流仓库',30,24,12),
 pipe:spec('过街管廊',32,9,11),tank:spec('油品储罐区',43,30,19),
 freighter:spec('沿海集装箱船',24,112,26),turbine:spec('海岸风机',68,15,86)
})
export function buildHarbor(b,{kind='gantry',seed=1,lod=0}={}){
 const n=Math.max(0,Math.min(2,lod|0)),r=seeded(seed>>>0),phase=.291+((seed-1)*.842)%2.094
 switch(kind){
  case 'gantry':
   gantryBase(b,n,r);if(n<2)gantry(b,n,r);b.solid(0,0,11.865,63.676,3.9,27.154,'gantry-girder');break
  case 'crane':
   craneBase(b,n);if(n<2)crane(b,n);b.solid(0,-9.932,11.604,10.226,13.04,0,'crane');break
  case 'yard':
   stacks(b,n,r,container);yard(b,n,r);break
  case 'warehouse':
   warehouseBase(b,n);if(n<2)warehouse(b,n,r);b.solid(1.093,8.276,18.959,2.493,.961,0,'dock');b.solid(0,-2.121,28.061,18.751,10.646,0,'warehouse')
   b.solid(-10.637,8.36,4.753,2.586,4.97,0,'warehouse-office');break
  case 'pipe':
   pipeBase(b,n);if(n<2)pipe(b,n)
   for(const s of [-1,1])b.solid(13.862*s,0,2.38,7.11,9.12,0,'pipe-column')
   b.solid(0,0,28.217,6.527,3.776,6.4,'pipe-span');break
  case 'tank':
   tankBase(b,n);if(n<2)tank(b,n);b.solid(0,0,41.93,28.984,1.121,0,'tank-bund');break
  case 'freighter':
   shipBase(b,n,r);if(n<2)freighter(b,n,r);b.solid(0,-1.158,21.352,97.983,9.2,-1.424,'freighter');break
  case 'turbine':
   turbineBase(b,n,phase);if(n<2)turbine(b,n,phase);b.solid(0,0,5.876,5.876,52.23,0,'turbine');break
  default:throw Error('Unknown port model: '+kind)
 }
 return b
}
