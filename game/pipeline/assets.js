// Registration is shared by the city compiler and the art viewer.
// Keep factories out of instance JSON: scene edits never execute arbitrary code.
import {gallery,galleries} from '../library/hanami.js'
import {lanternPass} from '../library/lantern-pass.js'
import {outdoorRadio} from '../library/radio.js'
import {booth} from '../library/festival.js'
import {buildWalk} from '../library/skywalk.js'
import {buildLanelet,laneletSpecs} from '../shops/research/lanelet/index.js'
import * as T from 'three'
import {AssetRegistry} from './prototypes.js'
import {finish,finishes} from './finish.js'
import {surfaceSpecs,surface} from '../library/surfaces.js'
import {PI,Build,seeded} from '../library/kit.js'
import {highTower,towerSpecs} from '../library/horizon.js'
import {upper,tower,condenser} from '../library/architecture.js'
import {buildShowcase,showcaseSpecs} from '../shops/blocks/showcase.js'
import {buildEstuary,estuarySpec} from '../shops/research/estuary/index.js'
import {buildWaterfront,waterfrontSpecs} from '../shops/research/waterfront/index.js'
import {createInterior,interiorSpecs} from '../shops/research/interior/index.js'
import {buildHabitat,habitatSpecs,habitatSteps} from '../shops/research/habitat/index.js'
import {gardenStreet} from '../library/curve-road.js'
import {seaPier} from '../library/jetty.js'
import {pierGarden} from '../library/tide-garden.js'
import {buildPodium,podiumSpecs} from '../shops/research/podium/index.js'
import {buildUpland,uplandSpec} from '../shops/research/upland/index.js'
import {createWindTurbine} from '../fleet/coastal/wind/index.js'
import {windbreak,forkSign,sluice} from '../library/field-kit.js'
import {lantern} from '../library/keeper.js'
import {buildMarine,marineSpecs} from '../fleet/coastal/index.js'
import {market,marketSpec} from '../library/market/index.js'
import {buildBeacon,beaconSpecs} from '../shops/research/skyline/index.js'
import {streetCorner,bench,streetlight,tree,vending,bin,guardRail,trafficLight,bollard,hedge} from '../library/street.js'
import {parasol,patioTable,lifebelt,wickerChair,garland} from '../library/veranda.js'
import {palm,crownTree} from '../library/grove.js'
import {crossing,lane} from '../library/roads.js'
import {avenueLight,gantry} from '../library/avenue.js'
import {station,track} from '../library/transit.js'
import {shelter,bayCanopy,pierWheel} from '../library/pier.js'
import {buildBlock,blockKinds} from '../shops/blocks/index.js'
import {names as blockNames} from '../shops/blocks/skin.js'
import {buildLandmark,landmarkSpecs} from '../shops/landmarks/index.js'
import {createShop,shopKeys,shopKinds} from '../shops/index.js'
import {createBay} from '../shops/bay/index.js'
import {buildStreetside,streetSpecs} from '../actors/streetside/index.js'
import {createVehicle,fleetSizes} from '../fleet/index.js'
import {createBoat,createDock} from '../fleet/marina.js'
import {freightCrossing} from '../library/freight-crossing.js'
import {buildBridge} from '../fleet/bridges/index.js'
import {buildHarbor,harborSpecs} from '../fleet/harbor/index.js'
import {createPerson,roles,costumes} from '../actors/index.js'
import {buildServiceWall,serviceWallSpecs} from '../shops/research/servicewall/index.js'
import {buildParking} from '../fleet/research/parking/index.js'
import {createFountain,fountainSpec} from '../shops/research/fountain/index.js'
import {registerQuarterKit} from '../library/quarters/index.js'
export const assets=new AssetRegistry({capacity:450})
registerQuarterKit(assets)
export const groups=['材质','建筑','街铺','街具','植被','轨道','港口','载具','角色','组合']
const origin='门面中点'
for(const [kind,s] of Object.entries(serviceWallSpecs))assets.register({id:'service.'+kind,name:s.title,category:'街具',w:s.w,d:s.d,h:s.h,levels:3,draw:(b,o)=>buildServiceWall(b,{...o,kind})})
for(const [kind,name] of [['short','街角临停'],['ev','海湾充电站'],['loading','商铺卸货位']])assets.register({
 id:'parking.'+kind,name,category:'街具',w:8.4,d:5.8,h:3.75,levels:3,draw:(b,o)=>buildParking(b,{...o,kind})})
