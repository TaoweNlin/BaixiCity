// Shared motion library. Input is the original jog, sprint, plant and brake
// curves in this project. Each entry stores a sampled whole-body pose, foot
// velocities, contacts and three future root/heading samples in facing space.
import {stridePose,locomotion,RUN_SPEED,JOG_SPEED,strideSpan} from './stride.js';
import {poses} from './motion.js';
import {smooth,clamp,TAU} from '@arcforge2/core';


export function buildLibrary(){
 const clips=[],deg=Math.PI/180,steps=[6,13,24],stride=56;
 // Write directly into the quantised buffer to avoid a large intermediate
 // array on phones. Grow it if the clip catalogue is extended.
 let used=0,flat=new Int16Array(9296*stride);
 const idle=[...poses.stand,1],S=Math.sin,C=Math.cos;
 function put(type,name,frames,speed,heading,turn,lead,ref=1){
  const begin=used/stride;
  clips.push({type,name,begin,count:frames.length,speed,heading,turn,lead});
  for(let i=0;i<frames.length;i++){
    const q=frames[i],p=q.p,s=p.stride;
    const row=Array.from(p);row.push(s.x,s.z||0,s.roll,s.sprint);
    if(row.length!==34)throw Error('bad sample '+name);
    const values=row.map(n=>Math.round(n*100));
    for(const t of steps){
      const [x,z,f]=q.forecast(t/60);
      values.push(...[x,z,S(f),C(f)].map(n=>Math.round(n*1000)));
    }
    const before=frames[type==='cycle'?(i-1+frames.length)%frames.length:Math.max(0,i-1)].p;
    const after=frames[type==='cycle'?(i+1)%frames.length:Math.min(frames.length-1,i+1)].p;
    for(const k of [7,8,9,13,14,15])values.push(Math.round((after[k]-before[k])*30*ref));
    values.push(Number(s.feet[0].contact)+2*Number(s.feet[1].contact),Math.round((s.cycle%1+1)%1*10000),
        Math.round(q.vx*1000),Math.round(q.vz*1000));
    if(values.length!==stride||values.some(n=>!Number.isFinite(n)||Math.abs(n)>32767))throw Error('bad frame '+name+' '+i);
    if(used+stride>flat.length){
      const larger=new Int16Array(flat.length*2);larger.set(flat);flat=larger;
    }
    flat.set(values,used);used+=stride
  }
 }
 const velocities=[.62,1.56,2.36,JOG_SPEED,4.35,5.12,RUN_SPEED];
 const facing=[0,22.5,-22.5,45,-45,67.5,-67.5,90,-90,112.5,-112.5,135,-135,157.5,-157.5,180];
 const travel=(p,vx,vz,tgtX=vx,tgtZ=vz,angle=0,yawRate=0)=>({
  p,vx,vz,forecast:d=>{
    const k=(1-Math.exp(-19*d))/19;
    return [tgtX*d+(vx-tgtX)*k,tgtZ*d+(vz-tgtZ)*k,clamp(angle,-15*d,15*d)+d*yawRate]
  }
 });
 for(const speed of velocities)for(const angle of facing){
  const dir=angle*deg,x=S(dir),z=C(dir),frames=[];
  const count=48;
  for(let i=0;i<count;i++){
     const p=stridePose(i/count,speed,x,z);
     frames.push(travel(p,x*speed,z*speed))
  }
  const rate=count*speed/strideSpan(speed)/.6;
  put('cycle','stride '+speed+' / '+angle,frames,speed,dir,0,0,rate)
 }
 // Both lead feet. Include lateral launches while locked on and a short
 // accelerated gait out of an evasive step. Torso, gaze and arm have offsets
 // which disappear on the first free stride.
 for(const speed of [1.56,JOG_SPEED,RUN_SPEED])for(const angle of [0,45,-45,90,-90,135,-135,180])for(const lead of [0,.5]){
  const dir=angle*deg,x=S(dir),z=C(dir),frames=[];
  let cycle=lead+.023+.167*(1-speed/RUN_SPEED),v=0;
  for(let i=0;i<14;i++){
     v+=(speed-v)*.30;cycle+=100*v/60/strideSpan(v);
     const l=(1-smooth(i/12))*smooth(v/2.2);
     const p=stridePose(cycle,v,x,z,0,l),side=lead?1:-1;
     p[0]-=2.7*l;p[1]+=side*7*l;p[2]-=side*10*l;
     p[3]+=3.7*l*z;p[4]-=6.3*x*l;p[5]+=side*11*l+6*x*l;
     p[25]-=3*l;p[26]+=(5+2*side)*l;p[27]+=side*10*l;
     frames.push(travel(p,x*v,z*v,x*speed,z*speed))
  }
  put('start','push '+speed+' / '+angle+' / '+lead,frames,speed,dir,0,lead)
 }
 for(const speed of [1.56,JOG_SPEED,4.7,RUN_SPEED])for(const angle of [0,45,-45,90,-90,135,-135,180])for(const side of [-1,1]){
  const dir=angle*deg,frames=[],strength=clamp((speed-.8)/4.8,0,1);
  const end=Math.round(12+strength*22);
  for(let j=0;j<=end;j++){
     const brake={mode:'brake',side,strength,end,age:j,bank:0,cycle:side===1?0:.5,yaw:dir,speed};
     const p=locomotion({yaw:0,travel:brake},idle);
     const effort=strength*Math.sin(j/end*Math.PI),lean=effort*(1-smooth((j/end-.37)/.4));
     p[0]-=effort*2.3;p[1]+=side*6*lean;p[2]-=side*13*lean;
     p[3]-=8*lean*C(dir);p[4]+=lean*6*S(dir);p[6]+=4*lean;
     p[25]+=3*effort;p[26]+=8*lean;p[27]+=side*9*lean;
     const v=speed*.57**(j+1);frames.push(travel(p,S(dir)*v,C(dir)*v,0,0))
  }
  put('stop','brake '+speed+' / '+angle+' / '+side,frames,speed,dir,0,side)
 }
 // Cut clips supply the high torque portion of a 35–180° change of course.
 // Foot plants use the same turning geometry as the collision controller.
 for(const speed of [JOG_SPEED,RUN_SPEED])for(const angle of [35,58,90,115,145,180])for(const sign of [-1,1])for(const lead of [0,.25,.5,.75]){
  const frames=[],dir=sign*angle*deg;
  let cycle=lead,x=0,z=speed,heading=0,bodyYaw=0;
  for(let j=0;j<16;j++){
     x+=(S(dir)*speed-x)*.30;z+=(C(dir)*speed-z)*.30;
     const v=Math.max(.1,Math.hypot(x,z));
     bodyYaw+=clamp(dir-bodyYaw,-.28,.28);
     const target=Math.atan2(x,z);
     heading+=clamp(Math.atan2(S(target-heading),C(target-heading)),-.47,.47);
     cycle+=100*v/60/strideSpan(v);
     const redirect=angle>=115?{age:j,first:lead>=.25&&lead<.75?.5:0,dir:sign}:null;
     if(redirect&&j<=6)cycle=redirect.first+.5-(6-j)/24;
     const bend=sign*Math.sin(Math.PI*Math.min(1,(j+1)/14));
     const amount=bend*(.36+.64*speed/RUN_SPEED)*Math.min(1,angle/85);
     const m={mode:'move',speed:v,cycle,age:40+j,bank:amount*6,wish:dir,yaw:heading,redirect};
     const p=locomotion({yaw:bodyYaw,travel:m},idle);
     p[0]-=Math.abs(amount)*3.7;p[1]-=amount*5;p[2]+=amount*8;
     p[3]-=2.5*Math.abs(amount);p[4]-=4*amount;
     p[5]+=sign*10*smooth((15-j)/12);p[25]+=amount*5;p[26]+=9*Math.abs(amount);
     const vx=x*C(bodyYaw)-z*S(bodyYaw),vz=x*S(bodyYaw)+z*C(bodyYaw);
     frames.push(travel(p,vx,vz,S(dir-bodyYaw)*speed,C(dir-bodyYaw)*speed,dir-bodyYaw))
  }
  put('cut','cut '+(angle*sign)+' / '+speed+' / '+lead,frames,speed,0,dir,lead)
 }
 
 const data=flat.length===used?flat:flat.slice(0,used);
 return {bank:{stride,steps,count:used/stride,clips},buffer:data};
}
