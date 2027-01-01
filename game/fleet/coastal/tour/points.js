import * as T from 'three'

// All points are metres in the named parent's space. +Y up, local +Z is
// ahead (ship) or seaward (dock). The waterline is the origin of the ship.
const point=(x,y,z)=>Object.freeze([x,y,z])
const lower=1.34,upper=4.24
const boardPoints=Object.freeze({
 port:point(4.12,lower,0),starboard:point(-4.12,lower,0),
 midway:point(0,lower,0),stairFoot:point(0,lower,-1),stairTop:point(0,upper,-6.22),
 landing:point(0,upper,-7.24),deckWalk:point(1.31,upper,-7.24),promenade:point(1.31,upper,0),
 lowerSeat:point(2.261,lower+.442,3.225),upperSeat:point(2.166,upper+.445,1.489),
 lowerWindow:point(2.981,lower,3.318),upperWindow:point(3.151,upper,.037),
 bow:point(0,lower,9.574),stern:point(0,upper,-9.277),
 helm:point(0,upper,5.225),helmEye:point(0,upper+1.581,5.274),helmTarget:point(0,upper+.753,12.56),
 seatEye:point(2.166,upper+1.178,1.434),seatTarget:point(7.753,upper+.484,5.833),
 bowEye:point(0,lower+1.615,9.574),bowTarget:point(.103,lower+.906,18.66),
 cabinEye:point(2.261,lower+1.182,3.239),cabinTarget:point(8.663,lower+.766,6.081),
 sternEye:point(0,upper+1.614,-9.277),sternTarget:point(0,lower,-25.32),
 wheel:point(0,upper+1.029,5.826)
})
const harbourPoints=Object.freeze({
 approach:point(0,0,0),rampTop:point(0,.48,6.4),wait:point(0,.48,7.562),
 threshold:point(0,.48,9.2),board:point(0,.48,10.98),moor:point(0,-.86,15)
})
export const tourSpec=Object.freeze({
 name:'逐浪号',w:8.4,d:28,l:28,h:9.84,lower,upper,waterY:-.86,
 gate:Object.freeze({x:4.12,z:0,width:2.04}),
 stairs:Object.freeze({x:0,width:1.52,z0:-1,z1:-6.22,y0:lower,y1:upper,steps:18}),
 anchors:boardPoints,
 dock:Object.freeze({w:9.6,rampWidth:3.44,rampLength:6.4,deck:.48,edge:9.2,tip:10.98,
  plankWidth:1.84,offset:15,anchors:harbourPoints})
})
export function nodes(parent,points){
 const anchors={}
 for(const [key,xyz] of Object.entries(points)){
  const node=new T.Object3D()
  node.name='Tour / '+key;node.position.fromArray(xyz)
  anchors[key]=node;parent.add(node)
 }
 return anchors
}
