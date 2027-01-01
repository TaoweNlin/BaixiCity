import {Vector3} from 'three';
import {soleFloor} from './ankle.js';
import {clamp,lerp,smooth,wrap} from '@arcforge2/core';

const V=(x=0,y=0,z=0)=>new Vector3(x,y,z);
const floor=.083;
const ramp=(t,a,b)=>smooth((t-a)/(b-a));
const rad=Math.PI/180;
const edge=(t)=>Math.sin(Math.PI*clamp(t,0,1))**2;
const localToWorld=(root,x,y,z)=>V(
 root.x+x*Math.cos(root.yaw)+z*Math.sin(root.yaw),
 y,root.z+z*Math.cos(root.yaw)-x*Math.sin(root.yaw));
const delta=(v,old,dt)=>v.clone().sub(old).multiplyScalar(1/dt);
const proj=(a,b)=>a.x*b.x+a.z*b.z;

// Quintic Hermite with zero acceleration at both ends. Preserve the
// incoming contact velocity, land at zero ground speed and lift on an arc.
function swing(from,velocity,to,dt,duration,clearance){
 const u=clamp(dt/duration,0,1),u2=u*u,u3=u*u2;
 const blend=u3*(10-15*u+6*u2);
 const influence=duration*(u-u3*(6-8*u+3*u2));
 const p=from.clone().lerp(to,blend).addScaledVector(velocity,influence);
 // A fast downward derivative can make even a quintic overshoot the
 // floor. Ease out the last fraction of the descent with the incoming
 // velocity and a zero-velocity landing instead of clipping that overshoot.
 const depth=from.y-to.y;
 if(velocity.y<0&&depth>.0001&&to.y<=floor+.0001){
   const power=-velocity.y*duration/depth;
   if(power>2){
     const coast=to.y+depth*Math.pow(1.-u,power);
     const w=smooth((power-2.)/1.64);
     p.y=lerp(p.y,coast,w);
     clearance*=1.-w*ramp(-velocity.y,.9,2.9)*.84;
   }
 }
 p.y=Math.max(floor,p.y+clearance*edge(u));
 return p;
}

