import {station,wallPoint} from '@arcforge2/gameplay'
import {apronPlan,spawns} from '../quay/plan.js'
import {range,bearing} from './signals.js'

// The apron has open low firing positions either side of a narrow entrance.
// Stage the two teams using the same cover graph, foot controller and sight
// reports as the free-roaming squad. A destroyed or untenable position hands
// back to that planner; no movement or firing is performed by this director.
export function makeHarbor({arena,people,feet,posts,network,announce,bark}){
 let next=0,last=-10,pair=0,warning=0
 function reset(){next=0;last=-10;pair=0;warning=0}
 function postAt(m,slot){
   const spot=spawns[0][slot]
   const id=['','quay.a.cart','','quay.a.pump'][slot]
   const box=arena.solids.find(b=>b.id===id)
   if(!box?.active||people.some(q=>q!==m&&q.alive&&q.post?.box===box))return null
   for(const face of arena.coverGraph.owners.get(box)||[]){
     const u=station(face,spot)
     if(Math.abs(u)>face.span-.27)continue
     const rest=wallPoint(face,u,.526)
     if(range(rest,spot)>.08||!arena.clear(rest.x,rest.z,.39))continue
     const side=Math.sign(u)||1,high=!face.low
     const peek=high?wallPoint(face,side*(face.span+.449),.526):rest
     if(high&&(!arena.clear(peek.x,peek.z,.39)||!arena.freePath(rest.x,rest.z,peek.x,peek.z,.37)))continue
     return {box,face,revision:arena.revision,rest,peek,high,side,heading:bearing(rest,m.observed)}
   }
   return null
 }
 function enlist(m,now){
   const route=m.flank?apronPlan[m.tactic]:null
   const cover=m.tactic==='cover',rear=cover&&m.slot===3&&!m.disconnected
   m.harbor={route,step:0,orders:true,cover,rear,until:now+(rear?8.8:6.9),moveAt:now+1.13,
     glance:now+1.93,wait:0,reported:false}
   m.initialized=true
   if(m.tactic==='sentry')m.stance='peek'
   if(m.role==='radio'||m.disconnected&&!m.flank){m.harbor.orders=false;m.initialized=false;return}
   if(rear||!cover)return
   const p=postAt(m,m.slot)
   if(!p||range(p.rest,m)>.12)return
   m.post=p;m.intent='support'
   m.stance='hide';m.holdUntil=now+.68
 }
 function release(m,now){
   m.harbor.orders=false;m.nextPlan=now
   if(m.flank)m.flanked=now+5.2
   return false
 }
 function move(m,target,task,now,post=null){
   if(!feet.order(m,target,task,now))return false
   m.post=post;m.stance='moving';m.intent=m.maneuver=task;m.blockedShot=0
   return true
 }
 function maneuver(m,h,now){
   if(m.dest){
     if(now-m.began>6.6){feet.stop(m);m.post=null;return release(m,now)}
     // A player intercepting the run can force the runner to stop and
     // brace early. Only the sighted point is available to this decision.
     if(!m.visible||range(m,m.lastSeen)>4.8)return true
     feet.stop(m);m.post=null;h.step=h.route?.length||0
   }
   posts.arrive(m,now)
   h.wait=now+.96;h.glance=now+1.54
   return true
 }
 function flank(m,h,now){
   if(h.step===h.route.length){
     if(m.burstsHere||now>h.wait&&!m.visible||now>h.wait+1.21)return release(m,now)
     return true
   }
   const target=h.route[h.step]
   // Don't parade across a breached line or occupy a teammate's corner.
   if(now-m.intel<3.2&&m.observed.x>target.x+1.5||
      people.some(q=>q!==m&&q.alive&&range(q.dest||q,target)<1.16))return release(m,now)
   if(now<h.moveAt||now<h.wait||m.reload||now<m.legUntil)return true
   if(h.step&&m.visible&&!m.burstsHere&&now<h.wait+1.19)return true
   if(!h.step){
     // A delayed radio call or a personal observation releases the scout.
     // On complete loss of contact check the last known route after a wait.
     if(m.intel<0&&now-m.spawned<(network.linked?2.48:3.51))return true
     if(network.linked&&!m.visible&&now-m.spawned<2.06&&
       people.some(q=>q.alive&&q.action==='deploy'&&q.actionProgress<.64))return true
     const other=network.flanker
     if(other&&other!==m&&other.alive&&other.dest&&other.harbor?.orders&&other.maneuver==='flank')return true
   }
   if(!move(m,target,'flank',now))return release(m,now)
   h.step++
   if(h.step===1){
     network.reserve(m,now);bark('flank',m)
   }
   if(!h.reported&&now>warning){
     h.reported=true;warning=now+2.26
     announce(m.lane<0?'冷柜侧有人绕行　·　留意左侧木箱':'蓝箱侧有人推进　·　留意右侧通道',2.06)
   }
   return true
 }
 function plan(m,now){
   const h=m.harbor
   if(!h?.orders)return false
   if(m.flank&&m.legUntil>now)return release(m,now)
   if(m.stance==='moving')return maneuver(m,h,now)
   if(m.stance==='search'||m.blockedShot>.39||m.hurtUntil>now)return release(m,now)
   if(m.stance==='settle'){
     if(now<m.settle)return true
     m.stance=m.post?.high?'hide':'peek'
   }
   if(m.stance==='hide'){
      if(m.dest||now<m.holdUntil||m.reload)return true
      if(!m.post||!posts.shift(m,now,true))return release(m,now)
      m.stance='peek';h.glance=now+1.42
   }
   if(m.dest)return true
   if(h.route)return flank(m,h,now)
   if(h.rear){
     h.rear=false
     const p=postAt(m,m.slot)
     if(!p)return release(m,now)
     if(range(p.rest,m)>.14){
       if(!move(m,p.rest,'support',now,p))return release(m,now)
       return true
     }
     m.post=p;m.stance='hide';m.intent='support'
     m.holdUntil=now+.31
     return true
   }
   if(!h.cover){
     if(!m.burstsHere&&now-m.spawned<2.57)return true
     return release(m,now)
   }
   if(!m.post||now>h.until||m.burstsHere>=2||m.visible&&m.lastSeen.x>m.x-3.2)return release(m,now)
   if(m.blocked>.59&&now>=h.glance){
     if(!posts.shift(m,now,false))return release(m,now)
     m.stance='hide';m.holdUntil=now+.65
   }
   return true
 }
 // Only verifiably clear, aimed first rounds take a turn. A stopped burst
 // never grants a replacement attack. Two short strings leave an audible
 // break long enough to sprint between staggered barricades.
 function volley(m,now,policy){
   const belt=m.action==='suppress'
   if(now<next||!m.visible&&!belt)return 0
   if(now-last>1.61)pair=0
   const support=m.harbor.cover
   const count=belt?m.reserve:Math.min(m.reserve,support?4:m.flank?3:2)
   last=now
   pair=(pair+1)%2
   next=now+(count-1)*m.c.cycle+(pair?.16:1.02)*policy.cadence
   if(support||belt)bark('coverFire',m,3.24)
   return count
 }
 return {reset,enlist,plan,volley}
}
