import {createLampIndex} from '../pipeline/lamp-index.js'
import {enabled} from '../estuary/plan.js'
import {createInletTraffic} from '../estuary/rail.js'
import * as T from 'three'
import {shopRow} from '../library/coast/route.js'
import {coastShopAnchors} from '../library/coast/retail.js'
import {Build,atPoint,PI,TAU,seeded,foot} from '../library/kit.js'
import {upper,tower,windowGlass,skins} from '../library/architecture.js'
import {board,streetAd,sign,ledPanel,brands} from '../library/signals.js'
import {streetCorner,tree,bench,hedge,streetlight,guardRail,vending,catenary,bin,bollard} from '../library/street.js'
import {crossing,lane,paving} from '../library/roads.js'
import {track,station,stops} from '../library/transit.js'
import {createShop,shopKeys} from '../shops/index.js'
import {createVehicle} from '../fleet/index.js'
import {createCityTraffic} from './traffic.js'
import layout from './blocks.json'
import {districtLayers} from './district.js'
import {radial} from '../pipeline/detail.js'
import {expansion} from './ring.js'
import {installBedSurvey} from '../fleet/research/water/survey.js'
const home={mart:0xffb546,pharmacy:0x39f9cd,noodle:0xff6235,record:0xc7f644,arcade:0xf3369d,cafe:0xffc06c,sneaker:0x58ccfc}
export function localTo(s,x,z){
 const dx=x-s.x,dz=z-s.z,c=Math.cos(s.yaw),t=Math.sin(s.yaw)
 return {x:c*dx-t*dz,z:t*dx+c*dz}
}
export function addShop(parent,plan,seed=8){
 const {kind:requested,x=0,z=0}=plan
 const kind=shopKeys.includes(requested)?requested:requested==='cafe'?'noodle':'arcade'
 const yaw=(plan.yaw||0)*PI/180,shop=createShop({kind,open:false,seed,night:true}),anchors={}
 shop.root.position.set(x,0,z);shop.root.rotation.y=yaw;parent.add(shop.root)
 const place=p=>atPoint(x,0,z,yaw,p)
 const colliders=shop.colliders.map(o=>({...o,...place(o)}))
 for(const [k,o] of Object.entries(shop.anchors))anchors[k]={name:k,...place(o)}
 const doors=shop.colliders.map((o,i)=>({o,i})).filter(({o})=>o.id.startsWith('door-'))
 return {x,z,yaw,kind,root:shop.root,anchors,colliders,dispose:shop.dispose,
  update(dt,night,open,dist,clock){
   shop.update(dt,{open,night,clock,distance:dist})
   for(const {o,i} of doors)Object.assign(colliders[i],place(o))
  }}
}
export function shophouse(b,plan,seed=3){
 const {skin:style=0,levels:floors=4,ad:billboard=null,flag=null}=plan
 upper(b,{style,floors,billboard,flag,seed})
 const tint=home[plan.kind]
 for(const s of [-1,1])foot(b,s*4.01,.25,5.87,1.15)
 b.anchor('light',.8,2.86,1.14,0,{power:7,reach:6.32,color:tint})
}
export function groundFloor(b,{seed=1,w=12,depth=9,unit='brass'}={}){
 const r=seeded(seed),t=0x172838,frame=r.pick([0x425266,0x667381,0x956640,0x406a7f,0x536568])
 b.box(0,2.22,-depth*.5,w,4.45,depth,frame,'concrete')
 b.box(0,1.62,.054,w-.69,2.81,.281,0x203750,windowGlass())
 b.box(0,.298,.103,w-.46,.59,.37,t,'ribs')
 b.box(0,3.892,.224,w+.05,1.212,.525,t,'metal')
 b.box(0,3.202,.54,w,.133,1.18,frame,'ribs')
 b.box(0,3.124,1.05,w*.97,.04,.112,0xffde98,'neon')
 const n=Math.ceil(w/2)
 for(let j=0;j<=n;j++)b.box((w-.71)*(j/n-.5),1.54,.26,.125,3.259,.225,frame,'metal')
 sign(b,0,3.906,.56,Math.min(w*.64,6.61),.951,unit)
 for(const j of [-1,1]){
  b.box(j*(w*.5-.29),1.62,.15,.456,3.25,.563,frame,'tile')
  b.box(j*(w*.5-.29),1.91,.442,.061,2.13,.027,0xffb764,'neon')
 }
 b.solid(0,-depth/2+.202,w,depth+.427,4.5,0,'commercial')
}
function distant(b){
 const r=seeded(23646)
 // Staggered skyline, setback crowns and tall spires behind low commercial podiums.
 for(let i=-8;i<=8;i++)for(let j=-8;j<=7;j++){
  const x=i*24+r()*5,z=j*25+r()*6,R=Math.hypot(x,z)
  if(R>212||z>-226)continue
  const w=12+r()*10,d=14+r()*9,h=(28+r()*71)*(r()>.82?1.65:.87)
  tower(b.at(x,0,z,(r()-.5)*.22),{seed:83+i*27+j,w,d,h,style:Math.floor(r()*5),lit:r()>.55,antenna:h>66})
 }
}
function quarters(b){
 const r=seeded(718),brands=['post','brass','sun','line','sushi','spa','dock','pier','iris','frame','milk','denim','void','club','habit']
 let n=0
 function podium(x,z,yaw,style,height,w=11.8){
  const p=b.at(x,0,z,yaw),unit=brands[n++%brands.length]
  groundFloor(p,{seed:147*n,w,unit})
  upper(p,{seed:n+48,w,style,floors:height,flag:n%3?null:unit,billboard:n%7===0?1+(n%2):null,detail:0})
 }
 for(const a of [-1,1]){
  for(const j of [0,1,2]){
   podium(a*(14.25+j*12),-43.75,PI,(j+3)%5,3+(j+2)%4)
   podium(a*(14.25+j*12),-60.25,0,(j+2)%5,3+j)
   const stall=a<0?2-j:j+3
   coastShopAnchors(b.at(shopRow.x[stall],0,shopRow.z),stall)
   n++
   podium(a*60.25,-(14.25+j*12),-a*PI/2,(j+2)%5,4+(j+1)%3)
   if(j<2)podium(a*60.25,14.25+j*12,-a*PI/2,(j+4)%5,4+j%2)
  }
  for(let i=0;i<3;i++){
   const x=a*(15.4+i*11.1)
   const h=33+13*(i+1)+r()*20
   tower(b.at(x,0,-33.18),{w:10.7,d:8.62,h,style:i,seed:i+27,lit:i!==1})
   b.solid(x,-33.18,10.75,8.66,h,0,'tower')
  }
  for(const [x,y,d,w,h] of [[29,25.82,16.2,19.6,62],[72,-44,18,17,43],[81,-14,22,19,80],[19,-75,16,24,79],[51,-76,21,18,42]]){
    const p=b.at(a*x,0,y)
    tower(p,{w,d,h:h*(a<0?.78:1),style:n%5,seed:++n})
    p.solid(0,0,w,d,h,0,'tower')
  }
  // Side streets connect the four blocks to the waterfront.
  for(let i=0;i<3;i++){
    const z=15.9+9*i
    tree(b.at(47.32*a,0,z),{seed:231+i,lite:true});tree(b.at(a*(15+i*10),0,-56.35),{seed:321+i,lite:true})
    if(i!==0)tree(b.at(56.31*a,0,-z),{seed:31+i,lite:true})
  }
 }
 // Pedestrian bridge and steel cage over the southern avenue.
 const p=b.at(0,6.24,34.3)
 p.box(0,-.19,0,19,.56,3.22,0x47627d,'ribs')
 p.box(0,2.85,0,19,.187,3.56,0x162d42,'metal')
 for(const j of [-1,1]){
  p.box(0,.423,1.45*j,19,.823,.072,0x265f70,'paint')
  p.box(0,-.17,1.63*j,18,.071,.065,0x71e3ea,'neon')
  for(let i=0;i<9;i++)p.line([-9+i*2,.1,j*1.44],[-7+i*2,2.86,j*1.44],.085,0x99a7af,'coat',true)
  p.box(8.81*j,-3.49,0,.768,5.74,3.21,0x516978,'concrete')
  p.solid(8.81*j,0,.768,3.21,6.28,-6.24,'skywalk')
  sign(p,0,.96,j*1.62,6.57,1.45,'road',{yaw:j>0?0:PI})
 }
 p.solid(0,0,19,3.5,3.4,-.44,'skywalk')
 for(let i=0;i<4;i++){
  const z=18+i*.28
  catenary(b,[-8.3,6.1+.17*i,z],[8.3,6.3+.13*i,z+.49],.91,10,.014)
  catenary(b,[-12-i*.24,6.7,-8.31],[-12-i*.24,6.44,8.27],.79,9,.015)
 }
}

