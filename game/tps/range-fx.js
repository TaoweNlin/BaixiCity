import {Group} from 'three'
import {volumeBatch,impulseLights} from './fx-mesh.js'
import {makeImpact} from './impact.js'
import {makeMuzzle} from './muzzle.js'
import {makeRegistration} from './digital.js'
import {makeDebris} from './debris.js'

// One immutable set of pools per player. Both the visible geometry and the
// lighting grid receive exactly the same shot, including its first tick.
export function rangeEffects({scene,city,a,cam,template}){
 const group=new Group()
 group.name='青岚 · 射击与巡飞靶';group.visible=false;scene.add(group)
 const glow=volumeBatch(group,true,576),solid=volumeBatch(group,false,372)
 const lights=impulseLights(city),registration=makeRegistration(glow,lights)
 const effects=makeImpact(glow,solid,lights,scene,city,cam)
 const debris=makeDebris(group,a,template)
 const muzzle=makeMuzzle({scene,cam,a})
 let state=null,frameNow=0,lastBrass=-20
 const cue=k=>{
   if(k==='brass'){
     if(frameNow-lastBrass<.091)return
     lastBrass=frameNow
   }
   state?.cue?.(k)
 }
 function begin(s){
   state=s;frameNow=s.clock
   glow.begin();solid.begin();lights.reset()
   muzzle.step(s)
   effects.advance(s.dt)
   debris.advance(s.dt,glow,s,cue)
   registration.call(s)
 }
 function end(){
   glow.end(cam.position);solid.end(cam.position);effects.finish()
   group.visible=!!(glow.used||solid.used||debris.active)
 }
 function shot(info,destroyed){
   muzzle.shot(info)
   const kind=effects.spawn(info,destroyed,state)
   debris.shot(info,destroyed)
   if(kind!=='none'&&kind!=='drone')cue(kind)
   end()
 }
 function clear(){
   state=null;lastBrass=-20
   muzzle.clear();debris.clear();effects.clear()
   lights.reset();glow.begin();solid.begin();end()
 }
 const flyer=(target,X,Y,Z)=>registration.flyer(target,X,Y,Z,state)
 function stats(){
   return {lamps:lights.bank.count,glow:glow.used,solid:solid.used,rigid:debris.active,active:effects.live,
    cap:[glow.maximum,solid.maximum],dropped:glow.dropped+solid.dropped}
 }
 return {begin,shot,flyer,clear,end,stats}
}
