import {Vector3,Quaternion} from 'three';
import {ClothSheet} from '@arcforge2/physics';
import {GarmentCloth} from '@arcforge2/animation';
import {K,ground,ramp} from './atelier.js';

// The rigid pouch is a waist attachment. Its webbing and chain respond
// separately to gravity in hip space and to the acceleration of the lug.
function pendants(geo,{tag,chain},pin){
 const {position,normal}=geo.attributes;
 const from=3*tag[0],to=3*chain[1];
 const rest=position.array.slice(from,to),n=normal.array.slice(from,to);
 const count=(to-from)/3,weight=new Float32Array(count),deflect=new Float32Array(count);
 for(let j=0;j<count;j++){
   const y=ground-rest[3*j+1]/K;
   const isStrap=j<tag[1]-tag[0];
   weight[j]=isStrap?.43*ramp(y,502,543):.48*ramp(y,451,528);
   if(!isStrap)deflect[j]=ramp(y,428,478)*(1-ramp(y,492,526))*(1-ramp(rest[3*j+2]/K,-11,19));
 }
 const current=new Vector3(),old=new Vector3(),vel=new Vector3(),d=new Vector3(),acc=new Vector3();
 const inverse=new Quaternion(),force=new Vector3(),swing=new Vector3(),rate=new Vector3(),thigh=new Vector3();
 const anchor=new Vector3(...pin);
 let ready=false;
 return {
   reset(){
     ready=false;rate.set(0,0,0);swing.set(0,0,0);
     position.array.set(rest,from);normal.array.set(n,from);
   },
   update(pose,actor,dt){
     const step=Math.min(1/30,Math.max(1/240,dt));
     current.copy(anchor).applyQuaternion(pose.hipsQ).add(pose.base);
     current.applyAxisAngle(vertical,actor.yaw??0);
     current.x+=actor.x??0;current.y+=actor.y??0;current.z+=actor.z??0;
     if(!ready){ready=true;old.copy(current);vel.set(0,0,0)}
     d.copy(current).sub(old).multiplyScalar(1/step);
     acc.copy(d).sub(vel).multiplyScalar(-1/step).clampLength(0,25);
     old.copy(current);vel.lerp(d,.68);
     inverse.copy(pose.hipsQ).invert();
     thigh.subVectors(pose.left.knee,pose.left.hip).applyQuaternion(inverse).normalize();
     const clearance=.037*Math.max(0,-thigh.z)+.044*Math.max(0,thigh.x);
     force.copy(acc);force.y-=9.81;
     force.applyAxisAngle(vertical,-(actor.yaw??0)).applyQuaternion(inverse);
     rate.x+=(force.x*.92-swing.x*66-rate.x*5.2)*step;
     rate.z+=(force.z*.99-swing.z*59-rate.z*4.4)*step;
     swing.addScaledVector(rate,step).clampLength(0,.91);
     swing.x=Math.max(-.093,swing.x);
     const sx=Math.sin(swing.x),cx=Math.cos(swing.x),sz=Math.sin(swing.z),cz=Math.cos(swing.z);
     for(let j=0;j<count;j++){
       const k=3*j,q=from+k,w=weight[j],drop=Math.max(0,((ground-503)*K-rest[k+1]))*w;
       position.array[q]=rest[k]+sx*drop+clearance*deflect[j];
       position.array[q+1]=rest[k+1]+drop*(1-cx*cz);
       position.array[q+2]=rest[k+2]+sz*drop*cx;
       normal.array[q]=n[k]+w*(n[k]*(cx-1)-n[k+1]*sx);
       normal.array[q+1]=n[k+1]+w*((n[k]*sx+n[k+1]*cx)*cz+n[k+2]*sz-n[k+1]);
       normal.array[q+2]=n[k+2]+w*(n[k+2]*(cz-1)-(n[k]*sx+n[k+1]*cx)*sz);
     }
   }
 };
}
const vertical=new Vector3(0,1,0);
export function driveEcho(rig,bound,pouch,flag,sleeve){
 const geo=bound.geo;
 // Keep the seams, shoulder join and cuff fixed. Only the enclosed
 // volume of each gathered half is free to settle into a new fold.
 const gathers=sleeve.map(({zipper,...bounds})=>({...bounds,geometry:geo,
   material:'canvas',resolution:[6,8],frequency:180,iterations:4,
   follow:2.12,shape:.961,inertia:.74,drag:2.12,damping:.42,
   freeHem:.46,flow:1.16,bend:.63,stretch:.000242,shear:.00083,
   limits:(u,v)=>.03*ramp(v,.18,.45)*(1-ramp(v,.84,.985))*Math.sin(u*Math.PI),
   linked:zipper?[{geometry:geo,...zipper}]:[]
 }));
 const strips=pouch.streamers.map(bounds=>({...bounds,geometry:geo,
   material:'satin',resolution:[2,6],frequency:240,iterations:6,pin:.13,shape:.94,
   follow:1.84,inertia:.86,drag:1.88,damping:.39,bend:.62,stretch:.000016,shear:.000088
 }));
 const {coreEnd,uv,...panel}=flag;
 const sim=new GarmentCloth(rig,[{...panel,geometry:geo,to:coreEnd,
   linked:[{geometry:geo,from:coreEnd,to:flag.to,uv}],
   material:'satin',resolution:[8,7],maxDistance:.288,pin:.084,follow:1.36,shape:.98,
   frequency:300,iterations:8,inertia:.88,drag:1.53,damping:.32,
   stretch:.000018,shear:.000094,bend:.87,freeHem:.81,flow:1.4,pressure:.38,
   limits:(u,v)=>.288*ramp(v,.084,1)*(.44+.56*ramp(u,.025,.373))
 },...strips,...gathers],{clothSheetClass:ClothSheet,thigh:.108,knee:.072,shin:.064,ankle:.052});
 const hang=pendants(geo,pouch,[.217,-.104,.062]);
 const updateRange=()=>{
   for(const attr of [geo.attributes.position,geo.attributes.normal]){
     attr.clearUpdateRanges();
     attr.addUpdateRange(3*sleeve[0].from,3*(sleeve[1].zipper.to-sleeve[0].from));
     attr.addUpdateRange(3*pouch.tag[0],3*(flag.to-pouch.tag[0]));
     attr.needsUpdate=true;
   }
 };
 return {
   cloth:sim,
   reset(){sim.reset();hang.reset();updateRange()},
   update(pose,actor={},dt=1/60,time=0){
     if(!pose||!(dt>0))return;
     sim.before();
     hang.update(pose,actor,dt);
     sim.update(pose,actor,dt,time);
     updateRange();
   },
   stats(){return sim.stats()},
   dispose(){sim.dispose();bound.dispose()}
 };
}
