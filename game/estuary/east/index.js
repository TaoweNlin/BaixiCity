// Maritime quarter. Assets are dispatched by their canonical drawing labels.
import {outline} from './skin.js'
import {dryWorks} from './works.js'
import {civic,echo} from './campus.js'
import {terminal} from './terminal.js'
import {shelter,ticketScreen,annex} from './platform.js'
import {parkedCoach} from './shuttle.js'
import {slip} from './launch.js'
import {gantry} from './crane.js'
import {cargo,capstan,tank,inspection} from './goods.js'
import {marineLift} from './lobby.js'
import {yard} from './yard.js'
import {stand,transfer} from './court.js'
import {distribution} from './distribution.js'
import {distributionPaint} from './freight-paint.js'
import {trucks,freightContacts} from './lorry.js'
import {siteCells} from './sites.js'
import {memorial,tideGauge} from './promenade.js'
import {reliefSailor} from './sailor.js'
import {surfStall} from './boardwalk.js'
import {windTower} from './wind-tower.js'
import {flowerMarket} from './glasshouse.js'
import {tideOffice} from './port-edge.js'
import {customs} from './customs.js'
import {iceBar} from './ice-bar.js'
import {wingSports} from './wave-sports.js'

const houses={
 '风帆数据塔':windTower,'云港花市':flowerMarket,'观潮口岸服务处':tideOffice,'临海俱乐部':tideOffice,
 '浮冰饮吧':iceBar,'风翼体验社':wingSports,
 '港机零担中转库':distribution,'同城快运分拣中心':distribution,
 '北埠电池周转库':distribution,'快检一线库':distribution,
 '云港应急检修库':distribution,'海关数字查验中心':customs,
 '潮尺报告厅':civic,'浪尖蓝剧场':civic,'海翼创客中心':civic,
 '沿岸联合票厅':annex,'蓝环自行车驿站':annex,
 '东屿修船所':dryWorks,'白浪客运站':terminal,'船台西翼观景梯':marineLift,'岸桥东翼观景梯':marineLift
}
export function building(b,h,lod){
 const draw=houses[h.name]
 if(!draw)return false
 const loop=outline(h)
 draw(b.at(h.x,0,h.z),h,lod,loop)
 if(draw===distribution){
   trucks(b,h.name,lod)
   distributionPaint(b,h,lod,loop)
 }
 transfer(b,h,lod)
 return true
}
export function feature(b,item,lod){
 const n=item.name
 if(n==='螺旋桨纪念碑')memorial(b,item,lod)
 else if(n==='代班水手雕像')reliefSailor(b,item,lod)
 else if(n==='潮汐水位表')tideGauge(b,item,lod)
 else if(/^冲浪板铺[123]$/.test(n))surfStall(b,item,lod)
 else if(n==='回波晶塔')echo(b,item,lod)
 else if(n==='南候车亭'||n==='北候车亭')shelter(b,item,lod)
 else if(n==='船票景墙')ticketScreen(b,item,lod)
 else if(/^(海风公交泊位|机场快线泊位)\d+$/.test(n)){
   parkedCoach(b,item,lod)
   stand(b,item,lod)
 }
 else if(/^工作艇船台[东西]轨$/.test(n))slip(b,item,lod)
 else if(/^岸桥[一二]号机$/.test(n))gantry(b,item,lod)
 else if(/^(工作艇配件箱|岸桥待吊箱|北埠待装箱|快运空箱|冷藏箱排)\d+$/.test(n))cargo(b,item,lod)
 else if(/^绞盘[12]$/.test(n))capstan(b,item,lod)
 else if(/^滤池[123]$/.test(n))tank(b,item,lod)
 else if(/^查验棚[12]$/.test(n))inspection(b,item,lod)
 else return false
 if(n==='船票景墙')transfer(b,item,lod)
 else if(item.k!=='bus')yard(b,item,lod)
 return true
}

export function contact(town){
 freightContacts(town)
 siteCells(town)
}
