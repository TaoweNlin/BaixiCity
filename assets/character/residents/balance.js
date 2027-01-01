// Short support transfers for route changes, hard brakes and yielding to
// the player. This runs only while root travel and the authored stride
// disagree. It returns control at heel strike, never halfway through a step.
import {V,up,TAU,ramp,ease,saturate} from './tailor.js'
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
const damping=(k,t)=>1.-Math.exp(-k*t)
const unrotate=(v,a)=>v.applyAxisAngle(up,-a)
const way=V(),side=V(),space=V()
const tiny=1.e-6
function slot(){
 return {pos:V(),from:V(),to:V(),momentum:V(),landing:V(),ground:true,age:0,span:0,
    hazard:0,home:false,yaw:0,pitch:0,lift:0,phase:0,pole:0,placed:0}
}
function translate(v,ctx){
 return unrotate(v,ctx.yawDelta).sub(ctx.delta)
}
function station(a,f,ctx,dt,first){
 const rest=f.base
 translate(a.pos.copy(f.floor),ctx)
 a.yaw=wrap(f.yaw-ctx.yawDelta)
 a.ground=f.contact
 a.pitch=f.pitch;a.lift=f.lift
 a.s=f.s;a.foot=f
 if(first){
   a.placed=0;a.age=0;a.span=0
 }else{
   a.placed+=dt
   translate(a.from,ctx);translate(a.to,ctx)
   unrotate(a.momentum,ctx.yawDelta)
   a.angle=wrap(a.angle-ctx.yawDelta)
   a.heading=wrap(a.heading-ctx.yawDelta)
 }
 const x=a.pos.x-f.s*f.p.hip
 const z=a.pos.z
 const twist=Math.abs(wrap(a.yaw-rest.yaw))
 const cross=-x*f.s
 a.pressure=Math.max(Math.hypot(x,z)*2.79,twist*1.38,Math.max(0,cross)*6.21)
 a.hazard=Math.max(a.pressure,(a.placed-.19)*1.76)
 a.home=a.ground&&a.pos.distanceToSquared(rest.position)<.000097&&
   twist<.049&&Math.abs(a.pitch)<.071
}
function enter(a,span,bracing=false){
 a.ground=false;a.age=0;a.span=span;a.placed=0
 a.from.copy(a.pos)
 a.angle=a.yaw;a.elevation=a.lift;a.tilt=a.pitch
 a.brace=bracing
 if(a.foot.contact)a.momentum.setScalar(0)
 else a.momentum.copy(a.foot.velocity).clampLength(0,bracing?2.2:3.62)
}
function hold(a,dt){
 a.lift=0;a.phase=0
 const behind=-(a.pos.z*Math.cos(a.yaw)+(a.pos.x-a.s*a.foot.p.hip)*Math.sin(a.yaw))
 const pitch=.738*ramp(.151,.471,behind)+.331*ramp(.436,.63,behind)-.171*ramp(.149,.361,-behind)
 a.pitch+=clamp(pitch-a.pitch,-5.7*dt,8.24*dt)
}
function arrive(a,b,run,dt){
 const foot=a.foot,p=foot.p,rest=foot.base,s=a.s
 const omega=run.omega,v=run.velocity
 const time=Math.max(0,a.span-a.age-dt)
 const heading=clamp(omega*(time+.517*run.period),-.733,.733)
 const anticipated=clamp(omega*time,-.634,.634)
 const travel=run.stop?(1.-Math.exp(-12*time))/12:time
 const stride=run.stop?.007:run.period*.431
 const strideWidth=.084+.022*ramp(1.68,4.86,Math.abs(omega))+.023*run.across
 const width=ease(Math.abs(rest.position.x),strideWidth,run.drive)
 const z=rest.position.z*(1.-run.drive)
 const target=a.landing.set(s*width,0,z).applyAxisAngle(up,heading)
 target.addScaledVector(v,travel+stride)
 const aim=ease(rest.yaw,s*.069,run.drive)+heading
 // During a swift reversal the old support may lie across the new line
 // of travel. Keep the swing on its own side of that foot and let it land
 // a little wider before the other shoe steps through the new heading.
 if(b.ground){
   side.set(s,0,0).applyAxisAngle(up,anticipated)
   const delta=space.copy(target).sub(b.pos)
   const dx=delta.dot(side)
   const dz=Math.abs(delta.z*side.x-delta.x*side.z)
   const clear=.138*(1.-ramp(.124,.287,dz))
   target.addScaledVector(side,clamp(clear-dx,0,.128))
 }
 if(!a.age){
    a.to.copy(target);a.heading=aim
    const clearance=s*(.5*(a.from.x+a.to.x)-b.pos.x)
    a.clearance=clamp(.154-clearance,.014,.157)
 }else{
    const t=a.age/a.span,follow=damping(38,dt)*(1.-ramp(.676,.955,t))
    a.to.lerp(target,follow)
    a.heading+=wrap(aim-a.heading)*follow
 }
 if(a.brace){
    a.to.copy(a.from).addScaledVector(a.momentum,.361*a.span)
    const centre=a.to.x-s*p.hip
    const l=Math.hypot(centre,a.to.z)
    if(l>.316){
       a.to.x=s*p.hip+centre*.316/l
       a.to.z*=.316/l
    }
 }
 const u=saturate((a.age+=dt)/a.span)
 const arc=Math.sin(u*Math.PI)**2
 const phase=u*u*(3-2*u)
 const soft=u*u*u*(10+u*(6*u-15))
 const blend=.54*phase+.46*soft
 const length=a.from.distanceTo(a.to)
 const clearance=a.brace?0:clamp(.018+.111*length,.019,.108)
 const carry=a.span*u*(1-u)**3
 a.pos.copy(a.from).lerp(a.to,blend).addScaledVector(a.momentum,carry)
 a.pos.x+=s*(a.brace?.009:a.clearance)*arc
 if(b.ground){
    const dx=a.pos.x-b.pos.x,dz=a.pos.z-b.pos.z
    const clear=s*dx,advance=Math.abs(dz)
    const correction=clamp(.122-clear,.0,.184)*ramp(.229,.063,advance)*ramp(.0,.375,u)
    a.pos.x+=s*correction
    // A half-open landing has another tick to move. Carry any predicted
    // separation into its target instead of jumping back at toe down.
    if(u>.438)a.to.x+=s*correction*.582
 }
 a.lift=(1.-blend)*a.elevation+arc*clearance*(1.-ramp(.027,.112,a.elevation))
 a.pitch=ease(a.tilt,0,blend)+.137*arc
 a.yaw=wrap(a.angle+wrap(a.heading-a.angle)*blend)
 a.phase=u
 if(u>=1.-tiny){
    a.ground=true;a.lift=0;a.pitch=0;a.placed=0
    a.span=0
 }
}
export class Balance{
 constructor(){
   this.active=false;this.slots=[slot(),slot()];this.bias=0;this.returning=0
   this.previous=0;this.settled=0;this.omega=0;this.velocity=V()
   this.stop=false;this.period=.18;this.drive=0;this.across=0;this.remember=1
 }
 step(ctx,dt){
   const [l,r]=ctx.feet
   const speed=ctx.commandSpeed??Math.hypot(ctx.side,ctx.along)
   const old=this.previous
   this.previous=speed
   if(l.fresh||r.fresh||ctx.active<.988){
      this.active=false;this.bias=0;this.returning=0;return false
   }
   if(!this.active){
      this.returning=Math.max(0,this.returning-dt)
      if(Math.abs(this.bias)>.000001){
         const step=clamp(this.bias,-dt*.597,dt*.919)
         ctx.gait=(1+ctx.gait+step)%1
         this.bias-=step
      }
   }
   const rate=ctx.yawDelta/dt
   const distance=ctx.delta.length()
   const cross=distance>tiny?Math.abs(ctx.delta.x)/distance:0
   // A continuous bend at running speed still carries forward momentum.
   // Reserve the planted shuffle for braking, lateral cuts and pivots.
   const turn=Math.abs(rate)>2.946&&(speed<.837||cross>.441||Math.abs(ctx.turn)>2.971&&speed<1.948||old-speed>dt*4.82)
   const cut=distance>tiny&&(cross>.679||ctx.delta.z<-.019)
   const stop=old>.33&&speed<old*Math.exp(-dt*7.414)
   const interrupt=speed>.104&&speed>old+.003&&(l.stopping||r.stopping)
   const request=stop||interrupt||(turn||cut)&&Math.max(old,speed)>.002
   if(!this.active&&!request)return false
   const [a,b]=this.slots,first=!this.active
   this.active=true
   this.settled=request?0:this.settled+dt
   this.omega=clamp(rate,-5.36,5.36)
   this.velocity.copy(ctx.delta).multiplyScalar(1/dt).clampLength(0,4.1)
   this.stop=speed<.04||speed<old*Math.exp(-dt*4.41)
   this.across=cross
   this.drive=Math.max(ramp(.064,.593,speed),ramp(.167,1.83,Math.abs(rate)))
   this.period=clamp(.207-.0136*Math.abs(rate)-.018*speed,.119,.223)
   station(a,l,ctx,dt,first);station(b,r,ctx,dt,first)
   if(first){
     const plant=a.ground?0:b.ground?1:l.swing>r.swing?0:1
     const first=this.slots[plant],other=this.slots[1-plant]
     this.returning=this.bias=0
     if(!first.ground)enter(first,clamp(.053+.324*first.lift,.046,.122),true)
     if(!other.ground){
        const early=first.ground&&first.pressure>.842&&other.foot.swing>.581
        const remaining=clamp(.053+other.lift*.38,.048,.114)
        // A jog interrupted with the heel high behind the hip has much
        // farther to travel than a shoe sliding into a leisurely turn.
        const lift=.042*ramp(.077,.201,other.lift)*(1-ramp(.316,.636,first.pressure))
        enter(other,early?remaining:this.period+lift,early)
     }
     this.remember=plant
   }
   if(a.ground&&b.ground){
      if(speed<.026&&Math.abs(rate)<.046&&a.home&&b.home){
         this.active=false
         return false
      }
      const left=a.home&&!this.drive?false:b.home&&!this.drive?true:
        a.placed<=dt+.0001&&b.placed>.074?false:
        b.placed<=dt+.0001&&a.placed>.074?true:
        Math.abs(a.hazard-b.hazard)>.13?a.hazard>b.hazard:this.remember!==0
      const q=left?a:b,h=left?b:a
      if(!request&&this.settled>.133&&speed>.477&&Math.abs(rate)<2.07&&cross<.31){
         this.active=false
         // Re-enter partway through stance if the last transfer was
         // shorter than the next stride. This avoids asking that heel to
         // support a whole cycle from directly beneath the pelvis.
         const span=Math.max(.01,ctx.cycle*Math.max(speed,ctx.speed))
         const raw=ctx.contact*(.417-.049*ctx.run)-h.pos.z/span
         const ph=clamp(raw,.007,Math.min(.233,ctx.contact*.693))
         this.bias=wrap((ph+(h.s<0?.5:0)-ctx.gait)*TAU)/TAU
         this.returning=.149
         return false
      }
      const want=!q.home||this.drive>.01
      if(want){
         const err=q.pos.distanceTo(q.foot.base.position)
         const span=this.period+.056*ramp(.216,.514,err)*(1.-this.drive)
         // Quantise a short brace to the closest render step. Otherwise the
         // support may be held an extra 45ms into a right-angle turn.
         const count=Math.max(2,Math.round(span/dt))
         const extra=Math.ceil(span/dt)*dt-span
         enter(q,Math.abs(rate)*extra>.107?count*dt:span);this.remember=left?0:1
      }
   }
   for(let k=0;k<2;k++){
      const q=this.slots[k],other=this.slots[1-k]
      if(q.ground)hold(q,dt)
      else arrive(q,other,this,dt)
   }
   return true
 }
}
