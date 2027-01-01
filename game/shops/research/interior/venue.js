import * as T from 'three';
import {Forge} from './forge.js';
import {acquire} from './materials.js';
import {envelope,counter,slidingLeaf} from './space.js';
import {facade} from './facades.js';
import {planFor} from './plans.js';
import {createDoorMotor,createTurntableMotor,seconds} from './motion.js';

const prototypes=new Map();
function model(plan,lod,seed,materials,program){
 // The store has few deliberate stock arrangements. Programmatic placement
 // of many lots must not allocate a new high-detail mesh for every seed.
 const variation=lod?0:(Math.abs(seed|0)%3);
 const t=plan.theme,key=t.id+'.'+variation+'.'+lod;
 let proto=prototypes.get(key);
 if(!proto){
   const localSeed=31+variation*751;
   const staticB=new Forge(lod),template=new T.Group();
   function animated(role,frame,draw){
     const b=new Forge(lod);draw(b);
     const arm=new T.Group();arm.applyMatrix4(frame.pose);
     const obj=b.bake(materials,t.title+'/'+role);obj.userData.actionPart=role;
     arm.add(obj);template.add(arm);
   }
   envelope(staticB,plan);counter(staticB,plan);
   program(staticB,plan,localSeed,animated);
   facade(staticB,plan);
   template.add(staticB.bake(materials,t.title+'/L'+lod));
   for(const sign of [-1,1]){
     const leaf=new Forge(lod);slidingLeaf(leaf,sign,t);
     const node=leaf.bake(materials,t.title+'/滑门 '+sign);
     node.userData.actionPart=sign<0?'leftLeaf':'rightLeaf';template.add(node);
   }
   proto={template,refs:0};prototypes.set(key,proto);
 }
 proto.refs++;
 const root=proto.template.clone(),actions={},meshes=[];
 root.traverse(o=>{
   if(o.userData.actionPart)actions[o.userData.actionPart]=o;
   if(!o.isMesh)return;
   meshes.push(o);
   o.material=materials[o.userData.interiorChannel];
 });
 let released=false;
 return {
   root,actions,meshes,lod,
   release(){
     if(released)return;released=true;root.removeFromParent();
     // Native instance arena keys are separate from shared geometry keys.
     for(const m of meshes)m.dispatchEvent({type:'dispose'});
     if(--proto.refs===0){
       proto.template.traverse(o=>o.geometry?.dispose());prototypes.delete(key);
     }
   }
 };
}
function nextLOD(level,m){
 if(level===0)return m<36?0:m<77?1:2;
 if(level===1)return m<30?0:m<83?1:2;
 return m<30?0:m<69?1:2;
}
export function createVenue(program,{kind='coffee',seed=1,open=false,lod=0,distance,playing=false}={}){
 if(![0,1,2].includes(lod))throw Error('Expected an interior LOD of 0, 1 or 2');
 const plan=planFor(kind),{theme,anchors,colliders}=plan;
 const root=new T.Group(),built=new Map();
 root.name=theme.title;root.userData.kind=kind;root.userData.interior=true;
 let active=null,disposed=false;
 const door=createDoorMotor(root,colliders,{open});
 const deck=kind==='vinyl'?createTurntableMotor(playing):null;
 const materials=acquire(theme);
 function switchLOD(level){
   if(disposed||active?.lod===level)return;
   if(!built.has(level)){
     const item=model(plan,level,seed,materials,program);
     built.set(level,item);root.add(item.root);
   }
   if(active)active.root.visible=false;
   active=built.get(level);active.root.visible=true;
   door.bind(active.actions);deck?.bind(active.actions);
 }
 function setDistance(m){
   if(!disposed&&typeof m==='number'&&!Number.isNaN(m))switchLOD(nextLOD(active?.lod??lod,Math.max(m,0)));
 }
 function setOpen(v){if(!disposed)door.setOpen(v);}
 function update(dt=0,o={}){
   if(disposed)return;
   const delta=seconds(dt);
   const near=door.update(delta,o);
   if(near&&active.lod>0)switchLOD(0);
   else if(!near&&o.distance!==undefined)setDistance(o.distance);
   deck?.update(delta,o);
 }
 function dispose(){
   if(disposed)return;
   disposed=true;root.removeFromParent();door.bind(null);deck?.bind(null);
   for(const item of built.values())item.release();
   materials.release();
   built.clear();active=null;
 }
 try{switchLOD(distance!==undefined?nextLOD(lod,distance):lod);}catch(error){dispose();throw error;}
 return {kind,root,anchors,colliders,update,dispose,setDistance,setOpen,
   setPlaying(v){if(!disposed)deck?.setPlaying(v);},
   get playing(){return deck?.playing??false;},get open(){return door.open;},
   get doorRatio(){return door.ratio;},get level(){return active?.lod??-1;},
   get passage(){return door.passage;}
 };
}

