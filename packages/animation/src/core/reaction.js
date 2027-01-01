import {clamp,smooth} from '@arcforge2/core';

// An impact only changes the visible skeleton. The combat capsule, poise,
// hit stun and launch height are owned by the simulation. Store directions
// in world space so a target facing the other way reacts on the right side.
export function strikeResponse(unit,angle,h,braced=false,broken=false){
 if(unit.player)return;
 const kind=h.kind,heavy=['smash','bolt','nova','wave'].includes(kind);
 const rising=kind==='rise'||kind==='ion'&&h.fly>=2;
 const slash=h.direction??1;
 const mass=unit.kind==='core'?.53:unit.kind==='titan'||unit.kind==='bastion'?.72:unit.kind==='blade'||unit.kind==='kite'?1.12:unit.kind==='dummy'?.93:1;
 const amplitude=clamp(.81+(h.power-22)/91,.72,1.66)*mass*(braced&&!broken?.54:1);
 const bias=slash*(heavy?.36:rising?.46:.97);
 const seq=unit.hitSerial=(unit.hitSerial||0)+1;
 const q={seq,at:unit.life,angle:angle+bias,source:angle,slash,amplitude,heavy,rising,
          broken,lift:h.fly||0,
          drive:h.push||0,charged:kind==='ion'||kind==='bolt'||kind==='nova'||rising,braced:braced&&!broken};
 const history=unit.blows||(unit.blows=[]);
 history.push(q);if(history.length>5)history.shift();
 if(broken)unit.crackedAt=unit.life;
 return q;
}
export function landingResponse(a,speed){
 if(!a.player)a.landing={at:a.life,force:clamp(speed/7,.21,1.23)};
}
const pulse=(t,start,top,end)=>smooth((t-start)/(top-start))*(1-smooth((t-top)/(end-top)));
const soft=(v,lim)=>lim*Math.tanh(v/lim);
// Linear damped oscillators with a finite release, all in 60 Hz combat time.
// The leading shoulder responds before the hips. Distal segments inherit
// the previous velocity instead of resetting during a second or third hit.
function impulse(t,delay=0,scale=1){
 const x=Math.max(0,(t-delay)/scale);
 return 1.94*Math.exp(-.134*x)*Math.sin(.228*x)*(1-smooth((x-18)/12))
}
export function react(a,p,t){
 if(a.player||(!a.blows&&!a.landing))return;
 const death=a.act==='ko'?a.downTime:0;
 const phase=death||a.freeze?0:clamp(t-a.t,-.7,.95);
 const now=a.life+phase+death,landing=a.landing;
 const air=smooth(Math.max(0,a.y)/.29);
 let x=0,z=0,up=0,side=0,torque=0,pitch=0,bank=0,head=0,nod=0,armX=0,armY=0,armZ=0,twist=0;
 let rightStep=0,leftStep=0,weight=0;
 for(const hit of a.blows||[]){
    const age=now-hit.at;
    if(age>43||age<-.99)continue;
    const dx=Math.sin(hit.angle-a.yaw),dz=Math.cos(hit.angle-a.yaw),sign=hit.slash;
    const size=hit.amplitude,rate=hit.heavy?1.17:hit.rising?1.04:.90;
    const st=age+.78,h=impulse(st,.02,rate)*size,hip=impulse(st,1.55,rate*1.23)*size;
    const whip=impulse(st,1.35,rate*.94)*size,drag=impulse(st,2.1,rate*1.23)*size;
    const yaw=Math.sin(hit.source-a.yaw);
    const load=pulse(age,-.2,5.5,hit.heavy?23:16)*size;
    const opening=hit.rising?1:hit.heavy?.04:.23;
    const relax=hit.braced?.35:1;
    weight+=load;
    // The pelvis initially resists, then follows. A heavy finish compresses
    // the legs, an uppercut opens the chest and raises the heels.
    x+=dx*(hip*6+h*1.8)*relax;z+=dz*(hip*8+h*3)*relax;
    up+=relax*(opening*hip*9-load*(hit.rising?3:hit.heavy?14:6));
    pitch+=h*(dz*(hit.heavy?35:25)-opening*23)+load*(hit.heavy?16:2.5);
    bank-=dx*(22*h+5*hip);
    torque+=h*(sign*29+yaw*13)*(hit.rising?.62:1);
    side+=hip*(sign*10+yaw*4);
    head+=(whip*17-h*13)*sign;
    nod+=whip*(hit.rising?-21:dz*14)+h*4;
    armX+=dx*(h*10-drag*18);
    armY+=drag*(hit.rising?23:hit.heavy?18:13);
    armZ+=dz*(h*8-drag*19);
    twist+=sign*(drag*15-h*12);
    if(!hit.braced&&a.kind!=='dummy'){
       const step=pulse(age,2,7.6,14.5)*clamp(.47+hit.drive*.085,.4,1.26);
       if(dx<0)rightStep+=step;else leftStep+=step;
    }
 }
 const deflect=1-smooth((death-1)/14);
 const grounded=(1-air)*deflect;
 const stepAge=landing?now-landing.at:100;
 const squash=landing?landing.force*(pulse(stepAge,0,3.5,13)-.15*pulse(stepAge,8,14,22)):0;
 const crack=a.broken>0&&a.crackedAt!=null?smooth((now-a.crackedAt)/11)*smooth(a.broken/16)*grounded:0;
 const motion=deflect*(a.act==='hurt'||a.act==='idle'?1:.85);
 const peaking=air*clamp(a.vy/5,-1,1);
 // Local offsets are solved before the two-bone IK, so the free foot
 // travels through a short retreat step without scaling the limbs.
 const sx=soft(x,10)*grounded,sz=soft(z,13)*grounded;
 p[0]+=soft(up,19)*motion-15*squash-23*crack;
 p[1]+=soft(side,18)*motion+air*19;
 p[2]+=soft(torque,46)*motion+air*31;
 p[3]+=soft(pitch,51)*motion+23*squash+crack*36-26*peaking+7*air;
 p[4]+=soft(bank,34)*motion+air*16-8*crack;
 p[5]+=soft(head,25)*motion-crack*9;
 p[6]+=soft(nod,22)*motion+crack*17+10*squash-9*peaking;
 for(const i of [-1,1]){
    const r=i===-1,j=r?7:13,k=r?19:25;
    const step=clamp(r?rightStep:leftStep,0,1)*grounded;
    const s=i*soft(twist,23)*motion;
    p[j]+=i*(step*6+air*4+crack*3)-sx;
    p[j+1]+=i*(crack*14+air*25)-sz-step*14;
    p[j+2]+=step*10+(r?12:26)*air;
    p[j+3]+=i*(step*8+air*23);
    p[j+4]+=step*22+air*(r?45:19)+(r?26:0)*crack;
    p[j+5]+=i*step*12+air*(r?14:45);
    p[k]+=motion*soft(armX+i*weight*(r?9:14),18)+i*air*16;
    p[k+1]+=motion*(soft(armY,23)+s*.45)+air*(r?23:9)+crack*6;
    p[k+2]+=motion*(soft(armZ,22)+s*.68)+crack*8;
 }
 p[22]+=soft(twist,29)*motion+air*51;
 p[23]+=soft(armY,31)*motion-18*air;
 p[0]=clamp(p[0],41,198);
 return {x:sx,z:sz};
}
