import {fisherHouse,landingArch} from './houses.js'
import {marketBooth,boardStand} from './tackle.js'
import {identities} from './printshop.js'
import {kilnHouse,teaPavilion,printHouse,artKiosk,sculpture} from './atelier.js'
import {launch} from './launch.js'
import {travelLift,cableSpool,repairHall,machinist,galley,watchHouse,dockCart,barriers,screwStand} from './slipway.js'
const entry=(id,name,category,origin,w,d,h,draw,defaults={})=>Object.freeze({
 id:'quarter.'+id,name,category,origin,w,d,h,levels:3,defaults:Object.freeze(defaults),draw
})
export const quarterKit=Object.freeze([
 ...['shoal','inn','surf','coral','bean','citrus'].map((key,i)=>entry('coast.'+key,'海棠市集 · '+identities[key].cn,
   '建筑','门面中点',9.8,9.1,key==='inn'||key==='bean'?13:10.2,(b,p)=>fisherHouse(b,{...p,key}),{w:9.8,d:9.1,seed:31+i})),
 entry('coast.gate','海棠市集 · 双面钟门','街具','中心',5.62,1.23,7.79,landingArch,{w:5.62}),
 entry('coast.catch','白帆 · 鲜鱼摊','街具','中心',3.92,2.41,2.96,(b,p)=>marketBooth(b,{...p,key:'shoal'}),{w:3.56}),
 entry('coast.ice','白帆 · 珍珠冰铺','街具','中心',3.92,2.41,2.96,(b,p)=>marketBooth(b,{...p,key:'pearl'}),{w:3.56}),
 entry('coast.fruit','白帆 · 橙花果摊','街具','中心',3.92,2.41,2.96,(b,p)=>marketBooth(b,{...p,key:'citrus'}),{w:3.56}),
 entry('coast.boards','白帆 · 长板租赁架','街具','中心',2.19,.731,2.58,boardStand,{count:4}),
 entry('art.kiln','炉光 · 陶屿工房','建筑','门面中点',15.9,13.28,15.1,kilnHouse,{w:15.9,d:13.28,seed:3}),
 entry('art.print','炉光 · 套色版画室','建筑','门面中点',11.91,12.93,10.91,printHouse,{w:11.91,d:12.93}),
 entry('art.tea','炉光 · 砂丘茶室','建筑','门面中点',14.31,12.18,8.35,teaPavilion,{w:14.31,d:12.18,seed:29}),
 entry('art.gallery','炉光 · 白石拱廊','建筑','门面中点',15.74,9.06,8.05,(b,p)=>kilnHouse(b,{...p,key:'arc'}),{w:15.74,d:9.06}),
 entry('art.ribbon','炉光 · 潮痕雕塑','街具','中心',6.12,6.12,6.514,sculpture,{radius:3.056,height:5.94,seed:3}),
 entry('art.prints','炉光 · 美术书摊','街具','中心',2.84,.86,1.72,artKiosk,{w:2.714}),
 entry('art.ceramic','炉光 · 陶器展柜','街具','中心',2.84,.86,1.72,(b,p)=>artKiosk(b,{...p,key:'shard'}),{w:2.714,seed:3}),
 entry('dock.launch','东屿 · 白汐 072 号工作艇','港口','中心',12.28,4.59,7.54,launch),
 entry('dock.lift','东屿 · 船台门式吊机','港口','中心',21.68,10.27,12.47,travelLift,{w:20.517,d:6.247,h:9.249}),
 entry('dock.hall','东屿 · 修船所','港口','门面中点',31.62,18.41,15.27,repairHall,{w:31.62,d:18.41}),
 entry('dock.parts','旧港 · 海虎机电','建筑','门面中点',15.05,17.65,11.65,machinist,{w:15.05,d:17.65}),
 entry('dock.diner','旧港 · 船工食堂','建筑','门面中点',11.34,10.35,8.92,galley,{w:11.34,d:10.35}),
 entry('dock.watch','旧港 · 港务值班室','港口','门面中点',12.34,8.99,9.89,watchHouse,{w:12.34,d:8.99}),
 entry('dock.cart','东屿 · 维修手推车','街具','中心',1.76,1.29,1.84,dockCart),
 entry('dock.spool','东屿 · 缆绳盘','街具','中心',1.16,.99,1.14,cableSpool,{size:1}),
 entry('dock.chain','东屿 · 警戒链','街具','中心',6.37,.43,1.08,barriers,{w:6.18}),
 entry('dock.screw','东屿 · 船桨陈列架','港口','中心',2.59,1.07,2.79,screwStand),
])
export function registerQuarterKit(assets){
 for(const item of quarterKit)assets.register(item)
 return assets
}
