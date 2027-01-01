import {blossom} from '../pipeline/bend.js'
const rad=180/Math.PI
// A merchant row has three very different frontage rhythms: open market,
// bookshop grove, and a quieter school end. Values below are measured along
// the bend. Sidewalk clearance and setbacks are independent of plot widths.
export const plots=[
 {side:1,start:-84,lots:[
  [-58.3,'office',6,.43,20.7],[-38.4,'cafe',3,1.38,19.4],[-16.51,'brick',6,.11,22.3],
  [6.82,'residence',4,.78,21.1],[33.17,'library',5,.17,23.4],[55.61,'arcade',3,1.14,20.9],
  [84,'metro',8,.33,23.7]]},
 {side:-1,start:-82.295,lots:[
  [-60.63,'library',4,.21,21.7],[-32.76,'office',8,.95,22.5],[-12.44,'cafe',3,.32,18.1],
  [9.721,'arcade',5,1.66,13.357],[32.89,'residence',4,.382,14.714],[61.31,'metro',7,.12,17.387],
  [80.694,'brick',3,.777,19.6]]}
]
// Every stand of trees leaves the nearest entries, crosswalks, canopies,
// wire poles and emergency lane open. A pair is a continuous crown at noon.
export const plantings=[
 [1,'elm',[[-76.45,.81],[-70.412,.647],[-36.97,.825],[-33.21,.715],[-9.071,.681],[4.71,.94],[11.503,.713],[49.531,.88],[55.245,.74],[71.377,.917]]],
 [1,'cherry',[[-54.345,.967],[-48.27,.809],[-44.142,.731],[19.44,.816],[28.568,.975],[34.082,.697],[59.826,.911]]],
 [-1,'elm',[[-68.531,.966],[-60.928,.722],[-54.61,.789],[-27.523,.912],[-14.617,.864],[4.914,.721],[9.182,.844],[20.398,.749],[55.614,.861],[75.171,.832]]],
 [-1,'cherry',[[-49.281,.769],[-44.025,.956],[-34.351,.727],[-5.653,.839],[26.653,.819],[39.424,.958],[43.317,.735],[68.242,.821]]]
]
export function frontages(seed=34){
 const out=[]
 for(const {side,start,lots} of plots){
  let a=start
  for(const [i,[end,kind,levels,setback,depth]] of lots.entries()){
   const t=blossom.lot(a,end,-side*(blossom.origin+setback),side,depth)
   // The north row shares one signed pedestrian passage from the bus
   // platform into the night market. Hold both outside corners in place.
   if(side===1&&(kind==='brick'||kind==='residence')){
     const loss=kind==='brick'?1.637:1.195
     const dx=kind==='brick'?-.5*loss:.5*loss
     t.w-=loss;t.x+=dx*Math.cos(t.yaw);t.z-=dx*Math.sin(t.yaw)
   }
   const salt=seed+(side<0?3123:0)+i+4
   out.push({...t,a,end,kind,levels,setback,side,seed:salt})
   a=end
  }
 }
 return out
}
export function homes({seed=34,palette=0}={}){
 const items=[{asset:'road.blossom',at:[0,0,0]}]
 function put(asset,x,z,yaw=0,options={},y=0){
   const p=blossom.at(x,z-blossom.origin)
   items.push({asset,at:[p.x,y,p.z],yaw:yaw+p.yaw*rad,options})
 }
 for(const p of frontages(seed)){
  items.push({asset:'block.'+p.kind,at:[p.x,0,p.z],yaw:rad*p.yaw,options:{w:p.w,d:p.d,levels:p.levels,seed:p.seed}})
  for(const f of fittingsFor(p))items.push(f)
 }
 let i=0
 for(const [side,kind,group] of plantings)for(const [s,size] of group){
   const d=.117*Math.sin(s*7.19)
   put('detail.pit',s,blossom.origin-side*(5.124+d),side<0?180:0,{kind,size,seed:17+seed+(i++*13)%123})
 }
 // The west end is quiet. Give the office and adjacent coffee shop separate
 // groups. Narrow figures and bins stay at the edge of the clear walking band.
 put('street.cycles',-76.93,.91,-4,{seed:2})
 put('detail.flower',-73.129,.379,6,{seed:3,w:1.626})
 put('fixture.bin',-70.346,.276,15)
 put('detail.water',-59.033,4.551)
 put('street.cafe',-50.352,.583,0,{seed:5})
 put('brand.board',-46.822,.917,33,{id:0,seed:3})
 put('detail.flower',-44.724,.461,-7,{seed:27,w:1.551})
 put('market.books',-65.364,18.051,164,{seed:3})
 put('street.cycles',-47.615,18.558,187,{seed:7})
 put('brand.board',-43.812,18.33,166,{id:6,seed:19})
 put('fixture.bin',-41.862,18.632,180)
 put('fixture.seat',-59.113,14.883,180)
 // Logistics and bus stop are entangled with the brick merchant, opposite a
 // shop with a projecting sign. Leave both sides of the pole at -24.8 clear.
 put('street.bus',-18.1,3.864,0,{seed:5})
 put('street.locker',-26.171,.139,0,{seed:7})
 put('fixture.bin',-22.147,4.277,8)
 put('detail.flower',-31.06,.417,-4,{seed:12})
 put('street.cafe',-24.873,18.364,183,{seed:9})
 put('brand.board',-21.46,17.949,218,{id:0,seed:9})
 put('detail.water',-27.224,17.965,180)
 put('detail.flower',-15.97,18.682,175,{seed:25})
 // Near the bend, stack small signs in front of the canopy and bicycles by
 // the shop windows. Preserve both near corners as open sight lines.
 put('brand.board',-5.941,.824,13,{id:2,seed:1})
 put('street.cycles',3.24,.764,-3,{seed:4})
 put('detail.water',-3.535,4.484)
 put('detail.flower',6.227,.567,8,{seed:6,w:1.304})
 put('street.kiosk',-1.77,18.146,180,{seed:7})
 put('brand.board',1.473,18.027,219,{id:4,seed:14})
 put('fixture.bin',-4.428,18.261,158)
 put('detail.flower',3.693,18.96,179,{seed:9})
 put('fixture.seat',6.539,14.868,-2)
 // Book and fruit displays occupy only part of the storefront. The tree in
 // front frames a pocket of open pavement instead of a row of advertisements.
 put('street.cafe',13.75,.711,-3,{seed:6})
 put('brand.board',18.681,.826,-14,{id:6,seed:12})
 put('market.books',21.847,.984,16,{seed:4})
 put('market.citrus',32.364,1.062,-9,{seed:2})
 put('street.utility',36.417,.376)
 put('detail.water',40.337,4.447)
 put('street.works',32.46,15.017,180)
 put('street.guard',24,18.282,183,{seed:2})
 put('street.cycles',19.641,18.654,174,{seed:11})
 put('detail.flower',16.225,18.797,169,{seed:32,w:1.403})
 put('fixture.bin',23.025,14.887,180)
 // East station. Waiting area, service hardstand, long uncluttered ramp to
 // the crossing. Occupation does not repeat at each lot boundary.
 put('street.taxi',52.172,15.034,180,{seed:1})
 put('detail.flower',59.314,18.456,183,{seed:41,w:2.13})
 put('street.cycles',64.914,.619,7,{seed:13})
 put('detail.flower',68.736,.827,-16,{seed:3,w:1.837})
 put('brand.board',62.156,18.576,154,{id:4,seed:7})
 put('detail.water',69.188,14.639,180)
 put('vehicle.mini',-7.54,12.031,-90,{seed:81},-.078)
 put('vehicle.suv',-19.19,11.91,-90,{seed:3},-.078)
 put('vehicle.van',-26.15,7.42,90,{seed:1},-.078)
 put('vehicle.hatch',47.61,7.42,90,{seed:18},-.078)
 for(const [x,near,h] of [[-66.073,1,5.71],[-53.31,0,5.923],[-30.024,1,5.39],[-17.27,0,6.24],[-1.03,1,5.92],[13.94,0,5.562],[25.56,1,5.44],[46.41,0,6.28],[67.973,1,5.7]]){
  put('fixture.lamp',x,near?4.957:14.193,near?0:180,{flag:false,height:h,color:near?0xffd498:0xffe3b3})
 }
 return {version:1,name:'杏花里 · 弧形商街',items}
}

export function fittingsFor(p){
 const items=[]
 const dir=p.side,r=p.yaw,c=Math.cos(r),s=Math.sin(r)
 const mount=(asset,x,y,z=-1.497,id=p.seed)=>{
   const at=[p.x+c*x+s*z,y,p.z-s*x+c*z]
   items.push({asset:'market.'+asset,at,yaw:rad*p.yaw,options:{seed:id}})
 }
 const flight=(x,n)=>{
   for(let k=0;k<n;k++)mount('escape',x,4.912+3.24*k)
   mount('deck',x,4.912+3.24*n)
 }
 if(p.kind==='brick')flight(dir===1?3.716:4.41,p.levels-2)
 else if(p.kind==='residence'){
   if(dir>0)flight(-4.375,2)
   mount('rack',3.638,4.927,-2.117,dir>0?1:0)
   if(dir<0)mount('rack',3.638,8.167,-2.117,0)
 }else if(p.kind==='cafe'&&dir<0){
   mount('rack',-5.522,5.076)
 }else if(p.kind==='library'){
   mount('rack',dir<0?-4.13:-5.28,7.968,-.985)
 }
 return items
}
