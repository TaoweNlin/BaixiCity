import {createCityHero} from '../actors/city-hero.js'
import {createInteraction} from '../actors/residents/index.js'
import {actor,walkStep} from '../client/ground.js'
import {TraversalEffects} from '@arcforge2/vfx'

// Warm the selected procedural rig before it first enters the scene. A
// throwaway set of springs, contact anchors and particles keeps loading work
// independent of player input and the authoritative clock. No GPU commands,
// actions, sounds, or level changes are issued during this exercise.
export async function warmLocomotion(outfit,quality){
 const start=performance.now()
 const avatar=createCityHero({outfit})
 const interaction=createInteraction(avatar)
 const effects=new TraversalEffects(quality)
 const a=actor(),floorAt=()=>0
 const surface={
   move(m,d){
     m.x+=d.x;m.z+=d.z
     m.y=Math.max(0,m.y+d.y)
     return {grounded:m.y===0}
   }
 }
 const step=1/60,limit=168,weather={rain:0},near=[]
 let tick=performance.now(),hits=0
 try{
   effects.skin.prepare(avatar)
   for(let i=0;i<limit;i++){
     const clock=i*step,u=i%84,move=u>=6&&u<74
     walkStep(a,{side:move?.3*Math.sin(.067*i):0,fwd:+move,sprint:u>23&&u<66,jump:u===48},step,surface,.66*Math.sin(i*.11))
     const root=avatar.root
     root.position.set(a.x,a.y,a.z)
     root.rotation.set(0,a.yaw,0,'YXZ')
     const sn=Math.sin(a.yaw),cs=Math.cos(a.yaw)
     const physics={enabled:true,x:a.x,z:a.z,y:a.y,yaw:a.yaw,vx:a.vx,vy:a.vy,vz:a.vz,
        turn:a.turn,ground:a.grounded,altitude:a.y,impact:a.airImpact||0,strike:null,near}
     interaction.update(step,{field:{active:true,present:true},physics,
        speed:a.speed,turn:a.turn,forward:a.vx*sn+a.vz*cs,side:a.vx*cs-a.vz*sn,
        floorAt,mode:a.mode,vy:a.vy,land:a.land,phase:a.phase,clock})
     effects.advance(step,clock,quality,{actor:a,hero:avatar,pose:avatar.pose,root,
       weather,material:'stone',floor:0,enabled:true,land:a.airImpact||0})
     if(effects.active)hits++
     const now=performance.now()
     if(now-tick>24){await new Promise(r=>setTimeout(r,0));tick=performance.now()}
   }
   return {id:'motion-prime',steps:limit,hits,ms:Math.round(performance.now()-start)}
 }finally{
   effects.reset()
   interaction.dispose()
   avatar.dispose()
 }
}
