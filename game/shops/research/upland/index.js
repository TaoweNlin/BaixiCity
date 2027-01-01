import {Build,disposeBuilt} from '../../../library/kit.js';
import {assemble} from '../skyline/packing.js';
import {profiles} from '../habitat/profile.js';
import {batchDecor} from '../estuary/batch.js';
import {approachAndDeck} from './approach.js';
import {rotunda} from './rotunda.js';
import {hallAndLink} from './hall.js';
import {instruments} from './instruments.js';
import {fixedDome,staticShutters,optics,clampOpen} from './dome.js';
import {surfaces,check,createUplandShutters} from './shutters.js';
export {createUplandShutters};
export {uplandSpec,uplandFloor,makeUplandFloor} from './site.js';
export function buildUpland(b,{seed=711,lod=0,open=.76,shutters=true,pack=true}={}){
 check(lod,open);
 const boxes=[],label='upland.'+lod;
 assemble(b,label,p=>{
   approachAndDeck(p,lod);
   rotunda(p,lod);
   fixedDome(p,lod);
   optics(p,lod);
   hallAndLink(p,lod);
   instruments(p,lod,seed|0);
   if(shutters)staticShutters(p,lod,open);
   boxes.push(...p.boxes);p.boxes.length=0;
   profiles(p,lod);
   if(pack){
     surfaces(p);
     batchDecor(p,label+'/'+(seed|0)+'/'+(shutters?clampOpen(open):'fixed'));
   }
 },{pack});
 for(const q of boxes){
   b.solid(q.x,q.z,q.w,q.d,q.h,q.y,q.id,q.yaw);
   const placed=b.boxes.at(-1);placed.mask=q.mask;placed.albedo=q.albedo;
 }
 return b;
}
export function createUpland(options={}){
 const b=new Build();
 buildUpland(b,{...options,shutters:false});
 const shell=b.finish({name:'浅坂天文台'});
 const doors=createUplandShutters({...options,open:options.open??.76});
 shell.root.add(doors.root);
 let disposed=false;
 return {...shell,update:doors.update,setOpening:doors.setOpening,
  get opening(){return doors.opening;},get moving(){return doors.moving;},
  dispose(){if(disposed)return;disposed=true;doors.dispose();disposeBuilt(shell.root);}};
}
