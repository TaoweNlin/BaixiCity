import {staged} from '../pipeline/approach.js'
import {Build,PI,TAU,drawOnce,seeded,decalText as txt,foot} from '../library/kit.js'
import {assets} from '../pipeline/assets.js'
import {arbor} from '../library/arbor.js'
import {palm} from '../library/grove.js'
import {finish} from '../pipeline/finish.js'
import {plantBed} from '../pipeline/understory.js'
import {glowTube} from '../library/letters.js'
import {vending,bench,bin,bollard} from '../library/street.js'
import {seasideStation} from './atlas.js'
const ink=0x183349,steel=0x61797a,cream=0xf5e5c9,teak=0x8d5137,brass=0xdc994c
const draw=(b,id,options={})=>assets.draw(b,id,options)
function stage(b,w,d){
  b.box(0,-.028,0,w,.073,d,0xffffff,finish('quay'))
  for(let s of [-1,1]){
    b.box(s*(w/2-.076),.01,0,.146,.014,d,teak,'wood')
    b.box(0,.011,s*(d/2-.076),w-.317,.015,.146,teak,'wood')
    b.box(s*(w/2-.164),.009,0,.032,.012,d-.303,brass,'metal')
  }
}
function strand(b,x,z,x2,z2,height=3.951,flags=false){
 const t=Math.atan2(z-z2,x2-x),w=Math.hypot(x2-x,z2-z)
 const q=b.at((x+x2)*.5,0,(z+z2)*.5,t)
 draw(q,'coast.chain',{start:height,end:height+.28,width:w,flags,seed:Math.floor(x)%13,sag:Math.min(.99,.068*w)})
 for(const s of [-1,1]){
   const post=q.at(s*w*.5,0,0),h=height+(s>0?.28:0)
   post.rod(0,h*.5,0,.048,h+.17,steel,'metal')
   for(const k of [.291,1.643,h-.23,h+.052])post.rod(0,k,0,.077,.058,brass,'coat')
   post.rod(0,.122,0,.113,.242,ink,'metal')
   post.put('ball',0,h+.137,0,.134,.146,.134,cream,'coat')
   post.solid(0,0,.197,.197,h,0,'lamp')
 }
}
function boxwood(b,seed=1,w=3,roses=false,depth=.893){
 const base=seed%2?0x416158:0x934f32
 b.box(0,.257,0,w,.493,depth,base,'wood')
 for(const side of [-1,1]){
   for(const y of [.079,.422]){
     b.box(0,y,.5*depth*side,w+.073,.049,.063,ink,'metal')
     b.box(w*.5*side,y,0,.049,.049,depth+.22,ink,'metal')
   }
 }
 b.box(0,.521,0,w+.161,.071,depth+.091,cream,'stone')
 b.box(0,.551,0,w-.081,.031,depth-.114,0x4c3731,'solid')
 plantBed(b.at(0,.54,0),{kind:roses?'flower':'wild',length:w-.106,depth:depth-.11,size:roses?.771:.64,seed,lod:1})
 b.solid(0,0,w+.09,depth+.064,.804,0,'plant')
 foot(b,0,0,w+.912,1.672)
}
function woodWalk(b){
 const x=seasideStation.x
 // The deck joints have two distinct directions. The public walking band
 // maintains a clear 3.3 m track even across the cafe and record entrances.
 for(const [cx,cz,w,d] of [[379,71.713,21.81,5.858],[426.976,71.418,17.721,6.137],[405.832,79.966,10.435,5.029],[381.014,79.971,12.583,4.63]]){
   stage(b.at(cx,0,cz),w,d)
 }
 b.box(400.811,-.027,75.864,100.738,.066,2.115,0xffffff,finish('bricks'))
 b.box(x,-.031,71.11,6.938,.079,25.6,0xffffff,finish('sandstone'))
 for(const s of [-1,1])b.box(x+3.584*s,-.031,70.41,.166,.078,26.951,0xb3a99d,'stone')
 for(const [sx,sz,l] of [[398.771,56.672,7.376],[397.322,60.161,3.41],[x,71.974,23.65]]){
   b.box(sx,.0087,sz,sz===60.161?l:.323,.015,sz===60.161?.323:l,0xffe2a5,finish('guide'))
 }
 for(const [px,pz] of [[x,60.161],[398.771,60.161],[x,75.897],[x,83.48]]){
    b.box(px,.012,pz,.637,.018,.637,0xffe3a1,finish('alert'))
 }
}
function routeSign(b){
 const a=drawOnce('海滨导向 / 17',1024,596,(g,w,h)=>{
   g.fillStyle='#132840';g.fillRect(0,0,w,h)
   g.strokeStyle='#74c9bf';g.lineWidth=6;g.strokeRect(15,14,w-30,h-28)
   for(let j=0;j<3;j++){
     const y=j*188+109
     const c=['#fed078','#69eada','#ffb8a8'][j]
     txt(g,['↑','←','→'][j],111,y,136,c,149,900,'Arial')
     txt(g,['滨海线 · 晴屿栈桥','唱片街 · 灯塔面包','潮汐焙所'][j],235,y-16,76,'#f4f7fa',730,800,'Microsoft YaHei','left')
     txt(g,['BAY LINE   /   QINGYU PIER','NEEDLE CLUB   /   PHARE BAKERY','TIDAL COFFEE'][j],239,y+47,27,c,639,700,'Arial','left')
     if(j){g.fillStyle='#365266';g.fillRect(53,y-94,905,3)}
   }
 },{bright:1.126})
 b.rod(0,1.728,0,.081,3.458,ink,'metal',0,0,true)
 b.rod(0,.186,0,.174,.342,steel,'coat')
 b.box(0,2.869,0,2.129,1.252,.154,ink,'coat')
 b.plane(0,2.869,.079,2.073,1.197,0xffffff,a)
 b.box(0,3.522,0,2.176,.044,.195,0x6bdfd3,glowTube())
 b.solid(0,0,.247,.257,3.439,0,'lamp')
}
function* terrace(b,lod){
 const add=(x,z,a,id,options)=>draw(b.at(x,.015,z,a),id,{...options,lod})
 const table=(x,z,yaw,seed,chairs=3,shade=true)=>add(x,z,yaw,'coast.patio',{seed,chairs,shade})
 const chair=(x,z,yaw,seed)=>add(x,z,yaw,'coast.chair',{seed,interact:true})
 yield table(370.341,71.913,.238,0)
 yield table(374.322,72.263,-.513,5,2)
 yield table(376.963,70.169,.336,3,2,false)
 yield table(384.544,71.445,.863,2)
 yield table(388.183,72.663,-.376,5,2,false)
 yield table(420.261,70.548,1.181,2,2)
 yield table(424.791,73.01,-.746,1,3)
 yield table(430.721,70.869,.851,16)
 yield table(433.653,72.87,.54,7,2,false)
 yield table(407.771,79.656,.155,3,2)
 for(const [x,z,t,seed] of [[378.124,79.713,.096,1],[379.31,79.726,-.214,2],[383.146,79.389,.151,2],
  [402.192,79.52,.165,2],[403.247,79.69,-.296,2],[431.446,79.758,.079,3]]){
    yield chair(x,z,t,seed)
 }
 yield add(376.569,79.566,0,'coast.parasol',{seed:0})
 yield add(384.082,79.343,.47,'coast.parasol',{seed:2})
 // The quay has three utility clusters, with long empty waterfront gaps.
 for(const [x,z] of [[388.795,83.23],[409.627,83.194],[449.763,83.207],[580.391,83.198],[600.218,83.225]]){
    yield add(x,z,PI,'coast.belt',{seed:Math.floor(x)})
 }
 yield add(407.796,69.863,-.164,'market.books',{seed:4})
 yield add(402.083,62.476,-PI*.5,'street.cycles',{seed:2})
 yield add(368.116,61.961,-.205,'street.kiosk',{seed:5})
 yield add(437.977,61.738,-1.439,'street.locker',{seed:3})
 yield add(435.695,66.257,-.471,'street.cycles',{seed:3})
 yield add(332.437,66.713,.647,'market.citrus',{seed:6})
 yield add(538.022,65.89,-.331,'street.cafe',{seed:3})
 yield add(557.387,80.228,.326,'street.cycles',{seed:4})
 yield add(572.794,66.867,.457,'market.books',{seed:5})
 yield add(597.79,70.423,-.723,'street.cafe',{seed:2})
}
export function dressEsplanade(town){
 town.batch('晴屿 · 码头铺面',400,66.64,56,woodWalk,Infinity,false)
 town.batch('晴屿 · 前庭',400,66.64,56,b=>{
   routeSign(b.at(399.512,0,66.593,PI))
   strand(b,369.863,68.605,378.221,68.701,4.467,true)
   strand(b,369.882,74.318,377.271,74.335,4.245,false)
   strand(b,381.977,74.327,389.462,74.404,4.076,false)
   strand(b,418.409,74.269,435.629,74.288,4.29,true)
   strand(b,418.481,68.151,433.12,68.238,3.969,false)
   strand(b,402.146,71.989,408.714,72.405,3.838,true)
   for(const [x,z,yaw,seed,w,roses] of [
     [375.361,68.373,.082,11,3.138,true],[387.427,68.511,.018,8,3.221,false],
     [389.698,70.716,PI*.5,5,2.761,true],[405.12,69.261,.047,2,2.917,true],
     [409.974,72.603,-.036,4,2.838,false],[415.658,70.771,-.48,11,2.486,true],
     [418.327,71.71,1.63,2,3.556,false],[433.78,69.181,-.129,7,2.423,true],
     [422.379,68.202,.121,4,2.284,true],[402.563,78.083,0,9,2.211,true],
     [382.69,78.058,0,14,3.771,false],[374.388,79.872,PI*.5,13,3.037,true],
     [389.481,56.834,0,2,3.055,false],[404.316,57.518,.063,5,2.95,true],
     [425.835,55.209,-.058,6,3.076,false],[428.96,55.38,-.048,23,2.814,true]
   ])boxwood(b.at(x,.023,z,yaw),seed,w,roses)
   for(const [x,z,kind,seed,size] of [[388.192,63.394,'cherry',31,.998],[402.252,68.402,'elm',32,.847],[434.813,77.969,'cherry',15,.778],[412.739,78.616,'palm',13,1.08],[377.488,77.927,'palm',24,.943],[365.423,72.418,'palm',17,.97],[386.781,59.743,'elm',17,.779]]){
     if(kind==='palm')palm(b.at(x,0,z),{seed,height:6.28*size})
     else arbor(b.at(x,0,z),{kind,seed,size})
   }
   for(const [x,z,yaw] of [[388.696,58.088,-2.719],[419.093,58.439,2.956],[406.392,70.559,-.324],[386.554,78.671,1.342],[415.872,71.85,.348]])bin(b.at(x,0,z,yaw))
   for(let i=0;i<4;i++)bollard(b.at(391.845+2.604*i,0,81.291))
   vending(b.at(419.126,0,60.146,PI-.126))
 },166)
 const build=staged(function* (lod){
  const b=new Build()
  yield* terrace(b,lod)
  return b.finish({name:'外摆 · 伞下的花市'})
 })
 town.store(town.cells.add({id:'外摆',x:461,z:74,radius:142,reach:176,base:1,high:32,make:build}))
}
