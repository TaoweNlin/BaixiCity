// The freight pontoon uses the city's three metre axes.  The stamped bay
// numbers, paths, covers, shot proxies and small map share this survey.
export const X0=696,Z0=102,FLOOR=.32,WIDTH=32,LENGTH=122
export function point(s,r,yaw=Math.PI/2){
 return {x:X0+s,y:FLOOR,z:Z0+r,s,r,yaw}
}
export const gates=[point(38,-3.5),point(80,4)]
export const checkpoints=[point(3,0),point(41,-3.5),point(83,4)]
// All apron orders, including the reserve patrol's rally points, are in deck
// coordinates. The near side of each bumper is left clear for a player rush.
export const apronPlan={
 // Switches mounted on the west faces of the cold store and substation.
 // They can be reached from an attached post as well as on foot.
 link:point(8.53,-8.04),winch:point(7.22,6.97),
 sling:point(18.1,7.58),rail:point(13.61,7.9),
 relay:point(21.31,-2.66),
 supply:point(20.18,-2.66),
 left:[point(7.32,-10.27),point(6.03,-5.73)],
 right:[point(20.49,3.77),point(12.68,4.62),point(6.27,4.77)]
}
export const markers={start:checkpoints[0],checkpoints,gates,apron:apronPlan,
 terminal:point(73,4),boss:point(114,0,-Math.PI/2),exit:point(118,-5),
 boarding:point(3,-14,0),coast:{x:699,y:.107,z:83.6,yaw:0}}
const patrol=points=>points.map(([s,r])=>point(s,r,-Math.PI/2))
export const spawns=[
 patrol([[19.6,.12],[23.006,3.83],[18.28,-10.63],[29.126,.752],
    [20.84,-11.88],[26.44,10.77],[33.49,-10.43],[35.11,6.67],[15.59,9.12]]),
 patrol([[55.2,-.27],[57.4,7.18],[60.24,-4.74],[63.33,-9.57],
    [69.77,3.93],[68.02,-2.61],[71.1,-11.81],[73.49,11.62],[53.56,-12.65]]),
 patrol([[97.44,.48],[99.22,-7.96],[110.47,4.39],[109.22,-4.54],
    [115.72,-9.78],[114.76,10.96],[119.59,4.32],[95.93,-6.72],[98.55,11.89]])]
