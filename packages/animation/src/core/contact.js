import {D,clamp,wrap} from './motion.js';
import {rollDistance,soleFloor} from './ankle.js';
import {smooth} from '@arcforge2/core';
import {padOffset} from './turns.js';

// Animation post-pass: keep the point under the ball of the foot fixed
// in world space while the heel rolls. Release the residual through toe-off.
// Unlike locking the ankle, this permits a heel lift with no backward skate.
export class RunContact{
 constructor(){this.pins=[null,null];this.release=[null,null]}
 fix(a,p,dt,shiftX,shiftZ){
   const mark=p.stride;
   if(!mark){this.pins[0]=this.pins[1]=null;return}
   const sc=a.size*.01,s=Math.sin(a.yaw),c=Math.cos(a.yaw);
   for(let i=0;i<2;i++){
     const k=7+6*i,foot=mark.feet[i];
     let pin=this.pins[i];
     // In a direction reversal the load transfers to the new step. Permit a
     // small pivot instead of twisting a planted foot through the entire turn.
     // At 120+ Hz a descending sole can already be touching the floor
     // one presentation frame before the next fixed-tick stance. Hand
     // that contact to the next cycle, using the same world-space pin.
     const arriving=mark.gaitWeight>.88&&foot.phase>11.5&&p[k+2]<.241;
     const releasing=mark.gaitWeight>.88&&pin&&!pin.lift&&foot.phase<5.2&&p[k+2]<.416;
     const target=(foot.contact||arriving||releasing)&&p[k+2]<1.15&&a.y<.012;
     const index=foot.anchor??(mark.brake?'stop':Math.floor(mark.cycle+i*.5)+Number(!!arriving));
     if(!target){
       if(pin){
         pin.lift+=dt;
         const release=Math.max(0,1-pin.lift/.078)**2;
         if(release===0)this.pins[i]=null;
         else{p[k]+=pin.dx*release;p[k+1]+=pin.dz*release;p[k+3]+=pin.twist*release}
       }
       continue;
     }
     const radius=padOffset(p[k+4]);
     const point=()=>({x:p[k]+shiftX+radius*Math.sin(p[k+3]*D),z:p[k+1]+shiftZ+radius*Math.cos(p[k+3]*D)});
     const yaw=a.yaw/D+p[k+3];
     if(foot.anchor==='redirect'&&pin&&!pin.lift)pin.index=index;
     if(!pin||pin.index!==index||pin.lift){
       const q=point();
       pin=this.pins[i]={index,yaw,wx:a.x+(q.x*c+q.z*s)*sc,wz:a.z+(-q.x*s+q.z*c)*sc,dx:0,dz:0,twist:0,lift:0};
     }
     pin.twist=clamp(wrap(pin.yaw-yaw),-24,24);
     p[k+3]+=pin.twist;
     const q=point(),wx=(pin.wx-a.x)/sc,wz=(pin.wz-a.z)/sc;
     const dx=wx*c-wz*s-q.x,dz=wx*s+wz*c-q.z;
     const reach=Math.hypot(dx,dz),cap=mark.brake?34:mark.redirect||a.travel?.age<12?58:38;
     const w=Math.min(1,cap/Math.max(.01,reach));
     pin.dx=dx*w;pin.dz=dz*w;
     p[k]+=pin.dx;p[k+1]+=pin.dz;
     p[k+2]=0;
   }
 }
}
// Final floor pass for a mobile upper-body action. Read the sole that was
// actually presented, after the previous ankle correction. Constrain the
// ball of the foot, leave heel roll free and give the other shoe the space
// it needs. Only airborne targets are allowed to change tracks.
export function plantAim(p,a,dt,shiftX,shiftZ,prev,last,hull,starting,release){
 const feet=p.stride.feet;
 const pass=p.stride.pass||0;
 p.stride.unwind=!!a.fast||Math.abs(Math.cos((a.footIntent?.heading??a.yaw)-(a.controlYaw??a.yaw)))>.38;
 const requests=pass>0?[7,13].map(k=>[(p[k]+shiftX)*.01,(p[k+1]+shiftZ)*.01]):null;
 const g=p.stride.gaitWeight||0;
 if(!prev||!last||!hull||!a.grounded||a.roll||a.burst>0||a.dash?.t<24.9)return;
 const c=Math.cos(a.yaw),s=Math.sin(a.yaw),f=[0,0];
 for(let i=0;i<2;i++){
   const k=7+6*i,m=feet[i],before=i?prev.left:prev.right;
   const ground=before.ankle.y-soleFloor(hull,before.pitch);
   const raise=()=>{
     const state=release[i];
     state.time+=dt;
     const u=Math.min(1,state.time/state.duration),lift=Math.sin(Math.PI*u);
     if(m.contact||p[k+2]<.32)m.plantIn=Math.max(0,state.duration*.887-state.time);
     m.contact=false;
     m.soleGap=Math.max(m.soleGap??0,lift*lift*state.height);
     p[k+2]=Math.max(p[k+2],m.soleGap*100);
     p[k+4]+=lift*4.6;
     if(u>=1)release[i]=null;
     return m.soleGap>.003;
   };
   const peeling=!!release[i];
   if(peeling&&raise())continue;
   const h=starting||g>.01?p[k+2]*.01:m.soleGap??p[k+2]*.01;
   const loaded=m.contact||h<=.0033+g*.0044-(p.stride.cross??0)*.0007;
   // A sharp reversal can invalidate the landing point with a heel
   // already in descent. Carry it through a short retargeting arc.
   if(!peeling&&(pass>.05&&(m.phase>9.4||m.phase<5.4)||prev.stride?.feet[i]?.landing>0)){
     const prior=prev.stride?.feet[i]?.landing;
     const lag=pass?Math.hypot(requests[i][0]-before.ankle.x,requests[i][1]-before.ankle.z):0;
     if(prior!=null||ground>.0025&&lag>.108){
       const stretched=ground>.0025&&lag>.175&&m.phase<4;
       const time=prior==null?clamp(.043+lag*.236,.078,.141):Math.max(stretched?.058:0,prior-dt);
       m.landing=time;
       if(time>0&&ground>.0025){
         const lift=Math.min(ground+dt*.58,.026*smooth(time/.05));
         m.soleGap=Math.max(m.soleGap??0,lift);
         p[k+2]=Math.max(p[k+2],100*lift);
         if(lift>.0025){m.contact=false;continue}
       }
     }
   }
   // When turning through a fore/aft split the heel about to arrive
   // can still cross the lane of the loaded leg. Keep it unweighted
   // through that transfer so only the free shoe can shift sideways.
   if(!m.contact&&ground>.002&&h<=.008&&(feet[1-i].contact||feet[1-i].phase>10.8)&&g<.13&&
      Math.abs(before.ankle.z-last.feet[1-i].ankle.z)>.276&&
      prev.left.ankle.x-prev.right.ankle.x<.121){
     m.soleGap=Math.max(m.soleGap??0,.004);
     p[k+2]=Math.max(p[k+2],.4);
     continue;
   }
   // With a key reversal inside one swing, avoid ending the release
   // into a moving contact. Allow one last deceleration before loading.
   if(pass>.58&&loaded&&ground>.0025&&h<.004&&m.phase<5.4&&
      (peeling||a.stance?.match?.redirect>.15)){
     const v=last.feet[i].velocity;
     if(Math.hypot(v.x,v.z)>1.25){
       m.contact=false;m.plantIn=0;m.soleGap=Math.max(m.soleGap??0,.005);
       p[k+2]=Math.max(.5,p[k+2]);continue;
     }
   }
   if(!loaded||ground>.00315||h>.016)continue;
   const pin=last.feet[i].point;
   const face=last.yaw+before.yaw*D;
   const pad=.157-rollDistance(before.pitch);
   const x=(pin.x+pad*Math.sin(face)-a.x)*100;
   const z=(pin.z+pad*Math.cos(face)-a.z)*100;
   const error=wrap(face/D-a.yaw/D-p[k+3]);
   const maxStep=dt>0?dt*436:89;
   const yaw=before.yaw+clamp(wrap(p[k+3]+clamp(error,-36,36)-before.yaw),-maxStep,maxStep);
   const radius=padOffset(p[k+4]);
   const dx=x*c-z*s-radius*Math.sin(yaw*D)-shiftX-p[k];
   const dz=x*s+z*c-radius*Math.cos(yaw*D)-shiftZ-p[k+1];
   // A deliberate turn or suppressed launch can invalidate a contact.
   // Release through a swing, never clamp a sole to the frame of the hips.
   const debt=Math.hypot(dx,dz);
   const nextX=(p[k]+dx+shiftX)*(i?1:-1),nextZ=p[k+1]+dz+shiftZ;
   const pivot=clamp(Math.abs(a.turnRate)*.19,0,1);
   const across=smooth((p.stride.lateral-.23)/.52);
   const running=smooth(g/.79);
   // Factor in the next few centimetres of travel when leaving a run.
   // At launch the back shoe starts under the body, so it must peel
   // earlier than a shoe that landed out in front at cruising speed.
   const reach=starting?.45:a.fast?1:.37;
   const over=nextX<2.86-across*11.69-pass*13||nextX>19.3+across*9.97+3.4*(p.stride.width||0)+pass*10.8||
     nextZ< -34.7+4.2*across-18*running*reach||nextZ>31.-4.6*across+9*running||debt>21.3+2*running+2*pass;
   if(!peeling&&over&&(!starting||i===a.footIntent?.support)){
     // A pivot can exhaust the stance before its nominal end. Unload
     // the heel and carry it along a continuous arc into the new step.
     release[i]={time:0,duration:.186+.044*pivot-.04*running,height:.021+.017*pivot+.004*running};
     if(raise())continue;
   }
   if(starting&&i!==a.footIntent?.support&&debt>4.2)continue;
   // Rolling the heel can change the lever even on this first release
   // sample. Use the final pitch for the actual planted point.
   const finalRadius=padOffset(p[k+4]);
   p[k]=x*c-z*s-finalRadius*Math.sin(yaw*D)-shiftX;
   p[k+1]=x*s+z*c-finalRadius*Math.cos(yaw*D)-shiftZ;
   p[k+3]=yaw;p[k+5]+=clamp(error,-24,24)*.45;
   f[i]=1;
 }
 // Limit residuals left when a pin lets go. The underlying matcher
 // advances during support, so a direction reversal can otherwise repay
 // the entire accumulated offset on the first unweighted sample.

 if(dt>0)for(let i=0;i<2;i++){
   if(f[i]||starting&&i!==a.footIntent?.support)continue;
   const k=7+i*6,old=i?prev.left:prev.right;
   const recovery=release[i];
   if(recovery&&recovery.time<.125){
     const plant=last.feet[i].point;
     const qx=(plant.x-a.x)*c-(plant.z-a.z)*s;
     const qz=(plant.x-a.x)*s+(plant.z-a.z)*c;
     const ex=p[k]+shiftX-100*qx,ez=p[k+1]+shiftZ-100*qz;
     const distance=Math.hypot(ex,ez);
     const cap=dt*(11+(440+630*g)*smooth(recovery.time/(.106-.036*g)));
     if(distance>cap){
       p[k]-=ex*(1.-cap/distance);p[k+1]-=ez*(1.-cap/distance);
     }
   }
   const dx=p[k]+shiftX-100*old.ankle.x,dz=p[k+1]+shiftZ-100*old.ankle.z;
   const span=Math.hypot(dx,dz);
   const gap=old.ankle.y-soleFloor(hull,old.pitch);
   const lift=smooth(Math.max(0,gap)/.028);
   const maxStep=(271+181*lift+pass*38+smooth(g/.86)*(97+37*a.moveSpeed))*dt;
   if(span>maxStep){
     const spill=1-maxStep/span;
     p[k]-=dx*spill;p[k+1]-=dz*spill;
   }
 }
 // Follow the requested motion of each leg. Preserve the derivative
 // when a loaded foot comes off the ground, then repay the small
 // difference from the moving target during the free arc. At a turn
 // the heel travels to the closest reachable mark before it lands.
 if(pass>0&&dt>0&&!starting){
   const period=a.stance?.match?.period??.58;
   const live=smooth((pass-.01)/.75);
   for(let i=0;i<2;i++){
     const k=i?13:7,leg=last.feet[i],foot=feet[i],history=prev.stride?.feet[i]?.motion;
     const x=(p[k]+shiftX)*.01,z=(p[k+1]+shiftZ)*.01;
     const rx=requests[i][0],rz=requests[i][1];
     const predict=(value,want,old,velocity,lead,sent,end,limit)=>{
       const loc=sent??old;
       const feed=lead===undefined?velocity:clamp((want-lead)/dt,-4,4);
       const error=want-loc-feed*dt;
       const follow=Math.sqrt(2*limit*.78*Math.abs(error));
       const target=feed+clamp(error*17,-follow,follow);
       const blend=smooth(Math.abs(error)/.023);
       let speed=(value-loc)/dt;
       speed+=blend*(target-speed);
       const rem=foot.plantIn??(foot.contact||foot.phase<8.4&&foot.landing!=null?0:Math.max(0,(1-foot.phase/12-.011)*period));
       const slack=limit*(Math.max(rem,foot.landing??0)+.42*dt);
       speed=clamp(speed,Math.max(-4.26,end-slack),Math.min(4.26,end+slack));
       speed=velocity+clamp(speed-velocity,-dt*limit,dt*limit);
       return loc+dt*speed;
     };
     if(!f[i]){
       const vx=history?.vx??leg.local.x,vz=history?.vz??leg.local.z;
       const sx=predict(x,rx,leg.ankle.x,vx,history?.rx,history?.x,-(a.vx*c-a.vz*s)-a.turnRate*leg.ankle.z,69);
       const sz=predict(z,rz,leg.ankle.z,vz,history?.rz,history?.z,-(a.vx*s+a.vz*c)+a.turnRate*leg.ankle.x,59);
       p[k]+=(sx-x)*live*100;p[k+1]+=(sz-z)*live*100;
     }

   }
 }
 if(pass||prev?.stride?.clearing||g<.13||p[13]-p[7]<14.5&&g<.62||p[13]-p[7]<9.56)gatherFreeLeg(p,a.low,f,prev,dt);
 if(pass&&dt>0&&!starting)for(let i=0;i<2;i++){
   const k=i?13:7,leg=last.feet[i],foot=feet[i],history=prev.stride?.feet[i]?.motion;
   const tx=(p[k]+shiftX)*.01,tz=(p[k+1]+shiftZ)*.01;
   foot.motion={rx:requests[i][0],rz:requests[i][1],x:tx,z:tz,
     vx:(tx-(history?.x??leg.ankle.x))/dt,vz:(tz-(history?.z??leg.ankle.z))/dt};
 }

}

