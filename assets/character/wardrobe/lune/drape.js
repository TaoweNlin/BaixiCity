import {layeredSilk} from './lining.js';
import {Vector3} from 'three';
import {ClothSheet} from '@arcforge2/physics';
import {GarmentCloth} from '@arcforge2/animation';
import {K,mix,sat,fade} from './pattern.js';

// A sparse deformation cage covers all layers. Pearl chains, lining,
// bindings and gauze use the same interpolation; stones do not drift off
// the seams when the skirt is accelerated or the camera is reversed.
const size=24*K,clamp=(v,n)=>Math.min(n,Math.max(-n,v));
const vector=()=>new Vector3();
function cage(dynamic,hipHeight){
 const lookup=new Map(),nodes=[];
 function node(x,y,z){
   const key=x*65536+y*256+z;
   if(lookup.has(key))return lookup.get(key);
   const id=nodes.length;
   lookup.set(key,id);
   const X=size*x,Y=size*y,Z=size*z;
   const h=.146-Y,r=Math.sqrt(X*X+(Z-.025)**2);
   const loose=fade((h-.035)/.227),ribbon=fade((h-.255)/.418),lo=sat((h-.07)/.57);
   nodes.push({x:X,y:Y,z:Z,h,lo,loose,ribbon,k:fade(.5+X/.19),front:fade(.5+(Z-.014)/.207),
     ux:X/Math.max(.06,r),uz:(Z-.025)/Math.max(.06,r),shift:vector(),wave:X*9+Y*12-Z*3});
   return id;
 }
 for(const item of dynamic){
   const n=item.rest.length/3;
   const indices=item.indices=new Uint16Array(n*8),weights=item.weights=new Float32Array(n*8);
   for(let v=0;v<n;v++){
     const x=item.rest[v*3]/size,y=(item.rest[v*3+1]-hipHeight)/size,z=item.rest[v*3+2]/size;
     const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
     for(let slot=0;slot<8;slot++){
       const dx=slot&1,dy=slot>>1&1,dz=slot>>2&1;
       indices[v*8+slot]=node(i+dx,j+dy,k+dz);
       weights[v*8+slot]=(dx?x-i:1-x+i)*(dy?y-j:1-y+j)*(dz?z-k:1-z+k);
     }
   }
 }
 return nodes;
}
function project(n,p,start,dir,r1,r2){
 const x=p.x-start.x,y=p.y-start.y,z=p.z-start.z;
 const t=sat((x*dir.x+y*dir.y+z*dir.z)/Math.max(.0001,dir.lengthSq()));
 const u=x-t*dir.x,v=y-t*dir.y,w=z-t*dir.z;
 const d2=u*u+v*v+w*w,r=mix(r1,r2,t);
 if(d2>=r*r)return;
 const distance=Math.sqrt(Math.max(.00001,d2));
 const push=r-distance;
 // Bias corrections outward when a knee sweeps past the panel centre.
 const q=.5*sat((.046-u*n.ux-w*n.uz)/.072);
 p.x+=push*mix(u/distance,n.ux,q);
 p.y+=push*(1-q)*v/distance;
 p.z+=push*mix(w/distance,n.uz,q);
}
// The two animated batches are tightly packed float attributes. Avoid
// allocating or dispatching a Vector3 per crease on every rendered frame.
function surfaceNormals(g){
 const {position,normal}=g.attributes,p=position.array,n=normal.array,ids=g.index.array;
 n.fill(0);
 for(let j=0;j<ids.length;j+=3){
   const a=3*ids[j],b=3*ids[j+1],c=3*ids[j+2];
   const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
   const u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2];
   const i=y*w-z*v,k=z*u-x*w,l=x*v-y*u;
   n[a]+=i;n[a+1]+=k;n[a+2]+=l;
   n[b]+=i;n[b+1]+=k;n[b+2]+=l;
   n[c]+=i;n[c+1]+=k;n[c+2]+=l;
 }
 for(let j=0;j<n.length;j+=3){
   const x=n[j],y=n[j+1],z=n[j+2],h=1/Math.sqrt(x*x+y*y+z*z+1e-30);
   n[j]=x*h;n[j+1]=y*h;n[j+2]=z*h;
 }
 normal.needsUpdate=true;
}
function apply(dynamic,nodes){
 for(const {g,rest,indices,weights} of dynamic){
   const position=g.attributes.position,p=position.array;
   for(let k=0,t=0;k<rest.length;k+=3,t+=8){
     let x=0,y=0,z=0;
     for(let j=t;j<t+8;j++){
       const q=nodes[indices[j]].shift,f=weights[j];
       x+=f*q.x;y+=f*q.y;z+=f*q.z;
     }
     p[k]=rest[k]+x;p[k+1]=rest[k+1]+y;p[k+2]=rest[k+2]+z;
   }
   position.needsUpdate=true;

 }
}
export function silkMotion(rig,{dynamic,panels,dispose}){
 const layers=layeredSilk(dynamic,panels);
 for(const {g} of dynamic)surfaceNormals(g);
 // The last millimetres taper to a pointed hem. Solve across the
 // load-bearing portion and let the triangular tips and their pearl
 // weights follow the edge. A zero-width grid folds onto itself.
 const drapes=[
   // cols, rows, seam allowance, tip allowance, travel, spring Hz, flex
   [6,10,1,3,.31,1.19,2.14],
   [5,9,1,1,.24,1.32,1.72],
   [6,9,1,0,.205,1.39,1.52],
   [2,9,1,2,.285,1.06,2.72],
   [2,9,1,2,.256,.98,2.96],
   // The two waist flounces end above the knee and carry a pearl chain.
   [8,6,0,0,.114,1.49,1.42],
   [8,6,0,0,.103,1.58,1.29]
 ];
 const shell=panels.map((sheet,i)=>{
   const [x,y,first,tail,maxDistance,follow,bend]=drapes[i];
   const ribbon=i===3||i===4,waist=i>4;
   return {...sheet,start:sheet.start+sheet.cols*first,rows:sheet.rows-first-tail,
     resolution:[x,y],maxDistance,follow,bend,pin:ribbon?.07:.095,damping:ribbon?.255:waist?.35:.31,
     inertia:ribbon?.94:waist?.8:.86,shape:ribbon?.48:waist?.68:.59,drag:ribbon?1.18:waist?1.72:1.41,
     iterations:5,freeHem:ribbon?.78:waist?.59:.66,flow:ribbon?1.06:.97};
 });
 // A sheltered, gusty crosswind in world space. Pressure is integrated
 // per sheet by the solver rather than translating the render vertices.
 const harbour=(time,a)=>{
   const speed=Math.min(7,Math.hypot(a.vx||0,a.vz||0));
   const gust=Math.sin(time*2.4)+.38*Math.sin(time*5.13+.72);
   return [-1.25-1.26*gust,.45+.46*Math.cos(time*2.2)+speed*.116,
     1.17+1.16*Math.sin(2.68*time+.9)+.45*Math.sin(time)];
 };
 // The structured navy underdress is a moving, rounded support for
 // the lighter silk. Its lower contour continues between both legs.
 const bell={a:vector(),b:vector(),radius:.154,endRadius:.188};
 function colliders(pose,actor,root,legs){
   bell.a.set(0,.034,.032).applyQuaternion(pose.hipsQ).add(pose.base).applyMatrix4(root);
   bell.b.set(0,-.118,.008).applyQuaternion(pose.hipsQ).add(pose.base).applyMatrix4(root);
   return [...legs,bell];
 }
 const cloth=new GarmentCloth(rig,shell,{clothSheetClass:ClothSheet,thigh:.086,knee:.063,shin:.056,ankle:.042,wind:harbour,colliders});
 const hips=rig.skeleton.bones.findIndex(b=>b.name==='Hips');
 const root=rig.skeleton.boneInverses[hips].clone().invert();
 const nodes=cage(dynamic,root.elements[13]);
 const limbs=['right','left'].map(which=>({which,hip:vector(),knee:vector(),shin:vector(),thigh:vector()}));
 let init=true,phase=0,lastYaw=0;
 const wind=vector(),rate=vector(),target=vector(),p=vector();
 function reset(){
   cloth.reset();
   init=true;phase=0;lastYaw=0;wind.set(0,0,0);rate.set(0,0,0);
   for(const {g,rest} of dynamic){
     g.attributes.position.array.set(rest);
     g.attributes.position.needsUpdate=true;g.computeVertexNormals();
   }
 }
 function update(pose,actor,dt,time){
   cloth.before();
   const inv=rig.inverses[hips],w=rig.world[hips].elements;
   const tuck=pose.roll?.weight??0;
   for(const leg of limbs){
     const src=pose[leg.which];
     leg.hip.copy(src.hip).applyMatrix4(inv);
     leg.knee.copy(src.knee).applyMatrix4(inv);
     leg.thigh.subVectors(leg.knee,leg.hip);
     leg.shin.copy(src.ankle).applyMatrix4(inv).sub(leg.knee);
   }
   const yaw=actor.yaw||0,vx=actor.vx||0,vz=actor.vz||0;
   const turn=init||dt<.0001?0:clamp(Math.atan2(Math.sin(yaw-lastYaw),Math.cos(yaw-lastYaw))/dt,5);
   lastYaw=yaw;
   const speed=Math.min(7,Math.hypot(vx,vz));
   const step=Math.min(.067,Math.max(0,dt));
   phase+=step*(2.45+speed*.85);
   target.set(-clamp(vx*Math.cos(yaw)-vz*Math.sin(yaw),7)*.018+turn*.01,
     speed*.014,-clamp(vz*Math.cos(yaw)+vx*Math.sin(yaw),7)*.018);
   // Closed-form damped motion on the free ends. Rewinding, loading a
   // checkpoint or previewing a different look starts a fresh history.
   if(init)wind.copy(target);
   else{
     const freq=9.1,q=Math.exp(-freq*step);
     for(const key of ['x','y','z']){
       const d=wind[key]-target[key],v=rate[key]+freq*d;
       wind[key]=target[key]+(d+step*v)*q;
       rate[key]=(rate[key]-freq*v*step)*q;
     }
   }
   init=false;
   const R=limbs[0].thigh,L=limbs[1].thigh;
   for(const n of nodes){
     if(n.loose<.0001){n.shift.set(0,0,0);continue}
     const {x,y,z,lo,loose,k,ribbon,front}=n;
     const fwd=mix(R.z,L.z,k)+.023;
     const lift=Math.max(0,.388+mix(R.y,L.y,k));
     const spread=mix(R.x+.011,L.x-.011,k);
     const rear=1-front,active=fwd>0?front:rear;
     const slack=loose*(.085+.915*lo);
     const breeze=(.004+.0014*speed)*Math.sin(n.wave+phase);
     const follow=(.31-.20*ribbon)*loose;
     p.x=x+spread*follow*(spread*x>0?.93:.47)+slack*(wind.x+breeze);
     p.y=y+loose*(lift*.21+Math.abs(fwd)*.14)*active*(1-.55*ribbon)+slack*(wind.y+.56*breeze)
          +Math.max(0,-y)*tuck*(.34+.51*ribbon);
     p.z=z+fwd*follow*active+slack*(wind.z+.84*breeze);
     for(const leg of limbs){
       project(n,p,leg.hip,leg.thigh,.125,.073);
       if(ribbon>.01)project(n,p,leg.knee,leg.shin,.079,.062);
     }
     const h=w[1]*p.x+w[5]*p.y+w[9]*p.z+w[13];
     if(h<.017){
       const up=.017-h;
       p.x+=up*w[1];p.y+=up*w[5];p.z+=up*w[9];
     }
     n.shift.set(p.x-x,p.y-y,p.z-z);
   }
   apply(dynamic,nodes);
   layers.prepare();
   cloth.update(pose,actor,dt,time);
   layers.finish();
   for(const {g} of dynamic)surfaceNormals(g);
 }
 return {cloth,reset,update,stats:()=>cloth.stats(),dispose(){cloth.dispose();dispose()}};
}
