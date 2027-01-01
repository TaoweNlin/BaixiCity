import {gateway} from '../../shops/avenue/gate.js'
import {Build,PI} from '../../library/kit.js'
import {posterCase} from '../../shops/avenue/bill.js'
import {readingClock} from '../../shops/avenue/crest.js'
import {streetScenes} from '../../shops/avenue/streetside.js'
import {highRoad} from './realm.js'

import {furnishing} from './furnishing.js'
export {furnishing}
export function fair(town,lookup){
 highRoad(town)
 const x=445.492,z=-48.468,yaw=-PI*.75
 readingClock(town,[x,7.56,z,yaw])
 const club=new Build()
 posterCase(club.at(x,0,z,yaw))
 town.fixed(x,z,3.95,club.finish({name:'杏花里 · 当月书展'}),174)
 const b=new Build()
 gateway(b.at(333.74,0,-49.734,-1.479),{width:9.261,clearance:5.438})
 gateway(b.at(437,0,-50.012,0),{width:6.482,clearance:4.749,title:'书市',legend:'H A R U M I',small:true})
 town.fixed(384, -49.8,63,b.finish({name:'杏花里 · 两座门廊'}),384)
 streetScenes(town,'杏花里',furnishing,lookup)
}
