import * as T from 'three';
import {Build,disposeBuilt} from '../../../library/kit.js';
import {assemble} from '../skyline/packing.js';
import {profiles} from '../habitat/profile.js';
import {batchDecor} from '../estuary/batch.js';
import {dome} from './site.js';
import {shutterTravel,shutterLeaf,clampOpen} from './dome.js';
const pool=new WeakMap();
export function surfaces(b){
 for(const row of b.batches.values()){
   const material=row.mat;
   if(material.transparent||material.bxNativeSurface||material.vertexColors||
    !['metal','ceramic','brass','ribs','lit','paint','coat','glass'].includes(material.name))continue;
   if(!pool.has(material)){
     const m=material.clone();
     pool.set(material,m);
   }
   row.mat=pool.get(material);
 }
}
export function check(lod,open){
 if(![0,1,2].includes(lod)||!Number.isFinite(open))throw Error('Invalid observatory opening or LOD');
}
export function createUplandShutters({lod=0,open=0,rate=2.85}={}){
 check(lod,open);
 if(!Number.isFinite(rate)||rate<=0)throw Error('Expected a positive shutter response');
 const root=new T.Group();root.name='浅坂 / 活动穹顶';
 const doors=[];
 for(const sign of [-1,1]){
   const b=new Build(),label='upland.shutter.'+lod+'.'+sign;
   assemble(b,label,local=>{
     shutterLeaf(local,lod,sign);profiles(local,lod);surfaces(local);batchDecor(local,label);
   });
   const leaf=b.finish({name:sign>0?'观测缝东扇':'观测缝西扇'}).root;
   root.add(leaf);doors.push(leaf);
 }
 let amount=clampOpen(open),speed=0,target=amount,released=false;
 const pose=()=>{
   doors[0].position.set(dome.x-amount*shutterTravel,dome.y,dome.z);
   doors[1].position.set(dome.x+amount*shutterTravel,dome.y,dome.z);
   for(const door of doors)door.updateMatrix();
 };
 pose();
 const setOpening=(value,immediate=false)=>{
   if(!Number.isFinite(value))throw Error('Opening must be finite');
   target=clampOpen(value);
   if(immediate){amount=target;speed=0;pose();}
   return target;
 };
 // Exact critically damped response. Reversing mid-travel preserves velocity
 // so the two rigid leaves never pop, detach or scale through the shell.
 const update=(dt,state={})=>{
   if(released)return amount;
   if(state.open!==undefined)setOpening(state.open);
   if(!Number.isFinite(dt)||dt<0)throw Error('Invalid shutter time');
   if(amount===target&&speed===0)return amount;
   const delta=amount-target,impulse=(speed+rate*delta)*dt,decay=Math.exp(-rate*dt);
   speed=(speed-rate*impulse)*decay;
   amount=clampOpen(target+(delta+impulse)*decay);
   if(Math.abs(amount-target)<.00001&&Math.abs(speed)<.00005){amount=target;speed=0;}
   pose();return amount;
 };
 return {root,setOpening,update,get opening(){return amount;},get target(){return target;},
   get moving(){return speed!==0||amount!==target;},
   dispose(){
     if(released)return;released=true;
     for(const leaf of doors)disposeBuilt(leaf);
     root.removeFromParent();
   }};
}
