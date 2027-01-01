import {box,rayBox} from '@arcforge2/physics'
import {Vector3} from 'three'
const p=new Vector3(),aim=new Vector3()
// Resolve occlusion in the view layer. Traffic keeps driving and colliding
// at full cadence. Never move the chase camera just because a van is behind.
export function occlusion(cam,player,game,render){
 const eye=cam.position,hidden=[]
 const a=player,drive=a.status==='drive',ride=a.status==='ride'
 const extent=drive?2.16:ride?.79:.1
 p.set(a.x-extent*Math.sin(a.yaw),a.y+(drive?.47:ride?.639:1.012),a.z-extent*Math.cos(a.yaw))
 aim.subVectors(p,eye)
 const distance=aim.length()
 if(distance<.14)return render()
 aim.multiplyScalar(1/distance)
 const conceal=o=>{if(o.visible){o.visible=false;hidden.push(o)}}
 for(const car of game.traffic.cars){
  if(!car.root.visible||a.coach&&car.coach&&car.seed===a.coach)continue
  if(Math.hypot(car.x-eye.x,car.z-eye.z)>distance+4.2)continue
  const b=box({x:car.x,z:car.z,w:car.w,d:car.l,yaw:car.yaw,y:car.y??0,h:car.vehicle?.size?.h??1.73})
  if(rayBox(eye,aim,b,distance-.06,drive?.337:.19))conceal(car.visual||car.root)
 }
 const guests=game.people.visual.filter(n=>n.castId&&n.guest&&n.root?.visible)
 for(const npc of game.people.visual){
   if(npc.citizen&&guests.some(v=>v.guest===npc.citizen)){conceal(npc.root);continue}
   if(cam.userData.groupPhoto&&!npc.castId&&Math.hypot(npc.x-a.x,npc.z-a.z)<12){conceal(npc.root);continue}
   if(!npc.root.visible||Math.hypot(npc.x-eye.x,npc.z-eye.z)>distance+.37)continue
   const b=box({x:npc.x,z:npc.z,y:npc.y,w:.41,d:.39,h:1.77})
   if(rayBox(eye,aim,b,distance-.144,.081))conceal(npc.root)
 }
 try{return render()}
 finally{for(const o of hidden)o.visible=true}
}

// Narrow lampposts and trunks should not throw the chase camera forward.
// Pick up to two foreground columns intersecting the line to the player.
// This controls only the primary view. The caster, ground contact, reflections
// and physical body remain unchanged throughout a turn.
export function screenPosts(cam,actor,world){
 const marks=cam.userData.bxPosts??(cam.userData.bxPosts=new Float32Array(8))
 marks.fill(0)
 if(!['free','seated','ride','deck','air'].includes(actor.status)||actor.pilot)return
 const a=cam.position,dx=actor.x-a.x,dz=actor.z-a.z,d2=dx*dx+dz*dz
 if(d2<.61||d2>367)return
 const r=Math.sqrt(d2)
 const candidates=world.near(a.x+dx*.5,a.z+dz*.5,r*.5+1.17).boxes
 for(const p of candidates){
   if(p.id!=='lamp'&&p.id!=='tree'&&p.id!=='post'&&p.id!=='utility.pole')continue
   const x=p.x-a.x,z=p.z-a.z
   const along=(x*dx+z*dz)/d2
   if(along<-.046||along>1.004)continue
   const edge=Math.abs(x*dz-z*dx)/r
   const band=Math.min(.675,.18+.283*along)
   const thickness=Math.min(.836,Math.max(p.w,p.d)*.74+.082)
   if(edge>thickness+band+.074)continue
   const level=a.y+((actor.y||0)+1.216-a.y)*along
   if(p.y+p.h<level-.422||p.y>level+.419)continue
   const q=Math.min(1,Math.max(0,(thickness+band+.075-edge)/(.108+.168*along)))
   const opacity=q*q*(3-2*q)
   const offset=marks[3]<marks[7]?0:4
   if(opacity>marks[offset+3]){
     marks[offset]=p.x;marks[offset+1]=p.z;marks[offset+2]=thickness;marks[offset+3]=opacity
   }
 }
}