// Points reachable while steering around the fixed equipment. The two tracks
// of each leg approach the same safety shutter from different directions.
export const lanes=[
 [patrol([[3,0],[4.9,-11.8],[19.6,-11.8],[27.97,-11.8],[28.2,-4.85],[34,-4.75],[38,-3.5]]),
  patrol([[3,0],[5,12.43],[18.4,12.41],[26.04,12.9],[36,12.9],[36,-3.5],[38,-3.5]])],
 [patrol([[41,-3.5],[41.7,-12.75],[56.58,-12.75],[66.2,-12.4],[67.63,-6.19],[73,-4.3],[73,4]]),
  patrol([[41,-3.5],[41.6,12.87],[55,12.87],[63.8,12.87],[71.61,12.87],[73,4]])],
 [patrol([[83,4],[84.64,-12.92],[94,-13.36],[108,-13.36],[118,-12.92],[118,-5]]),
  patrol([[83,4],[85.6,12.76],[97,12.76],[113,12.76],[118,12.76],[118,-5]])]
]
export function makeSolids(){
 const list=[]
 function box(id,s,r,w,d,h,kind,style,m={}){
  const cover=kind==='low'||kind==='high'||kind==='crate'
  const data={...point(s,r,0),id:'quay.'+id,w,d,h,kind,style,active:true,cover,
    zone:s<38?0:s<80?1:2,...m}
  list.push(data);return data
 }
 let wi=0,bi=0
 const crate=(s,r)=>box('packing.'+(wi++),s,r,1.26,1.22,1.063,'crate','case')
 const barrel=(s,r)=>box('fuel.'+(bi++),s,r,.69,.69,1.022,'barrel','fuel')
 const rail=(id,s,r,d,style='bumper',across=false)=>box(id,s,r,across?d:1.04,across?1.04:d,1.063,'low',style)
 const cargo=(id,s,r,w,d,paint,stack=false,reefer=false)=>box(id,s,r,w,d,stack?5.132:2.566,'high','container',{paint,stack,reefer})
 const machine=(id,s,r,w,d,h=2.28)=>box(id,s,r,w,d,h,'high','machine')
 // 01  Arrival apron. The initial orange fence covers a clear straight
 // approach. Refrigerated stock and a switch house split the side paths.
 rail('a.stop',7.24,.43,4.43)
 crate(7.41,-3.52)
 machine('a.substation',9.18,6.97,3.92,2.82)
 cargo('a.reefer',12.65,-8.04,8.24,2.46,0xe1efef,false,true)
 rail('a.pallet',16.58,-2.79,3.41,'rolls')
 crate(14.48,2.79);crate(15.83,2.79)
 barrel(16.64,1.29)
 const hoist=apronPlan.sling
 cargo('a.blue',hoist.s,hoist.r,2.52,6.11,0x11769f).hoist=true
 rail('a.sill',apronPlan.rail.s,apronPlan.rail.r,3.46)
 for(const side of [-1,1])box('a.stanchion.'+side,hoist.s,hoist.r+3.48*side,.74,.51,6.59,'wall','stanchion')
 rail('a.cart',21.96,3.97,4.07,'hauler')
 cargo('a.stacks',25.62,-6.98,2.51,6.85,0xd4572c,true)
 crate(20.7,-7.89);barrel(22.69,-6.87)
 barrel(23.34,1.18);barrel(24.14,1.31)
 // The aid station protects the last crossing before the pump house. Its
 // opposite fork opens onto the fuel rack and the narrow blue-container cut.
 rail('a.relay',apronPlan.relay.s,apronPlan.relay.r,2.86)
 rail('a.lift',22.41,9.75,3.37,'hauler')
 machine('a.pump',27.53,2.08,2.14,3.35,2.32)
 box('a.dispatch',27.06,-1.49,1.26,1.22,1.063,'crate','case')
 box('a.reserve',27.97,-.19,.69,.69,1.022,'barrel','fuel')
 rail('a.cross',30.43,-1.83,4.45)
 rail('a.rails',28.53,6.13,3.26,'rolls',true)
 cargo('a.long',31.62,9.54,6.34,2.49,0x345783)
 crate(30.84,-8.84);barrel(32.37,-6.82)
 // 02  A paired overhead transfer track, two central machinery islands,
 // and ample clearance around the customs terminal on the eastern end.
 rail('b.stop',44.78,-3.58,4.16)
 machine('b.ups',46.29,2.87,3.22,3.38,2.47)
 cargo('b.cold',49.7,-8.83,7.55,2.49,0x25839d,false,true)
 crate(48.67,-.86);barrel(49.15,-2.17)
 cargo('b.east',50.42,9.16,6.6,2.46,0xdb5525,true)
 rail('b.belt',53.73,-.45,3.89,'hauler')
 rail('b.packs',55.24,6.69,3.79,'rolls')
 barrel(55.94,3.86);crate(55.66,-6.1)
 machine('b.sort',58.15,-4.24,2.05,3.94)
 rail('b.rail',61.81,-9.82,3.47)
 barrel(63.28,-7.52);barrel(64.08,-7.14)
 cargo('b.hulk',62.16,7.41,2.53,6.63,0x2d5176)
 machine('b.spool',65.67,.19,2.45,3.27)
 crate(63.23,-1.36);crate(63.23,.01)
 rail('b.stop2',68.34,4.12,3.7)
 cargo('b.cabin',72.53,-8.11,7.48,2.51,0xcd4929)
 crate(69.75,8.79);barrel(71.24,9.01)
 box('console',74.96,4,1.58,2.19,2.25,'high','console')
 // 03  Ring around the main cargo crane. Keep a deliberate turning circle
 // around (101,0) and a clear path for the machine-gunner at (114,0).
 rail('c.stop',87.41,3.88,4.46)
 cargo('c.stock',89.74,-4.29,2.51,6.57,0x186595)
 crate(91.81,-3.36);barrel(92.28,-1.89)
 rail('c.port',94.91,-8.58,3.85,'rolls',true)
 rail('c.stop2',95.85,1.69,3.72,'hauler')
 machine('c.cabinet',96.34,7.59,2.4,3.57)
 barrel(97.24,4.1);crate(98.73,6.86)
 for(const s of [100.94,109.22])for(const side of [-1,1]){
    box('leg.'+s+'.'+side,s,10.62*side,2.21,2.04,3.55,'high','gantry')
 }
 rail('c.port2',101.82,-6.21,4.32)
 barrel(103.15,-3.32);crate(104.16,-5.93)
 rail('c.pallet',104.45,5.88,3.77,'rolls',true)
 cargo('c.teal',108.05,3.87,2.53,6.13,0x13949a)
 rail('c.rail',107.72,-4.18,3.55)
 barrel(110.76,1.66);barrel(111.5,1.97)
 crate(111.12,6.02)
 rail('c.rear',113.98,-9.91,3.08,'hauler')
 crate(114.3,8.28);barrel(116.18,8.56)
 box('recorder',119.65,-5,1.36,1.86,1.43,'wall','recorder')
 // Side walls meet the shutter without gaps or climbable lips.
 for(const [i,g] of gates.entries()){
   const low=g.r-4,high=g.r+4
   box('g'+i+'.L',g.s,(low-16)/2,1.33,16+low,7.26,'wall','portal',{side:-1,gateIndex:i})
   box('g'+i+'.R',g.s,(high+16)/2,1.33,16-high,7.26,'wall','portal',{side:1,gateIndex:i})
   box('g'+i,g.s,g.r,.38,8,5.21,'gate','shutter',{gateIndex:i})
 }
 for(const side of [-1,1]){
   box('side.'+side,59,15.72*side,40.67,.56,7.25,'wall','shed',{side})
   box('edgeA.'+side,18.7885,15.88*side,37.093,.24,1.096,'wall','edge',{side})
   box('edgeC.'+side,101.2115,15.88*side,41.093,.24,1.096,'wall','edge',{side})
 }
 box('edgeW',.121,0,.242,32,1.096,'wall','edge')
 box('edgeE',121.879,0,.242,32,1.096,'wall','edge')
 return list
}
