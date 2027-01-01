import {streetPose} from '../../pipeline/pedestrian-pose.js'
import {Group} from 'three'
// City 15 presents two consecutive levels with complementary coverage.
// Keep one live skeleton and material palette, even when the camera turns
// back in the middle of the 192 ms transition.
export function withPresence(actor,reveal){
 const {body,group}=actor,pose=streetPose(actor)
 const fading=new Group()
 body.add(fading)
 if(pose&&group.group)group.group.afSkinBatch=fading.afSkinBatch=pose
 let prior=null,blend=false,progress=1,last=null,dead=false
 function drop(){
    if(!prior)return
    for(const mesh of prior.list)mesh.removeFromParent()
    prior.release?.();prior=null
 }
 function windowFor(list,lo,hi){
    for(const m of list){
       m.visible=hi>lo
       m.userData.bxActorMask=(lo<<6)|(63-hi)
       m.userData.bxNoShadow=lo>31||hi<=31
    }
 }
 const bind=group.bind,update=actor.update,dispose=actor.dispose
 group.bind=(batch,lod)=>{
    const now=actor.lod
    if(now===lod)return
    const reversed=prior?.lod===lod
    drop();last=null
    if(blend&&group.draws.length){
       prior={list:group.draws.slice(),lod:now,release:actor.retain?.()}
       fading.add(...prior.list)
       progress=reversed?1-progress:0
    }
    bind(batch,lod)
 }
 actor.update=(dt,s={})=>{
    if(pose&&!s.sleep)pose.sample++
    blend=!!s.blend
    if(s.sleep){drop();last=null}
    const packed=!!(pose&&!s.sleep)
    if(packed)actor.rig.useLocalOnly(true)
    try{update(dt,s)}finally{
       if(packed)actor.rig.useLocalOnly(false)
       blend=false
    }
 }
 actor.hasFade=()=>!!prior
 actor.present=(dt,visibility=1,settle=false)=>{
    if(dead)return
    const top=Math.min(63,Math.max(0,Math.round(63*visibility)))
    if(prior){
       progress=settle?1:Math.min(1,progress+Math.min(.05,Math.max(0,dt))/.192)
       if(progress>=1)drop()
    }
    const close=!prior||actor.lod<prior.lod
    const cut=prior?Math.round(top*reveal(close?progress:1-progress)):top
    if(prior){
       const eye=group.lids[0]?.morphTargetInfluences
       if(eye)for(const draw of prior.list)if(draw.morphTargetInfluences?.length===6)
          for(let j=0;j<3;j++)draw.morphTargetInfluences[j]=eye[j]
    }
    const stamp=top+64*cut+4096*Number(close)
    if(stamp!==last){
       if(prior)windowFor(prior.list,close?cut:0,close?top:cut)
       windowFor(group.draws,close?0:cut,close?cut:top)
       last=stamp
    }
    const life=actor.driver.life
    const cover=life.rain?.cover?.mesh,flowers=life.bouquet?.flowers?.mesh
    if(cover)windowFor([cover],0,top)
    if(flowers)windowFor([flowers],0,top)
 }
 actor.dispose=()=>{
    if(dead)return
    dead=true;drop()
    fading.removeFromParent();dispose()
 }
 return actor
}
