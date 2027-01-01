import {Vector3} from 'three'
import {clamp,wrap} from '@arcforge2/core'
import {station,separation,wallPoint,wallMember} from '@arcforge2/gameplay'
import {stanceProfile as P,suit,groundDistance as dist,sideOf} from './profile.js'

const from=new Vector3(),to=new Vector3()
export const home=f=>Math.max(.01,f.span-suit(f).rest)
export const port=f=>Math.max(0,f.span-suit(f).reach)
export function bind(f,u){
 const along=clamp(u,-home(f),home(f)),radius=suit(f).offset
 return {face:f,box:wallMember(f,along),x:f.x,z:f.z,nx:f.nx,nz:f.nz,rx:f.rx,rz:f.rz,
   radius,reach:port(f),span:f.span,low:f.low,height:f.height,yaw:f.yaw,along,anchor:wallPoint(f,along,radius)}
}
// Validate the live supporting solid, not just the graph plane. Thin seams
// are accepted only when the probe on both sides still has a neighbour.
export function supported(arena,f,u){
 const owner=wallMember(f,u)
 if(!owner||owner.active===false||owner.fuse)return false
 const y=arena.bounds.y+(f.low?.68:1.18)
 const hit=k=>{
   const x=f.x+f.rx*k,z=f.z+f.rz*k
   from.set(x-f.nx*.299,y,z-f.nz*.299)
   to.set(x+f.nx*.071,y,z+f.nz*.071)
   const test=arena.segment(from,to,.007)
   return test&&f.members.some(v=>v.box===test.body.ref)
 }
 return !!(hit(u)||hit(u-.1)&&hit(u+.1))
}
export function available(arena,f,u,margin=P.clearance){
 const p=wallPoint(f,u,suit(f).offset)
 return arena.clear(p.x,p.z,margin)&&supported(arena,f,u)
}
export function openSide(arena,f,s){
 const u=s*port(f)
 if(!available(arena,f,u))return false
 // Both the cheek outside the return and the line of the barrel must fit.
 const a=wallPoint(f,s*(f.span+.292),.327)
 const b=wallPoint(f,s*(f.span+.292),-.243)
 const y=arena.bounds.y+(f.low?.79:1.297)
 from.set(a.x,y,a.z);to.set(b.x,y,b.z)
 return !arena.segment(from,to,.145)
}
export function contact(arena,a,view,max=P.walkIn,prior=null){
 let best=null,cost=Infinity
 for(const f of arena.coverGraph.edges){
  const depth=separation(f,a)
  if(depth<=.07||depth>max)continue
  const u=station(f,a),over=Math.max(0,Math.abs(u)-f.span)
  if(over>Math.min(1.08,.14+.88*depth))continue
  const facing=Math.cos(wrap(f.yaw-view.yaw))
  if(facing<(depth<.98?-.10:.36))continue
  const slot=clamp(u,-home(f),home(f))
  const goal=wallPoint(f,slot,suit(f).offset)
  const gap=dist(a,goal)
  const score=gap+.87*(1-facing)+over*.29-(prior?.face===f?.147:0)
  if(score>=cost||!available(arena,f,slot))continue
  if(gap>.02&&!arena.freePath(a.x,a.z,goal.x,goal.z,.289))continue
  best={...bind(f,slot),dist:depth,edge:f.span-Math.abs(slot),weight:0,peek:0,blind:0,
    side:sideOf(u),slide:0,gap}
  cost=score
 }
 return best
}
export function edgeRoute(arena,q,s){
 const f=q.face,other=arena.coverGraph.adjacent(f,s)
 if(!other||!openSide(arena,f,s)||!openSide(arena,other,-s))return null
 const end=bind(other,-s*home(other))
 if(!available(arena,other,end.along))return null
 const lip=wallPoint(f,f.span*s),curve=[]
 const R=Math.max(.502,q.radius,end.radius)
 // True swept round over the shared convex corner. The wider start and end
 // prevent the player's footprint grazing a corner with a square broadphase.
 for(let j=0;j<=10;j++){
   const t=j/10,ang=t*Math.PI*.5
   const x=lip.x-R*(f.nx*Math.cos(ang)+other.nx*Math.sin(ang))
   const z=lip.z-R*(f.nz*Math.cos(ang)+other.nz*Math.sin(ang))
   curve.push({x,z,yaw:wrap(f.yaw+s*ang)})
 }
 curve.push({...end.anchor,yaw:other.yaw})
 let last=wallPoint(f,q.along,q.radius)
 for(const p of curve){
   if(!arena.clear(p.x,p.z,.354)||!arena.freePath(last.x,last.z,p.x,p.z,.333))return null
   last=p
 }
 return {curve,end,exitSide:s}
}
export function jumpRoute(arena,a,q,view,findPath,previous){
 const lookX=Math.sin(view.yaw),lookZ=Math.cos(view.yaw)
 const list=[]
 for(const f of arena.coverGraph.edges){
   if(f===q.face||f.members.some(x=>q.face.members.some(y=>y.box===x.box)))continue
   const front=f.nx*lookX+f.nz*lookZ
   if(front<.26||separation(f,a)<1.13)continue
   const axis=station(f,a)+(separation(f,a)-suit(f).offset)*(lookX*f.rx+lookZ*f.rz)/front
   const slot=clamp(axis,-home(f),home(f)),p=wallPoint(f,slot,suit(f).offset)
   const dx=p.x-a.x,dz=p.z-a.z,d=Math.hypot(dx,dz)
   if(d<1.42||d>P.transferRange||(dx*lookX+dz*lookZ)/d<.716)continue
   const offset=Math.abs(dz*lookX-dx*lookZ)
   const penalty=offset/d*10+d*.329+1.23*(1-front)-(previous?.end?.face===f?.513:0)
   if(!available(arena,f,slot))continue
   // Sight to the near side. The user cannot select a post behind a closed
   // gate or the middle of a tall wall simply by rotating the camera.
   from.set(a.x,arena.bounds.y+1.54,a.z)
   if(!q.low&&q.edge<.75){
     const t=q.side*(q.edge+.292)
     from.x+=t*q.rx;from.z+=t*q.rz
   }
   to.set(p.x,arena.bounds.y+Math.min(1.439,f.height+.131),p.z)
   if(arena.segment(from,to,.023,.052))continue
   list.push({face:f,slot,penalty,d})
 }
 list.sort((l,r)=>l.penalty-r.penalty)
 for(const row of list.slice(0,4)){
   const end=bind(row.face,row.slot),path=findPath(a,end.anchor)
   if(!path.length||dist(path.at(-1),end.anchor)>.069)continue
   let last=a,length=0,bad=false
   for(const p of path){
     length+=dist(last,p)
     if(!arena.clear(p.x,p.z,P.body)||!arena.freePath(last.x,last.z,p.x,p.z,.305)){bad=true;break}
     last=p
   }
   if(bad||length>Math.min(P.transferRange*1.4,row.d*1.59+1.1))continue
   return {end,path,length}
 }
 return null
}