assets.register({id:'site.lantern',name:'纸灯巷 · 夜集入口',w:5.01,d:24.79,h:5.294,category:'组合',levels:3,draw:lanternPass})
assets.register({id:'site.fm',name:'折潮电台 · 露天舞台',w:8.426,d:3.645,h:4.545,category:'组合',levels:3,draw:outdoorRadio})
for(const [kind,name] of [['grill','海街烧鸟'],['ice','小满冰室']])assets.register({
 id:'stall.'+kind,name:'夜集 · '+name,category:'街具',w:5.17,d:3.138,h:3.076,levels:3,draw:(b,opt)=>booth(b,{...opt,kind})
})
assets.register({id:'site.skywalk',name:'东屿 · 海鸥天桥',category:'组合',w:30.96,d:29.8,h:11.226,levels:3,note:'不对称拱架、吊杆、双向踏步',draw:buildWalk})
assets.register({id:'site.orbit',name:fountainSpec.title,category:'组合',w:fountainSpec.w,d:fountainSpec.d,h:fountainSpec.h,levels:3,note:'天球仪与十处池沿座位',create:createFountain})
const swatch=new T.SphereGeometry(.658,80,56)
const faces=new T.BoxGeometry(1,1,1)
function plate(name,mat){
 const root=new T.Group()
 const ball=new T.Mesh(swatch,mat);ball.position.set(-.51,.659,0)
 const slab=new T.Mesh(faces,mat);slab.scale.set(1.12,1.26,.124);slab.position.set(.788,.633,0);slab.rotation.y=-.211
 for(const mesh of [ball,slab]){mesh.receiveShadow=true;mesh.castShadow=true;root.add(mesh)}
 return {root,dispose:()=>root.removeFromParent()}
}
for(const s of surfaceSpecs)assets.register({
 id:'surface.'+s.id,category:'材质',name:s.label,note:'通用 PBR · 三通道',w:2.6,d:1.1,h:1.5,create:()=>plate(s.id,surface(s.id))
})
for(const [id,s] of Object.entries(finishes))assets.register({
 id:'pbr.'+id,category:'材质',name:s.label,note:s.repeat+' m 平铺 · 高差 '+(s.relief*1000).toFixed(1)+' mm',
 w:2.6,d:1.1,h:1.5,create:()=>plate(id,finish(id))
})
for(const [i,kind] of blockKinds.entries())assets.register({
 id:'block.'+kind,name:blockNames[i],category:'建筑',w:24,d:22,h:21,origin,levels:3,
 note:'可调开间、进深与楼层',defaults:{w:24,d:22,levels:6},draw:(b,s)=>buildBlock(b,{...s,kind})
})
for(const [kind,s] of Object.entries(showcaseSpecs))assets.register({
 id:'corner.'+kind,category:'建筑',...s,levels:3,name:s.title,origin,
 note:'弧形转角 · 挑檐、环幕与吉祥物',draw:(b,options)=>buildShowcase(b,{...options,kind})
})
for(const [id,p] of galleries.entries())assets.register({
 id:'storefront.'+p.code,category:'建筑',name:'花见大道 · '+p.name,w:23,d:3.4,h:7.3,levels:3,
 defaults:{w:23,seed:9},draw:(b,o)=>gallery(b,{...o,id}),origin:'临街橱窗外缘',note:'浅橱窗、门廊及实体陈列，背靠现有裙房使用。'
})
for(const [kind,s] of Object.entries(laneletSpecs))assets.register({
 id:'lanelet.'+kind,category:'建筑',...s,name:s.title,defaults:{w:s.w,d:s.d,h:s.h},
 note:'小街店铺 · 四面建模与展示窗',draw:(b,options)=>buildLanelet(b,{...options,kind})
})
for(const [kind,s] of Object.entries(habitatSpecs))assets.register({
 id:'habitat.'+kind,category:'建筑',...s,levels:3,name:s.title,defaults:{w:s.w,d:s.d,h:s.h},
 note:'城市与郊野 · 三档外立面',draw:(b,options)=>buildHabitat(b,{...options,kind}),
 stages:(b,options)=>habitatSteps(b,{...options,kind})
})
for(const [kind,s] of Object.entries(beaconSpecs))assets.register({
 id:'beacon.'+kind,category:'建筑',...s,levels:3,name:s.title,defaults:{w:s.w,d:s.d,h:s.h},
 note:'天际线 · 远中近景共用轮廓',draw:(b,options)=>buildBeacon(b,{...options,kind})
})
for(const [kind,s] of Object.entries(landmarkSpecs))assets.register({
 id:'landmark.'+kind,category:'建筑',...s,name:s.title,origin,note:'城市地标 · 独立天际线',draw:(b,options)=>buildLandmark(b,{...options,kind})
})
for(const [kind,s] of Object.entries(podiumSpecs))assets.register({
 id:'facade.'+kind,category:'街铺',w:s.w,d:2.7,h:s.h,levels:3,name:s.title,note:'商铺裙房 · 橱窗实景与外挑招牌',
 defaults:{w:s.w,h:s.h},draw:(b,opt)=>buildPodium(b,{...opt,kind})
})
for(const [kind,s] of Object.entries(towerSpecs))assets.register({
 id:'spire.'+kind,category:'建筑',...s,levels:3,defaults:{w:s.w,d:s.d,h:s.h},note:'曲面幕墙、内景窗格与入户门廊',
 draw:(b,opt)=>highTower(b,{...opt,kind})
})
assets.register({id:'tower.glass',name:'退台塔楼',category:'建筑',w:24,d:24,h:79,defaults:{style:3,w:24,d:24,h:70},draw:tower})
for(const kind of shopKeys)assets.register({
 id:'shop.'+kind,name:shopKinds[kind].title,category:'街铺',w:12,d:9,h:4.5,origin,levels:3,
 note:kind==='mart'?'可进入 · 滑动门与冷柜':'商业首层 · 展示橱窗',
 create:opts=>createShop({kind,...opts})
})
for(const [kind,name,height] of [['iron','铆接板梁桥',8],['arch','月帆拱桥',25],['cable','熠潮双塔斜拉桥',38],['freight','海关桁架桥',7.3]])assets.register({
 id:'bridge.'+kind,name,category:'轨道',w:20.4,d:100,h:height,levels:3,note:'四车道和两侧步道',draw:kind==='freight'?freightCrossing:(b,opt)=>buildBridge(b,{...opt,kind})
})
assets.register({id:'public.upland',category:'建筑',...uplandSpec,name:uplandSpec.title,levels:3,defaults:{open:.76},note:'天文台、穹顶及双路观测平台',draw:buildUpland})
assets.register({id:'site.turbine',category:'组合',name:'峰线白翼风机',w:40.4,d:24,h:72.25,note:'独立轮毂、变桨与风向袋',create:opts=>createWindTurbine({...opts,road:true})})
assets.register({id:'rural.irrigation',category:'街具',name:'灌溉渠与闸门',w:21,d:1,h:1.21,levels:3,defaults:{length:21},draw:sluice})
assets.register({id:'rural.fence',category:'街具',name:'花田木篱',w:6.7,d:1,h:1,levels:3,defaults:{length:6.7},draw:windbreak})
assets.register({id:'rural.guide',category:'街具',name:'郊野方向标',w:2.22,d:.48,h:3.446,draw:forkSign})
assets.register({id:'public.estuary',category:'建筑',...estuarySpec,name:estuarySpec.title,levels:3,defaults:{side:1},note:'空中花园、双向楼梯与商业廊街',draw:buildEstuary})
for(const [kind,s] of Object.entries(waterfrontSpecs))assets.register({
 id:'public.'+kind,category:'建筑',...s,name:s.title,note:'门廊、屋顶与步行楼梯',draw:(b,opt)=>buildWaterfront(b,{...opt,kind})
})
for(const [kind,s] of Object.entries(interiorSpecs))assets.register({
 id:'interior.'+kind,category:'街铺',...s,name:s.title,create:opts=>createInterior({...opts,kind})
})
for(const [kind,{draw,...spec}] of Object.entries(marketSpec))assets.register({
 id:'market.'+kind,category:'街具',...spec,levels:2,draw:(b,options)=>market(b,{...options,kind})
})
for(const [kind,name,draw,w,d,h,defaults] of [
 ['parasol','条纹遮阳伞',parasol,2.94,2.94,3.08,{}],
 ['patio','海滨桌椅与茶点',patioTable,2.94,2.94,3.08,{occupied:true,chairs:3,shade:true}],
 ['chair','实木户外椅',wickerChair,.55,.49,.91,{interact:false}],
 ['belt','潮间带救生圈',lifebelt,.87,.42,1.62,{}],
 ['chain','桅杆旗与串灯',garland,9,.38,4.21,{width:9,start:3.91,end:4.17,sag:.736,flags:true}]
])assets.register({id:'coast.'+kind,category:'街具',name,draw,w,d,h,levels:2,defaults})
for(const [kind,s] of Object.entries(streetSpecs))assets.register({
 id:'street.'+kind,category:'街具',...s,levels:2,
 draw:(b,opts)=>buildStreetside(b,{...opts,kind})
})
for(const [id,name,draw,w,d,h] of [
 ['seat','木条长椅',bench,2.16,.68,.97],['auto','冷饮售货机',vending,1.203,.84,1.97],
 ['bollard','防撞桩',bollard,.27,.27,.83],['bin','垃圾箱',bin,.66,.53,1.04],
 ['fence','安全护栏',guardRail,3,.14,.92],['lamp','支路灯',streetlight,1.56,2.37,5.53],
 ['avenue','弧形干道灯',avenueLight,4.15,1,9.12],['overhead','干道导向架',gantry,25,1.67,8.42],
 ['ac','空调外机',b=>condenser(b,0,.39,0,1),1.15,.69,.78],
 ['shade','张拉膜休憩区',bayCanopy,12,5,4.7],['stop','港湾雨棚',shelter,8.5,2.8,3.09]
])assets.register({id:'fixture.'+id,name,category:'街具',draw,w,d,h,
 defaults:id==='lamp'?{flag:true,height:5.42,color:0xffd9ad}:id==='avenue'?{height:8.12,dual:false}:undefined})
