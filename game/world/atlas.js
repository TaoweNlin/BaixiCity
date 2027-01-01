import {quarter} from '../estuary/plan.js'
import {runStart} from '../library/coast/route.js'
import {outer} from '../metro/region.js'
import {watchPoints,lobby,lifts,districtName} from '../metro/decks.js'
import {climbPoint} from './crossing.js'
import {shopFronts} from './merchants.js'
import {grade} from './datum.js'
import {seaStops,deckY} from '../library/bay-line.js'
import {blossom} from '../pipeline/bend.js'
// One geographic register for geometry, navigation, distance streaming,
// wayfinding and camera constraints. World metres. North is -Z.
export const bounds=Object.freeze({west:-764,east:943,north:-1030,south:84})
export const bayZ=84
export const arcade={x:412,z:-46.79}
export const cut={z:-342,south:-292,north:-392,width:100}
export const village={x:-498,z:-708}
export const seasideStation=seaStops[0]
export const overpasses=[-52,-106.8,0]
export const bridges=[
 {id:'steel',title:'柳汀桥',kind:'iron',x:-42},
 {id:'east',title:'熠潮桥',kind:'cable',x:319},
 {id:'hillside',title:'月帆桥',kind:'arch',x:-492},
 {id:'dock',title:'海关桥',kind:'freight',x:734}]
