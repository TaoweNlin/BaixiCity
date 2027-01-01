import {Quaternion,Vector3} from 'three';
import {gripArm} from './grasp.js';
import {clamp,lerp,smooth} from '@arcforge2/core';

// Only the fixed angular search grid is shared. Each contact still solves
// its own lengths, radii, tendon target, handle axis, and current closure.
// Accumulate radians in the same order as the live refinement below.
const coarseDirections=new Float64Array(12*9*6);
for(let j=-2,at=0;j<=9;j++)for(let k=0;k<=8;k++){
   let theta=0;
   for(const angle of [j*10.33,13*k,8.6*k]){
      theta+=Math.PI/180*angle;
      coarseDirections[at++]=-Math.cos(theta);
      coarseDirections[at++]=Math.sin(theta);
   }
}

export function createHandRig(profile){
const D=Math.PI/180,vec=(x=0,y=0,z=0)=>new Vector3(x,y,z);
const X=vec(1,0,0),Y=vec(0,1,0),Z=vec(0,0,1),distal=vec(0,-1,0);
const axis=(v,angle)=>new Quaternion().setFromAxisAngle(v,angle);
const local=(p,s=1)=>vec(s*p[0],p[1],p[2]).multiplyScalar(.001);
const aim=(a,b)=>new Quaternion().setFromUnitVectors(a,b);
const knuckles=['Proximal','Intermediate','Distal'];
const gripPoint=local(profile.socket);

// Solve one flexor chain in the normal section through the virtual handle.
// The end of the previous phalanx is the next pivot. A tapered pad contacts
// the surface while a tendon prior couples the last two flexion angles.
function grasp(f,p,d,centre,rot,previous,bias=1){
 const inv=rot.clone().invert();
 const ax=d.clone().applyQuaternion(inv);
 const pos=p.clone().sub(centre).applyQuaternion(inv).multiplyScalar(1000);
 const {x,y,z}=pos;
 const dx=ax.x,dy=ax.y,dz=ax.z;
 // Optimize the complete chain. The previous angle of the PIP joint
 // drives the distal joint through a soft tendon constraint. Solving the
 // proximal segment alone can leave the last two trapped inside the grip.
 let best=Infinity,curl=[0,0,0];
 const segment=f.lengths;
 const open=1.-smooth((Math.abs(dx)-.36)/.51);
 const priors=f.grip.map(v=>lerp(v,v*.19,open)*bias);
 const minDist=(x,y,z)=>Math.max(0,x*x+y*y+z*z-(dx*x+dy*y+dz*z)**2);
 // A distal angle cannot change a more proximal joint or its contact.
 // Keep the first two pivots and costs local to this one grasp only.
 let lastA=NaN,lastB=NaN,t1=0,t2=0,y1=0,y2=0,z1=0,z2=0,c1=0,c2=0,yNext=0,zNext=0;
 function probe(j,y0,z0,theta,at){
   const L=segment[j];
   const v=at<0?-Math.cos(theta):coarseDirections[at+j*2];
   const w=at<0?Math.sin(theta):coarseDirections[at+j*2+1];
   const k=v*dy+w*dz,a=y0*v+z0*w-(dx*x+dy*y0+dz*z0)*k;
   const t=clamp(-a/Math.max(1e-6,1-k*k),0,L);
   const gap=Math.sqrt(minDist(x,y0+t*v,z0+t*w))-(profile.contactRadius+.5+.95*f.radii[j]);
   if(j<2){yNext=y0+L*v;zNext=z0+L*w}
   return gap*gap*(gap<0?29:.36);
 }
 function evaluate(mcp,pip,dip,at=-1){
   let cost=.032*(mcp-priors[0])**2+.035*(pip-priors[1])**2+.031*(dip-priors[2])**2+.015*(dip-.68*pip)**2;
   if(previous[0]!==undefined)cost+=.019*((mcp-previous[0])**2+(pip-previous[1])**2+(dip-previous[2])**2);
   if(cost>best)return;
   if(lastA!==mcp){
      lastA=mcp;lastB=NaN;t1=0+D*mcp;
      c1=probe(0,y,z,t1,at);y1=yNext;z1=zNext;
   }
   cost+=c1;if(cost>best)return;
   if(lastB!==pip){
      lastB=pip;t2=t1+D*pip;
      c2=probe(1,y1,z1,t2,at);y2=yNext;z2=zNext;
   }
   cost+=c2;if(cost>best)return;
   cost+=probe(2,y2,z2,t2+D*dip,at);
   if(cost<best){best=cost;curl[0]=mcp;curl[1]=pip;curl[2]=dip}
 }
 evaluate(priors[0],priors[1],priors[2]);
 for(let j=-2,at=0;j<=9;j++){
   const a=j*10.33;
   for(let k=0;k<=8;k++,at+=6)evaluate(a,13*k,8.6*k,at);
 }
 for(const step of [7,3,1]){
   const [a,b,c]=curl;
   for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)for(let l=-1;l<=1;l++)
     evaluate(clamp(a+j*step,-23,94),clamp(b+k*step,0,105),clamp(c+l*step,0,73));
 }
 return curl;
}
function follow(x,dest,dt,speed,rate){
 if(x===undefined)return dest;
 return x+clamp((dest-x)*(1-Math.exp(-rate*dt)),-speed*dt,speed*dt);
}
const states=[['Right','R',-1,'a'],['Left','L',1,'o']];
return class HandRig {
 constructor(){this.reset()}
 reset(){
   this.track=[{},{}];this.digits=[];this.stats=[];
   this.lastFrame=null;this.clip=null;this.source=null;this.solved=[];
 }
 animate(s,a,time,dt,menu,write){
   const ref=a.study?.t,clip=a.study?.id??null;
   if(clip!==this.clip||ref!=null&&this.lastFrame!=null&&
      (ref<this.lastFrame||ref-this.lastFrame>2.5))this.reset();
   // The motion mixer reuses its solved body at hit-stop. A paused study
   // frame is regenerated from a timestamp. Neither advances finger IK.
   const held=ref!=null?ref===this.lastFrame:!!a.freeze&&!menu&&this.source===s;
   const out=this.solved;
   if(held&&out.length){
     for(let j=0;j<out.length;j+=4)write(out[j],out[j+1],out[j+2],out[j+3]);
     return;
   }
   if(ref!=null&&this.lastFrame!=null)dt=(ref-this.lastFrame)/30;
   this.source=s;this.clip=clip;this.lastFrame=ref??null;
   out.length=0;
   const set=(name,p,q,k)=>{out.push(name,p,q,k);write(name,p,q,k)};
   this.digits.length=0;this.stats.length=0;
   for(let i=0;i<2;i++){
     const [side,tag,sign,id]=states[i];
     const attach=s.contacts?.[i];
     const R=i===0&&!a.freeHands&&!attach,u=s[id],mem=this.track[i],frame=s.frames['fore'+tag];
     const centre=R?gripPoint.clone():vec(0,-.048,.004);
     let wrist,palm,fore,reach,twist,solved;
     if(attach){
       ({wrist,palm,fore}=attach);
       centre.copy(attach.socket);
       reach=u.elbow.distanceTo(wrist);
       mem.flex=mem.dev=twist=0;
       set(side+'Radius',u.elbow,attach.radial,vec(1,reach/(profile.forearm??.275),1));
     }else if(R){
       solved=gripArm(s,mem,dt,centre);
       ({wrist,palm,fore}=solved);centre.copy(solved.socket);
       mem.flex=0;mem.dev=0;
     }else{
       const up=u.elbow.clone().sub(u.hand).normalize(),neutral=i===0?1.28:-1.28;
       twist=mem.twist=follow(mem.twist,.07+.13*Math.sin(2.25*time),dt,12.5,33);
       const axial=frame.clone().multiply(axis(Y,neutral+twist));
       mem.dev=follow(mem.dev,.057,dt,5.5,39);
       mem.flex=follow(mem.flex,-.094-.057*Math.sin(time*2.1),dt,5.8,32);
       palm=axial.multiply(axis(Z,mem.dev)).multiply(axis(X,mem.flex));
       wrist=u.hand.clone().sub(centre.clone().applyQuaternion(palm));
       fore=u.elbow.clone().sub(wrist);reach=fore.length();
       const radial=aim(up,fore.normalize()).multiply(frame).multiply(axis(Y,twist*.92));
       set(side+'Radius',u.elbow,radial,vec(1,reach/(profile.forearm??.275),1));
     }
     const localGrip=(attach?.axis??s.dir).clone().applyQuaternion(palm.clone().invert());
     const speed=clamp((a.moveSpeed||0)/5.78,0,1);
     const loading=a.guard||['guard','parry','charge','hurt','ko'].includes(a.act);
     const attack=!menu&&!['idle','dodge','back','guard','parry'].includes(a.act);
     const carry=a.freeHands&&i===0&&a.handCurl!=null?clamp(a.handCurl,0,1):loading?.83:attack?.065:speed*.52+.095;
     mem.close=follow(mem.close,attach?.close??(R?1:carry),dt,attach?10:4.8,attach?48:22);
     const squeeze=mem.close;
     // Optional authored glove pose, in anatomical order (thumb first).
     // Give the target shape to the tendon solve as a prior. The limits,
     // surface checks, finger lengths and palm contact still take priority.
     const shape=attach?.fingerPose;
     const factor=k=>clamp(shape?.curl?.[k]??1,0,1.15);
     const fan=mem.fan=follow(mem.fan,clamp(shape?.spread??0,-.095,.14),dt,1.65,34);
     const opposition=mem.opposition=follow(mem.opposition,clamp(shape?.thumb??0,-.32,.32),dt,3.45,38);
     // Keep transforms in hand space through the last contact projection.
     const localPose=[];
     const put=(n,p,q)=>localPose.push([side+n,p.clone(),q.clone()]);
     for(let j=0;j<profile.digits.length;j++){
       const f=profile.digits[j],name=f.name,base=local(f.base,sign);
       const bias=factor(j+1);
       const flex=clamp(squeeze*bias,0,1);
       const cup=axis(Y,sign*D*([.5,1.3,5.3,10.2][j]*flex));
       // Part of a fan opens at the roots of the metacarpals. Letting
       // the fingers swivel only at the knuckle loses that shape when
       // their terminal pads wrap around the same curved surface.
       const fanAngle=clamp(fan,-.042,.093)*squeeze*sign*[1,.29,-.32,-1][j];
       if(Math.abs(fanAngle)>1e-7)cup.multiply(axis(Z,fanAngle*.69));
       put(name+'Metacarpal',base,cup);
       const point=local(f.knuckle,sign).sub(base).applyQuaternion(cup).add(base);
       const spread=sign*f.spread*(1-.83*flex)*D+fanAngle*.83;
       const rot=cup.clone().multiply(axis(Z,spread));
       const angles=attach?f.open.map((open,k)=>lerp(open,f.grip[k],flex)):
         R?grasp(f,point,localGrip,centre,rot,[mem[name+0],mem[name+1],mem[name+2]]):f.open.map((b,k)=>{
         const fist=[72+3*j,83+3*j,51+2*j][k];
         return lerp(b+1.5*Math.sin(2.3*time+.71*j),fist,squeeze)
       });
       if(attach&&flex>.18){
         const grip=grasp(f,point,localGrip,centre,rot,[mem[name+0],mem[name+1],mem[name+2]],bias);
         for(let k=0;k<3;k++)angles[k]=lerp(angles[k],grip[k],smooth((flex-.18)/.8));
       }
       if(attach?.pad)attach.pad.bend(f,j,point,rot,angles,[mem[name+0],mem[name+1],mem[name+2]]);
       const joints=[];
       for(let k=0;k<3;k++){
         const key=name+k;
         // Bound every joint in degrees per second. A sudden change in
         // contact can no longer flip a whole finger in one render frame.
         const value=mem[key]=follow(mem[key],angles[k],dt,R||attach?[498,480,362][k]:350,R||attach?82:39);
         rot.multiply(axis(X,-value*D));
         put(name+knuckles[k],point,rot);
         joints.push(point.clone());
         point.add(distal.clone().applyQuaternion(rot).multiplyScalar(f.lengths[k]*.001));
       }
       joints.push(point);
       this.digits.push({side,name,joints});
     }
     // Thumb opposition: orient the metacarpal from the saddle joint.
     // The two free segments meet on their IK circle, without stretching.
     const thumb=profile.thumb,root=local(thumb.base,sign);
     const offset=R?clamp(localGrip.y*sign*Math.sign(localGrip.x||1)*.015,-.007,.007):0;
     const far=vec(sign*.066,-.075,.046),near=vec(sign*.017,-.039+offset+(R?centre.y+.050:0),.068+(R?centre.z-.0355:0));
     const thumbCurl=mem.thumbCurl=follow(mem.thumbCurl,factor(0),dt,6.7,41);
     const thumbClose=clamp(squeeze*thumbCurl,0,1);
     const tip=far.lerp(near,thumbClose);
     if(shape){
       tip.sub(root).applyAxisAngle(Y,sign*opposition*thumbClose).add(root);
       tip.y+=.018*(thumbCurl-1)*squeeze;
     }
     if(R){
       tip.y+=.013;
       // Bring the thumb pad towards the space between the index and
       // middle fingertips. Relax opposition while the grip is turning.
       const pinch=smooth((Math.abs(localGrip.x)-.59)/.33);
       const pads=this.digits[0].joints[3].clone().lerp(this.digits[1].joints[3],.53);
       pads.y+=.0165;pads.z+=.006;
       tip.lerp(pads,pinch);
       if(mem.tip){
         const delta=tip.clone().sub(mem.tip).multiplyScalar(1-Math.exp(-dt*36)).clampLength(0,.46*dt);
         tip.copy(mem.tip).add(delta);
       }
       mem.tip=tip.clone();
     }
     tip.z+=.013*Math.sin(thumbClose*Math.PI);
     attach?.pad?.thumb(tip);
     const incline=clamp(localGrip.y*Math.sign(localGrip.x||1),-.36,.36);
     const palmY=R?follow(mem.saddle,-.006-.038*incline,dt,.17,28):.005;
     mem.saddle=palmY;
     const main=vec(sign*(.021-.002*thumbClose),lerp(-.021,palmY,thumbClose),lerp(.017,.030,thumbClose)).normalize();
     if(shape)main.applyAxisAngle(Y,sign*opposition*thumbClose*.54);
     const [l0,l1,l2]=thumb.lengths.map(k=>k*.001);
     attach?.pad?.saddle?.(main,root);
     const mcp=root.clone().addScaledVector(main,l0);
     const towards=tip.clone().sub(mcp);
     let len=clamp(towards.length(),.0395,l1+l2-.0005);
     towards.normalize();tip.copy(mcp).addScaledVector(towards,len);
     if(R||shape){
        const start=i*5;
        // Let the two distal pads seat against each other, without letting
        // the thumb land in a fingertip during a reversal.
        for(let pass=0;pass<2;pass++){
           for(let j=0;j<2;j++){
             const sep=tip.clone().sub(this.digits[start+j].joints[3]);
             const gap=sep.length();
             if(gap>.00001&&gap<.0155)tip.addScaledVector(sep,(.0155-gap)/gap);
           }
           towards.subVectors(tip,mcp);
           len=clamp(towards.length(),.0395,l1+l2-.0005);
           towards.normalize();tip.copy(mcp).addScaledVector(towards,len);
        }
     }
     const h=(l1*l1-l2*l2+len*len)/(2*len);
     const pole=vec(sign*.54,.31,.78);
     attach?.pad?.thumbPole?.(pole);
     pole.addScaledVector(towards,-pole.dot(towards)).normalize();
     const ip=mcp.clone().addScaledVector(towards,h).addScaledVector(pole,Math.sqrt(Math.max(0,l1*l1-h*h)));
     const track=[root,mcp,ip,tip];
     for(let j=0;j<3;j++){
        const axisDir=track[j+1].clone().sub(track[j]).normalize();
        const align=aim(distal,axisDir).multiply(axis(Y,-sign*(.47+j*.23)));
        put(['ThumbMetacarpal','ThumbProximal','ThumbDistal'][j],track[j],align);
     }
     this.digits.push({side,name:'Thumb',joints:track});

     if(R){
       const sol=contact(localGrip,centre,this.digits,mem.contact);
       solved.finish(sol,(axis,c)=>{
          const second=contact(axis,c,this.digits,sol.point,96);
          if(!mem.contact||second.point.distanceTo(mem.contact)<.026)return second;
          const soft=contact(axis,c,this.digits,mem.contact,67);
          const effort=r=>r.gap*6+Math.max(0,r.point.distanceTo(mem.contact)*1000-18)+r.axis.angleTo(axis)*24;
          return soft.axis.angleTo(axis)<.32&&effort(soft)<effort(second)?soft:second;
       });
       mem.contact=sol.point.clone();centre.copy(sol.point);
       ({twist,reach}=solved);
       set('RightUpperArm',u.sh,solved.armQ);
       set('RightLowerArm',solved.elbow,solved.foreQ);
       set('RightRadius',solved.elbow,solved.radialQ,vec(1,reach/(profile.forearm??.275),1));
       mem.armQ=solved.armQ;mem.foreQ=solved.foreQ;
       // Only the visual prop can yield to a hard joint limit. Keep the
       // authored animation, hit tests and motion-matching input untouched.
       this.axis=mem.axis.clone().normalize();
       const floor=clamp((.055-u.hand.y)/.924,-1,1);
       if(this.axis.y<floor){
          const length=Math.sqrt(1.-floor*floor);
          this.axis.y=0;
          if(this.axis.lengthSq()<1e-10)this.axis.z=1;
          this.axis.setLength(length).y=floor;
       }
       this.stroke=aim(s.dir,this.axis).multiply(s.frames.stroke);
     }
     set(side+'Hand',wrist,palm);
     for(const [n,p,q] of localPose)set(n,p.applyQuaternion(palm).add(wrist),q.premultiply(palm));
     this.stats.push({side,twist,centre,flex:mem.flex,dev:mem.dev,reach,palm,wrist,
       bind:centre.clone().applyQuaternion(palm).add(wrist).distanceTo(u.hand),
       wristSwing:fore.angleTo(Y.clone().applyQuaternion(palm))});
   }
 }
}

