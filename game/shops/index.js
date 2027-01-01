import * as T from 'three';
import {shopKinds,shopKeys} from './signs.js';
import {kit,borrow,seedRand} from './batch.js';
import {additions} from './retail.js';
import {variants,range} from './levels.js';
import {crown} from './facades.js';
import {storefront,slidingLeaf} from './pieces.js';
import {cornerStore} from './corners.js';
export {cornerStore,localShop,sneaker,cafeFloor,sneakerFloor} from './corners.js';
import {martInterior,displayInterior} from './interiors.js';
export {shopKinds,shopKeys};
export {prizeMachine,turntable,headphones,bowlToppings,remedy,healthDrawers,tillDetails} from './shopwares.js';
export {canopyTurn,latte,coffeeDetails,shoeLivery,shoeDisplays} from './details.js';
export {crown,fronts,projecting,awning,foldedCloth,citrus,lantern} from './facades.js';
export {text3} from './letters.js';
export {kiosk,pottedTree,fixture,orangeCart} from './retail.js';
export {gameCabinet,coldCabinet,orangeBin,island,register,POS,cafe} from './interiors.js';
export {kit as createShopBatch,borrow as acquireShopMaterials} from './batch.js';
export {storefront,marquee,slidingLeaf,stocked,casework} from './pieces.js';

// The renderer, proxy bank and full model pool have independent reference
// counts. Only stock placement (mart / pharmacy) depends on the random seed.
const models=new Map();
function makeModel(shared,kind,seed,lod){
 const rnd=seedRand(seed),root=new T.Group(),colliders=[];
 const add=(id,x,z,w,d,h=4.5,y=0)=>{const c={id,x,z,w,d,y,h};colliders.push(c);return c};
 const anchors={door:{x:0,z:1.15,yaw:Math.PI}};
 root.name=shopKinds[kind].title;root.userData.kind=kind;
 const exterior=kit(shared,lod.copy),inside=kit(shared,lod.copy),mart=kind==='mart',leaves=[];
 const corner=kind==='cafe'||kind==='sneaker';
 if(corner){
   const s=kind==='cafe'?-1:1;
   cornerStore(exterior,inside,kind,add,rnd);
   anchors.side={x:7.15*s,z:-3.8,yaw:-s*Math.PI*.5}
 }else{storefront(exterior,kind);crown(exterior,kind)}
 if(mart){
   Object.assign(anchors,{counter:{x:2.15,z:-2.6,yaw:Math.PI/2},clerk:{x:4.3,z:-2.6,yaw:-Math.PI/2}});
   for(const s of [-1,1]){
     add('side'+s,s*5.90,-4.5,.20,9);
     add('front'+s,s*3.50,-.142,5,.31);
     const node=slidingLeaf(shared,s),collider=add(s<0?'door-left':'door-right',s*.5,-.345,1,.129,2.699);
     leaves.push({s,index:root.children.length,id:collider.id});root.add(node)
   }
   add('back',0,-8.9,12,.2);
   add('lintel',0,-.205,2,.414,.737,2.69);
   add('ceiling',0,-4.5,12,9,.792,3.708);
   martInterior(inside,add,rnd);
 }else{
   add('wall',0,-4.5,12,9);if(!corner)displayInterior(inside,kind,rnd)
 }
 if(!corner)additions(exterior,kind,add,rnd);
 if(kind==='arcade')for(const s of [-1,1])add('pillar'+s,s*4.815,.182,1.123,.479,3.089);
 if(kind==='noodle'){
  add('curtain',0,.483,3.326,.09,.724,2.033);
  for(const s of [-1,1])add('lantern'+s,s*3.647,.946,2.038,.459,.93,1.984)
 }
 if(kind==='mart')for(const s of [-1,1])add('blind'+s,s*3.655,.662,3.886,1.108,.433,2.518);
 if(kind==='cafe')add('canopy',0,.482,11.825,1.178,.671,2.614);
 else add('canopy',0,.639,11.68,1.39,.245,2.921);
 const shell=exterior.bake(root.name+'·外壳');
 const room=inside.bake(root.name+'·室内',false);
 root.add(shell,room);
 return {root,colliders,anchors,leaves,refs:0}
}
export function createShop({kind='mart',seed=1,open=true,distance=0}={}){
 if(!shopKeys.includes(kind))throw Error('Unknown shop kind '+kind);
 const shared=borrow(),lod=variants(shared,kind),mart=kind==='mart';
 const key=mart||kind==='pharmacy'?kind+'-'+(seed|0):kind;
 let model=models.get(key);
 if(!model){
   try{
     model=makeModel(shared,kind,seed,lod);
     models.set(key,model)
   }catch(e){
     lod.release();shared.release();throw e
   }
 }
 lod.copy=null;
 ++model.refs;
 const root=model.root.clone(),colliders=model.colliders.map(c=>({...c}));
 const anchors=Object.fromEntries(Object.entries(model.anchors).map(([k,c])=>[k,{...c}]));
 const leaves=model.leaves.map(({s,index,id})=>({s,node:root.children[index],collider:colliders.find(c=>c.id===id)}));
 const near=root.children.slice(),proxies=[null,null,null];
 let ratio=open?1:0,goal=ratio,disposed=false,level=0;
 function setDistance(meters){
   if(disposed||typeof meters!=='number'||Number.isNaN(meters))return;
   const next=range(level,meters);
   if(next===level)return;
   for(const obj of near)obj.visible=next===0;
   if(level)proxies[level].visible=false;
   if(next){
     if(!proxies[next]){
       const obj=proxies[next]=lod.get(next);
       root.add(obj);
     }
     proxies[next].visible=true
   }
   level=next;
 }
 function update(dt=0,options={}){
   if(disposed)return;
   if(options.distance!==undefined)setDistance(options.distance);
   if(!mart)return;
   if(options.open!==undefined)goal=options.open?1:0;
   const step=Math.max(0,dt)*2.7;
   ratio=goal>ratio?Math.min(goal,ratio+step):Math.max(goal,ratio-step);
   const w=.501+1.02*ratio*ratio*(3-2*ratio);
   for(const {s,node,collider} of leaves){
     collider.x=s*w;node.position.set(collider.x,0,collider.z)
   }
 }
 function dispose(){
   if(disposed)return;disposed=true;
   root.removeFromParent();
   if(--model.refs===0){
     model.root.traverse(o=>o.geometry?.dispose());models.delete(key)
   }
   lod.release();shared.release();
 }
 update(0,{open,distance});
 return {root,colliders,anchors,update,dispose,setDistance,get level(){return level}}
}