export class FootPlan {
 constructor(){
   this.pose=null;this.track=null;this.moving=false;this.hold=0;
 }
 capture(a,s,dt){
   if(dt<=0||!a.footIntent)return;
   const feet=[s.right,s.left].map((leg,j)=>{
     const v=leg.ankle,point=localToWorld(a,v.x,v.y,v.z);
     const prior=this.pose?.feet[j];
     const velocity=prior?delta(point,prior.point,dt).clampLength(0,13):V();
     const local=prior?delta(v,prior.ankle,dt).clampLength(0,13):V();
     const gap=s.profile?.soleMM?v.y-soleFloor(s.profile.soleMM,leg.pitch):v.y-floor;
     return {point,velocity,ankle:v.clone(),local,gap,pitch:leg.pitch??0,yaw:leg.yaw??0};
   });
   this.pose={feet,hipRoll:s.stride?.roll??0,pass:s.stride?.pass??0,front:s.stride?.front??1,x:a.x,z:a.z,yaw:a.yaw,vx:a.vx,vz:a.vz};
 }
 start(a,intent){
   const prev=this.pose;
   const support=intent.support,index=1-support;
   const v=intent.speed,high=smooth((v-3.15)/2.62);
   const duration=a.aligned||a.low?clamp(.393-.064*v,.234,.353):lerp(.286,.223,high);
   const dir=V(Math.sin(intent.heading),0,Math.cos(intent.heading));
   const speed=V(prev.vx,0,prev.vz).length();
   const distance=Math.max(.12,(v*(duration-.058)+speed*.058)+Math.min(.245,v*.071));
   const normal=V(dir.z,0,-dir.x);
   const sign=index?1:-1;
   const side=Math.sin(intent.heading-prev.yaw);
   const reach=prev.feet[index].point.clone();
   reach.x=prev.x;reach.y=floor;reach.z=prev.z;
   reach.addScaledVector(dir,distance).addScaledVector(normal,sign*.089);
   if(a.aligned||a.low){
     const dirYaw=prev.yaw+side*.112;
     const across=ramp(Math.abs(side),.32,.95);
     const target=localToWorld({...prev,yaw:dirYaw},sign*.099,floor,sign*(.011+.058*across)*intent.side);
     target.addScaledVector(dir,v*(duration-.052)+clamp(v*.115,.065,.191)*(1.-.52*across));
     reach.lerp(target,.92);
   }
   const matched=(a.aligned||a.low)&&Math.abs(side)>.43;
   this.track=matched?null:{start:true,walking:a.aligned||a.low,age:0,prev,support,duration,reach,v,high,side};
   this.hold=0;
 }
 stop(a,intent){
   const prev=this.pose,dir=V(prev.vx,0,prev.vz);
   const speed=dir.length();dir.normalize();
   const strength=clamp(speed/5.78,0,1)*smooth(this.hold/.2);
   const aim=(a.aligned||a.low)&&speed<2.57;
   const final={x:intent.stopX,z:intent.stopZ,yaw:a.yaw};
   const candidates=prev.feet.map(({point,velocity})=>proj(point,dir)+proj(velocity,dir)*.097-.23*Math.max(0,point.y-floor));
   // If just one sole is already carrying the body, land the free foot
   // before the first one gathers. This also holds for a short tap.
   const down=prev.feet.map(v=>v.gap<.0025&&Math.hypot(v.velocity.x,v.velocity.z)<1.8);
   const lead=aim&&down[0]!==down[1]?Number(down[0]):Number(candidates[1]>candidates[0]);
   // Allow the first catch and the following foot to reach two
   // distinct final lanes even if the support was far behind.
   const across=Math.abs(dir.x*Math.cos(final.yaw)-dir.z*Math.sin(final.yaw));
   const clearWidth=34.1+12.5*ramp(speed,1.04,1.72)*across*(aim?ramp(across,.54,.91):1);
   const crossing=aim&&(prev.pass>.2||across>.84&&Math.abs(prev.feet[1].ankle.z-prev.feet[0].ankle.z)>.30);
   const lateral=V(Math.cos(final.yaw),0,-Math.sin(final.yaw));
   const length=V(Math.sin(final.yaw),0,Math.cos(final.yaw));
   const paths=prev.feet.map(({point,velocity},j)=>{
     const sign=j?1:-1;
     const goal=localToWorld(final,sign*(a.low?.151:.126),floor,(j?.091:-.086)*intent.side);
     const planted=aim?down[j]:
       point.y<.112&&Math.abs(velocity.y)<1.42&&Math.hypot(velocity.x,velocity.z)<1.78;
     const dist=point.distanceTo(goal);
     const advance=proj(point.clone().sub(goal),dir);
     const catchPoint=goal.clone();
     const airborne=Math.max(0,point.y-floor);
     const v=velocity.clone();
     if(planted)v.set(0,0,0);
     if(crossing&&j===lead){
       // The feet may be crossed on release. Touch down on the current
       // depth track, then give the other leg room to come back through.
       // Do not drag a trailing ankle to the outside of a planted leg.
       if(planted)catchPoint.copy(point).setY(floor);
       else{
         const partner=prev.feet[1-j].point;
         const separation=sign*proj(goal.clone().sub(partner),lateral);
         const reach=1-ramp(separation,.165,.302);
         const gap=sign*prev.front*proj(goal.clone().sub(partner),length);
         catchPoint.addScaledVector(length,sign*prev.front*clamp(.377-gap,0,.128)*reach);
       }
     }else if(j===lead&&strength>.18){
       // The foremost shoe takes the weight first. A planted shoe remains
       // stationary while the other foot gathers under the pelvis.
       if(planted&&dist<.41)catchPoint.copy(point).setY(floor);
       else{
         const forwardSpeed=Math.max(0,proj(v,dir));
         const predicted=advance+forwardSpeed*.081;
         const required=ramp(forwardSpeed,1.5,8)*(.21-proj(goal.clone().sub(V(final.x,0,final.z)),dir));
         const forward=clamp(Math.max(required,predicted),0,.34);
         catchPoint.addScaledVector(dir,forward*strength);
       }
     }
     if(!crossing&&aim&&j===lead&&down[1-j]&&!planted){
       // Leave room for the supporting shoe during a sidestep stop.
       // The lead foot may have to take one final settling step.
       const partner=prev.feet[1-j].point;
       const right=V(Math.cos(final.yaw),0,-Math.sin(final.yaw));
       const width=sign*proj(catchPoint.clone().sub(partner),right);
       catchPoint.addScaledVector(right,sign*(clamp(width,.119,Math.max(.324,clearWidth*.01-.014))-width));
     }
     const follow=catchPoint.distanceTo(goal);
     const incoming=ramp(Math.max(0,proj(v,dir)),3.7,10.8);
     const first=crossing?clamp(.136+point.distanceTo(catchPoint)*.16,.144,.203):clamp(.114+airborne*.108+Math.min(dist,.81)*.071+incoming*.014,.118,.247);
     const delay=j===lead?0:planted?first*(aim?.91:.68):0;
     const reach=!aim?ramp(dist,.41,.76)*.043:0;
     const duration=(j===lead?first:clamp(.192+dist*.095+airborne*.08,.163,.347))+reach;
     const lift=airborne>.093?0:Math.min(aim?.042:.082,point.distanceTo(catchPoint)*.27);
     const next=Math.hypot(point.x-catchPoint.x,point.z-catchPoint.z);
     const sweep=clamp(.112*next,0,.047)*ramp(next,.09,.35)*(j===lead?.39:1);
     return {j,point,velocity:v,goal,catchPoint,follow,delay,duration,lift,sweep,planted,
       startPitch:prev.feet[j].pitch,startYaw:prev.feet[j].yaw};
   });
   this.track={start:false,aim,age:0,paths,end:Math.max(...paths.map(p=>p.delay+p.duration))+.016,
     strength,final,lead,clearWidth,crossing,front:prev.front,hipRoll:prev.hipRoll};
 }
 apply(p,a,dt,x,z){
   const intent=a.footIntent;if(!intent||!this.pose||!dt)return;
   if(!a.grounded||a.burst>0){
      this.track=null;this.moving=intent.moving;return;
   }
   if(this.moving!==intent.moving){
     this.moving=intent.moving;
     if(this.moving)this.start(a,intent);else this.stop(a,intent);
   }
   if(this.moving)this.hold+=dt;
   const tr=this.track;if(!tr)return;
   tr.age+=dt;
   const time=tr.age,cs=Math.cos(a.yaw),sn=Math.sin(a.yaw);
   const apply=(j,goal,w,pitch)=>{
     const k=7+6*j,sign=j?1:-1;
     const dx=goal.x-a.x,dz=goal.z-a.z;
     const lane=(dx*cs-dz*sn)*sign;
     // Preserve the incoming position at a brake, even if the trailing
     // shoe is passing under the pelvis on the first braking tick.
     const width=tr.start?clamp(lane,.045,tr.walking?.198:.31):
       tr.aim?lane:clamp(lane,lerp(-.161,.053,ramp(time,0,.156)),lerp(.382,.26,ramp(time,.08,.214)));
     const xx=sign*width*100-x,zz=(dx*sn+dz*cs)*100-z;
     p[k]=lerp(p[k],xx,w);p[k+1]=lerp(p[k+1],zz,w);
     const rollHeight=.155*Math.max(0,Math.sin(pitch*rad))+.057*Math.max(0,-Math.sin(pitch*rad));
     p[k+2]=lerp(p[k+2],100*Math.max(0,goal.y-floor-rollHeight),w);
     p[k+4]=lerp(p[k+4],pitch,w);
     const yaw=sign*10+clamp(wrap((tr.prev?.yaw??a.yaw)-a.yaw)/rad,-24,24);
     p[k+3]=lerp(p[k+3],yaw,w);
     p[k+5]=lerp(p[k+5],yaw*.77,w);
     if(p.stride?.feet[j]&&w>.52){
       p.stride.feet[j]={...p.stride.feet[j],contact:goal.y<floor+.008,clear:p[k+2],soleGap:0};
     }
   };
   if(tr.start){
     const u=time/tr.duration;
     const index=1-tr.support,foot=tr.prev.feet[index],support=tr.prev.feet[tr.support];
     const smoothExit=1-ramp(u,.70,1.2);
     const arc=(tr.walking?.056:.174+.071*tr.high)*clamp(tr.v/2,.48,1);
     const step=swing(foot.point,foot.velocity,tr.reach,time,tr.duration,arc);
     const pitch=(Math.sin(2*Math.PI*clamp(u,0,1))*edge(u))*(tr.walking?11:23);
     apply(index,step,smoothExit,pitch);
     const weight=1-ramp(u,.36,.99);
     const heel=support.point.clone().addScaledVector(support.velocity,.034*Math.min(1,u*3));
     heel.y=lerp(heel.y,floor,ramp(u,0,.4));
     apply(tr.support,heel,weight,weight*16*ramp(u,.43,.77));
     if(u>=1.2)this.track=null;
   }else{
     const settle=tr.end;
     if(tr.crossing&&p.stride){
       p.stride.pass=1;
       p.stride.front=tr.front;
       p.stride.roll=tr.hipRoll*(1-ramp(time,0,.128));
     }
     const end=settle+.18;
     const w=1-ramp(time,end,end+.102);
     for(const path of tr.paths){
       const {j,point,velocity,goal,catchPoint,follow,delay,duration,lift}=path;
       const u=clamp((time-delay)/duration,0,1);
       let target=swing(point,velocity,catchPoint,time-delay,duration,lift);
       // A descending shin has to clear the hip before the ankle passes
       // underneath it. Vertical recovery happens sooner than horizontal
       // travel. Avoid carrying the heel through the fold singularity.
       if(point.y>.28&&time<duration+delay){
         const lift=point.y-floor,rate=Math.hypot(velocity.x,velocity.z);
         const landing=clamp(.211-.0045*rate+.014*lift,.155,duration);
         const t=clamp((time-delay)/landing,0,1);
         const altitude=floor+lift*(1-smooth(t))+velocity.y*t*landing*(1-t)**3;
         const settleHeight=goal.y+(target.y-goal.y)*.14;
         target.y=Math.max(floor,altitude+Math.max(0,settleHeight-floor)*edge(t)*.45);
       }
       let pitch=Math.min(22,Math.max(0,(target.y-floor)*89))*Math.sin(Math.PI*(1-u)*.81);
       if(time>=settle&&follow>.001){
         const v=(time-settle)/.18;
         target=swing(catchPoint,V(),goal,time-settle,.18,Math.min(tr.aim?.038:.068,follow*.37));
         pitch=8*edge(v);
       }
       // A planted ankle starts at the actual shoe pitch, even if its
       // heel is high. The heel may come down while the toe stays put.
       if(tr.aim&&path.planted){
         const flat=1-ramp(time,0,.096);
         pitch=lerp(pitch,path.startPitch,flat);
         const heel=point.y-floor;
         target.y=Math.max(floor,target.y-heel*(1-smooth(u))*(1-flat));
       }
       apply(j,target,w,pitch);
       if(tr.aim){
         const k=j?13:7;
         p[k+3]=lerp(path.startYaw,p[k+3],smooth(u));
         const closing=time>=settle;
         const carry=closing?follow:point.distanceTo(catchPoint);
         const t=closing?clamp((time-settle)/.18,0,1):u;
         // A heel can already be near its final mark while it still has
         // speed to bleed off. Keep clearance through the return arc
         // until the landing is actually over the intended footprint.
         const travel=carry+(closing?0:Math.hypot(velocity.x,velocity.z)*duration*.19);
         const crest=clamp(100*travel*.162+.98*ramp(travel,.0008,.012),0,2.43);
         const gap=crest*Math.pow(edge(t),.71)*w;
         p[k+2]=path.planted&&time<delay?0:Math.max(p[k+2],gap);
         const foot=p.stride?.feet[j];
         if(foot){
           foot.soleGap=gap*.01;
           foot.contact=p[k+2]<.21;
           foot.clear=p[k+2];
         }
       }
       // A free foot still moving towards its braking footprint should
       // clear the floor even if its tibia has already begun to unfold.
       if(p.stride?.feet[j])p.stride.feet[j].sweepClearance=tr.aim?0:path.sweep*edge(u)*w;

     }
     p[0]-=tr.strength*2.15*edge(time/Math.max(.185,settle));
     if(time>=end+.102)this.track=null;
   }
 }
}
