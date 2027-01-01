import {belongings} from './belongings.js'
import * as T from 'three'
import {identity} from './identity.js'
import {grade,scaleSole} from './grade.js'
import {personalize} from './dye.js'
import {orderFit,takeFit,clearFitting} from '../live/fitting.js'
import {readTier,bundles} from '../catalog.js'
import {buildRig} from '../rig.js'
import {createMotion} from '../motion.js'
import {visual} from '../visual.js'
function level(state,now){
 if(Number.isFinite(state.lod))return Math.min(2,Math.max(0,state.lod|0))
 const d=state.distance
 if(!Number.isFinite(d))return now
 if(!state.low&&d<(now===0?8.8:7.17))return 0
 return d>(now===2?18.72:22.5)?2:1
}
export function population(racks){
 const pool=new Map(),cache=new Map(),inactive=[new Set(),new Set(),new Set()]
 const envelopes=new WeakMap()
 function outfitSamples(coat,bottom){
   let variants=envelopes.get(coat)
   if(!variants){variants=new WeakMap();envelopes.set(coat,variants)}
   let rows=variants.get(bottom)
   if(!rows){
      rows=[0,1].map(i=>coat.samples[i].concat(bottom.samples[i]))
      variants.set(bottom,rows)
   }
   return rows
 }
 const meter={decodes:0,borrowed:0,visits:0,reused:0,generated:0,genMs:0,readMs:0}
 const invitations=new WeakMap()
 const label=(number,choice)=>String(number)+(choice?JSON.stringify(choice):'')
 function parts(a){
   return [['anatomy',0],['hair',a.hair],['coats',a.coat],['bottoms',a.bottom],['optics',a.glasses]].map(([slot,index])=>{
      const b=racks[a.master+'_'+slot]
      if(!b?.[index])throw Error(a.tag+' missing '+slot+' '+index)
      return b[index]
   })
 }
 // Only the original visitor number owns the prepared fit. A custom F7
 // visitor or in-place costume replacement invalidates that invitation.
 function preview(n,priority){
   const number=n.citizen,choice=n.customFit
   if(!number||n.guest||n.castId||n.model)return
   let entry=invitations.get(n)
   if(!entry||entry.number!==number||entry.choice!==choice){
      const person=identity(number,choice)
      entry={number,choice,person,wardrobe:parts(person),key:label(number,choice)+'@2'}
      invitations.set(n,entry)
   }
   if(!cache.has(entry.key))orderFit(entry.key,entry.person,entry.wardrobe,2,priority)
 }
 function templates(row,lod){
    const list=pool.get(row)??[]
    if(!list[lod]){
       const t=performance.now()
       list[lod]=row.tiers.length?readTier(row.tiers[lod]):[]
       pool.set(row,list)
       meter.readMs+=performance.now()-t;meter.decodes++
    }
    return list[lod]
 }
 function acquire(id,assets,lod,profileKey){
    const key=profileKey+'@'+lod
    meter.visits++
    let rec=cache.get(key)
    if(!rec){
       const raw=assets.flatMap(item=>templates(item,lod))
       const t=performance.now()
       const fit=takeFit(key,raw)
       const batch=raw.map((part,i)=>personalize(part,id,fit?.[i]))
       rec={key,lod,batch,leases:0};cache.set(key,rec)
       meter.generated++;meter.genMs+=performance.now()-t
    }else{meter.reused++;inactive[lod].delete(rec)}
    rec.leases++;meter.borrowed++
    return rec
 }
 function discard(r){
    if(!r||r.leases)throw Error('Active visual asset')
    inactive[r.lod].delete(r);cache.delete(r.key)
    for(const p of r.batch)p.g.dispose()
 }
 function release(r){
    if(!r)return
    meter.borrowed--
    if(--r.leases===0){
       const list=inactive[r.lod]
       list.add(r)
       if(list.size>[5,12,28][r.lod])discard(list.values().next().value)
    }
 }
 function make({number,choice,seed,style='day',role='commuter',lod,low=false,street=false}){
    const person=identity(number,choice)
    const wardrobe=parts(person),fit=grade(person)
    const samples=outfitSamples(wardrobe[2],wardrobe[3])
    const rig=buildRig(fit.source,fit),root=new T.Group(),surface=visual(rig)
    const {body,draws}=surface
    root.name='白汐 / 市民 '+person.tag
    root.userData.citizen=number
    root.add(body)
    rig.top.bxDrawJoints=rig.list.map(j=>j.b)
    const motion=createMotion(rig,root,{seed:person.seed,style,role,samples,sole:scaleSole(bundles[person.master].sole,fit.t)})
    const {driver,profile}=motion
    const props=street?belongings(root,rig,motion,fit,role):null
    const key=label(number,choice),keys=[key+'@0',key+'@1',key+'@2']
    let live=null,sleeping=false,dead=false,shadowState=null
    let previous=NaN
    function anticipate(distance,rank,minimum=distance){
       if(!live||dead)return
       const lod=live.lod,delta=distance-previous
       previous=distance
       if(lod===2&&distance>26.42&&minimum>19.32)return
       const aim=lod===1?(distance<14?0:2):1
       if(aim===0&&rank>14&&minimum>8.8||cache.has(keys[aim]))return
       const toward=aim<lod?-delta:delta
       const gap=Math.abs(distance-(lod===2?18.72:lod===0?8.8:aim===0?7.17:22.5))
       const closing=Math.min(5,Math.max(0,toward||0)*13)
       if(gap>2.7+closing&&(aim>lod||minimum>(aim===0?7.17:18.72)+.6))return
       orderFit(keys[aim],person,wardrobe,aim,gap/(1+closing)+(aim===2?.5:0))
    }
    function change(next){
       if(next===live?.lod)return
       const shadow=draws[0]?.castShadow??next!==2
       const lease=acquire(person,wardrobe,next,key)
       // Reuse this rig through every transition. Pose, gait, start
       // phase and blinking are independent of the rendering tier.
       surface.bind(lease.batch,next)
       draws[0].castShadow=shadow
       release(live);live=lease;shadowState=null
    }
    function update(dt,state={}){
       if(dead)return
       if(state.sleep||!state.drawn&&state.distance>78&&state.lod==null){sleeping=true;return}
       if(sleeping){driver.start=false;sleeping=false}
       change(level(state,live.lod))
       const has=draws[0].castShadow&&live.lod!==2
       if(has!==shadowState){
          shadowState=has
          for(let i=1;i<draws.length;i++)draws[i].castShadow=has&&draws[i].material.side!==T.BackSide&&draws[i].userData.part!=='trim'
       }
       props?.before(dt,state,live.lod)
       surface.blink(motion.frame(dt,state))
       if(!state.poseLater)props?.after(state,live.lod,has)
    }
    // A fading tier is still being rendered. Hold one extra lease until
    // the final visibility transition releases its geometry.
    function retain(){
       const held=live
       held.leases++;meter.borrowed++
       let returned=false
       return ()=>{if(!returned){returned=true;release(held)}}
    }
    function reference(){rig.reference();surface.blink(0);driver.start=false}
    function dispose(){
       if(dead)return
       dead=true;root.removeFromParent();props?.dispose();motion.dispose();surface.dispose()
       release(live);live=null
    }
    change(lod??(low?2:0))
    update(1/60);driver.start=false
    return {root,body,rig,bones:rig.bones,profile,driver,group:surface,person,update,reference,dispose,change,retain,anticipate,
       get mesh(){return draws[0]},get edge(){return live?.lod===2?null:draws[1]},get low(){return live?.lod!==0},
       get lod(){return live?.lod},get sleeping(){return sleeping},height:person.body.stature*.001,
       eyes:(fit.spec.floor-fit.spec.eyes)*fit.spec.unit}
 }
 function clear(){
    for(const r of cache.values())if(!r.leases)discard(r)
    if(!meter.borrowed){
       for(const row of pool.values())for(const parts of row)if(parts)for(const p of parts)p.g.dispose()
       pool.clear();clearFitting()
    }
 }
 function status(){
    return {...meter,active:meter.borrowed,bank:pool.size,entries:cache.size,idle:inactive.map(a=>a.size)}
 }
 return {make,clear,status,parts,templates,preview}
}
