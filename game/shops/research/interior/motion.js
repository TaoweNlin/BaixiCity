import * as T from 'three';
import {seals} from './plans.js';

export const seconds=dt=>Number.isFinite(dt)?Math.min(1,Math.max(0,dt)):0;

// Pairing the leaves and their collision boxes keeps controller, streaming
// and renderer references valid. No world matrices are baked into a door.
export function createDoorMotor(root,colliders,{open=false}={}){
 const point=new T.Vector3();
 const left=colliders.find(c=>c.id==='door-left'),right=colliders.find(c=>c.id==='door-right');
 if(!left||!right)throw Error('Two sliding-door boxes are required');
 let actions=null,manual=!!open,target=manual?1:0,ratio=target,speed=0,grace=0;
 function place(){
   const x=seals.start+ratio*seals.travel;
   left.x=-x;right.x=x;
   if(actions){
     actions.leftLeaf.position.set(-x,0,seals.z);
     actions.rightLeaf.position.set(x,0,seals.z);
   }
 }
 function bind(nodes){actions=nodes;place();}
 function setOpen(v){manual=!!v;target=manual?1:0;}
 function update(dt=0,o={}){
   const delta=seconds(dt);
   if(o.open!==undefined)manual=!!o.open;
   const actor=o.playerLocal??o.player;
   let near=false,occupied=false,minimum=0;
   if(actor&&Number.isFinite(actor.x)&&Number.isFinite(actor.z)){
     point.set(actor.x,actor.y??0,actor.z);
     if(!o.playerLocal)root.worldToLocal(point);
     const x=Math.abs(point.x),z=Math.abs(point.z-seals.z);
     const level=point.y>-.84&&point.y<2.58;
     near=level&&x<1.793&&z<2.582;
     occupied=level&&x<1.653&&z<.941;
     // A restored save can place an actor inside a closing doorway before
     // the proximity sensor sees them. Guarantee capsule clearance then.
     if(occupied&&z<.502&&x<seals.gap*.5){
       const radius=Math.min(.561,Math.max(.26,o.radius??.391));
       minimum=Math.min(1,(x+radius+.037)/seals.travel);
     }
   }
   grace=Math.max(0,grace-delta);
   if(near&&(o.open===undefined||occupied))grace=.654;
   target=manual||grace>0||occupied?1:0;
   // Analytic critically damped response: a reversal preserves velocity.
   if(delta>0&&(target!==ratio||speed!==0)){
     const k=target?17.678:13.641;
     const y=ratio-target,c=speed+k*y,e=Math.exp(-k*delta);
     ratio=Math.max(0,Math.min(1,target+(y+c*delta)*e));
     speed=(speed-k*c*delta)*e;
     if(Math.abs(target-ratio)<.00012&&Math.abs(speed)<.0031){ratio=target;speed=0;}
   }
   if(ratio<minimum){ratio=minimum;speed=Math.max(0,speed);}
   place();
   return near;
 }
 place();
 return {bind,update,setOpen,get ratio(){return ratio;},get open(){return target===1;},
   get passage(){return Math.min(seals.gap,Math.max(0,right.x-left.x-seals.leaf));}
 };
}

export function createTurntableMotor(playing=false){
 let nodes=null,spin=0,velocity=0,arm=0,active=!!playing;
 function apply(){
   if(nodes?.record)nodes.record.rotation.y=spin;
   if(nodes?.tonearm)nodes.tonearm.rotation.y=-.432*arm;
 }
 function update(dt=0,o={}){
   if(o.playing!==undefined)active=!!o.playing;
   const delta=seconds(dt),target=active?1:0,k=active?5.92:2.97;
   const drift=velocity-target,decay=Math.exp(-k*delta);
   // Integrate angular speed, not its final value. The same elapsed time
   // produces the same orientation at 30, 60 or 120 fps. Nominal 33 1/3 rpm.
   const distance=target*delta+drift*(1.-decay)/k;
   spin=(spin-distance*Math.PI*10/9)%(2*Math.PI);
   velocity=target+drift*decay;
   arm+=(target-arm)*(1.-Math.exp(-delta*6.8));apply();
 }
 return {bind(a){nodes=a;apply();},setPlaying(v){active=!!v;},update,
   get playing(){return active;},get angle(){return spin;},get rpm(){return velocity*100/3;}
 };
}