export function* cityLayers(scene,settings){
 const contacts=[],anchors=[],stores=[],parked=[],roots=[]
 function batch(name,draw,shadow=true){
  const b=new Build()
  if(!enabled||name==='霓湾街角')draw(b)
  const layer=b.finish({name,shadows:shadow})
  roots.push(layer.root);scene.add(layer.root);contacts.push(...layer.colliders);anchors.push(...layer.anchors)
  return layer.root
 }
 const streets=batch('路网 · 环形车道',b=>paving(b,{block:settings.block}),false)
 streets.traverse(o=>{if(o.isMesh)o.receiveShadow=true})
 const horizon=batch('远景',distant,false)
 batch('外街',quarters,false)
 batch('环线',b=>{track(b.at(0,0,settings.tramZ));station(b.at(20,0,-23),{id:'A'});station(b.at(-32,0,-23),{id:'B'})})
 yield [22,'打开霓湾的橱窗']
 const shops=new T.Group();shops.name='沿街店铺';scene.add(shops)
 batch('霓湾街角',b=>{
  for(const [idx,item] of (enabled?[{kind:'mart',x:-5.4,z:12.85,yaw:-90}]:layout).entries()){
   const shop=addShop(shops,item,43+idx),{x,z,yaw,kind}=shop
   shop.place=radial(shop.root,shop.x,shop.z,91+idx%6*1.9,48)
   stores.push(shop);contacts.push(...shop.colliders)
   if(!enabled)shophouse(b.at(x,0,z,yaw),{...item,kind},idx*539+12)
   if(kind==='mart'){
    const {counter,clerk,door}=shop.anchors
    anchors.push({...counter,title:'在柜台点单',action:'drink'},clerk,{...door,title:'橘子便利店',action:'store'})
    const p=b.at(x,0,z,yaw)
    p.solid(3.161,-2.59,.45,1.615,2.6,1.01,'register.camera')
    b.boxes.at(-1).mask=2
    p.anchor('light',0,3.1,-1.9,0,{power:11.34,reach:6.5,color:0xffdfa0})
    p.anchor('light',1.17,2.93,-6.51,0,{power:9.55,reach:6.2,color:0xbadfff})
   }
  }
 })
 yield [26,'铺设骑楼与树池']
 batch('街具 · 树池与橱窗',b=>{
  streetCorner(b.at(4.28,0,14.05,PI/2),{seed:123})
  streetCorner(b.at(15.53,0,-4.15,PI),{seed:434})
  streetCorner(b.at(-16.5,0,-4.17,PI),{seed:309})
  streetCorner(b.at(-4.21,0,-15.23,-PI/2),{seed:22})
  bench(b.at(-4.27,0,11.34,-PI/2))
  tree(b.at(-4.49,0,18.63),{seed:43})
  vending(b.at(-7.648,0,20.262,PI/2))
  for(const s of [-1,1]){
   for(const j of [1,-1]){
    const p=b.at(0,0,0,j===1?0:PI)
    tree(p.at(24.99*s,0,-4.31),{seed:932+s+j})
    tree(p.at(36.73*s,0,-4.31),{seed:47+s+j,lite:true})
    tree(p.at(4.328*s,0,27.31),{seed:87+s+j})
    bench(p.at(s*28.15,0,-4.17,PI))
    guardRail(p.at(s*28.15,0,-3.55),{length:5.1})
    bin(p.at(s*29.87,0,-4.076))
    hedge(p.at(s*32.95,0,-4.18),{w:3.27})
    if(j===1)tree(p.at(4.265*s,0,36.24),{seed:381+s})
    streetlight(p.at(44.25*s,0,-4.07),{flag:false})
   }
  }
  for(const j of [-1,1]){
   const p=b.at(j*5.84,0,-20.965,0)
   sign(p,0,5.11,.12,3.37,.823,'sta')
   for(const x of [-1.37,1.37])p.box(x,5.76,.059,.07,1.51,.072,0x43556a,'metal')
  }
  // Twin direction blades cantilever from the real corner poles.
  for(const [x,z,yaw] of [[3.99,4.25,PI],[-3.99,-4.25,0]]){
   const p=b.at(x,0,z,yaw);sign(p,.916,3.33,0,1.7,.426,'road',{blade:true})
  }
 })
 const cars=enabled?[]:[[-37.41,-46.74,PI/2,'taxi'],[-48,27.69,0,'van']]
 for(const [x,z,yaw,kind] of cars){
  const v=createVehicle({kind,seed:parked.length+12})
  v.root.position.set(x,0,z);v.root.rotation.y=yaw;scene.add(v.root)
  parked.push(v);contacts.push({x,z,yaw,w:v.size.w,h:v.size.h,d:v.size.l,id:'car'})
 }
 yield [31,'连接环路与群岛']
 const ring=expansion(scene,contacts,anchors)
 yield [39,'安排环线车次']
 const traffic=enabled?createInletTraffic(scene,contacts,anchors):createCityTraffic(scene)
 yield [42,'勾勒云岭地形']
 const proxies=ring.land.proxies.slice()
 const district=yield* districtLayers(scene,contacts,anchors,proxies)
 district.metro.stats.shoreSurvey=installBedSurvey(ring,district)
 const mobile={...traffic,coast:district.sea.rail,cars:[...traffic.cars,...district.bus.cars,...district.flow.cars]}
 mobile.setDensity=(level,viewer)=>{
   traffic.setDensity(level)
   district.flow.setDensity(level,viewer)
   mobile.cars.length=0
   mobile.cars.push(...traffic.cars,...district.bus.cars,...district.flow.cars)
   district.metro.stats.streetCars=district.flow.cars.filter(c=>c.path.regional).length
 }
 const mart=stores.find(s=>s.kind==='mart')
 function update(dt,time,player,people,night,blockers=[],present=true){
  for(const s of stores){
   const d=Math.hypot(player.x-s.x,player.z-s.z),p=localTo(s,player.x,player.z)
   const open=s===mart&&Math.abs(p.x)<1.83&&p.z>-2.57&&p.z<2.39
    &&player.y<2.41&&player.status!=='ride'
   s.open=open
   if(s.place(player.x,player.z)||s===mart)s.update(dt,night,open,d,time)
  }
  ring.update(dt,player.x,player.z,time,night)
  district.update(dt,time,player,night,people,blockers,present)
  traffic.update(dt,{clock:time,night:night>.3,player,pedestrians:people,blockers})
 }
 return {contacts,anchors,nearbyLamps:createLampIndex(),proxies,district,waters:[ring.water,district.channel.water],stores,parked,traffic:mobile,mart,roots,streets,horizon,ring,noReflection:[...ring.hide],update}
}
export function createCity(...args){
 const pass=cityLayers(...args)
 let step;do{step=pass.next()}while(!step.done)
 return step.value
}
export async function loadCity(scene,settings,stage){
 const pass=cityLayers(scene,settings)
 for(;;){
  const step=pass.next()
  if(step.done)return step.value
  await stage(...step.value)
 }
}
