import {clamp} from '@arcforge2/core'
import {V,range,bearing} from './signals.js'
import {X0,Z0,FLOOR} from '../quay/plan.js'
import {wallPoint,wallMember,separation,station} from '@arcforge2/gameplay'

const limits=[[1.07,36.83],[39.31,78.71],[81.37,120.68]]
export function makePositions({arena,people,rand,feet,network}){
 const from=V(),to=V(),hidden=V()
 const risk=(x,z,m)=>{
   let score=0
   for(const n of people){
    if(!n.alive||n===m||n.zone!==m.zone)continue
    const d=Math.hypot(n.x-x,n.z-z),t=n.post?.rest||n.dest
    if(d<1.34)return 66
    if(d<3.3)score+=(3.3-d)*1.89
    if(t&&Math.hypot(t.x-x,t.z-z)<2.43)return 66
   }
   for(const b of arena.solids){
    if(!b.active||b.kind!=='barrel'||b.zone!==m.zone)continue
    const d=Math.hypot(x-b.x,z-b.z)
    if(d<3.41)score+=(3.41-d)*(m.elite?5.1:2.65)
   }
   return score
 }
 const postHeight=m=>m.boss?1.37:m.female?1.287:1.409
 function paths(m,choices,job,now){
   choices.sort((a,b)=>a.cost-b.cost)
   for(const c of choices.slice(0,5)){
     if(c.cost>44)continue
     if(range(m,c.rest)<.24){feet.stop(m);m.arrived=now}
     else if(!feet.order(m,c.rest,job,now))continue
     m.post=c.box?c:null
     m.stance=m.dest?'moving':'settle'
     m.settle=m.dest?0:now+.21
     m.nextPlan=now+1.11
     m.maneuver=job
     return true
   }
   return false
 }
 // A post has two positions: concealed and exposed. A corner requires a
 // real walkable step between the two. The stationary shot is checked again
 // from the weapon after the character animation has been solved.
 function seek(m,now,why='secure'){
   const target=m.observed
   const choices=[]
   const old=m.post?.box,press=why==='push',cover=why==='withdraw',flank=why==='flank'
   const R=range(m,target)
   const spacing=m.c.spacing*(press?.71:cover?1.16:1)
   const sideWanted=m.lane
   to.copy(target);to.y=Math.max(to.y,FLOOR+1.135)
   for(const face of arena.coverGraph.edges){
    // The shooter stands on the exterior (positive distance). To be
    // protected, the remembered target must be across the solid. In a
    // compound wall the far plane belongs to the selected member.
    const plane=separation(face,target)
    if(plane>-.76)continue
    const high=!face.low
    const extent=face.span
    const order=Math.abs(face.nx)>.71?Math.sign(face.nx):-Math.sign(face.nz)
    for(const lateral of [-order,order]){
       const u=lateral*Math.max(0,extent-(high?.347:.562)),b=wallMember(face,u)
       if(plane>2*separation(face,b)-.76)continue
       if(!b.active||b.zone!==m.zone||b.h<.86||b.fuse||b===old||
          b.style==='console'&&b.x<target.x+1||b.id===m.previous&&now<m.previousUntil)continue
       if(people.some(n=>n.alive&&n!==m&&n.post?.box===b))continue
       if(high&&b.d>7.7&&range(b,m)>10)continue
       const rest=wallPoint(face,u,.526)
       const peek=high?wallPoint(face,lateral*(extent+.449),.526):rest
       const walk=range(m,rest),d=range(rest,target)
       if(walk>24||d<4.75||d>32||d<spacing*.58||press&&d>R-1.8||cover&&walk>10.8)continue
       if(flank&&(rest.z-Z0)*sideWanted<4.24)continue
       if(!arena.clear(rest.x,rest.z,.39)||!arena.clear(peek.x,peek.z,.405))continue
       if(high&&!arena.freePath(rest.x,rest.z,peek.x,peek.z,.372))continue
       hidden.set(rest.x,FLOOR+(high?1.466:.806),rest.z)
       const shield=arena.segment(hidden,to,.031,.154)
       if(!shield||!face.members.some(part=>part.box===shield.body?.ref))continue
       from.set(peek.x,FLOOR+postHeight(m),peek.z)
       const screen=arena.segment(from,to,.042,.084)
       if(screen&&screen.body?.ref?.kind!=='crate'&&screen.body?.ref?.kind!=='barrel')continue
       const short=arena.freePath(m.x,m.z,rest.x,rest.z,.37)
       const lanePenalty=flank?Math.max(0,9.4-(rest.z-Z0)*sideWanted)*1.35:
               Math.abs(rest.z-Z0)>12.4&&!cover?1.85:0
       const cost=walk*(cover?.89:flank?.237:.414)+Math.abs(d-spacing)*.441+
         (short?0:2.11)+lanePenalty+(screen?3.36:0)+risk(rest.x,rest.z,m)+
         (b.kind==='crate'?2.02:0)+(high?(m.elite||m.tactic==='right'?-1.66:.48):0)+rand()*.81
       if(cost>43)continue
       choices.push({box:b,face,revision:arena.revision,rest,peek,high,side:lateral,heading:bearing(rest,target),cost})
    }
   }
   return paths(m,choices,why,now)
 }
 function lane(m,now,why){
   const center=m.observed,flank=why==='flank',boss=m.boss
   const [lo,hi]=limits[m.zone]
   const tau=Math.PI*2,goals=[]
   const radius=why==='push'?6.73:boss?12.85:9.1
   const post=postHeight(m),preferred=m.lane
   const wanted=(m.volley%2?1:-1)
   for(let j=0;j<24;j++){
     const u=(j/24)*tau+rand()*.061,R=radius*(.68+.62*rand())
     let x=clamp(center.x+Math.cos(u)*R,X0+lo,X0+hi)
     let z=clamp(center.z+Math.sin(u)*R,Z0-13.29,Z0+13.29)
     if(flank){
       x=clamp(center.x+2.76+rand()*10.83,X0+lo,X0+hi)
       z=Z0+preferred*(8.16+rand()*5.38)
     }
     const rest={x,z}
     const d=range(m,rest),target=range(rest,center)
     if(d<1.01||target<4.5||!arena.clear(x,z,boss?.51:.43))continue
     from.set(x,FLOOR+post,z);to.copy(center);to.y=Math.max(to.y,FLOOR+1.21)
     const blocked=!!arena.segment(from,to,.025,.17)
     const direct=arena.freePath(m.x,m.z,x,z,.404)
     const price=blocked?(flank?6.18:14.1):0
     const cost=price+Math.abs(target-radius)*.32+d*(flank?.21:.46)+risk(x,z,m)+
       (direct?0:1.88)+(boss?Math.abs(z-Z0-wanted*4.5)*.49:0)+
       (flank?Math.abs(target-10)*.29:0)+rand()*.41
     goals.push({rest,cost})
   }
   return paths(m,goals,why,now)
 }
 function go(m,now,how){
   if(m.post){m.previous=m.post.box.id;m.previousUntil=now+7.5}
   if(m.boss)return lane(m,now,'advance')
   if(how==='flank'){
     m.flanked=now+11.3
     if(lane(m,now,how))return true
   }
   const yes=seek(m,now,how)||lane(m,now,how)
   if(!yes){m.nextPlan=now+.823;return false}
   return yes
 }
 function valid(m){
   const p=m.post
   if(!p)return true
   if(!p.box.active||p.box.fuse)return false
   if(p.revision===arena.revision)return true
   const f=arena.coverGraph.owners.get(p.box)?.find(n=>n.nx*p.face.nx+n.nz*p.face.nz>.99999)
   if(!f||f.low===p.high||Math.abs(station(f,p.rest))>f.span||!arena.clear(p.rest.x,p.rest.z,.373))return false
   if(p.high&&(p.side*station(f,p.peek)<f.span+.32||!arena.freePath(p.rest.x,p.rest.z,p.peek.x,p.peek.z,.344)))return false
   p.face=f;p.revision=arena.revision
   return true
 }
 function shift(m,now,expose){
   const p=m.post
   if(!p||!p.box.active)return false
   const to=expose?p.peek:p.rest
   if(!p.high||range(m,to)<.072)return true
   if(!arena.freePath(m.x,m.z,to.x,to.z,.34))return false
   return feet.order(m,to,expose?'reveal':'hide',now)
 }
 function arrive(m,now){
   if(m.dest)return
   if(m.maneuver==='flank'){m.inPosition=true;m.flanked=now+8.65}
   m.stance='settle';m.settle=now+(m.boss?.295:m.elite?.145:.215)
   m.burstsHere=0;m.relocate=now+(m.boss?3:5.4)+rand()*3.74
   m.busy=now+1.15
   if(m.post)m.post.used=now
 }
 return {go,seek,lane,arrive,shift,valid}
}