// Fit a rigid contact line against all 14 phalanges and the thumb metacarpal. Translation
// and angular gradients share pressure, and each step retains the last pose.
function contact(d,c,digits,keep,weight=52){
  // Work in millimetres, from a common origin in the palm. For every
  // capsule project the closest point on its segment onto the grip line.
  const shapes=[];
  function add(a,b,r){
    shapes.push([a.x*1000,a.y*1000,a.z*1000,(b.x-a.x)*1000,(b.y-a.y)*1000,(b.z-a.z)*1000,r]);
  }
  for(let i=0;i<5;i++){
     const pts=digits[i].joints;
     const spec=i===4?profile.thumb:profile.digits[i];
     for(let j=0;j<3;j++)add(pts[j],pts[j+1],profile.contactRadius+.5+spec.radii[j+1]*.85);
  }
  for(const x of [-23,0,23])add(vec(x,-23,2).multiplyScalar(.001),vec(x,-68,1).multiplyScalar(.001),x===0?33.5:32);
  const inertia=weight**2;
  function project(target,pos,steps){
    const dir=target.clone().normalize(),C=pos.clone().multiplyScalar(1000);
    const rest=c.clone().multiplyScalar(1000);
    const prev=keep?keep.clone().multiplyScalar(1000):rest;
    const support=prev.clone().lerp(rest,.60);
    let loss=0;
    for(let j=0;j<=steps;j++){
       const end=j===steps;
       loss=0;
       if(!end){
          const rate=j<steps*.50?.15:j<steps*.77?.06:0;
          C.lerp(support,rate);
          dir.lerp(d,rate).normalize();
       }
       for(let i=0;i<shapes.length;i++){
         const f=shapes[j%2?shapes.length-1-i:i];
         const x=C.x-f[0],y=C.y-f[1],z=C.z-f[2],u=f[3],v=f[4],w=f[5];
         const dot=x*dir.x+y*dir.y+z*dir.z,dt=u*dir.x+v*dir.y+w*dir.z;
         const b=clamp((x*u+y*v+z*w-dot*dt)/Math.max(.000001,u*u+v*v+w*w-dt*dt),0,1);
         const l=dt*b-dot;
         const a=x-b*u+l*dir.x,h=y-b*v+l*dir.y,k=z-b*w+l*dir.z;
         const norm=a*a+h*h+k*k;
         if(norm>=f[6]*f[6])continue;
         const len=Math.sqrt(norm),depth=f[6]-len;
         loss+=depth*depth;
         if(end)continue;
         // Signed lever arm l distributes contact pressure between
         // translation and rotation, using inverse angular inertia.
         const t=depth/Math.max(.001,len)/(1+l*l/inertia);
         C.x+=a*t;C.y+=h*t;C.z+=k*t;
         const turn=l*t/inertia;
         dir.x+=a*turn;dir.y+=h*turn;dir.z+=k*turn;
         dir.normalize();
       }
       if(loss<.01&&j===0)break;
    }
    const score=C.distanceToSquared(rest)+.66*C.distanceToSquared(prev)
       +dir.distanceToSquared(d)*inertia+loss*240;
    return {point:C.multiplyScalar(.001),axis:dir,cost:score,offset:C.distanceTo(c)*1000,gap:Math.sqrt(loss)}
  }
  let best=project(d,c,15);
  if(best.gap>1||best.offset>23||best.axis.dot(d)<.92){
     const n=vec(Math.sign(d.x)||-1,0,0);
     for(const [a,b] of [[n,c],[d,keep||c],[d,c.clone().add(vec(0,.029,.019))]]){
        const candidate=project(a,b,19);
        if(candidate.cost<best.cost)best=candidate;
     }
  }
  return best;
}
}
