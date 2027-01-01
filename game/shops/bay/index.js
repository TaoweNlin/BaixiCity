import * as T from 'three';
import {kit,borrow,seedRand} from '../batch.js';
import {PI,half,salmon,jade,teal,amber,bayArt,pigment} from './art.js';
import {deck,curb,seaRail} from './deck.js';
import {tableSet,harborBench,binoculars,planter} from './fixtures.js';
import {foodVan} from './van.js';
import {guide,harborLights,flags} from './waterside.js';
export {deck,curb,seaRail} from './deck.js';
export {parasol,cafeChair,tea,tableSet,harborBench,binoculars,planter} from './fixtures.js';
export {wheel,foodVan} from './van.js';
export {guide,harborLights,flags} from './waterside.js';
export {bayArt,pigment} from './art.js';
export function createBay({seed=1,night=true}={}){
 const shared=borrow(),art=bayArt(),mats=pigment(shared,art),rnd=seedRand(seed);
 const m=kit({mat:{map:mats},atlas:art});
 const root=new T.Group(),colliders=[];
 const add=(id,x,z,w,d,h,y=0)=>colliders.push({id,x,y,z,w,d,h});
 const point=(x,y,z,yaw=0)=>({x,y,z,yaw});
 const anchors={
  order:point(5.65,0,2.55),scope:point(1.65,0,12.48),
  seat:point(-3.3,.475,11.68),seatApproach:point(-3.3,0,12.52,PI),
  seat2:point(7.652,.475,11.68),seatApproach2:point(7.652,0,12.52,PI),
  light:point(5.62,2.243,3.735)
 };
 root.name='白汐湾 · 南岸栈道';
 const deckMesh=deck(rnd);
 curb(m);seaRail(m,add);
 foodVan(m,6.194,5.126,rnd,add);
 guide(m,add);
 let j=0;
 for(const [x,z,tint,r] of [[-7.166,4.16,salmon,1.806],[-9.034,8.907,teal,1.739],[-4.466,7.393,amber,1.521]])tableSet(m,x,z,++j,tint,add,r);
 for(const [x,z,w,a] of [[-8.749,.84,5.657,0],[8.235,.864,4.489,0],[-11.41,4.316,2.958,half],[11.308,5.162,3.676,half],[-8.358,11.962,3.003,0],[5.157,11.412,1.313,0]])planter(m,x,z,w,a,++j,rnd,add);
 harborBench(m,-3.3,11.68,'bench',add);
 harborBench(m,7.652,11.68,'bench',add);
 binoculars(m,1.65,13.568,add);
 const wind=flags(harborLights(m,add),art),staticModel=m.bake('海滨集市');
 root.add(deckMesh.obj,staticModel,wind.mesh);
 let phase=true,elapsed=0,disposed=false;
 function update(dt=0,state={}){
  if(disposed)return;
  elapsed=Number.isFinite(state.clock)?state.clock:elapsed+dt;
  if(state.night!==undefined)phase=state.night>=.5;
  if(root.visible)wind.move(elapsed,phase)
 }
 function dispose(){
  if(disposed)return;disposed=true;
  root.removeFromParent();root.traverse(o=>o.geometry?.dispose());
  mats.print.dispose();wind.material.dispose();deckMesh.mat.dispose();art.texture.dispose();shared.release()
 }
 update(0,{night});
 return {root,colliders,anchors,update,dispose}
}
