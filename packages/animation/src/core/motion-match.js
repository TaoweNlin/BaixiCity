import {buildLibrary} from './move-library.js';
import {clamp,wrap,lerp,smooth} from '@arcforge2/core';
import {RUN_SPEED} from './stride.js';

// Whole-body pose search at 60 Hz, never per display frame. The database
// includes both left/right push-offs, slow to full-speed strides, cuts and
// stops. Each sample also has a short predicted trajectory and foot velocities.
// Generate the complete reference set once from the same source curves.
const {bank,buffer:data}=buildLibrary();
const {stride,steps,clips}=bank;
export const motionStats={clips:clips.length,frames:bank.count,steps};
const byType={start:[],cycle:[],cut:[],stop:[]};
clips.forEach((c,id)=>byType[c.type].push({...c,id,ux:Math.sin(c.heading),uz:Math.cos(c.heading)}));
const cycle=x=>x-Math.floor(x);
const footFields=[7,8,9,13,14,15],phaseDiff=(a,b)=>cycle(a-b+.5)-.5;
function predict(a,state,input){
 const c=Math.cos(a.yaw),s=Math.sin(a.yaw),brake=state.mode==='brake';
 const vx=(a.vx*c-a.vz*s)/a.size,vz=(a.vx*s+a.vz*c)/a.size;
 const wish=brake?state.yaw-a.yaw:wrap(state.wish-a.yaw);
 const stick=clamp(Math.hypot(input.x,input.z),0,1);
 // Some motors bind only a moderate jog to full stick travel. Use
 // the input's actual speed limit rather than predicting a permanent dash.
 let speed=brake?0:(a.strideProfile&&a.footIntent?a.footIntent.speed:RUN_SPEED*stick);
 if(a.guard||a.flow)speed=Math.min(speed,a.flow?4.74:2.1);
 const tooFast=Math.max(0,a.moveSpeed/a.size-state.speed);
 if(tooFast>.45&&state.age>5)speed=Math.min(speed,state.speed+.26);
 const desired=brake?0:wrap(wish);
 const tx=Math.sin(wish)*speed,tz=Math.cos(wish)*speed;
 const features=[];
 for(const tick of steps){
    const t=tick/60,drag=(1-Math.exp(-19*t))/19,angle=clamp(desired,-15*t,15*t);
    features.push(tx*t+(vx-tx)*drag,tz*t+(vz-tz)*drag,Math.sin(angle),Math.cos(angle))
 }
 return {features,speed,vx,vz};
}
const row=(c,j)=>c.begin+(c.type==='cycle'?(j+c.count)%c.count:clamp(j,0,c.count-1));
const costAt=(ix,q,prev,contact,slip)=>{
 let score=0;
 for(let i=0;i<12;i++){
    const err=data[ix+34+i]*.001-q.features[i];
    score+=err*err*(i%4<2?2.6:1.04);
 }
 const dx=data[ix+54]*.001-q.vx,dz=data[ix+55]*.001-q.vz;
 score+=(dx*dx+dz*dz)*.059;
 if(!prev)return score;
 const p=prev.channels;
 for(let j=0;j<6;j++){
   const diff=(data[ix+footFields[j]]*.01-p[footFields[j]]-prev.velocity[j]/60)*.01;
   score+=diff*diff*(j%3===2?2.65:1.75);
   const v=(data[ix+46+j]-prev.velocity[j])*.01;
   score+=Math.min(5.4,v*v)*.014;
 }
 const shift=(data[ix]*.01-p[0])*.01;
 score+=shift*shift*2.6;
 for(const f of [1,2,3,4,26,27]){
   let err=data[ix+f]*.01-p[f];
   if(f<5)err-=360*Math.round(err/360);
   score+=err*err*(f<5?.00019:.00024);
 }
 if(contact&&data[ix+52]&&!(contact&data[ix+52]))score+=.48;
 return score+slip;
};
function readSample(c,s){
 const frame=Math.floor(s),k=s-frame,a=row(c,frame)*stride,b=row(c,frame+1)*stride;
 const values=new Array(34),velocity=new Array(6);
 for(let j=0;j<34;j++)values[j]=lerp(data[a+j],data[b+j],k)*.01;
 for(let j=0;j<6;j++)velocity[j]=lerp(data[a+46+j],data[b+46+j],k);
 return {channels:values,velocity,contact:data[k<.5?a+52:b+52]};
}
export function selectMotion(a,previous,input,exit=null){
 const state=a.travel;if(!state)return;
 const prev=previous?.match||exit,q=predict(a,state,input),brake=state.mode==='brake';
 const phase=cycle(state.cycle);
 let cut=previous?.match?.cut;
 const change=previous?.mode==='move'&&!brake?wrap(state.wish-previous.wish):0;
 if(Math.abs(change)>.49&&previous?.speed>1.6){
    const dir=Math.abs(change)>3.06?(state.redirect?.dir||Math.sign(change))*Math.PI:change;
    cut={angle:dir,age:0};
 }else cut=!brake&&cut&&cut.age<14?{angle:cut.angle,age:cut.age+1}:null;
 const family=brake?'stop':cut?'cut':state.age<11?'start':'cycle';
 let best=Infinity,selected=null,found=0,sample=0;
 const wanted=state.yaw-a.yaw,ux=Math.sin(wanted),uz=Math.cos(wanted);
 const contact=prev?.contact||0;
 const group=byType[family];
 // Search every eligible clip. Phase pruning keeps a planted foot from
 // swapping sides. Within a clip, minimize trajectory + pose + continuation
 // cost, then evaluate the winning neighbourhood at sub-frame precision.
 for(const c of group){
   const loop=c.type==='cycle';
   let pos=loop?phase*c.count:brake?state.age*(c.count-1)/state.end:cut?cut.age:state.age;
   let penalty=0;
   if(cut){
      if(c.turn*cut.angle<0)continue;
      penalty+=(c.turn-cut.angle)**2*1.71+.078*(c.speed-Math.max(q.speed,state.speed))**2;
   }else{
      const align=c.ux*ux+c.uz*uz;
      if(align<.24&&family!=='start')continue;
      penalty+=(1.-align)*(brake?1.66:1.09);
      penalty+=(c.speed-(brake?state.speed:loop?state.speed:q.speed))**2*(brake?.72:.12);
      if(brake){
         if(state.age>0&&c.lead!==state.side)continue;
         if(c.lead!==state.side)penalty+=.105;
      }
   }
   if(prev?.id!==c.id)penalty+=prev?.family===family?(loop?.145:.32):0;
   if(penalty>best)continue;
   const approximate=Math.round(pos);
   for(let d=-2;d<=2;d++){
      const j=approximate+d;
      if(!loop&&(j<0||j>=c.count))continue;
      const ix=row(c,j)*stride;
      const timing=(j-pos)**2*(loop?.029:.167);
      let mismatch=phaseDiff(data[ix+53]*.0001,phase);
      if(exit&&family==='start')mismatch-=Math.round(mismatch*2)*.5;
      const phaseCost=brake?0:mismatch*mismatch*(loop?90:cut?11:6.4);
      const base=penalty+timing+phaseCost;
      if(base>best)continue;
      const score=base+costAt(ix,q,prev,contact,0);
      if(score<best){
         best=score;selected=c;found=j;
         sample=pos+clamp(j-pos,-1.4,1.4)*(loop?.21:.42);
      }
   }
 }
 if(!selected)throw Error('Motion library has no '+family+' frames');
 if(brake&&state.age===0)state.side=selected.lead;
 if(exit&&family==='start'&&Math.abs(phaseDiff(data[row(selected,found)*stride+53]*.0001,phase))>.25)state.cycle+=.5;
 const mm=readSample(selected,sample);
 const jump=prev&&prev.id!==selected.id;
 const residual=new Array(34).fill(0);
 // Inertialize corrections to the chosen pose. This operates on pose
 // offsets only, leaving root movement and the 60 Hz attack state intact.
 if(prev&&prev.family===family){
   const limit=jump?1:.72;
   for(let j=0;j<34;j++){
     let d=jump?(prev.channels[j]-mm.channels[j]):prev.residual[j];
     if(jump)d=clamp(d,j===33?-.2:-24,j===33?.2:24);
     residual[j]=d*(j===33?.6:limit)*(jump?.83:1);
     mm.channels[j]+=residual[j];
   }
 }
 state.match={...mm,from:family==='start'?prev?.from:undefined,id:selected.id,frame:row(selected,found),time:sample,score:best,cut,residual,family,age:jump?0:(prev?.age||0)+1};
}
export function mixMotion(a,b,u){
 if(!a||!b||u>=1)return b;
 return {...b,channels:a.channels.map((v,j)=>lerp(v,b.channels[j],u))};
}
export function applyMotion(a,p,guard=false){
 const mark=p.stride,mm=a.travel?.match;
 if(!mark||!mm)return p;
 const stop=mm.family==='stop',cut=mm.family==='cut';
 const blend=stop?1-smooth((a.travel.age/a.travel.end-.76)/.24):cut?1-smooth((mm.cut.age-10)/5):1;
 const x=mm.channels;
 const swing=[smooth((p[9]-.8)/11),smooth((p[15]-.8)/11)];
 for(let i=0;i<30;i++){
   if(guard&&(i>=19||i>=2&&i<=6))continue;
   if(i>=7&&i<19){
      const side=i<13?0:1,k=7+side*6;
      const pin=mark.feet[side].contact;
      // Warp the stride to actual distance travelled. Under load the ball
      // of the shoe has priority. In flight use the selected foot track.
      const free=pin?0:swing[side];
      const value=clamp(x[i]-p[i],i===k+2?-7:-10,i===k+2?7:10);
      p[i]+=value*blend*(i-k<3?free*(cut?.42:.74):pin?.18:.66);
      if(i===k+2)p[i]=Math.max(0,p[i]);
   }else{
      const weight=(i===0?.68:i===4||i===5?.78:.96)*blend;
      // Curved travel retains the centrifugal lean measured this tick.
      // Discrete pivot clips already carry a bank of their own.
      const bank=cut||stop?0:a.travel.bank*(i===4?1:i===5?.2:0);
      p[i]=lerp(p[i],x[i]-bank,weight);
   }
 }
 mark.roll=lerp(mark.roll,x[32],blend*.77);
 mark.x=lerp(mark.x,x[30],blend*.41);
 if(stop)mark.z=lerp(mark.z,x[31],blend*.39);
 if(!guard)mark.sprint=lerp(mark.sprint,x[33],blend*.58);
 mark.match={family:mm.family,from:mm.from,clip:clips[mm.id].name,frame:mm.frame,score:mm.score};
 return p;
}
