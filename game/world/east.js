import {PI,Build,seeded,atPoint} from '../library/kit.js'
import {finish} from '../pipeline/finish.js'
import {quayApron} from '../library/podium-floor.js'
import {assets} from '../pipeline/assets.js'
import {RoadMesh} from '../library/avenue.js'
import {roadsLayer,streetscape} from '../library/city-roads.js'
import {seaStops,spanX} from '../library/bay-line.js'
import {arcade,worldPoint} from './atlas.js'
import {roads,quayRoad} from './routes.js'
import {plantBed} from '../pipeline/understory.js'
import {arbor,scatter} from '../library/arbor.js'
import {bench,bin,streetlight,guardRail,bollard} from '../library/street.js'
import {tower} from '../library/architecture.js'
import {palm} from '../library/grove.js'
import {market} from '../library/market/index.js'

function frontage(town){
 // Two singular long-axis silhouettes, deliberately offset from the centre.
 town.placeMany([
  ['beacon.halo',277.861,-77.136,90,34,32.542,45.611,64.38],
  ['beacon.chime',537.58,-38.937,-89.42,26,38.744,34.748,36.484],
  ['beacon.grove',552.771,-74.063,-88.5,6,25.173,18.956,78.19],
  ['habitat.arcade',279.701,-18.168,0,2,28.76,17.92,19.07],
  ['habitat.residence',530.143,-68.242,-89,4,16.328,19.383,24.152],
  ['habitat.arcade',599.86,-27.925,1,4,28.982,27.83,23.71],
  ['habitat.residence',599.548,-58.292,-82,12,24.31,23.412,37.26],
  ['block.residence',598.611,-92.534,180,23,32.861,18.915,undefined,5]
 ])
 // No regular band of identical storefronts. Keep a route through the south
 // blocks, open space between retail units and a plaza around the corner.
 town.placeMany([
  ['corner.orca',346.896,9.517,180,1],
  ['corner.bakery',482.4,11.434,180,2],
  ['habitat.resort',409.628,24.947,-3,32,40.35,27.53,21.535],
  ['block.cafe',442.631,9.688,180,57,17.68,21.863,undefined,4],
  ['habitat.arcade',272.376,23.29,8,8,32.452,20.005,24.579],
  ['habitat.residence',299.069,21.779,-91,6,20.011,17.723,25.614],
  ['block.brick',533.129,10.467,180,28,27.615,22.687,undefined,3],
  ['block.office',557.891,9.956,180,73,21.825,24.053,undefined,5],
  ['habitat.resort',602.081,19.373,-7,15,30.2,19.17,26.47]
 ])
 // North of the boulevard, larger masses sit behind lower residential blocks.
 town.placeMany([
  ['habitat.residence',269.787,-141.161,-6,12,22.53,29.946,39.9],
  ['block.cafe',292.653,-117.215,1,22,18.687,21.11,undefined,4],
  ['habitat.arcade',345.226,-134.53,8,33,28.68,25.762,24.922],
  ['habitat.residence',375.284,-132.111,0,1,20.93,24.024,34.817],
  ['habitat.residence',437.299,-133.661,5,14,29.317,28.14,30.841],
  ['block.residence',469.662,-114.153,-6,4,23.733,23.666,undefined,5],
  ['habitat.arcade',530.022,-129.948,0,12,38,27.39,20.739],
  ['block.library',588.8,-116.932,-4,94,25,26,undefined,5],
  ['habitat.residence',601.674,-155.735,78,7,24,23.548,31.862],
  ['habitat.residence',278.409,-217.069,0,8,27.122,27.291,26.72],
  ['habitat.residence',346.258,-225.237,-7,17,24.947,25.554,56.46],
  ['habitat.residence',450.69,-219.112,23,37,33.543,25.84,36.817],
  ['habitat.arcade',534.736,-219.937,0,5,42.733,38.713,33.13],
  ['habitat.residence',587.124,-221.474,0,9,34.213,30.352,53.014]
 ])
 for(const row of [[369.3,-157.38,0,24,15.83,64,6],[419.658,-156.756,-8,16.05,14.172,44.08,18],
 [467.707,-154.4,4,17.011,15.461,78.216,32],[565.374,-158.709,3,25.09,20.335,43.2,5],
 [377.688,-210.118,-11,21.797,26.844,67.21,4],[419.928,-204.368,0,16.751,20.672,64.681,15]])town.rooftop(...row)
}
function flowerPocket(b,x,z,span,seed,flower=true,direction=0){
 const p=b.at(x,0,z,direction)
 p.box(0,.184,0,span,.41,1.337,0xc4c0ba,'concrete')
 p.box(0,.387,0,span+.025,.076,1.399,0x758181,'metal')
 p.solid(0,0,span,1.342,.522,.0,'plant')
 plantBed(p.at(0,.421,0),{kind:flower?'flower':'hedge',length:span-.176,depth:1.196,size:.862,seed,lod:1,mulch:true})
}
function plaza(b){
 // The belltower sits over a footpath and is framed by a pocket park.
 const p=b.at(517.481,0,-40.37,PI*.5)
 p.box(0,-.052,0,37.13,.094,5.613,0xffffff,finish('granite'))
 for(const x of [-14.081,-9.144,8.441,16.43]){
   const t=p.at(x,0,.614)
   arbor(t,{seed:Math.abs(x*32)|0,kind:x>0?'cherry':'elm',size:x>13?.843:1.021})
 }
 for(const s of [-1,1]){
   const a=p.at(6.424*s,0,-.933,PI)
   bench(a)
   a.box(0,.334,-.725,2.207,.52,.111,0x2d4648,'metal')
 }
 assets.draw(p.at(-2.418,0,.09),'brand.board',{id:1,seed:8})
 flowerPocket(p,13.363,-.712,3.861,34)
 for(const sign of [-1,1])for(let i=0;i<4;i++)bollard(p.at(sign*(3.05+i*1.646),0,-2.44))
}
function park(town){
 const b=new Build(),deck=new Build()
 // Open coastal park. Several longer, unoccupied lawns deliberately
 // contrast the market. Trees cluster around the tables and bicycle stands.
 // The old granite top was higher than the road. Lower only the strip
 // reserved for the turning apron, keeping the promenade contour intact.
 deck.box(454.205,-.131,68.353,415.91,.212,31.28,0xffffff,finish('granite'))
 deck.put(quayApron(),229.375,-.131,68.353,33.75,.212,31.28,0xffffff,finish('granite'))
 const island=b.at(230.795,0,49.163)
 island.box(0,.065,0,10.994,.19,2.838,0x667978,'concrete')
 island.box(0,.184,0,10.75,.086,2.734,0xded6c8,'concrete')
 island.box(0,.222,0,10.218,.058,2.253,0x767752,'stucco')
 island.solid(0,0,10.994,2.838,.261,0,'plant')
 for(const [k,x] of [-3.961,3.736].entries())
   arbor(island.at(x,.25,k?.164:-.074),{kind:k?'cherry':'elm',seed:74+k*29,size:k?.831:.699,lod:1,pit:false})
 plantBed(island.at(0,.25,0),{kind:'hedge',length:5.487,depth:1.868,size:.688,seed:514,lod:1,mulch:true})
 for(const s of [3.69,17.77,31.558]){
   const p=quayRoad.at(s,quayRoad.halfAt(s)+.958)
   streetlight(b.at(p.x,0,p.z,p.yaw+PI),{height:5.287,flag:false})
 }
 // Keep both pier mouths clear. Each gap matches the ramp's real edges.
 const edges=[214,...seaStops.flatMap(p=>[p.x-spanX,p.x+spanX]),662.161]
 for(let i=0;i<edges.length;i+=2){
  const first=edges[i],last=edges[i+1],width=last-first
  deck.box((first+last)*.5,-.491,83.879,width,.968,.472,0xbbc4c6,'concrete')
  deck.solid((first+last)*.5,84.014,width,.243,2.495,-.866,'seawall')
  const n=Math.ceil(width/3.23)
  for(let j=0;j<=n;j++){
   const p=b.at(first+j*width/n,0,83.699)
   p.rod(0,.536,0,.049,1.126,0x274454,'metal')
   if(j<n)for(const y of [.493,.706,1.094])p.line([0,y,0],[width/n,y,0],.033,0x8096a3,'metal')
  }
 }
 const r=seeded(5157)
 for(const [x,z,count,seed] of [[237,62,3,28],[271,70,4,32],[296,64,3,67],[349,69,4,7],[445.241,63.669,3,89],[463.91,61.669,2,32],[480,69,4,6],[551,63,3,2],[611,61,5,42]]){
   const span=count*5.18+1.42
   const t=b.at(x,0,z)
   t.box(0,.073,0,span,.211,5.791,0x788780,'concrete')
   t.box(0,.168,0,span-.369,.063,5.365,0x65855d,'stucco')
   t.solid(0,0,span,5.671,.235,0,'plant')
   for(let i=0;i<count;i++){
     const u=(i+.5-count*.5)*5.081+(r()-.5)*1.633
     const g=t.at(u,.168,(r()-.5)*3.811)
     if(i%3===1&&seed%2===0)palm(g,{seed:seed+i,height:5.896+2.58*r()})
     else arbor(g,{kind:seed===32?'cherry':'elm',seed:seed+i,size:.689+.31*r(),lod:1})
   }
   for(const s of [-1,1]){
     plantBed(t.at(span*.18*s,.219,s*1.917),{kind:'wild',length:span*.483,depth:1.264,size:.847,seed:seed+s,lod:1})
   }
 }
 for(const [x,z,yaw] of [[248.36,79.7,0],[277.163,79.8,.042],[339.7,80.11,0],[359.627,80.74,-.026],[449.905,80.337,0],[500.779,80.718,-.119],[530.436,80.122,0],[605.301,81.03,0]]){
   bench(b.at(x,0,z,yaw),{shade:Math.floor(x%3)})
   if(x<405)bin(b.at(x-1.621,0,z-.096))
 }
 for(const x of [230,249.16,280.931,303.81,342.271,363,390,421.48,452.55,479.44,497.65,534.32,570.2,595.25,623.07])streetlight(b.at(x,0,79.363,PI),{flag:false,height:4.971})
 town.fixed(437.33,67,235,deck.finish({name:'东屿 · 亲水基座'}),Infinity)
 town.fixed(433.744,67,235,b.finish({name:'东屿 · 临海绿洲'}),224)
}
export function eastDistrict(town){
 const lines=roads.roads.filter(line=>line.group==='east')
 const pavement=new RoadMesh()
 town.fixed(429,-79,282,roadsLayer(lines,{name:'东屿 · 路面',pavement,quayRoad}),281)
 town.cells.scene.add(pavement.finish('东屿 · 车道'))
 town.fixed(429,-79,282,streetscape(lines),168)
 town.batch('街区底面',446,-86,302,b=>b.box(444.406,-.298,-104,418.67,.394,376,0xaeadb0,'stone'),Infinity,false)
 frontage(town)
 town.batch('旧海关 · 前庭',517,-41,27,plaza,173)
 park(town)
 const street=town.alley()
 town.batch('白汐湾 · 17 路公交亭',393,54,12,b=>{
   assets.draw(b.at(393.49,0,54.637,PI+.014),'street.bus',{seed:2})
   bin(b.at(397.42,0,54.766,PI))
   assets.draw(b.at(384.913,0,55.612,PI),'detail.flower',{seed:8,w:2.221})
 },142)
 return street
}
