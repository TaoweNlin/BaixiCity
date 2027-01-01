import * as T from 'three';
import {coatings} from '../podium/coatings.js';
import {canvas,packed,shell,pi} from './kit.js';
import {Ink,serviceFinish,lightFinish} from './surface.js';
import {utility,rack} from './utility.js';
import {exit,door} from './exit.js';
import {mural} from './mural.js';

const W=8,H=5.2,D=.55;
const fronts={utility,exit,mural};
const titles={utility:'设备间 · 冷风机房',exit:'后勤区 · 消防通道',mural:'白汐涂绘 · 听潮'};
export const serviceWallKinds=Object.freeze(Object.keys(fronts));
export const serviceWallSpecs=Object.freeze(Object.fromEntries(serviceWallKinds.map(kind=>[
 kind,Object.freeze({kind,title:titles[kind],w:W,h:H,d:D,levels:3,minW:6.4,maxW:10,minH:4.12,maxH:6.38})
])));
const models=new Map(),images=new Map();
const patina=[0xffffff,0xf9efdf,0xe7f7ff,0xffead5,0xe2efe7,0xdfe3f3].map(col=>new T.Color(col));
function model(kind,lod){
 const key=kind+'.'+lod;
 if(!models.has(key)){
   const A=canvas(kind,lod);
   shell(A,kind);fronts[kind](A);
   const data={stretch:packed(A)};
   if(kind!=='mural'){
     const B=canvas(kind+'.metric',lod);
     if(kind==='utility')rack(B);else door(B);
     data.fixed=packed(B);
   }
   models.set(key,data);
 }
 return models.get(key);
}
function place(b,part,x,y,sx,sy,tint){
 if(part.body)b.put(part.body,x,y,0,sx,sy,1,tint,coatings());
 if(part.skin)b.put(part.skin,x,y,0,sx,sy,1,0xffffff,serviceFinish());
 if(part.lamps)b.put(part.lamps,x,y,0,sx,sy,1,0xffffff,lightFinish());
}
function painting(w,h){
 // Equivalent to cover fit. Quantising just the UV crop allows multiple wall
 // sizes and LODs to share the very same four vertices and one atlas.
 const ratio=Math.round(w/h*16)/16;
 if(!images.has(ratio)){
   const a=new Ink('mural',0);
   a.face('mural',0,2.6,.045,7.992,5.196,0,0xffffff,0,ratio);
   images.set(ratio,a.bake());
 }
 return images.get(ratio);
}
const albedo={utility:0x789396,exit:0xba7858,mural:0x538d92};
function attachments(b,kind,w,h,x,y,k,collision,lights){
 // Emit from site dimensions, never from a particular visual LOD. The
 // backing wall remains the host's responsibility. The small reverse gap
 // is intentional and avoids z fighting along 1-2 km coordinate offsets.
 const sx=w/W,sy=h/H;
 function box(id,mid,width,bottom,top,depth,overhead=false){
   if(!collision)return;
   b.solid(mid,(depth+.013)*.5,width,depth-.013,top-bottom,bottom,'servicewall.'+kind+'.'+id);
   const q=b.boxes.at(-1);q.albedo=albedo[kind];q.mask=overhead?6:7;
 }
 function lamp(u,v,z,power,reach,color,tilt){
   if(lights)b.anchor('light',u,v,z,pi,{color,power,reach,fixture:'street',tilt});
 }
 box('skirt',0,w-.003,0,h,kind==='mural'?.165:.188);
 if(kind==='utility'){
   box('vent',-2.421*sx,1.903*sx,1.139*sy,3.32*sy,.351);
   box('meter',-.64*sx,.964*sx,.702*sy,2.217*sy,.38);
   box('return',3.402*sx,.276*sx,.002,h-.027,.332);
   box('feeds',0,2.566*sx,.01*sy,4.601*sy,.257);
   box('elbow',2.417*sx,2.041*sx,2.451*sy,3.241*sy,.252,true);
   box('coolers',x,3.274*k,y-.819*k,y+.763*k,.544,true);
   box('lamp',-2.427*sx,.902*sx,3.718*sy,3.959*sy,.384,true);
   lamp(-2.427*sx,3.714*sy,.352,2.078,3.973,0xffe9ba,.085);
   lamp(x,y-.716*k,.414,1.614,3.512,0x99dfff,.148);
 }else if(kind==='exit'){
   box('doors',x,2.416*k,0,3.037*k,.337);
   box('awning',x,3.14*k,3.034*k,3.342*k,.55,true);
   box('riser',1.439*sx,.596*sx,0,4.514*sy,.384);
   box('call',-3.073*sx,.27*sx,.877*sy,1.266*sy,.223);
   box('valve',1.431*sx,.394*sx,.847*sy,1.274*sy,.525);
   box('vent',2.611*sx,1.846*sx,.301*sy,3.896*sy,.313);
   box('drip',2.599*sx,2.022*sx,3.896*sy,4.145*sy,.487,true);
   lamp(x,3.054*k,.361,2.126,3.967,0xffdf9f,.09);
   box('line',-1.032*sx,5.052*sx,4.27*sy,5.147*sy,.269,true);
   box('lamp',-3.137*sx,.708*sx,3.841*sy,4.096*sy,.338,true);
   lamp(-3.137*sx,3.848*sy,.321,1.517,2.786,0xf2f9ff,.173);
 }else{
   box('vent',2.479*sx,1.629*sx,0,1.478*sy,.354);
   box('return',3.404*sx,.634*sx,0,h-.074,.338);
   for(const s of [-1,1]){
     box('lamp',2.119*s*sx,.987*sx,4.624*sy,4.988*sy,.539,true);
     lamp(2.119*s*sx,4.593*sy,.469,2.821,4.868,0xffe3af,.192);
   }
 }
}
export function buildServiceWall(b,{kind='utility',seed=1,lod=0,w=W,h=H,collision=true,lights=true}={}){
 if(!Object.hasOwn(serviceWallSpecs,kind))throw Error('Unknown service wall '+kind);
 if(![0,1,2].includes(lod))throw Error('Expected a service wall LOD of 0, 1 or 2');
 if(!(Number.isFinite(w)&&Number.isFinite(h)&&w>0&&h>0))throw Error('Invalid service wall dimensions');
 const sx=w/W,sy=h/H,fan=kind==='utility';
 const k=fan?Math.min(1.098,sx,sy):Math.min(1.035,.94+.06*sx);
 const x=fan?.984*sx:-.68*sx,y=fan?3.497*sy:0;
 const data=model(kind,lod),tint=patina[Math.abs(seed|0)%patina.length];
 place(b,data.stretch,0,0,sx,sy,tint);
 if(data.fixed)place(b,data.fixed,x,y,k,k,tint);
 if(kind==='mural')b.put(painting(w,h),0,0,0,sx,sy,1,0xffffff,serviceFinish());
 attachments(b,kind,w,h,x,y,k,collision,lights);
 return b;
}

