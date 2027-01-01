import {Vector3,Group} from 'three'
import {smoothstep} from '@arcforge2/core'
import {Build,PI,P} from '../quay/finish.js'
import {point,FLOOR} from '../quay/plan.js'

// Every station uses the actual level, colliders and weapon controller.
// A practice visit does not accept a mission or modify a checkpoint.
export const stations=[
 {label:'矮墙',hint:'起身瞄准 · 贴边侧探',start:point(3,0),targets:[[13.43,-3.46],[19.6,.14],[12.65,4.12]]},
 {label:'高墙',hint:'轻按换肩 · 长按换边',start:point(5.31,6.17),targets:[[14.02,4.26],[14.39,9.95],[18.65,11.54]]},
 {label:'联排木箱',hint:'绕角 · 破坏与转移',start:point(15.07,5.05,PI),targets:[[12.29,-.9],[14.18,-3.01],[19.13,-3.31]]}
]
function plate(i){
 const feet=Build.buffered(),disc=Build.buffered()
 feet.box(0,.047,0,.729,.094,.486,P.black,'rubber')
 feet.box(0,.122,0,.656,.074,.391,P.slate,'metal')
 feet.box(0,.212,0,.51,.117,.294,P.navy,'paint')
 for(const s of [-1,1]){
   feet.box(s*.191,.275,0,.077,.16,.211,P.grey,'metal')
   feet.box(.228*s,.141,.205,.149,.047,.014,P.amber,'neon')
   feet.box(.119*s,.207,.153,.091,.032,.009,P.trim,'metal')
 }
 const base=feet.finish({name:'range · steel base'}).root
 disc.box(0,.49,0,.132,1.018,.076,P.iron,'metal')
 disc.box(0,.47,.043,.039,.511,.007,P.amber,'paint')
 const band=i===1?P.coral:P.teal
 for(const [radius,depth,col,mat] of [[.411,0,P.navy,'metal'],[.384,.032,P.trim,'metal'],
   [.36,.049,band,'paint'],[.304,.059,P.white,'paint'],[.272,.068,P.iron,'paint'],
   [.201,.077,P.light,'paint'],[.171,.087,P.navy,'paint'],[.109,.1,P.amber,'neon']]){
   disc.rod(0,1.048,depth,radius,depth===0?.063:.012,col,mat,PI*.5,0,true)
 }
 for(const s of [-1,1]){
   disc.box(.265*s,1.048,.092,.211,.016,.018,P.light,'paint')
   disc.box(0,1.048+.265*s,.092,.016,.211,.018,P.light,'paint')
 }
 const leaf=disc.finish({name:'range · folding plate'}).root
 const root=new Group()
 root.add(base,leaf);leaf.position.y=.269
 return {id:'practice.'+i,root,leaf,angle:0,age:-1,alive:true,practice:true}
}
export function createRange({scene,impact,cue}){
 const targets=[0,1,2].map(plate)
 const group=new Group()
 for(const t of targets)group.add(t.root)
 group.visible=false;scene.add(group)
 const level={enabled:false,index:0,diagnostics:false,hits:0,shots:0,bulls:0,station:stations[0]}
 function choose(index){
   const station=stations[index]
   Object.assign(level,{enabled:true,index,station,hits:0,shots:0,bulls:0})
   group.visible=true
   for(const [j,m] of targets.entries()){
     const p=point(...station.targets[j])
     const yaw=Math.atan2(station.start.x-p.x,station.start.z-p.z)
     m.root.position.set(p.x,FLOOR,p.z);m.root.rotation.y=yaw
     m.leaf.rotation.x=0;m.age=-1;m.alive=true;m.yaw=yaw
     m.dir=new Vector3(Math.sin(yaw),0,Math.cos(yaw))
     m.center=m.root.position.clone().addScaledVector(m.dir,.085)
     m.center.y+=1.317
   }
 }
 function tick(dt){
   for(const m of targets){
     if(m.age<0)continue
     m.age+=dt
     const p=m.age
     m.leaf.rotation.x=-1.474*smoothstep(0,.18,p)*(1-smoothstep(.86,1.246,p))+
       (p>1.242?.091*Math.sin((p-1.242)*39)*Math.exp(-15*(p-1.242)):0)
     if(p>1.242)m.alive=true
     if(p>1.61){m.age=-1;m.leaf.rotation.x=0}
   }
 }
 function trace(origin,dir,max){
   let best=null
   for(const t of targets){
     if(!t.alive)continue
     const denom=t.dir.dot(dir)
     if(Math.abs(denom)<.02)continue
     const travel=(t.center.dot(t.dir)-origin.dot(t.dir))/denom
     if(travel<.015||travel>=max)continue
     const hit=origin.clone().addScaledVector(dir,travel)
     const dist=hit.distanceTo(t.center)
     if(dist>.411)continue
     const n=t.dir.clone().multiplyScalar(denom<0?1:-1)
     best={actor:t,target:t,distance:travel,point:hit,part:'plate',normal:n,critical:dist<=.109}
     max=travel
   }
   return best
 }
 function hit(info){
   const t=info.actor
   if(!t.alive)return
   level.hits++;if(info.critical)level.bulls++
   t.age=0;t.alive=false
   impact(info.point,info.normal,'metal');cue('steel',t.center,.77)
   return {damage:info.critical?100:50,plated:true}
 }
 function hide(){group.visible=false;level.enabled=level.diagnostics=false}
 return {level,choose,targets,tick,trace,hit,hide}
}
