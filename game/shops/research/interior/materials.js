import * as T from 'three';
import {NativeSurface} from '../../../library/native-surface.js';
import {seeded} from '../../../library/kit.js';
import {makeAtlas} from './graphics.js';

// High-frequency pore, anisotropic brush, hardwood and cloud channels.
// Edges wrap exactly. The WGSL surface takes derivatives of this same data.
function texture(data,w,h,name,repeat=false){
 const t=new T.DataTexture(data,w,h,T.RGBAFormat,T.UnsignedByteType);
 if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;
 t.generateMipmaps=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
 t.anisotropy=4;t.needsUpdate=true;t.name=name;return t;
}
const tau=Math.PI*2,saturate=v=>Math.max(0,Math.min(1,v));
const byte=v=>Math.round(saturate(v)*255);
function grain(){
 const n=512,r=seeded(7928),data=new Uint8Array(4*n*n);
 const rows=Array.from({length:n},r);
 const low=Array.from({length:256},r);
 function sample(u,v){
   const x=u*16,y=v*16,s=Math.floor(x),t=Math.floor(y);
   const fx=x-s,fy=y-t,a=fx*fx*(3-2*fx),b=fy*fy*(3-2*fy);
   const at=(j,k)=>low[(j&15)+(k&15)*16];
   return ((1-a)*at(s,t)+a*at(s+1,t))*(1-b)+((1-a)*at(s,t+1)+a*at(s+1,t+1))*b;
 }
 for(let j=0;j<n;j++)for(let k=0;k<n;k++){
   const u=k/n,v=j/n,o=4*(n*j+k),fine=r(),coarse=sample(u,v);
   const fibre=v*33*tau+.8*Math.sin(3*tau*u)+1.1*(coarse-.5)+.5*Math.cos(11*tau*u);
   const rings=Math.sin(fibre)+.5*Math.sin(2.63*Math.sin(fibre)+v*103*tau);
   data[o]=byte(fine);data[o+1]=byte(.79*rows[j]+.21*fine);
   data[o+2]=byte(.211+.31*coarse+.15*rings+.17*rows[j]+.096*fine);
   data[o+3]=byte(.49*coarse+.28*sample(u*4,v*4)+.23*r());
 }
 return texture(data,n,n,'室内 / 毛孔、拉丝、木纹与石纹',true);
}
function floorMap(profile){
 // A plan-space soft-contact layer integrates footprints of fixed furniture.
 // Only contact attenuation and indirect wash are stored. Real local lights
 // still participate in the normal deferred BRDF and in reflections.
 const w=256,h=192,data=new Uint8Array(4*w*h);
 const boxes=profile.contacts.map(([x,z,a,b,weight=.7,yaw=0])=>[x,z,.5*a,.5*b,weight,Math.sin(yaw),Math.cos(yaw)]);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=(i+.5)/w*12-6,z=-(j+.5)/h*9;
   const edge=Math.min(6-Math.abs(x),9+z);
   let occlusion=.93-.423*Math.exp(-edge*6.329);
   for(const [cx,cz,rx,rz,dark,s,c] of boxes){
     const a=x-cx,b=z-cz;
     const u=Math.max(0,Math.abs(a*c-b*s)-rx),v=Math.max(0,Math.abs(b*c+a*s)-rz);
     if(u>.959||v>.959)continue;
     const distance=u*u+v*v;
     occlusion=Math.min(occlusion,1.-dark*(.55*Math.exp(-distance*114)+.45*Math.exp(-distance*12.8)));
   }
   let indirect=.139,accent=.0;
   for(const [cx,cz,reach,amount,style] of profile.pools){
     const d=((x-cx)**2+(z-cz)**2)/(reach*reach);
     const weight=amount*Math.exp(-d*1.762);
     if(style===1)accent+=weight;else indirect+=weight;
   }
   const o=4*(i+j*w);
   data[o]=byte(occlusion);
   data[o+1]=byte(indirect);
   data[o+2]=byte(accent);
   data[o+3]=byte(.876-.227*Math.exp(-edge*.78)+.124*indirect);
 }
 return texture(data,w,h,'室内 / 平面接触与灯带漫反射');
}
function solid(maps,params){
 const m=new T.MeshStandardMaterial({vertexColors:true,metalness:.051,roughness:.513});
 m.name='interior.enamel';
 m.userData.bxInterior={maps,params,sheet:false};
 return m;
}
function coating(maps,params){
 const m=new NativeSurface({transparent:true,depthWrite:false,vertexColors:true,side:T.DoubleSide});
 m.name='interior.sheet';m.userData.bxInterior={maps,params,sheet:true};return m;
}

// WGSL reads time and the day/night blend from frame.clock. Every LOD
// and every instance of the same shop can share its floor map and materials.
let shared;
export function acquire(profile){
 if(!shared)shared={atlas:makeAtlas(),grain:grain(),mats:new Map(),refs:0};
 const key=profile.id;
 let pair=shared.mats.get(key);
 if(!pair){
   const maps=[shared.atlas,shared.grain,floorMap(profile)];
   const params=[...profile.bounce,...profile.tint,0];
   pair={body:solid(maps,params),glass:coating(maps,params),maps,refs:0};
   shared.mats.set(key,pair);
 }
 shared.refs++;pair.refs++;
 let released=false;
 return {body:pair.body,glass:pair.glass,release(){
   if(released)return;released=true;
   if(--pair.refs===0){
     pair.body.dispose();pair.glass.dispose();pair.maps[2].dispose();shared.mats.delete(key);
   }
   if(--shared.refs===0){shared.atlas.dispose();shared.grain.dispose();shared=null;}
 }};
}