for(const [id,name,draw,w,h] of [
 ['palm','棕榈',palm,6.4,9.33],['camphor','香樟',crownTree,6.9,6.32],['cherry','樱花',((b,o)=>crownTree(b,{...o,flower:true})),7.3,6.38],
 ['planter','街角树池',tree,4,4.9],['hedge','石砌绿篱',hedge,3,.91]
])assets.register({id:'tree.'+id,name,category:'植被',w,d:id==='hedge'?.9:w,h,draw})
assets.register({id:'rail.station',name:'高架岛式站台',category:'轨道',w:20.8,d:6,h:11.76,draw:station})
assets.register({id:'rail.beam',name:'轨道与桥墩',category:'轨道',w:56,d:3.88,h:7.52,draw:b=>track(b,{length:56})})
assets.register({id:'rail.wheel',name:'海湾观景轮',category:'轨道',w:42,d:13,h:46,create:()=>pierWheel({})})
assets.register({id:'rail.bay',name:'晴屿栈桥 · 海上站台',category:'轨道',w:36,d:30,h:4.35,levels:3,defaults:{stop:0},draw:seaPier})
assets.register({id:'set.sakura',name:'垂枝樱与向日葵树池',category:'植被',w:7,d:6,h:7.45,levels:3,draw:pierGarden})
assets.register({id:'port.light',category:'港口',name:'塔影岛 · 守塔人小屋',w:19,d:10,h:25.28,levels:2,draw:lantern})
for(const [kind,s] of Object.entries(marineSpecs))assets.register({
 id:'marine.'+kind,category:'港口',...s,levels:3,draw:(b,options)=>buildMarine(b,{kind,...options})
})
for(const [kind,s] of Object.entries(harborSpecs))assets.register({
 id:'port.'+kind,category:'港口',...s,levels:3,draw:(b,o)=>buildHarbor(b,{...o,kind})
})
const carNames={bus:'低地板电动巴士',trike:'厢式快递三轮',ebike:'共享电单车',scooter:'通勤电摩',coupe:'双门轿跑',hatch:'旅行车',van:'轻型厢货',taxi:'巡游出租',tram:'环线电车',suv:'越野车',mini:'双门小车'}
for(const [kind,s] of Object.entries(fleetSizes))assets.register({
 id:'vehicle.'+kind,name:carNames[kind],category:'载具',w:s.w,d:s.l,h:s.h,create:o=>createVehicle({...o,kind})
})
for(const kind of ['ferry','yacht'])assets.register({id:'vehicle.'+kind,name:kind==='ferry'?'湾区渡轮':'轻型游艇',category:'载具',
 w:kind==='ferry'?9:4,d:kind==='ferry'?32:12,h:kind==='ferry'?9:4,create:o=>createBoat({...o,kind})})
