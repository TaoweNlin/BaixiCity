import {Forge,streetMaterial} from '../../../actors/streetside/forge.js'
import {parkingY,plan} from './plan.js'
import {paint,striping} from './striping.js'
import {face,panel} from './signs.js'
import {groundwork,shortBay} from './furniture.js'
import {chargeBay} from './charge.js'
import {freightBay} from './freight.js'
export {parkingLayout,parkingY} from './plan.js'

const cache=new Map()
const make={short:shortBay,ev:chargeBay,loading:freightBay}
function template(kind,lod){
 const key=kind+'-'+lod
 let record=cache.get(key)
 if(record)return record
 const builder=new Forge(lod>0)
 groundwork(builder,kind,lod)
 make[kind](builder,lod)
 panel(builder,kind,lod)
 const {main,pane}=builder.done()
 main.name='parking.'+key
 if(pane)pane.name='parking.shade.'+key
 record={main,pane,mark:striping(kind,lod)}
 cache.set(key,record)
 return record
}

// Collision extents stay identical in all graphic tiers. The tyre stops are
// deliberately under the bumper and only block vehicles (BIKE mask = 4).
// A person may step over 97 mm of rubber without hitting an invisible wall.
function obstacles(t,kind){
 const info=plan[kind]
 for(const x of info.centres)for(const side of [-1,1]){
   t.solid(x+side*info.track,info.stop,.596,.198,.097,0,'parking.stop')
   t.boxes.at(-1).mask=4
 }
 t.solid(0,-2.747,8.34,.28,kind==='ev'?.144:.657,0,'parking.rail')
 if(kind==='ev'){
  for(const side of [-1,1]){
   t.solid(3.784*side,-2.229,.514,.553,3.223,0,'parking.pillar')
   t.solid(.628*side,-1.086,.223,.223,.75,0,'parking.guard')
  }
  t.solid(0,-1.799,1.53,.794,1.904,0,'parking.charger')
  t.solid(0,-1.171,8.19,3.238,.451,2.941,'parking.canopy')
  t.solid(0,.398,2.315,.155,.564,2.413,'parking.sign')
 }else if(kind==='short'){
  t.solid(3.75,-2.364,.646,.494,2.555,0,'parking.kiosk')
  t.solid(-2.434,-2.734,2.762,.192,.678,2.02,'parking.sign')
  for(const x of [-3.137,-1.731])t.solid(x,-2.787,.098,.102,1.89,.144,'parking.upright')
 }else{
  const a=t.at(3.159,0,-1.467,-.077)
  a.solid(0,0,1.264,1.06,1.261,0,'parking.pallet')
  a.solid(0,.8,.742,.628,.426,0,'parking.forks')
  a.solid(0,1.337,.438,.717,.792,.417,'parking.handle')
  for(const x of [2.439,3.643])t.solid(x,-2.786,.098,.102,1.891,.144,'parking.upright')
  t.solid(3.043,-2.727,2.181,.196,.551,2.004,'parking.sign')
  t.solid(3.673,1.94,.42,.42,.654,0,'parking.cone')
  t.solid(2.742,1.87,.42,.42,.654,0,'parking.cone')
 }
}

// Author on flat ground, x = ±4.2, z = ±2.9. The positive-z edge is the
// open drive. All vehicle meshes and their collisions belong to the host.
export function buildParking(b,{kind='short',seed=1,lod=0}={}){
 if(!Object.hasOwn(plan,kind))throw RangeError('Unknown parking type '+kind)
 const tier=Math.min(2,Math.max(0,lod|0))
 const {main,pane,mark}=template(kind,tier)
 const t=b.at(0,parkingY,0)
 const swatch=[0x676b75,0x626873,0x616974,0x666d76]
 t.box(0,-.06,0,8.4,.12,5.8,swatch[(seed|0)&3],'asphalt')
 t.put(mark,0,.0058,0,1,1,1,0xffffff,paint)
 t.put(main,0,0,0,1,1,1,0xffffff,streetMaterial(false,tier))
 if(pane)t.put(pane,0,0,0,1,1,1,0xffffff,streetMaterial(true))
 face(t,kind)
 // A single existing tiled light per site under the luminous trim. No
 // three.js light object or per-frame search is created by the asset.
 if(kind==='ev')t.anchor('light',0,2.697,-.633,0,{power:6.764,reach:5.164,color:0xa9f4ed,fixture:'canopy'})
 else if(kind==='short')t.anchor('light',3.747,1.746,-1.954,0,{power:1.246,reach:2.131,color:0xc4eeff,fixture:'canopy'})
 else t.anchor('light',3.043,2.437,-2.352,0,{power:2.597,reach:3.086,color:0xffdb9b,fixture:'canopy'})
 obstacles(t,kind)
 return b
}
