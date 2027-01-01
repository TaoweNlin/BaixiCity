import {Mill} from './form.js'
import {promenade} from './promenade.js'
import {waterfront} from './strand.js'
import {club} from './club.js'
import {artMuseum} from './gallery.js'
import {moonrise} from './recital.js'
import {prism} from './prism.js'
import {starfall} from './cascade.js'
import {sands} from './sands.js'
import {brands} from './collective.js'
import {seasideKiosk} from './portico.js'
import {customs} from './clock.js'
import {postal} from './postoffice.js'
import {clockshop} from './arcadia.js'
import {salon} from './jazz.js'
import {lightwell,beacon} from './lantern.js'
import {crescent} from './auditorium.js'
import {chamber} from './chamber.js'
import {studio,library,records} from './annexes.js'
import {labelTower} from './lanyon.js'
import {resort} from './resort.js'
import {ballroom} from './ballroom.js'


export function building(b,h,lod){
 const m=new Mill(b,h,lod)
 if(h.name==='橙翼广场 · 虎鲸百货'||h.name==='橙翼广场 · 北座')promenade(m,h.name.endsWith('北座'))
 else if(h.name==='旧海关钟楼')customs(m)
 else if(h.name==='海关邮局')postal(m)
 else if(h.name==='钟楼甜品坊'||h.name==='港景照相馆'||h.name==='玻璃海洋厅')clockshop(m)
 else if(h.name==='蓝调城客厅')salon(m)
 else if(h.name==='星环百货 · 光庭')lightwell(m)
 else if(h.name==='星环酒店')beacon(m)
 else if(h.name==='白汐湾游艇会')club(m)
 else if(h.name==='蓝砂酒店')sands(m)
 else if(h.name==='潮音美术馆 · 海湾馆')artMuseum(m)
 else if(h.name==='映月音乐厅')moonrise(m)
 else if(h.name==='折光传媒')prism(m)
 else if(h.name==='星瀑科技大厦')starfall(m)
 else if(h.name==='潮音艺术中心 · 弦月厅')crescent(m)
 else if(h.name==='潮音艺术中心 · 黑盒子')chamber(m)
 else if(h.name==='电声实验室')studio(m)
 else if(h.name==='乐谱图书室')library(m)
 else if(h.name==='北岸音乐商店')records(m)
 else if(h.name==='澜音总部')labelTower(m)
 else if(h.name==='霓湾海月酒店')resort(m)
 else if(h.name==='海月宴会厅')ballroom(m)
 else if(brands.has(h.name)){
   if(h.floors===1)seasideKiosk(m)
   else waterfront(m)
 }
 else return false
 m.put()
 return true
}
export {feature,deck} from './bridges.js'
