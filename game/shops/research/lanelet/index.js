import * as T from 'three';
import {Frame,install} from './frame.js';
import {records,fit,W,D,H,attachSite} from './site.js';
import {laundry} from './laundry.js';
import {florist} from './florist.js';
import {photo} from './photo.js';
const library={laundry,florist,photo};
export const laneletKinds=Object.freeze(Object.keys(library));
export const laneletSpecs=Object.freeze(Object.fromEntries(laneletKinds.map(kind=>[
 kind,Object.freeze({kind,title:records[kind].title,floors:records[kind].floors,w:W,d:D,h:H,
   minW:12,maxW:18,minD:9,maxD:13,minH:6.6,maxH:9.7,levels:3})
])));
const cache=new Map();
const palette=[0xffffff,0xfff5ef,0xeff9fb,0xf8ede1,0xf5f0f8,0xe7eee9].map(c=>new T.Color(c));
function asset(kind,lod){
 const id=kind+'.'+lod;if(cache.has(id))return cache.get(id);
 const spec=library[kind](),label=records[kind].title+' / '+lod;
 function group(name,draw){
   const f=new Frame(lod);draw(f);return f.bake(label+' / '+name);
 }
 const ground=group('展窗',spec.ground),upper=group('楼面',spec.upper);
 const details=spec.features.filter(p=>lod<=(p.max??2)).map(p=>({...p,ops:group(p.name,p.build)}));
 const data={ground,upper,details};cache.set(id,data);return data;
}
export function buildLanelet(b,{kind='laundry',seed=1,lod=0,w=W,d=D,h=H,collision=true,lights=true}={}){
 if(!Object.hasOwn(library,kind))throw Error('Unknown lanelet '+kind);
 if(![0,1,2].includes(lod))throw Error('Invalid lanelet LOD '+lod);
 if(![w,d,h].every(n=>Number.isFinite(n)&&n>0))throw Error('Invalid lanelet dimensions');
 const site=fit(w,d,h),q=asset(kind,lod),tint=palette[Math.abs(seed|0)%palette.length];
 install(b,q.ground,0,0,0,site.x,site.y,site.z,tint);
 install(b,q.upper,0,site.dy,0,site.x,site.v,site.z,tint);
 for(const group of q.details)for(const [u,v,z] of group.locations){
   const s=Math.min(site.x,group.high?site.v:site.y,1.154);
   install(b,group.ops,u*site.x,site.lift(v),z*site.z,s,s,site.z,tint);
 }
 attachSite(b,kind,site,collision,lights);
 return b;
}

