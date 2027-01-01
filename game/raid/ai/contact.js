import {Vector3} from 'three'
import {breakAim} from './teams.js'

// Temporary discs are used only in the walking solver. They never enter
// the map, camera, shot tests, nav grid or persistent collision cache.
function obstacle(center){
 const hit={x:0,z:0,depth:0}
 const body={x:0,y:0,z:0,w:.8,d:.8,h:1.68,c:1,s:0,mask:1,r:0,
    section:{disc(x,z,r){
      const dx=x-center.x,dz=z-center.z,rr=r+body.r
      const d2=dx*dx+dz*dz
      if(d2>=rr*rr||d2<1e-12)return null
      const d=Math.sqrt(d2)
      hit.x=dx/d;hit.z=dz/d;hit.depth=rr-d
      return hit
    }}}
 return body
}
export function makeContact(arena,people,player,world){
 const discs=new WeakMap()
 const eye=new Vector3()
 function attach(center,mover,pad,goal){
   const dx=center.x-mover.x,dz=center.z-mover.z
   const d2=dx*dx+dz*dz
   if(d2>1.5*1.5||Math.abs(center.y-mover.y)>1.58)return
   let piece=discs.get(center)
   if(!piece){piece=obstacle(center);discs.set(center,piece)}
   piece.x=center.x;piece.z=center.z;piece.y=center.y
   // A body brought here by another motor can always back out. Do not
   // transfer all of a pre-existing overlap into the user's camera.
   piece.r=Math.max(0,Math.min(goal,Math.sqrt(d2))-pad)
   arena.space.boxes.push(piece)
 }
 const walkWorld={
   move(a,v,opts){
      const list=arena.space.boxes,n=list.length
      try{
        for(const m of people)if(m.alive)attach(m,a,opts.radius,opts.radius+(m.boss?.406:.319))
        return (world||arena.space).move(a,v,opts)
      }finally{list.length=n}
   }
 }
 function move(m,dx,dz,pad){
   const list=arena.space.boxes,n=list.length
   try{
      attach(player,m,pad,m.boss?.716:.629)
      return arena.move(m,dx,dz,pad)
   }finally{list.length=n}
 }
 // A short, reachable lateral step keeps the rifle off the other body.
 // Evaluate both flanks against actual walls, squadmates and the line
 // back to the last visible contact; never select a point through cover.
 function step(m,feet,t){
   if(m.stance==='sidestep'){
     if(m.dest&&t-m.began<1.94)return
     feet.stop(m);m.stance='check';m.job='steady';m.arrived=t
     m.nextPlan=t+.68;m.holdUntil=t+.54;m.evadeAt=t+.4
   }
   if(!m.visible||m.charging||m.action==='call'||m.hurtUntil>t||m.disabled>t||m.evadeAt>t)return
   const x=m.x-m.observed.x,z=m.z-m.observed.z,d=Math.hypot(x,z)
   if(d>(m.boss?2.21:1.85)||arena.segment(m.chest,m.observed,.034,.064))return
   const nx=d>.001?x/d:-Math.sin(m.yaw),nz=d>.001?z/d:-Math.cos(m.yaw)
   const pad=m.boss?.427:.355
   // In a corner the ordinary nav margin already intersects the wall at
   // t=0. The retreat uses the physical body radius and an open landing.
   const sweep=arena.clear(m.x,m.z,pad)?pad:m.boss?.395:.331
   let score=-Infinity,best=null
   for(const angle of [1.06,-1.06,1.46,-1.46,.58,-.58,0,1.72,-1.72]){
     const side=Math.sin(angle),back=Math.cos(angle)
     const dx=nx*back-nz*side,dz=nz*back+nx*side
     for(const reach of [3.21,2.48,1.82,1.23]){
       const tx=m.x+dx*reach,tz=m.z+dz*reach
       const space=Math.hypot(tx-m.observed.x,tz-m.observed.z)
       if(space<1.83||!arena.clear(tx,tz,pad)||!arena.freePath(m.x,m.z,tx,tz,sweep))continue
       let blocked=false
       for(const q of people){
          if(!q.alive||q===m)continue
          const u=Math.max(0,Math.min(reach,(q.x-m.x)*dx+(q.z-m.z)*dz))
          if(Math.hypot(q.x-m.x-u*dx,q.z-m.z-u*dz)<.83||
             q.dest&&Math.hypot(q.dest.x-tx,q.dest.z-tz)<1.08){blocked=true;break}
       }
       if(blocked)continue
       eye.set(tx,m.y+1.27,tz)
       const screen=arena.segment(eye,m.observed,.034,.066)
       const value=Math.abs(side)*2.4+back*.64+reach*.64+(screen?-4.63:0)+
            (side*m.lane>0?.11:0)-Math.max(0,2.66-space)
       if(value>score){best={x:tx,z:tz};score=value}
     }
   }
   m.evadeAt=t+.36
   if(!best||!feet.order(m,best,'sidestep',t))return
   breakAim(m,t,.32)
   if(m.harbor)m.harbor.orders=false
   m.post=null;m.stance='sidestep';m.intent='sidestep';m.maneuver='sidestep'
   m.blockedShot=0;m.burstsHere=0;m.inPosition=true
   m.nextPlan=t+1.94;m.flanked=t+3.06
 }
 return {walkWorld,move,step}
}
