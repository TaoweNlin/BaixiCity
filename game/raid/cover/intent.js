import {station,separation,wallPoint} from '@arcforge2/gameplay'
import {stanceProfile as P,sideOf} from './profile.js'
import {rearm} from './reach.js'
import {home,port,available,openSide} from './field.js'

// Lens preference, supporting side and permission to travel are independent.
// A route is an order on one live rail. It cannot survive a changed wall,
// a release from cover or a transfer to a different rail.
const unavailable={far:'距离较远，请用 A D 沿墙移动',sealed:'对侧射界封闭',blocked:'沿墙路线受阻',occupied:'沿墙路线有人'}
function goal(q,s,r){
 const u=r.dir*(s.sighted?port(q.face):s.held||s.queuedShot?port(q.face)-P.blindInset:home(q.face))
 if(r.along!==u||r.face!==q.face){
   r.along=u
   r.anchor=wallPoint(q.face,u,q.radius)
 }
 return Math.abs(u-q.along)
}
function occupied(q,r,people){
 for(const m of people){
   if(!m.alive)continue
   const u=station(q.face,m),d=separation(q.face,m)-q.radius
   const gap=Math.max(0,(q.along-u)*r.dir,(u-r.along)*r.dir)
   if(gap*gap+d*d<.69*.69)return true
 }
 return false
}
function validate(q,r,arena,people){
 if(Math.abs(r.dir*port(q.face)-q.along)>P.transferRange)return 'far'
 if(!openSide(arena,q.face,r.dir))return 'sealed'
 const p=wallPoint(q.face,q.along,q.radius),t=r.anchor
 if(!arena.freePath(p.x,p.z,t.x,t.z,P.clearance))return 'blocked'
 // The graph can span a seam. Check actual support and body room across
 // it before offering the route. The motor still sweeps every substep.
 const n=Math.ceil(Math.abs(r.along-q.along)/.21)
 for(let i=1;i<=n;i++){
   if(!available(arena,q.face,q.along+(r.along-q.along)*i/n))return 'blocked'
 }
 return occupied(q,r,people)?'occupied':''
}
export function endCross(q){
 q.auto=0;q.cross=null;q.shoulderHeld=false
}
export function cancelShoulder(q,s){
 if(!q)return
 if(q.auto){
   // Do not reacquire an end by magnetism after the player aborted a move.
   q.keepStation=Math.abs(q.along)<port(q.face)-P.portTolerance
   q.ready=false;q.sliding=false;q.cameraSide=0;rearm(q)
   s.cancelTrigger?.('transfer')
 }
 endCross(q)
}
function tap(q,s){
 s.shoulder=-s.shoulder
 q.cameraSide=s.shoulder===q.side?0:s.shoulder
}
export function shoulder(q,s,op,arena,people){
 if(!q||q.mode==='release')return false
 if(op==='shoulderCancel'){cancelShoulder(q,s);return true}
 if(q.mode!=='post')return true
 // Explicit stationary turns are used by the pose authoring tools. They
 // have no route permission and are never issued by a camera gesture.
 if(op==='guard'){
   if(!q.cross&&!q.shoulderHeld&&!s.sighted&&!s.held&&!q.exposure){
     q.manual=-(q.manual||q.desired);q.cameraSide=0
   }
   return true
 }
 if(op==='shoulderUp'){
   if(!q.shoulderHeld)return true
   q.shoulderHeld=false
   if(!q.auto){q.cross=null;tap(q,s)}
   return true
 }
 if(q.shoulderHeld||op!=='shoulder'&&op!=='shoulderDown')return true
 if(q.auto){cancelShoulder(q,s);return true}
 if(op==='shoulder'){tap(q,s);return true}
 q.shoulderHeld=true
 if(!q.low){
   const dir=-(Math.abs(q.along)>.15?sideOf(q.along):q.side)
   const hold=Math.abs(dir*port(q.face)-q.along)>P.shortRail?P.longHold:P.shoulderHold
   const r=q.cross={phase:'hold',dir,hold,elapsed:0,progress:0,face:q.face,aimed:!!s.sighted}
   r.length=r.remaining=goal(q,s,r)
   r.reason=validate(q,r,arena,people)
 }
 return true
}
export function updateShoulder(q,s,dt,input,raw,arena,people,notice){
 const r=q.cross
 if(!r)return
 const manual=Math.abs(input.side)>.16||Math.abs(raw.side)>.16||Math.abs(raw.fwd)>.3
 if(r.phase==='hold'&&manual){
   // A gesture made while steering can still select a lens. It must not
   // arm a future route when the player lets go of the movement key.
   q.cross=null
   return
 }
 if(manual||s.downed||s.reload>=0||s.swap>=0||s.loading||s.draw<.965||r.aimed&&!s.sighted){
   cancelShoulder(q,s)
   return
 }
 if(s.sighted)r.aimed=true
 const prior=r.along,anchor=r.anchor
 r.remaining=goal(q,s,r)
 if(r.face!==q.face){
   // A destroyed neighbour can change both ends without moving this player.
   if(r.face.key!==q.face.key||Math.hypot(anchor.x-r.anchor.x,anchor.z-r.anchor.z)>.02){
     cancelShoulder(q,s);notice('掩体已改变，停止换边',.9);return
   }
   r.face=q.face;r.reason=validate(q,r,arena,people)
 }else if(prior!==r.along)r.reason=validate(q,r,arena,people)
 if(r.phase==='hold'){
   r.elapsed+=dt;r.progress=Math.min(1,r.elapsed/r.hold)
   if(r.elapsed+1e-7<r.hold)return
   r.reason=validate(q,r,arena,people)
   if(!r.reason){
     r.phase='move';r.progress=0;r.length=r.remaining
     q.auto=r.dir;q.cameraSide=r.dir;q.keepStation=false;q.ready=false
     q.manual=0
   }
 }else{
   if(occupied(q,r,people))r.reason='occupied'
   r.progress=1-Math.min(1,r.remaining/Math.max(.001,r.length))
 }
 if(r.reason){
   cancelShoulder(q,s);notice(unavailable[r.reason],1.04)
 }
}
