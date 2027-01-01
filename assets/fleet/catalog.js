import {createVehicle,fleetSizes} from './index.js'
import {createBoat,createDock} from './marina.js'
import {createTransformVehicle} from './transform/index.js'

const road={coupe:'双门轿跑',suv:'越野车',mini:'微型车',scooter:'踏板摩托',hatch:'掀背车',van:'厢式货车',taxi:'出租车',tram:'有轨电车',bus:'低地板公交车',trike:'货运三轮车',ebike:'共享电单车'}
const marine={yacht:'游艇',ferry:'客轮',dock:'浮码头'}
const table=new Map()
function register(id,name,category,factory,options,dimensions){
 table.set(id,Object.freeze({id,name,category,factory,parameters:Object.freeze(options),dimensions}))
}
for(const [kind,name] of Object.entries(road))register(kind,name,'road','createVehicle',{kind,seed:1},fleetSizes[kind])
for(const [kind,name] of Object.entries(marine))register(kind,name,'marine',kind==='dock'?'createDock':'createBoat',kind==='dock'?{seed:1}:{kind,seed:1})
register('transform','三态变形载具','transform','createTransformVehicle',{mode:0})
export const fleetCatalog=Object.freeze([...table.values()])
export function createTransport(id,options={}){
 const recipe=table.get(id)
 if(!recipe)throw new RangeError('Unknown vehicle '+id)
 if(options.seed!=null&&!Number.isSafeInteger(options.seed))throw new RangeError('A whole-number vehicle seed is required')
 switch(recipe.factory){
 case 'createVehicle':return createVehicle({...options,kind:id})
 case 'createBoat':return createBoat({...options,kind:id})
 case 'createDock':return createDock(options)
 default:return createTransformVehicle(options)
 }
}
export {createVehicle,fleetSizes,riderAnchors,driverAnchors} from './index.js'
export {configureFleetLabels} from './atlas.js'
export {createBoat,createDock,createMarina} from './marina.js'
export {createTransformVehicle,ModeSequence,GroundDrive,AeroWing} from './transform/index.js'
