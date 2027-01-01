import {clamp,smooth} from '@arcforge2/core';

// Inertial offsets run only across discontinuous switches. Continuous stride
// samples keep their original curve, including the contact portion.
export class InertialPose{
 constructor(){this.last=null;this.mode=null;this.transition=null}
 apply(p,a,dt,x,z){
   const mode=!a.grounded&&a.y>.01?'air':p.stride?.directed?'directed':p.stride?.precision?'precision':
     a.travel?.mode==='brake'?'brake':p.stride?'travel':'stand';
   const prev=this.last;
   const q=p.slice(0,29);
   for(const k of [7,13]){q[k]+=x;q[k+1]+=z}
   if(prev&&this.mode!==mode){
     const duration=mode==='brake'?.166:mode==='air'?.148:mode==='stand'?.152:.126;
     this.transition={age:0,duration,offset:q.map((v,i)=>prev[i]-v),
       speed:this.speed?.slice()||q.map(()=>0)};
   }
   this.mode=mode;
   const tr=this.transition;
   if(tr){
     tr.age+=dt;
     const u=clamp(tr.age/tr.duration,0,1),fall=1-smooth(u);
     for(let i=0;i<29;i++){
       const residual=tr.offset[i]*fall;
       const inertia=clamp(tr.speed[i],-330,330)*tr.age*((1-u)**3);
       const mix=i===2||i===5||i===6?.58:1;
       q[i]+=(residual+inertia)*mix;
     }
     // When heel targets change lanes, release the old contact on a low
     // swing rather than interpolating a planted sole through the floor.
     for(const k of [7,13]){
       const lift=clamp((Math.hypot(tr.offset[k],tr.offset[k+1])-16)*.13,0,4);
       q[k+2]=Math.max(0,q[k+2],lift*Math.sin(Math.PI*u));
     }
     if(u>=1)this.transition=null;
   }
   if(prev){
     const speed=Math.min(a.moveSpeed||0,6);
     const directed=p.stride?.directed;
     const cap=(directed?345+speed*79:365+speed*132)*dt;
     for(const k of [7,13]){
       const dx=q[k]-prev[k],dy=q[k+2]-prev[k+2],dz=q[k+1]-prev[k+1];
       const n=Math.hypot(dx,dy,dz);
       if(n>cap){
         const ratio=cap/n;
         for(let i=k;i<=k+2;i++)q[i]=prev[i]+(q[i]-prev[i])*ratio;
       }
       for(let j=k+3;j<=k+5;j++)q[j]=prev[j]+clamp(q[j]-prev[j],-dt*785,dt*785);
     }
     q[0]=prev[0]+clamp(q[0]-prev[0],-dt*197,dt*197);
     q[2]=prev[2]+clamp(q[2]-prev[2],-dt*542,dt*542);
     if(dt>0)this.speed=q.map((v,i)=>(v-prev[i])/dt);
   }
   this.last=q;
   for(let i=0;i<29;i++)p[i]=q[i];
   for(const k of [7,13]){p[k]-=x;p[k+1]-=z}
 }
}