const roleNames={hero:'青岚',commuter:'通勤者',clerk:'便利店员',courier:'外送员',passenger:'乘客'}
for(const role of roles)assets.register({id:'actor.'+role,name:roleNames[role],category:'角色',w:1.44,d:.74,h:1.8,
 defaults:{seed:role==='hero'?1:role==='commuter'?9:role==='courier'?1:role==='clerk'?13:5,style:'day',outfit:'relay'},
 note:role==='hero'?'原版骨骼 · 五套衣装':'近远档共用动作',
 create:o=>createPerson({role,...o})})
assets.register({id:'set.corner',name:'街角休息区',category:'组合',w:10,d:3,h:6.5,draw:streetCorner})
assets.register({id:'set.harbor',name:'港湾餐车与栈道',category:'组合',w:24,d:15,h:6,origin:'北侧中点',create:o=>createBay(o)})
assets.register({id:'set.pier',name:'泊位与浮桥',category:'组合',w:27,d:17,h:4.67,origin:'北侧中点',create:()=>createDock()})
assets.register({id:'set.west',name:'西环站 · 靠站',category:'组合',w:56,d:14,h:12,items:[
 {asset:'rail.station'},{asset:'rail.beam'},{asset:'vehicle.tram',at:[0,7.4,0],yaw:90}
]})
assets.register({id:'set.market',name:'三连铺 · 夜市',category:'组合',w:36,d:14,h:5,items:[
 {asset:'shop.noodle',at:[-12,0,0]},{asset:'shop.mart'},{asset:'shop.arcade',at:[12,0,0]},
 {asset:'street.cycles',at:[-9,0,3.26],yaw:180},{asset:'tree.camphor',at:[6.35,0,3.19]},{asset:'fixture.seat',at:[9.5,0,3.25]}
]})
assets.register({id:'set.harbourfront',name:'货运码头',category:'组合',w:96,d:88,h:54,items:[
 {asset:'port.gantry',at:[0,0,0]}, {asset:'port.yard',at:[-29,0,0]}, {asset:'port.warehouse',at:[28,0,-25]},
 {asset:'port.crane',at:[32,0,14]}
]})
export function manifest(){
 return assets.list().map(({id,category,name,note,origin,w,d,h,levels,defaults,items})=>({id,category,name,note,origin,w,d,h,levels,defaults,items}))
}

