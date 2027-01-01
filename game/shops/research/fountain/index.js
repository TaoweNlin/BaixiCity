import * as T from 'three';
import {Build,disposeBuilt} from '../../../library/kit.js';
import {profiles} from '../habitat/profile.js';
import {assemble} from '../skyline/packing.js';
import {batchDecor} from '../estuary/batch.js';
import {basin} from './basin.js';
import {monument,armature,centre,tilt,angleAt} from './sculpture.js';
import {waterLayers,fountains} from './flow.js';
import {fountainSpec,surfaceY} from './site.js';
export {fountainSpec};
export {selectFountain} from './material.js';

const pool=new WeakMap();
function group(b,label,l,draw,pack,lights=true){
 const boxes=[];
 assemble(b,label,q=>{
   draw(q);profiles(q,l);
   boxes.push(...q.boxes);q.boxes.length=0;
   if(!lights)for(let j=q.points.length-1;j>=0;j--)if(q.points[j].name==='light')q.points.splice(j,1);
   if(pack){
     for(const row of q.batches.values()){
       const m=row.mat;
       if(m.transparent||m.vertexColors||m.bxNativeSurface||!['metal','brass','paint','ribs','ceramic','glass','lit'].includes(m.name))continue;
       if(!pool.has(m)){
         pool.set(m,m.clone());
       }
       row.mat=pool.get(m);
     }
     batchDecor(q,label);
   }
 },{pack});
 for(const q of boxes){
   b.solid(q.x,q.z,q.w,q.d,q.h,q.y,q.id,q.yaw);
   const placed=b.boxes.at(-1);placed.mask=q.mask;placed.albedo=q.albedo;
 }
}
function draw(b,options,dynamic){
 const {lod=0,seed=71,pack=true,lights=true,water=true}=options;
 if(![0,1,2].includes(lod))throw Error('Expected fountain LOD 0, 1 or 2');
 if(!Number.isFinite(seed))throw Error('Invalid fountain seed');
 const label='fountain.'+lod+(dynamic?'.base':'.whole.'+(seed%379));
 group(b,label,lod,q=>{
   basin(q,lod);monument(q,lod);
   if(!dynamic){
     const p=q.at(0,centre,0);
     p.xf.multiply(new T.Matrix4().makeRotationFromQuaternion(tilt));
     p.xf.multiply(new T.Matrix4().makeRotationY(angleAt(0,seed)));
     armature(p,lod);
   }
 },pack,lights);
 if(water){
   waterLayers(b,lod);
   if(!dynamic)for(let j=0;j<2;j++)fountains(b,lod,j);
 }
 return b;
}
export function buildFountain(b,options={}){return draw(b,options,false);}

export function createFountain(options={}){
 const {lod=0,seed=71,pack=true,water=true}=options,base=new Build(),pivot=new Build();
 draw(base,options,true);
 const built=base.finish({name:'潮轮 · 海风广场'});
 group(pivot,'fountain.planet.'+lod,lod,q=>armature(q,lod),pack);
 const rotor=pivot.finish({name:'天球仪 / 轨道'}).root;
 rotor.position.y=centre;built.root.add(rotor);
 const jets=[];
 if(water)for(let j=0;j<2;j++){
   const b=new Build();fountains(b,lod,j,0);
   const jet=b.finish({name:'拱泉 / '+j,shadows:false}).root;
   jet.position.y=surfaceY;built.root.add(jet);jets.push(jet);
 }
 const rot=new T.Quaternion(),axis=new T.Vector3(0,1,0);
 let time=0,dead=false;
 const update=(dt=0,state={})=>{
   if(dead)return;
   const t=Number.isFinite(state.clock)?state.clock:time+Math.max(0,dt);
   time=t;
   const phase=(seed%379)*.183;
   rotor.quaternion.copy(tilt).multiply(rot.setFromAxisAngle(axis,angleAt(t,seed)));
   for(const [j,q] of jets.entries()){
     const k=.079*Math.sin(t*1.318+phase+j*Math.PI)+.041*Math.sin(t*.891+.831*j);
     q.scale.y=1+k;
   }
 };
 update();
 return {...built,update,
   dispose(){
     if(dead)return;dead=true;
     // Like the other Build prefabs, geometries and maps are shared.
     // The owner releases each instance stream, never a sibling's maps.
     disposeBuilt(built.root);built.root.clear();
   }};
}
