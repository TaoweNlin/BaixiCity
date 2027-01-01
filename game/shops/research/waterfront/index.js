import {assemble} from '../skyline/packing.js';
import {profiles} from '../habitat/profile.js';
import {access} from './access.js';
import {terminal} from './terminal.js';
import {gallery} from './gallery.js';
import {waterfrontSpecs} from './site.js';
export {waterfrontSpecs,waterfrontKinds,waterfrontFloor,makeWaterfrontFloor} from './site.js';
export {terminal,gallery};
const draw={terminal,gallery};
const locals=new WeakMap();
function reserveMaterials(build){
 // The curved roof contains many unique one-off profiles. Keep a small,
 // independent pool so the general city cache filling up cannot turn each
 // roof rib into an individual draw. Map handles remain shared.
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
export function buildWaterfront(b,{kind='terminal',seed=1,lod=0,pack=true}={}){
 if(!Object.hasOwn(waterfrontSpecs,kind))throw Error('Unknown waterfront '+kind);
 if(![0,1,2].includes(lod))throw Error('Expected waterfront LOD 0, 1 or 2');
 const boxes=[];
 assemble(b,'waterfront.'+kind+'.'+lod,local=>{
   access(local,kind,lod,seed|0);
   draw[kind](local,lod,seed|0);
   boxes.push(...local.boxes);local.boxes.length=0;
   profiles(local,lod);
   if(pack)reserveMaterials(local);
 },{pack});
 for(const q of boxes){
   b.solid(q.x,q.z,q.w,q.d,q.h,q.y,q.id,q.yaw);
   const placed=b.boxes.at(-1);placed.mask=q.mask;placed.albedo=q.albedo;
 }
 return b;
}

