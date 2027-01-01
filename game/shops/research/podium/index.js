import * as T from 'three';
import {shopGlass} from '../../blocks/skin.js';
import {coatings} from './coatings.js';
import {lettering,tenants} from './labels.js';
import {W,H} from './geometry.js';
import {drawFront} from './front.js';

export const podiumKinds=Object.freeze(Object.keys(tenants));
export const podiumSpecs=Object.freeze(Object.fromEntries(podiumKinds.map(kind=>[
 kind,Object.freeze({kind,title:tenants[kind].cn,w:W,d:1.1,h:H,projection:2.7,levels:3})
])));
const models=new Map();
const shades=[0xffffff,0xf9efe9,0xe3f1ff,0xf5ecda,0xe5f4ef,0xe9e9fd].map(c=>new T.Color(c));
export function buildPodium(b,{kind='atelier',w=W,h=H,lod=0,seed=1,collision=true,lights=true}={}){
 if(!Object.hasOwn(podiumSpecs,kind))throw Error('Unknown podium '+kind);
 if(![0,1,2].includes(lod))throw Error('Expected a podium LOD of 0, 1 or 2');
 if(!(Number.isFinite(w)&&w>0&&Number.isFinite(h)&&h>0))throw Error('Invalid podium dimensions');
 const sx=w/W,sy=h/H,id=kind+'.'+lod;
 if(!models.has(id))models.set(id,drawFront(kind,lod));
 const q=models.get(id),shade=shades[Math.abs(seed|0)%shades.length];
 // Exactly two immutable packed sets per type and level. Scale X and Y
 // at the instance, keeping recesses, sign brackets and awnings metric.
 b.put(q.body,0,0,0,sx,sy,1,shade,coatings());
 b.put(q.prints,0,0,0,sx,sy,1,0xffffff,lettering());
 const uniform=Math.min(sx,sy);
 for(const part of q.fixed){
   const x=part.x*sx,y=part.y*sy;
   if(part.body)b.put(part.body,x,y,0,uniform,uniform,1,shade,coatings());
   if(part.prints)b.put(part.prints,x,y,0,uniform,uniform,1,0xffffff,lettering());
 }
 for(const {x,y,z,w:width,h:height,yaw} of q.panes){
   const u=Math.cos(yaw)*sx,v=Math.sin(yaw);
   b.plane(x*sx,y*sy,z,width*Math.hypot(u,v),height*sy,0xffffff,shopGlass(),Math.atan2(v,u));
 }
 if(collision){
   b.solid(0,.554,w-.023,1.062,h,0,'podium.'+kind);
   const wall=b.boxes.at(-1);wall.albedo=kind==='grocer'?0x458675:kind==='atelier'?0x875c4c:0x405d88;
   wall.mask=7;
   for(const o of q.overhead){
     b.solid(o.x*sx,o.z,o.w*sx,o.d,o.h*sy,o.y*sy,'podium.canopy');
     const ledge=b.boxes.at(-1);ledge.albedo=wall.albedo;ledge.mask=6;
   }
 }
 if(lights)for(const a of q.lamps){
   const {x,y,z,yaw,...data}=a;b.anchor('light',x*sx,y*sy,z,yaw,data);
 }
 return b;
}
