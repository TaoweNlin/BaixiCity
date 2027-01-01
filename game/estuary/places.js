import {arrival} from './xinghua/arrival.js'
import {breeze} from './upland/breeze-plan.js'
import {grade} from '../world/datum.js'
import {around,platform as wheelHeight} from './wheel/layout.js'
import {liftSites} from './terminal.js'
import {drawing,deckLevel,within,ground,quarter} from './plan.js'
const PI=Math.PI
const address=(id,title,short,x,z,yaw,kind='street',hint='',pitch=.042,arm=4.966,y=ground(x,z))=>({id,title,short,x,z,yaw,kind,hint,y,pitch,arm})
export const doorway={x:-7.52,z:12.827,yaw:1.519}
export const sport={x:23.37,z:-185,yaw:.012}
export const pick={x:25.147,z:-185.37,yaw:-1.515}
const service=[
  ['florist','茜庭花房','flower','挑选手捧花','花台旁可以挑选三种手捧花'],
  ['laundry','浪花洗衣','shop','领取下一套衣装','在洗衣柜台可以换上另一套衣服'],
  ['photo','瞬映写真','shop','拍一张街头人像','靠近外景招牌拍照']
]
const shelves=[
  ['NW027','florist'],['DY071','florist'],['BL032','florist'],['BL012','laundry'],['NW026','photo'],['JG052','photo']
]
function shopPoint(town,h,id,catalog,primary){
 const [service,title,kind,action,hint]=catalog
 const [u,v]=h.normal,[E,F]=h.entry,yaw=Math.atan2(-u,-v)
 const lens=address(id,h.name,h.name,E+u*1.958,F+v*1.958,yaw,kind,hint,-.042,4.43,h.y)
 if(town)town.anchors.push({name:'merchant',x:E+u*1.038,y:h.y,z:F+v*1.038,title:action,shop:h.name,action:service,yaw})
 return lens
}
export function addresses(original,town){
 const list=[],ids=new Set()
 const push=item=>{if(!ids.has(item.id)){ids.add(item.id);list.push(item)}}
 const add=(...args)=>push(address(...args))
 add('inlet','橙翼广场 · 虎鲸弧屏','橙翼广场',155,40,-2.712,'shop','沿木栈道北行看虎鲸，转身经过回声桥就是东屿',-.045,5.347)
 add('echo','白汐内湾 · 回声桥','回声桥',215,64,-2.387,'street','从桥顶看潮光，沿橙色灯带走向海风公园',-.012,6.141,deckLevel('回声桥',215,64))
 add('tide','白汐内湾 · 映潮桥','映潮桥',193,-72,-.71,'street','橙翼北座与东岸商业街之间的蓝色拱桥',.076,5.635,deckLevel('映潮桥',193,-72))
 const gate=around(0,-3.474)
 add('wheel','海风公园 · 摩天轮','海风公园',gate.x,gate.z,gate.yaw,'wheel','按 E 等候座舱。F 切换视角，L 加快一圈，回站自动下舱',-.105,5.589,wheelHeight)
 add('seafair','白帆 · 海棠市集','海棠市集',-458.8,70.81,3.128,'shop','逛两座帆顶集市，向南可到白帆渡口',.017,5.2)
 add('visitor','白帆 · 码头游客厅','码头游客厅',-392.367,71.417,PI,'street','从橙色引导线走进一层，沙盘前按 E 环看双湾七区',.058,5.113)
 add('skyorca','白帆 · 风筝观景台','风筝观景台',-343.772,82.135,-.913,'sea','走到观景望远镜前按 E 看虎鲸风筝，滚轮调节倍率',-.294,4.69)
 add('hillGarden','浅坂 · 月池庭院','月池庭院',-461,-602,3.11,'flower','沿坡往上走到雾光温室和茶坞',-.072,5.1)
 add('conservatory','浅坂 · 雾光育苗温室','雾光温室',-587.9,-672.6,3.106,'flower','温室以南是茶园与研究所',-.013,5.4)
 add('skate','白帆 · 轮滑基地','轮滑基地',-731,-174,2.867,'street','穿过飞轮桥，在高处俯瞰滑板公园')
 add('museum','白鹭 · 炉光美术馆','炉光美术馆',231.63,-399.873,3.14,'shop','从江岸穿过敞开的大厅，到画框前按 E 细看馆藏',-.1,5.45)
 add('terrace','白鹭 · 花园酒店','花园酒店',58.671,-458.04,2.023,'shop','顺着坡道绕到柳汀站',-.124,5.31)
 add('library','白鹭 · 媒体图书馆','媒体图书馆',227.624,-496.84,-.225,'shop','图书馆南面是滨河步道',-.075,5.56)
 add('crescent','潮音 · 弦月厅','弦月厅',227.882,-178.23,-2.714,'music','云海大道北侧的水岸艺术中心',-.123,5.7)
 add('radio','杏花夜集 · 折潮电台','杏花夜集',407.089,-86.732,PI,'music','舞台前按 E 点播《晚潮》，沿纸灯巷往西是小满冰室',-.039,5.839)
 add('canopy','上庭 · 圆舞台','上庭圆舞台',244.966,-619.02,PI,'music','沿看台中间向前走上舞台',-.069,5.146)
 add('flyover','霓湾 · 白光廊桥','光带电梯',35.027,-75,-PI*.5,'street','按 E 搭升降梯，过白光廊桥前往星环百货',.023,4.72)
 add('whitewave','东港 · 白浪桨板会馆','白浪会馆',1185.537,-64.862,-2.507,'street','沿白帆路向海走，到云螺庭听风',-.154,5.936)
 add('breeze','浅坂 · 花汐坡','花汐坡',breeze.x,breeze.z,breeze.yaw,'flower','从木栈道走入花田。往西沿天文台路上山可到星野营地',-.105,5.722,grade(breeze.x,breeze.z))
 add('stargarden','浅坂 · 星野营地','星野营地',-221.28,-805.49,-3.115,'street','从穹庐之间穿过，到木台北侧按 E 观测天文台',.077,5.336,grade(-221.28,-805.49))
 add('spray','海绵花园 · 雨庭','雨庭',1166.6,-192.613,-3.073,'street','穿过林间小径，跟着水声找到涡旋喷泉',-.167,5.821)
 add('saltsoda','白帆 · 晴浪冰室','晴浪冰室',-816.201,-126.852,-1.553,'drink','在饮品台按 E 点一罐海盐苏打',-.042,4.644)
 add('nautilus','望潮路 · 云螺庭','云螺庭',1176.531,-6.376,1.548,'street','沿环道散步，穿过彩帆下方的风铃庭',-.199,4.999)
 add('sails','白鹭 · 双帆塔','云帆天廊',381.581,-538.88,Math.atan2(-11.7,-4),'street','搭乘北塔观光梯，从空中走到东塔',-.172,5.31)
 add('sakura','杏花里 · 晴海书房','晴海书房',arrival.x,arrival.z,arrival.yaw,'flower','沿花树走到书房，穿过月下书展就是杏花里主街',arrival.pitch,arrival.arm)
 add('clock','东屿 · 旧海关钟楼','旧海关钟楼',515,-49.554,-.018,'clock','沿主街拱廊向南望海',-.218,6.723)
 add('stop17','17 路 · 杏花里站','杏花里站',395.14,-62.863,.014,'bus','靠近前门，等 17 路去白汐湾')
 add('stopCoast','17 路 · 白汐湾站','白汐湾站',393.51,25.828,PI,'bus','搭乘 17 路前往杏花里')
 add('coffee','潮汐焙所','潮汐焙所',376.3,73.68,PI,'drink','穿过自动门，在柜台点一杯拿铁')
 add('vinyl','针跳唱片','针跳唱片',411,74.37,PI,'music','在左边的唱机上试听新到的唱片')
 add('bakery','灯塔面包','灯塔面包',428,72.47,PI,'food','进店后在甜点柜旁点一杯热牛奶')
 add('yard','旧港 · 岸桥货场','岸桥货场',731.61,80.142,1.107,'sea','看巨型吊臂与东翼观景廊',-.16,6.2)
 add('hangar','旧港 · 东屿修船所','东屿修船所',683.917,22.639,3.108,'street','沿海往东走是高架船台观景廊',-.121,5.427)
 add('harborView','旧港 · 船台观景廊','船台观景廊',654.381,42,1.061,'sea','俯瞰工作艇的检修轨道，沿廊走到两端下楼',.183,6.108,8.4)
 add('marine','东部港湾 · 白浪客运站','白浪客运站',853.852,35.708,-.016,'sea','绕到海边可乘坐逐浪号',-.096,5.53)
 add('bay','云海大道 · 书店停车场','云海大道',pick.x,pick.z,pick.yaw,'car','在驾驶侧上车，直行进入云海大道',.133,4.869)
 add('home','霓湾 · 橘子便利店','橘子便利店',doorway.x,doorway.z,doorway.yaw,'shop','自动门后有便利店，店前停着电摩')
 add('baywalk','霓湾 · 海风餐车','海风餐车',22,74,PI,'drink','到海边餐车点一杯，靠近长椅可以坐下')
 for(const q of service)push(shopPoint(town,drawing.houses.find(h=>h.name===q[1]),q[0],q,true))
 for(const [k,code] of shelves)push(shopPoint(town,drawing.houses.find(h=>h.id===k),'arcade-'+k,service.find(q=>q[0]===code)))
 for(const {street,station} of liftSites)add('line'+station.code,'云湾线 · '+street.label,street.label,street.x,street.z,street.yaw,'rail','乘电梯上站台，靠近黄线候车。L 加快等候，F 切换车内外',.052,4.74,street.y)
 for(const p of original)if(!within(p.x,p.z)||['iron','arch','wharf','redbridge','pineDock','terminalDock','boats'].includes(p.id))push(p)
 return list
}
export const primary=['sakura','inlet','echo','wheel','clock','radio','marine','harborView','whitewave','nautilus','spray','sails','museum','hillGarden','breeze','stargarden','skate','saltsoda','seafair','visitor','skyorca','crescent','tide']
export function projectAtBay(scene){
 return {...scene,name:'白汐市 · 杏花里',start:'sakura',entry:doorway,bayStart:pick,sport,bike:{x:-7.62,z:16.337,yaw:-.289}}
}
