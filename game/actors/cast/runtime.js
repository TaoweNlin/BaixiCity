import * as T from 'three'
import {styleOf} from './core.js'
import {buildRig} from './rig.js'
import {createMotion} from './motion.js'
import {visual} from './visual.js'
import {readTier,bundles} from './catalog.js'

// One immutable geometry per identity and tier. Only the materials, bone
// palette and expression state are private to an individual on the street.
const pool=new Map()
const target=(state,cur)=>{
 if(Number.isFinite(state.lod))return Math.max(0,Math.min(2,state.lod|0))
 const d=state.distance
 if(!Number.isFinite(d))return state.low==null?cur:state.low?1:0
 if(!state.low&&d<(cur===0?11.82:9.46))return 0
 return d>(cur===2?23.14:27.6)?2:1
}
function acquire(data){
 if(!pool.has(data))pool.set(data,{users:0,tiers:new Map()})
 const record=pool.get(data)
 record.users++
 return {
    at(i){
       if(!record.tiers.has(i))record.tiers.set(i,readTier(data.tiers[i]))
       return record.tiers.get(i)
    },
    dispose(){
       if(--record.users===0){
          for(const batch of record.tiers.values())for(const {g} of batch)g.dispose()
          record.tiers.clear()
          pool.delete(data)
       }
    }
 }
}
export function castStats(){
 let instances=0,tiers=0,triangles=0
 for(const entry of pool.values()){
   instances+=entry.users;tiers+=entry.tiers.size
   for(const parts of entry.tiers.values())for(const {g} of parts)triangles+=g.index.count/3
 }
 return {actors:pool.size,instances,tiers,triangles}
}
export function createCast({castId,seed,style,role,low=false,lod}={}){
 const spec=styleOf(castId),data=bundles[castId]
 if(!spec||!data||data.id!==spec.id)throw Error('Unknown wardrobe '+castId)
 const root=new T.Group(),rig=buildRig(spec),group=visual(rig),{body,draws}=group
 root.name='白汐 / '+spec.name
 root.userData.castId=castId
 root.add(body)
 const lease=acquire(data),motion=createMotion(rig,root,{style,role,seed:seed??spec.seed,samples:data.samples,sole:data.sole})
 const {driver,profile}=motion
 rig.top.bxDrawJoints=rig.list.map(j=>j.b)
 let level=-1,sleeping=false,dead=false
 function change(next,source){
    if(next===level)return
    const shadow=draws[0]?.castShadow??next!==2
    group.bind(source??lease.at(next),next)
    draws[0].castShadow=shadow
    level=next
 }
 function update(dt,state={}){
    if(dead)return
    if(state.sleep||(!state.drawn&&state.distance>78&&state.lod==null)){sleeping=true;return}
    if(sleeping){driver.start=false;sleeping=false}
    change(target(state,level))
    const shadow=draws[0].castShadow
    for(let i=1;i<draws.length;i++)draws[i].castShadow=shadow&&draws[i].material.side!==T.BackSide&&draws[i].userData.part!=='trim'
    group.blink(motion.frame(dt,state))
 }
 function reference(){
    rig.reference();group.blink(0);driver.start=false
 }
 function dispose(){
    if(dead)return
    dead=true;root.removeFromParent();motion.dispose();group.dispose();lease.dispose()
 }
 change(lod==null&&low?2:target({low,lod},0))
 update(1/60)
 driver.start=false
 return {castId,root,body,rig,group,bones:rig.bones,profile,driver,update,reference,dispose,change,
    get mesh(){return draws[0]},get edge(){return level===2?null:draws[1]},
    get low(){return level>0},get lod(){return level},get sleeping(){return sleeping},
    height:(spec.floor-spec.crown)*spec.unit,eyes:(spec.floor-spec.eyes)*spec.unit}
}
