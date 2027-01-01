import {Walk,Mill,P,cos,sin} from './form.js'
import {tidewheel} from './tidewheel.js'
import {cinema} from './film.js'
import {sunset} from './bandstand.js'
import {seaWing,seating} from './seafront.js'
import {garland,courtSeat,terraceSeat} from './courts.js'
import {brow,stationSail} from './canopies.js'
import {ticketGallery} from './turnstiles.js'

const marks=new Map([
 ['逐光花环',[garland,-P*.5]],
 ['候车庭座椅',[courtSeat,0]],
 ['橘翼站前雨棚',[stationSail,0]],
 ['长凳花台',[terraceSeat,P*.5]],
 ['百货外飘檐',[brow,0]],
 ['星轮检票廊',[ticketGallery,P*.05]],
 ['潮轮喷泉',[tidewheel,P*.5-.243]],
 ['放映喷泉',[cinema,-P*.5]],
 ['落潮舞台',[sunset,P*.5]],
 ['海风观演台',[seating,0]],
 ['橘翼海风廊',[seaWing,P/12]],
])
export function square(b,h,lod){
 const record=marks.get(h.name)
 if(!record)return false
 const [build,yaw]=record
 const local=h.outline.map(([x,z])=>[(x-h.x)*cos(yaw)-(z-h.z)*sin(yaw),
     (x-h.x)*sin(yaw)+(z-h.z)*cos(yaw)])
 const q=b.at(h.x,0,h.z,yaw)
 const m=new Mill(q,h,lod)
 build(m,new Walk(local),local)
 m.put()
 return true
}
