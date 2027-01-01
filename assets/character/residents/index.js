// Immutable visual assets are leased by fit and tier. Each resident owns a
// skeleton and persistent animation state. A detail switch changes neither.
import * as T from 'three'
import {smoothstep} from '@arcforge2/core'
const reveal=t=>smoothstep(0,1,t)
import {residentProfile} from './profile.js'
import {residentSkeleton,ResidentDriver} from './rig.js'
import {material,releaseMasks} from './tailor.js'
import {distant,compactPalette} from './distant.js'
import {bake} from './bake.js'
import {RainHold,rainAmount} from './rain-hold.js'
import {Bouquet,bouquetKind} from './bouquet.js'
import {queueShape,bakeryStatus,bakingIdle,stopBaking} from './thread/bakery.js'
export {bakingIdle}
export {createInteraction,createGreeting} from './interaction.js'
export {greetingSample,gestureDurations} from './choreography.js'
const cache=new Map(),unused=[new Set(),new Set(),new Set()]
const keep=[5,9,20]
const waiting=new Map()
let residents=0
function acquire(profile,bones,lod){
 const key=profile.fit+'/'+lod
 let item=cache.get(key)
 if(!item){
   const p={...profile,seed:profile.key,lod,detail:!lod}
   const parts=lod===2?distant(p,bones):bake(p,bones,lod)
   item={key,lod,parts,users:0}
   cache.set(key,item)
 }
 unused[lod].delete(item)
 item.users++
 return item
}
function discard(item){
 cache.delete(item.key)
 unused[item.lod].delete(item)
 for(const part of item.parts)part.mesh.dispose()
}
function retire(item){
 const pool=unused[item.lod]
 pool.add(item)
 if(pool.size>keep[item.lod])discard(pool.values().next().value)
}
function release(item){
 if(item&&!--item.users&&!waiting.has(item.key))retire(item)
}
function arrive(key,lod,parts){
 if(cache.has(key)||!residents){
   for(const p of parts)p.mesh.dispose()
   return
 }
 const item={key,lod,parts,users:0}
 cache.set(key,item)
 if(!waiting.has(key))retire(item)
}
function streamTier(profile,bones,next,old,distance){
 if(next===2){
    if(distance<34.2&&!cache.has(profile.fit+'/1'))queueShape(profile.fit+'/1',profile,bones,1,100+distance,arrive)
    return 2
 }
 if(old===0&&next===0&&distance>7.21&&!cache.has(profile.fit+'/1')){
    queueShape(profile.fit+'/1',profile,bones,1,42+distance,arrive)
 }
 const key=profile.fit+'/'+next
 if(!cache.has(key)&&queueShape(key,profile,bones,next,next*32+distance,arrive)){
   return old===2&&next===0&&cache.has(profile.fit+'/1')?1:old
 }
 if(next===1&&distance>9.7&&distance<14.83&&!cache.has(profile.fit+'/0')){
    queueShape(profile.fit+'/0',profile,bones,0,72+distance,arrive)
 }
 return next
}
export function residentStats(){
 const active=[0,0,0],tiers=[0,0,0]
 let bytes=0,triangles=0,geometries=0
 for(const item of cache.values()){
   for(const {mesh:g} of item.parts){
     bytes+=g.index.array.byteLength;triangles+=g.index.count/3;geometries++
     for(const a of Object.values(g.attributes))bytes+=a.array.byteLength
   }
   tiers[item.lod]++;active[item.lod]+=item.users
 }
 return {residents,assets:cache.size,tiers,active,geometries,triangles,bytes,worker:bakeryStatus()}
}
function levelFor(state,current){
 if(Number.isFinite(state.lod))return Math.max(0,Math.min(2,state.lod|0))
 const d=state.distance
 if(!Number.isFinite(d))return state.low==null?current:state.low?1:0
 if(!state.low&&d<(current===0?11.82:9.46))return 0
 return d>(current===2?23.14:27.6)?2:1
}
// The two resident meshes share a rig, but the distant palette never uses
// fingers or expression controls. Keep the exact ancestor chain for each
// weighted joint. Rendering is free to skip the other branches while the
// driver continues to update every pose and attachment as before.
function drawJoints(skeleton,hip){
 const known=new Set(),order=[]
 function include(b){
   if(known.has(b))return true
   if(!b?.isBone||b.matrixAutoUpdate||!b.matrixWorldAutoUpdate)return false
   if(b!==hip&&!include(b.parent))return false
   known.add(b);order.push(b)
   return true
 }
 for(const b of skeleton.bones)if(!include(b))return null
 return order
}
// A WebGPU renderer may attach an accelerated palette writer. Standard
// Three.js consumers use the same bones without registering any renderer.
export function createResident({role='commuter',seed=1,style,low=false,lod}={},host){
 if(!['commuter','clerk','courier','passenger'].includes(role))throw new RangeError('Unknown resident role '+role)
 if(lod!=null&&(!Number.isInteger(lod)||lod<0||lod>2))throw new RangeError('Invalid detail level')
 const p=residentProfile(role,seed,style),rig=residentSkeleton(p)
 const compact=compactPalette(rig)
 const pose={sample:0,frame:-1,chain:null,parent:new T.Matrix4(),hip:new T.Matrix4(),version:0}
 rig.bones.hip.b.bxResidentPose=pose
 host?.residentPalette?.(rig.skeleton,pose);host?.residentPalette?.(compact.skeleton,pose)
 const root=new T.Group(),body=new T.Group(),driver=new ResidentDriver(p,rig,root)
 root.name=(host?.prefix??'Resident / ')+role
 root.add(body);body.scale.setScalar(p.scale);body.add(rig.bones.hip.b)
 const hip=rig.bones.hip.b,whole=drawJoints(rig.skeleton,hip),reduced=drawJoints(compact.skeleton,hip)
 const mats=new Map()
 let meshes=[]
 let item,level=-1,dead=false,resting=false,request=null
 // The worker can finish several assets while the main thread is busy.
 // Keep one pending lease per interested resident until the next tick.
 function waitFor(key){
   if(request===key)return
   if(request){
      const n=waiting.get(request)-1
      if(n)waiting.set(request,n)
      else{
         waiting.delete(request)
         const ready=cache.get(request)
         if(ready&&!ready.users)retire(ready)
      }
   }
   request=key
   if(request)waiting.set(request,(waiting.get(request)||0)+1)
 }
 const use=(type,edge)=>{
   const key=type+(edge?'Edge':'')
   if(!mats.has(key))mats.set(key,material(type,edge,p,rig.bones))
   return mats.get(key)
 }
 // Two geometry leases can share one pose. On a reversal keep the current
 // ownership, the same driver, all bone transforms and the attached props.
 let outgoing=null,progress=1,lastCut=-1,lastTop=-1,held=null
 function cover(list,lo,hi){
   for(const m of list){
     m.visible=hi>lo
     const state=m.userData
     state.bxActorMask=(lo<<6)|(63-hi)
     state.bxNoShadow=lo>31||hi<=31
   }
 }
 function dropPrior(){
   if(!outgoing)return
   for(const m of outgoing.list){
     m.removeFromParent()
   }
   release(outgoing.item)
   outgoing=null
   hip.bxDrawJoints=level===2?reduced:whole
 }
 function present(dt,visibility=1,settle=false){
   const top=Math.round(visibility*63)
   if(outgoing){
     progress=settle?1:Math.min(1,progress+Math.min(.05,Math.max(0,dt))/.192)
     if(progress>=1)dropPrior()
   }
   const near=!outgoing||level<outgoing.item.lod
   const cut=outgoing?Math.round(top*reveal(near?progress:1-progress)):top
   const accessory=driver.life.rain?.cover?.mesh??driver.life.bouquet?.flowers?.mesh??null
   if(held!==accessory||top!==lastTop){
     held=accessory
     if(held)cover([held],0,top)
   }
   if(cut===lastCut&&top===lastTop)return
   lastCut=cut;lastTop=top
   if(outgoing)cover(outgoing.list,near?cut:0,near?top:cut)
   cover(meshes,near?0:cut,near?cut:top)
 }
 function switchTo(next,blend=false){
   if(next===level)return
   lastCut=lastTop=-1
   if(blend&&outgoing?.item.lod===next){
     const prior=outgoing
     outgoing={item,list:meshes}
     meshes=prior.list;item=prior.item;level=next
     progress=1-progress
     driver.detail=level<2;driver.lod=level
     return
   }
   dropPrior()
   const shadow=meshes[0]?.castShadow??(next<2)
   if(blend&&item){
     outgoing={list:meshes,item}
     progress=0;meshes=[];item=null
   }
   const palette=next===2?compact:rig
   hip.bxDrawJoints=next===2&&!outgoing?reduced:whole
   const fresh=acquire(p,palette.bones,next)
   let count=0
   for(const part of fresh.parts)for(let j=0;j<(part.edge?2:1);j++){
      const mat=use(part.type,!!j)
      let mesh=meshes[count]
      if(!mesh){
        mesh=meshes[count]=new T.SkinnedMesh(part.mesh,mat)
        mesh.frustumCulled=false
        body.add(mesh)
      }
      mesh.name=root.name+' / '+mat.name
      mesh.geometry=part.mesh;mesh.material=mat;mesh.visible=true
      mesh.bind(palette.skeleton,part.bind)
      mesh.userData.residentTier=next
      mesh.userData.part=part.type
      mesh.castShadow=!j&&shadow
      count++
   }
   while(meshes.length>count)meshes.pop().removeFromParent()
   release(item);item=fresh;level=next
   driver.detail=next<2;driver.lod=next
 }
 function update(dt,state={}){
   if(dead)return
   if(state.sleep===true||(!state.drawn&&state.distance>78&&state.lod==null)){
      resting=true;waitFor(null);dropPrior();lastTop=-1
      return
   }
   pose.sample++
   const desired=levelFor(state,level)
   const streaming=state.lod==null&&Number.isFinite(state.distance)&&state.stream!==false
   switchTo(streaming?streamTier(p,rig.bones,desired,level,state.distance):desired,state.blend===true&&!resting)
   waitFor(streaming&&desired!==level?p.fit+'/'+desired:null)
   if(resting){driver.start=false;resting=false}
   const night=Math.max(0,Math.min(1,state.night??0))
   const shadow=meshes[0].castShadow
   for(let i=1;i<meshes.length;i++)meshes[i].castShadow=shadow&&meshes[i].material.side!==T.BackSide
   const cover=state.umbrella>0?rainAmount(state,p):0
   const player=driver.life
   const petals=state.bouquet?bouquetKind(state):0
   if(player.bouquet&&!petals){
      held=null;player.bouquet.dispose();player.bouquet=null
   }
   if(cover>0){
      const hold=player.rain??=new RainHold(body,p,null,level,streaming)
      hold.progress=cover
      driver.update(dt,state)
      hold.follow(rig.bones['hand'+hold.sign],level,night,shadow)
   }else{
      if(player.rain){held=null;player.rain.dispose();player.rain=null}
      if(petals){
         const bunch=player.bouquet??=new Bouquet(body,petals,p,level,streaming)
         bunch.replace(petals)
         bunch.advance(dt,state)
      }
      driver.update(dt,state)
      if(petals)player.bouquet.follow(rig.bones,level,night,shadow)
   }
 }
 function dispose(){
   if(dead)return
   waitFor(null)
   held=null
   driver.life.rain?.dispose();driver.life.rain=null
   driver.life.bouquet?.dispose();driver.life.bouquet=null
   dropPrior()
   dead=true;root.removeFromParent();rig.skeleton.dispose();compact.skeleton.dispose()
   for(const m of mats.values())m.dispose()
   release(item)
   if(!--residents){
      stopBaking()
      for(const old of cache.values())discard(old)
      releaseMasks()
   }
 }
 residents++
 switchTo(lod==null&&low?2:levelFor({low,lod},0))
 update(1/60)
 driver.start=false
 return {root,body,driver,rig,profile:p,bones:rig.bones,update,present,dispose,
   get mesh(){return meshes[0]},get edge(){return level===0?meshes[1]:null},
   get low(){return level!==0},get lod(){return level},get sleeping(){return resting},
   height:(1.462+.319*p.headScale)*p.scale,eyes:(1.462+.134*p.headScale)*p.scale}
}