// During a small braking step the marker on a moving stride can be
// ahead of the planted shoe. Honor the latter through weight transfer.
export function brakeFeet(p,a,dt,shiftX,shiftZ,prev,last,track){
 if(!prev||!last||!dt)return;
 const c=Math.cos(a.yaw),s=Math.sin(a.yaw),f=[0,0];
 for(let i=0;i<2;i++){
   const leg=last.feet[i],k=7+i*6;
   if(leg.gap>.0028||p[k+2]>.28||track.age>track.end+.18)continue;
   const face=last.yaw+leg.yaw*D;
   const pad=.157-rollDistance(leg.pitch);
   const x=(leg.point.x+pad*Math.sin(face)-a.x)*100;
   const z=(leg.point.z+pad*Math.cos(face)-a.z)*100;
   const yaw=wrap(face/D-a.yaw/D);
   const r=padOffset(p[k+4]);
   p[k]=x*c-z*s-shiftX-r*Math.sin(yaw*D);
   p[k+1]=x*s+z*c-shiftZ-r*Math.cos(yaw*D);
   p[k+3]=yaw;
   f[i]=1;
 }
 gatherFreeLeg(p,a.low,f,prev,dt,track.clearWidth,track);
}

function laneLimit(p,low){return (low?35.1:34.1)+7.5*(p.stride?.cross||0)+4.15*(p.stride?.width||0)}
export function gatherFreeLeg(p,low,f=[0,0],prev=null,dt=1/60,clearWidth=0,track=null){
 const d=p[13]-p[7];
 const pass=track?.crossing?1:p.stride?.pass??0;
 const prior=prev?100*(prev.left.ankle.x-prev.right.ankle.x):d;
 if(pass>.01||prev?.stride?.clearing&&prior<13.3){
   if(p.stride)p.stride.clearing=true;
   // A foot can pass in front or behind the support only if that route
   // is already clear. Keep the chosen ordering until the ankles part.
   if(f[0]&&f[1])return;
   const prevZ=prev?100*(prev.left.ankle.z-prev.right.ankle.z):p[14]-p[8];
   const dz=p[14]-p[8];
   const w=f[0]?1:f[1]?0:.5+.13*clamp((p[15]-p[9])*.31,-1,1);
   const entered=prior<13.1&&Math.abs(prevZ)>25||prior<9.4&&Math.abs(prevZ)>11;
   const order=entered?Math.sign(prevZ):track?.front??p.stride?.front??Math.sign(dz);
   const room=dz*order;
   const across=pass>.66&&!p.stride?.unwind&&room>27.8&&prevZ*order>25&&(p[14]*order>8&&p[8]*order< -8);
   const move=(i,x)=>{p[i]-=x*(1-w);p[i+6]+=x*w};
   if(entered||across){
     // During the return to an ordinary gait, open the legs before
     // shortening their stagger. Never change the world-space support.
     const target=(34.5+Math.max(0,-d)*.07)*(1-smooth((d-9)/14));
     if(room<target){
       const min=Math.min(Math.max(0,prevZ*order-8*dt),target);
       move(8,Math.max(min-room,Math.min(275*dt,target-room))*order);
     }
     if((pass<.62||p.stride?.unwind)&&d<13.3)move(7,Math.max(0,Math.min(13.3,prior+dt*247)-d));
   }else if(d<16){
     const width=13.4+1.1*(1-smooth((Math.abs(dz)-18)/12));
     const forecast=pass>.7&&room>23&&room<34&&Math.max(Math.abs(p[8]),Math.abs(p[14]))<29;
     if(forecast)move(8,Math.min(98*dt,34-room)*order);
     move(7,Math.max(0,width-d));
   }
   if(track?.crossing&&prior<24){
     const excess=prevZ*order-(p[14]-p[8])*order-dt*217;
     if(excess>0)move(8,Math.min(excess,dt*250)*order);
   }
   return;
 }
 const margin=Math.max(clearWidth,laneLimit(p,low),prior-dt*164);
 const level=1-smooth((Math.max(p[9],p[15])-7)/14);
 const safe=9.56+5.3*level*(1-smooth((Math.abs(p[14]-p[8])-15)/17));
 const adjust=clamp(d,Math.min(safe,prior+dt*125),margin)-d;
 if(f[0]&&f[1])return;
 const left=f[0]?1:f[1]?0:.5+.5*clamp((p[15]-p[9])*.34,-1,1);
 p[7]-=adjust*(1-left);p[13]+=adjust*left;
 // A pivot can leave the support behind the body. Gather the free knee
 // sooner on that next swing so the legs never split into a long lunge.
 const dx=p[13]-p[7],dz=p[14]-p[8],span=Math.hypot(dx,dz);
 const longStep=1.-smooth(((p.stride?.lateral??1)-.12)/.52);
 const free=47.1+13.4*longStep+70*smooth((p.stride?.gaitWeight||0)*1.51);
 if(span>free){
   // The previous solved separation is allowed to outlive the old
   // stride. Shorten through swing rather than snapping it to a cap.
   const old=prev?Math.abs(prev.left.ankle.z-prev.right.ankle.z)*100:0;
   const radius=free+4.2*Math.tanh((span-free)/4.2);
   const bound=Math.max(old-dt*286,Math.sqrt(Math.max(0,radius*radius-dx*dx)));
   const spare=Math.sign(dz)*Math.min(169*dt,Math.max(0,Math.abs(dz)-bound));
   p[8]+=spare*(1-left);p[14]-=spare*left;
 }
}
