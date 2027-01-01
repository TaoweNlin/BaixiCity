import * as T from 'three';
import {Forge} from './forge.js';
import {acquire} from './materials.js';
import {planFor} from './plans.js';
import {createDoorMotor,createTurntableMotor,seconds} from './motion.js';
import {slidingLeaf} from './space.js';
import {cafeChair,cafeTable,barStool,sofa,register,toGo,plant,pendant} from './fixtures.js';
import {espressoMachine,kettle,grinder} from './coffee.js';
import {bins,speaker,turntable,headphones} from './vinyl.js';
import {oven,pastryCase} from './bakery.js';
import {tray} from './pastries.js';

// Dimensions describe the mounting clearance, not the AO or lens-glow cards.
const defs={
 door:['双开滑门','coffee',4.73,.136,2.74],
 espresso:['三头意式机','coffee',1.611,.832,.83,(b,t)=>espressoMachine(b,0,0,0,t)],
 grinder:['磨豆机','coffee',.348,.49,.774,(b,t)=>grinder(b,0,0,0,t)],
 kettle:['手冲壶','coffee',.493,.277,.322,(b,t)=>kettle(b,0,0,0,t)],
 register:['收银机','coffee',1.221,.67,.572,(b,t)=>register(b,0,0,0,t)],
 cup:['外带杯','coffee',.112,.112,.181,(b,t)=>toGo(b,0,0,0,t)],
 table:['圆桌','coffee',.884,.884,.763,b=>cafeTable(b,0,0,.442,.763),true],
 chair:['软包椅','coffee',.553,.59,.893,(b,t)=>cafeChair(b,0,0,0,t.base),true],
 stool:['高脚凳','coffee',.491,.491,.801,(b,t)=>barStool(b,0,0,t.base),true],
 sofa:['卡座','vinyl',2.142,.87,.939,(b,t)=>sofa(b,0,0,2.142,t.trim),true],
 turntable:['黑胶唱机','vinyl',.631,.488,.286,(b,t,motion)=>turntable(b,0,0,0,t,motion)],
 headphones:['头戴耳机','vinyl',.428,.442,.473,(b,t)=>headphones(b,0,.207,0,t.trim)],
 speaker:['书架音箱','vinyl',.422,.516,.742,b=>speaker(b,0,0,0)],
 albums:['唱片陈列架','vinyl',2.337,.847,1.245,b=>bins(b,0,0,2.337,.846,5,31),true],
 pastryCase:['曲面甜品柜','bakery',3.903,1.263,1.821,b=>pastryCase(b,0,0),true],
 oven:['双层烤炉','bakery',2.287,.984,3.611,(b,t)=>oven(b,0,0,0,t),true],
 tray:['可颂托盘','bakery',1.033,.672,.178,b=>tray(b,0,0,0,1.033,.586,1,42)],
 plant:['盆栽','coffee',.974,.973,1.295,(b,t)=>plant(b,0,0,0,1,t.trim,9)],
 lamp:['吊灯','coffee',.518,.518,1.013,(b,t)=>pendant(b,0,0,0,.259,t.base,t.beam,1.)]
};
export const interiorPropSpecs=Object.freeze(Object.fromEntries(Object.entries(defs).map(
 ([kind,[title,style,w,d,h]])=>[kind,Object.freeze({title,style,w,d,h})])));
const library=new Map();
export function createInteriorProp({kind='espresso',style,lod=0,open=false,playing=false}={}){
 if(!Object.hasOwn(defs,kind))throw Error('Unknown interior prop '+kind);
 const [title,defaultStyle,w,d,h,draw,solid]=defs[kind];
 const level=Math.min(1,Math.max(0,lod|0));
 const plan=planFor(style??defaultStyle),theme=plan.theme;
 const key=kind+'/'+theme.id+'/'+level,materials=acquire(theme);
 let disposed=false;
 function bake(){
   const model=new T.Group();model.name=title;
   function moving(role,at,render){
     const relative=new T.Group();relative.applyMatrix4(at.pose);
     const part=new Forge(level);render(part);
     const node=part.bake(materials,title+'/'+role);node.userData.motion=role;
     relative.add(node);model.add(relative);
   }
   const b=new Forge(level);
   if(kind==='door')for(const k of [-1,1])moving(k<0?'leftLeaf':'rightLeaf',b,p=>slidingLeaf(p,k,theme));
   else{
     draw(b,theme,moving);
     model.add(b.bake(materials,title));
   }
   return {model,refs:0};
 }
 if(!library.has(key)){
   try{library.set(key,bake());}catch(error){materials.release();throw error;}
 }
 const item=library.get(key);item.refs++;
 const root=item.model.clone(),parts={},meshes=[];
 root.traverse(m=>{if(m.userData.motion)parts[m.userData.motion]=m;if(m.isMesh)meshes.push(m);});
 for(const m of meshes)m.material=materials[m.userData.interiorChannel];
 const colliders=kind==='door'?plan.colliders.filter(c=>c.id.startsWith('door-')):
   solid?[{id:'interior.'+kind,x:0,y:0,z:0,w,d,h,yaw:0}]:[];
 const anchors={};
 if(kind==='chair'||kind==='sofa'||kind==='stool')anchors.seat={name:'seat',x:0,y:0,z:0,yaw:0,
    action:'sit',seatHeight:kind==='chair'?.458:kind==='sofa'?.459:.801};
 if(kind==='lamp')anchors.light={name:'light',x:0,y:-.097,z:0,yaw:0,reach:3.423,power:2.311,color:theme.beam};
 const door=kind==='door'?createDoorMotor(root,colliders,{open}):null;
 const deck=kind==='turntable'?createTurntableMotor(playing):null;
 door?.bind(parts);deck?.bind(parts);
 function update(dt=0,options={}){
   if(disposed)return;
   const delta=seconds(dt);
   door?.update(delta,options);deck?.update(delta,options);
 }
 function dispose(){
   if(disposed)return;
   disposed=true;root.removeFromParent();door?.bind(null);deck?.bind(null);
   for(const m of meshes)m.dispatchEvent({type:'dispose'});
   if(--item.refs===0){for(const m of meshes)m.geometry.dispose();library.delete(key);}
   materials.release();
 }
 return {kind,root,colliders,anchors,update,dispose,setOpen:v=>door?.setOpen(v),setPlaying:v=>deck?.setPlaying(v),
   get playing(){return deck?.playing??false;},get open(){return door?.open??false;},
   get doorRatio(){return door?.ratio??0;},get passage(){return door?.passage??0;}};
}
export const createSlidingDoor=options=>createInteriorProp({...options,kind:'door'});

