import {assemble} from '../skyline/packing.js';
import {profiles} from '../habitat/profile.js';
import {mirror} from './forms.js';
import {batchDecor} from './batch.js';
import {terrace} from './terrace.js';
import {arcade} from './arcade.js';
import {bridge} from './bridge.js';
import {residence} from './residence.js';
export {estuarySpec,estuaryFloor,makeEstuaryFloor} from './site.js';

const locals=new WeakMap();
function reserveMaterials(build){
 // The clipped atrium contains many unique one-off profiles. Keep a small,
 // independent pool so the general city cache filling up cannot turn each
 // mullion into an individual draw. Map handles remain shared.
 for(const row of build.batches.values()){
   const m=row.mat;
   if(!['metal','brass','ribs','paint','glass','lit','ceramic','stucco'].includes(m.name)||m.transparent)continue;
   if(!locals.has(m)){
     const local=m.clone();
     locals.set(m,local);
   }
   row.mat=locals.get(m);
 }
}

export function buildEstuary(b,{side=1,lod=0,seed=1,pack=true}={}){
 if(side!==1&&side!==-1)throw Error('Invalid Estuary winding');
 if(![0,1,2].includes(lod))throw Error('Expected Estuary LOD 0, 1 or 2');
 const boxes=[];
 assemble(b,'estuary.'+side+'.'+lod,local=>{
   terrace(local,lod,seed|0);
   arcade(local,lod,seed|0);
   bridge(local,lod,seed|0);
   residence(local,lod,seed|0);
   profiles(local,lod);
   if(side===-1)mirror(local);
   boxes.push(...local.boxes);local.boxes.length=0;
   if(pack){reserveMaterials(local);batchDecor(local,side+'/'+lod+'/'+(seed|0));}
 },{pack});
 for(const q of boxes){
   b.solid(q.x,q.z,q.w,q.d,q.h,q.y,q.id,q.yaw);
   const placed=b.boxes.at(-1);placed.mask=q.mask;placed.albedo=q.albedo;
 }
 return b;
}