export const worldPoint=(s,lateral=0)=>{
 const p=blossom.at(s,lateral)
 return {...p,x:p.x+arcade.x,z:p.z+arcade.z}
}
const location=(id,title,short,x,z,yaw,kind='street',hint='')=>({id,title,short,x,z,yaw,kind,hint})
const hill=(id,title,short,x,z,yaw,kind,hint)=>({...location(id,title,short,x,z,yaw,kind,hint),y:grade(x,z)})
const walk=(id,title,short,s,offset,turn,kind,hint)=>{
 const p=worldPoint(s,offset)
 return location(id,title,short,p.x,p.z,p.yaw+turn,kind,hint)
}
export const districtPoints=[
 ...watchPoints,lobby,...lifts.slice(1).map(l=>l.entry),
 walk('sakura','杏花里 · 晴海书房','晴海书房',30.229,-6.457,-1.49,'flower','沿花树走到候车亭，左手是书市'),
 walk('market','杏花里 · 汽水车','冰橘汽水',31.612,-6.681,2.786,'drink','靠近餐车可以点一杯'),
 walk('shops','手作工坊','手作工坊',-26.939,-7.052,1.709,'shop','沿街看红砖楼与外挑招牌'),
 walk('bend','弯街东口','弯街东口',58.339,-6.582,1.315,'street','向东看钟楼，向西望退台酒店'),
 location('stop17','17 路 · 杏花里站','杏花里站',395.146,-44.789,-.178,'bus','前门乘车，站台东侧的纸灯巷可步行到夜集'),
 location('clock','旧海关 · 钟楼广场','旧海关钟楼',515.117,-40.86,1.476,'clock','穿过拱廊，沿主街走向海边'),
 location('loop','海角 · 沫浪电玩港','电玩港',327.961,6.733,.891,'shop','从转角抬头就能看到屋顶的虎鲸'),
 location('bread','潮汐烘焙百货','烘焙百货',497.12,7.169,-.821,'food','从弧形橱窗看向海岸'),
 {...location('pier','滨海线 · 晴屿栈桥','晴屿栈桥',seaStops[0].x+6.151,seaStops[0].z+1.447,1.727,'rail','树下看海，也能在黄线旁乘车'),y:deckY},
 {...location('mirror','滨海线 · 镜湾中心','镜湾中心',seaStops[1].x-4.39,seaStops[1].z+1.758,-1.376,'rail','乘一班海上电车，眺望灯塔'),y:deckY},
 location('orbit','海风广场 · 潮轮喷泉','海风广场',514.819,77.296,2.789,'fountain','靠近潮轮喷泉可以坐下，背后是海上电车'),
 ...shopFronts,
 location('radio','杏花夜集 · 折潮电台','杏花夜集',391.714,-80.923,.112,'music','到舞台前点播《晚潮》，左侧小满冰室卖冰橘特调'),
 {...location('skywalk','东屿北路 · 海鸥天桥','海鸥天桥',0,0,0,'street','沿黄色地砖上楼，登桥俯瞰东屿北路'),...climbPoint},
 location('coffee','潮汐焙所','潮汐焙所',379.837,70.65,3.231,'drink','穿过自动门，点一杯海盐拿铁'),
 location('vinyl','针跳唱片','针跳唱片',410.682,71.76,3.108,'music','翻看唱片，在左边的唱机上试听'),
 location('bakery','灯塔面包','灯塔面包',424.776,69.478,3.028,'food','在甜点柜旁挑选，靠窗可以坐下'),
 hill('farm','浅坂 · 稻浪田埂','稻浪田埂',-615.019,-735.491,1.91,'flower','沿着田埂去瓦院，转身是望海公路'),
 hill('village','浅坂 · 青瓦小院','浅坂瓦院',-480.17,-732.671,-1.034,'shop','门前的小径通向稻田'),
 hill('observatory','云岭 · 浅坂天文台','浅坂天文台',-260.834,-934.181,3.167,'clock','在正门台阶左侧操作穹顶，上楼可用观景镜'),
 hill('windfield','上庭 · 风塔花丘','风塔花丘',806.061,-823.16,-2.992,'flower','向山脊走，在夕阳下眺望风车'),
 hill('windroad','峰线风场 · 五号机','峰线风场',697.915,-851.87,2.722,'street','沿着碎石道可以走到塔脚'),
 location('redbridge','云渡川 · 熠潮桥','熠潮桥',327.113,-294.763,-3.127,'street','沿红色斜拉索和步行道前往北岸'),
 location('museum','北岸 · 炉光美术馆','炉光美术馆',231.626,-411.532,1.788,'shop','沿陶艺工房逛到雕塑水庭。身后是旧厂房，西侧台阶通往河景看台'),
 location('terrace','洄湾里 · 水庭商场','洄湾里',303.128,-461.723,-2.355,'shop','沿二层连廊看海，花园有两处楼梯'),
 location('yard','白汐港 · 岸桥','岸桥货场',742.151,67.667,-.963,'sea','从仓库旁仰望装卸机和集装箱船'),
 {...location('hangar','旧港 · 东屿修船所','东屿修船所',683.541,-5.294,-2.957,'street','沿黄线看船台上的白汐 072 号工作艇。西面是船工食堂，东边是海虎机电'),pitch:-.144,arm:5.637},
 location('pineDock','白帆渡口','白帆渡口',-458.5,81.221,0,'sea','沿栈道登上逐浪号，转身穿过钟门前往海棠市集'),
 location('seafair','白帆 · 海棠市集','海棠市集',-474.395,61.339,1.81,'shop','鱼市前沿彩旗走到钟门，右转穿过棕榈广场就是白帆渡口'),
 location('terminalDock','云港 · 观光码头','逐浪号码头',825,80.613,0,'sea','E 乘船，F 观景，L 快进航程'),
 location('marine','云港 · 白浪客运站','白浪客运站',851.99,65.977,Math.PI,'sea','走上右侧阶梯可以远眺港湾'),
 location('iron','云渡川 · 柳汀桥','柳汀桥',-50.245,-321.621,3.068,'street','漫步老桥，沿岸有垂柳和座椅'),
 location('wharf','旧港 · 海关桥','海关桥',725.966,-394.636,.036,'street','穿过铆钉桁架，沿塔吊一侧进入港区'),
 location('arch','浅坂 · 月帆桥','月帆桥',-483.919,-288.69,-3.069,'street','沿弧拱桥前往浅坂丘陵'),
 location('bay','霓湾 · 滨海大道','滨海大道',-34.7,60.045,1.491,'car','在车门旁驾驶轿跑'),
 {...location('baywalk','滨海大道 · 晴浪冰室','晴浪冰室',runStart.x,runStart.z,runStart.yaw,'drink','沿蓝色步道往前，在冰室点一杯海盐苏打，右边的听潮廊可以坐下看海'),pitch:.078,arm:4.012},
 location('home','霓湾 · 十字街口','霓湾街口',-5.48,10.5,2.59,'shop','便利店与环线电车'),
 location('wheel','海风公园','海风公园',119,66.6,.64,'wheel','仰望摩天轮或沿堤岸散步'),
 location('boats','白汐湾游艇会','游艇会',-21.28,80.18,.012,'sea','看海、看灯塔和近海帆船')
]
export const pointsById=new Map(districtPoints.map(p=>[p.id,p]))
export function neighborhood(x,z){
 const area=quarter(x,z);if(area)return area
 if(Math.abs(x+221.28)<51&&Math.abs(z+816.66)<62&&!globalThis.location?.hash?.includes('classic17'))return '浅坂 · 星野营地'
 if(outer(x,z))return districtName(x,z)
 if(x>=-499&&x<=-418&&z>=45.5&&z<=76.6)return '海棠市集'
 if(x>=171.5&&x<=281.8&&z>=-434.8&&z<=-396.6)return '炉光美术馆'
 if(x>=651.8&&x<=715.5&&z>=-44.5&&z<=-2.1)return '东屿修船所'
 if(x>=-466&&x<=-452&&z>76.6&&z<85)return '白帆渡口'
 if(z>84)return x< -275?'白帆渡口':x>710?'白浪客运站':x>510?'镜湾中心':x>310?'晴屿栈桥':'白汐湾'
 if(z< -919&&x> -322&&x< -186)return '浅坂天文台'
 if(z< -748&&x>460)return '峰线风电场'
 if(z< -671&&z> -809&&x< -285&&x> -649)return '浅坂稻田'
 if(z<cut.north)return x>595?'云港北岸':x< -281?'浅坂郊野':z< -661?'上庭公园':'白鹭北岸'
 if(z<cut.south)return '云渡川'
 if(z< -227)return x< -256?'浅坂河滩':x<165?'云渡南岸':'白鹭滨河公园'
 if(x>715)return '旧港船坞'
 if(x>235){
   if(z>-73.33&&z< -48.83&&Math.abs(x-399.91+.188*(z+60))<2.34)return '纸灯巷'
   if(x>368&&x<406&&z> -89.812&&z< -73.33)return '杏花夜集'
   if(x>402&&x<426&&z> -98.8&&z< -79.1)return '东屿北路'
   if(x>367&&x<402&&z> -119.41&&z<=-89.812)return '东屿北路'
   if(z>54&&x>497&&x<541&&z<82)return '海风广场'
   if(z>48)return '东屿海滨'
   if(x>=312&&x<=509&&z< -9&&z> -91)return '杏花里'
   if(x>501&&z> -89&&z< -16)return '旧海关钟楼'
   if(z< -136)return '东屿北路'
   if(x>559)return '海角百货'
   return z< -9?'星环酒店街':'海风步道'
 }
 if(x< -236)return z>31?'白帆海岸':'松岬郊野'
 return ''
}
export function isBlossom(x,z){
 return x>319&&x<505&&z> -80&&z< -18
}
export function streetHeight(x,z){
 const {s,lateral}=blossom.project(x-arcade.x,z-arcade.z)
 if(s<blossom.lo||s>blossom.hi)return null
 const v=Math.abs(lateral)
 if(v>14.44)return null
 if(v<3.975)return -.082
 if(v<4.182)return -.082+.087*(v-3.975)/.207
 return .001
}