import {arbor} from '../library/arbor.js'
import {municipalWalk,amenityLane,treeBox,fencePanel,hydrant,powerPole,planter,curbRun} from '../library/detail.js'
for(const [kind,name] of [['elm','榆树'],['cherry','垂枝樱'],['gold','秋叶行道树']]){
 assets.register({id:'arbor.'+kind,name,category:'植被',w:7,d:7,h:6.81,levels:3,
  defaults:{size:1},note:'弯曲树干 · 透光树冠',draw:(b,opts)=>arbor(b,{...opts,kind})})
}
for(const [id,name,w,d,h,draw,levels=1,defaults={}] of [
 ['kerb','路缘与雨水口',12,.52,.15,curbRun,2,{length:12}],
 ['gate','烤漆护栏',2.85,.124,.9,(b,p)=>fencePanel(b,{...p,last:true})],
 ['water','消火栓',.42,.28,.79,hydrant],
 ['pole','架空线杆',2.2,2.2,8.45,(b,p)=>powerPole(b,{terminal:true,...p}),2,{height:8.45}],
 ['flower','绣球花槽',2.4,.95,1.12,planter,2,{w:2.17}],
 ['pit','树池格栅与落叶',4,4,6,treeBox,2,{kind:'elm',size:.87}]
])assets.register({id:'detail.'+id,name,category:'街具',w,d,h,draw,levels,defaults})
assets.register({id:'road.blossom',name:'杏花里弯道与架空线',category:'组合',w:177,d:54,h:8.77,levels:3,draw:gardenStreet})
assets.register({id:'road.walk',name:'人行道 · 标准段',category:'组合',w:24,d:5.4,h:7,levels:3,origin:'建筑红线',
 defaults:{depth:5.4,length:24,paving:'bricks',kind:'elm',guides:true,barriers:true,trees:true,exclude:0},draw:municipalWalk})
assets.register({id:'road.lane',name:'生活街 · 双向两车道',category:'组合',w:26,d:8.06,h:.13,defaults:{width:8.06,length:26,marking:'double',bus:false},draw:amenityLane})
assets.register({id:'set.jacaranda',name:'花树居住街',category:'组合',w:24,d:28,h:18,items:[
  {asset:'block.residence',options:{seed:7,levels:5}},
  {asset:'road.walk',options:{kind:'cherry',seed:13}},
  {asset:'detail.pole',at:[3,0,4.64]},
  {asset:'detail.water',at:[4.33,0,4.96]},
  {asset:'detail.flower',at:[-6.34,0,.6]}
]})
assets.register({id:'utility.strung',name:'空中电线 · 16m',category:'街具',w:16,h:8.42,d:2.24,draw:powerPole,levels:2,defaults:{length:16,height:8.45,stepY:0}})
import {standee} from '../library/marquee.js'
assets.register({id:'brand.board',category:'街具',name:'活动海报折叠架',w:.85,d:.624,h:1.34,defaults:{id:6,w:.719},draw:standee})
