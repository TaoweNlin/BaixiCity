import * as T from 'three';
import {landField,landProfiles,limit,random} from './field.js';
import {LandMesh,triangulate} from './mesh.js';
import {geology} from './stone.js';
import {forest} from './forest.js';
import {strataMaps,terrainWGSL} from './surfaces.js';
import {crownAtlas,groveWGSL} from './crowns.js';
import {shore,tidalWGSL} from './tide.js';
export {landField,landProfiles};

const surfaces=new T.MeshStandardMaterial({vertexColors:true,metalness:.018,roughness:.814});
surfaces.name='海岭 / 风化层与潮池';surfaces.userData.bxLand='strata';
const crowns=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,alphaTest:.243,roughness:.843});
crowns.name='海岭 / 山林群落';crowns.userData.bxLand='canopy';
const foam=new T.MeshStandardMaterial({side:T.DoubleSide,transparent:true,depthWrite:false});
foam.name='海岭 / 岸际碎浪';foam.userData.bxLand='surf';
const descriptors=new WeakMap();
let users=0;
export function selectLand(o,m){
 const role=m?.userData?.bxLand;
 if(role!=='strata'&&role!=='canopy'&&role!=='surf')return null;
 let entry=descriptors.get(m);
 if(!entry){
   const trees=role==='canopy';
   entry={id:'land.'+role,wgsl:trees?groveWGSL:terrainWGSL,
     textures:trees?[crownAtlas()]:strataMaps(),params:[0,0,0,trees?62:61],transparent:false};
   if(role==='surf')entry={id:'land.surf',wgsl:tidalWGSL,textures:[strataMaps()[0]],params:[0],transparent:true,mode:3};
   descriptors.set(m,entry);
 }
 return entry;
}
function boxes(terrain){
 const {field,query,bounds}=terrain;
 const step=Math.max(7.,Math.max(field.w,field.d)/10);
 const {left,right,front,end}=bounds;
 const nx=Math.ceil((right-left)/step),nz=Math.ceil((end-front)/step);
 const w=(right-left)/nx,d=(end-front)/nz;
 const a=[],n=new T.Vector3();
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
   const x=left+w*(.5+i),z=front+d*(.5+j);
   let h=query(x,z,n);
   for(const p of [-.41,.41])for(const q of [-.41,.41])h=Math.min(h,query(x+w*p,z+d*q));
   if(h<.651)continue;
   a.push({id:'land.slope',x,z,w,d,y:-.171,h:h+.071,yaw:0,albedo:n.y>.68?0x466633:0x79716a});
 }
 return a;
}

/**
 * Local island centred on XZ, y=0 is high water. Optional tile=[i,j,nx,nz]
 * cuts a common continuous field; siblings share the same model transform.
 * Tile boundaries retain full resolution at every LOD.
 */
export function createIsland(options={}){
 const lod=limit(Math.floor(options.lod??0),0,2);
 const field=options.field??landField(options);
 const support=triangulate(field,{...options,lod});
 const canopy=new LandMesh();
 const ribbon=lod<2&&options.foam!==false?shore(support):null;
 const rocks=options.rocks===false?{}:geology(support,support.source);
 const trees=options.trees===false?{}:forest(support,canopy,support.source,options);
 const root=new T.Group();
 root.name='白汐海岭 / '+field.profile+' '+field.seed+' / L'+lod;
 root.userData.isIsland=true;
 const bodies=[];
 function attach(batch,mat){
   if(!batch.triangles)return;
   const obj=new T.Mesh(batch.geometry(mat.name),mat);
   obj.name=mat.name;obj.castShadow=mat!==foam&&(options.shadows??(lod<2));obj.receiveShadow=true;
   if(mat===crowns&&!mat.map)mat.map=crownAtlas();
   obj.userData.gi=false;
   root.add(obj);bodies.push(obj);
   return obj;
 }
 const shape=attach(support.source,surfaces);
 const forestMesh=attach(canopy,crowns);
 if(ribbon)attach(ribbon,foam);
 if(shape)support.commit(shape.geometry);
 const triangles=bodies.reduce((v,m)=>v+m.geometry.index.count/3,0);
 const stats={lod,seed:field.seed,profile:field.profile,w:field.w,d:field.d,h:field.h,peak:support.peak,
   batches:bodies.length,triangles,terrainTriangles:support.triangles,
   canopyTriangles:forestMesh?forestMesh.geometry.index.count/3:0,...rocks,...trees};
 const proxies=boxes(support);
 function heightAt(x,z){return support.query(x,z);}
 function normalAt(x,z,out=new T.Vector3()){support.query(x,z,out);return out;}
 function sample(x,z){
   const normal=new T.Vector3();
   const height=support.query(x,z,normal),cover=field.canopy(x,z,height,normal.y);
   const position=new T.Vector3(x,height,z);
   return {position,height,normal,slope:Math.acos(limit(normal.y,-1,1)),cover,
     zone:height<0?'submerged':height<.59?'tidal':normal.y<.56?'cliff':cover>.41?'forest':'grass'};
 }
 let disposed=false;
 users++;
 function dispose(){
   if(disposed)return;
   disposed=true;root.removeFromParent();
   for(const o of bodies)o.geometry.dispose();
   root.clear();
   if(--users===0)for(const m of [surfaces,crowns,foam]){
     m.dispose();
     for(const texture of descriptors.get(m)?.textures||[])texture.dispose();
   }
 }
 return {root,field,lod,stats,proxies,heightAt,normalAt,sample,dispose,bounds:support.bounds};
}

export function islandChain({seed=17,scale=1}={}){
 const rand=random(seed);
 return [
   {profile:'ridge',x:-46,z:-12,w:178,d:113,h:39,lod:1,yaw:-.166},
   {profile:'crag',x:109,z:-54,w:112,d:84,h:23,lod:1,yaw:.618},
   {profile:'headland',x:-186,z:-132,w:236,d:147,h:52,lod:2,yaw:-.19},
   {profile:'terrace',x:215,z:-184,w:247,d:148,h:42,lod:2,yaw:.36}
 ].map(t=>{
    const q={...t,seed:Math.floor(rand()*1e6)};
    for(const key of ['x','z','w','d','h'])q[key]*=scale;
    return q;
 });
}
export function createArchipelago(options={}){
 const placements=options.islands??islandChain(options);
 const root=new T.Group(),islands=[],proxies=[];
 root.name='海岭 / 离岸群岛';
 for(const p of placements){
   const {x=0,z=0,yaw=0}=p,c=Math.cos(yaw),s=Math.sin(yaw);
   const island=createIsland(p);
   island.root.position.set(x,0,z);island.root.rotation.y=yaw;
   root.add(island.root);
   islands.push({island,x,z,yaw,c,s});
   for(const b of island.proxies)proxies.push({...b,x:x+c*b.x+s*b.z,z:z-s*b.x+c*b.z,yaw:yaw+b.yaw});
 }
 function heightAt(x,z){
   let value=-Infinity;
   for(const p of islands){
     const u=x-p.x,v=z-p.z;
     value=Math.max(value,p.island.heightAt(p.c*u-p.s*v,p.s*u+p.c*v));
   }
   return value;
 }
 return {root,islands:islands.map(p=>p.island),heightAt,proxies,
   dispose(){for(const p of islands)p.island.dispose();root.removeFromParent();root.clear();}};
}
