import * as T from 'three';
import {takeTile} from '../../../pipeline/city-tiles.js';
// A single sRGB / tangent normal / packed roughness-metallic set covers
// the opaque architecture, fittings and products on every street face.
export const tiles=Object.freeze({
 stone:0,paint:1,brass:2,wood:3,metal:4,ribs:5,ceramic:6,grate:7,
 textile:8,glass:9,slate:10,leaf:11,polish:12,quartz:13,rubber:14,matte:15
});
const finishes=[
 [.81,.027],[.32,.21],[.277,.86],[.558,.05],
 [.364,.651],[.398,.402],[.231,.093],[.664,.438],
 [.813,.036],[.11,.17],[.636,.041],[.453,.037],
 [.144,.626],[.379,.018],[.88,.023],[.594,.129]
];
const fract=v=>v-Math.floor(v);
const edge=v=>Math.abs(fract(v+.5)-.5);
const hash=(x,y,s)=>{
 let f=(Math.imul(x,37580139)^Math.imul(y,13564021)^Math.imul(s,7150547))|0;
 f=Math.imul(f^(f>>>15),2246822507);f=Math.imul(f^(f>>>13),3266489909);
 return ((f^(f>>>16))>>>0)/4294967296;
};
const smooth=x=>x*x*(3-2*x);
function field(x,y,s){
 const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j);
 return (hash(i,j,s)*(1-u)+hash(i+1,j,s)*u)*(1-v)+(hash(i,j+1,s)*(1-u)+hash(i+1,j+1,s)*u)*v;
}
const clamp=x=>Math.max(0,Math.min(255,Math.round(255*x)));
let finish;
export function coatingPixels(){
 const size=1024,res=256,n=size*size,A=new Uint8Array(n*4),N=new Uint8Array(n*4),P=new Uint8Array(n*4);
 const heights=new Float32Array(res*res);
 // A rotated stochastic basis is sufficient for all sixteen coatings.
 // Precompute it once so that entering a tower district does not generate
 // sixteen separate sets of filtered noise in the same frame.
 const macroField=new Float32Array(res*res),detailField=new Float32Array(res*res),bevels=new Float32Array(res*res);
 for(let y=0;y<res;y++)for(let x=0;x<res;x++){
   const i=y*res+x,u=(x-4)/247,v=(y-4)/247;
   macroField[i]=field(u*4.2,v*4.2,878)-.5;
   detailField[i]=field(u*36,v*36,118)-.5;
   bevels[i]=Math.min(1,Math.max(0,Math.min(u,v,1-u,1-v)*96));
 }
 for(let id=0;id<16;id++){
   const [rough,metal]=finishes[id],col=(id%4)*res,row=(3-(id>>2))*res;
   for(let y=0;y<res;y++)for(let x=0;x<res;x++){
     const k=4*(col+x+(row+y)*size),u=(x-4)/247,v=(y-4)/247;
     const a=(id&1)?255-x:x,b=(id&2)?255-y:y;
     const grain=hash(x,y,id+17)-.5,macro=macroField[(id&4)?a*res+b:b*res+a],
       detail=detailField[(id&8)?b*res+a:a*res+b];
     let albedo=.956+grain*.027+macro*.029,height=.48+.015*grain,shine=rough+grain*.028,ao=1;
     const bevel=bevels[y*res+x];
     if(id===0||id===10||id===13){
       const marble=id===13,pore=grain<-.476,split=marble?0:Math.max(0,1-Math.abs(Math.sin((u*2.8+v*.91+.123*macro)*Math.PI))*17);
       albedo=.897+.161*macro+.137*detail+grain*.12-(pore?.094:0);
       height=.481+.129*detail+.063*macro+(pore?-.116:.061*grain);
       if(id===10){
         const gap=Math.min(edge(4*v),edge(2*u+.5*Math.floor(4*v)));
         albedo*=gap<.027?.69:1.;height-=gap<.024?.158:0;
       }
       if(marble){
         const vein=Math.pow(Math.abs(Math.sin((u+v+.231*macro+.026*detail)*16)),29);
         albedo-=.199*vein;height=.491-.022*vein+grain*.013;
       }
       albedo-=.062*split;shine+=.091*detail;
     }else if(id===1||id===2||id===4||id===12){
       const streak=hash(y,42,id)-.5,brushed=id===2||id===4;
       albedo+=brushed?.101*streak+.043*detail:.018*detail;
       shine+=.081*macro+(brushed?.14*streak:.043*detail);
       height+=brushed?.022*streak:.003;
     }else if(id===3){
       const fibre=Math.sin((u+.023*macro+.0031*detail)*228);
       const knot=Math.cos((u+.17*v)*29+macro*7);
       albedo=.869+.117*fibre+.031*knot+.091*grain+.123*macro;
       if(edge(u*7)<.023)albedo*=.681;
       height=.5+.037*fibre+.022*grain-(edge(u*7)<.025?.209:0);
     }else if(id===5){
       const e=edge(u*18),lit=e<.13;
       albedo*=lit?.689:1;shine+=lit?.12:0;height=lit?.191:.527;
     }else if(id===6){
       const d=Math.min(edge(8*u),edge(5*v));
       const gap=d<.026;
       height=.458+.07*detail-.099*(1-Math.min(1,d*7))-(gap?.207:0);
       albedo*=gap?.623:.951+.131*hash(Math.floor(u*8),Math.floor(v*5),71);
       shine+=gap?.346:.026*detail;
     }else if(id===7){
       const d=Math.hypot(edge(22*u),edge(18*v));
       if(d<.251){height=.176;albedo=.316;ao=.643;}
     }else if(id===8||id===14){
       const cross=(x+y)%2===0;
       height=.513+.058*grain+(cross?-.037:.034);albedo+=.091*grain+(cross?-.043:.036);
     }else if(id===11){
       height+=.126*macro+.111*detail;albedo+=.194*macro+.121*grain;
     }
     if(id!==9){height-=.135*(1-bevel);albedo*=.894+.106*bevel;}
     A[k]=A[k+1]=A[k+2]=clamp(albedo);A[k+3]=255;
     P[k]=clamp(ao);P[k+1]=clamp(shine);P[k+2]=clamp(metal);P[k+3]=255;
     heights[y*res+x]=height;
   }
   for(let y=0;y<res;y++)for(let x=0;x<res;x++){
     const k=4*(col+x+(row+y)*size),i=y*res+x;
     const dx=(heights[i-(x?1:0)]-heights[i+(x<255?1:0)])*1.749;
     const dy=(heights[i-(y?res:0)]-heights[i+(y<255?res:0)])*1.749;
     const d=.5/Math.sqrt(dx*dx+dy*dy+1);
     N[k]=clamp(.5+dx*d);N[k+1]=clamp(.5+dy*d);N[k+2]=clamp(.5+d);N[k+3]=255;
   }
 }
 return [A,P,N];
}
export function coatings(){
 if(finish)return finish;
 const size=1024,[A,P,N]=takeTile('coatings')??coatingPixels();
 const texture=(data,name,srgb=false)=>{
   const q=new T.DataTexture(data,size,size,T.RGBAFormat);
   q.name='塔下商街 / '+name;q.generateMipmaps=true;q.minFilter=T.LinearMipmapLinearFilter;
   q.magFilter=T.LinearFilter;q.anisotropy=4;if(srgb)q.colorSpace=T.SRGBColorSpace;
   q.needsUpdate=true;return q;
 };
 const orm=texture(P,'遮蔽 · 粗糙度 · 金属度');
 finish=new T.MeshStandardMaterial({vertexColors:true,map:texture(A,'立面',true),normalMap:texture(N,'法线'),
   normalScale:new T.Vector2(.731,.731),roughnessMap:orm,metalnessMap:orm,roughness:1,metalness:1});
 finish.name='塔下商街 / 构件';
 // Native basic() reads packed ORM through the existing finish flag. The
 // custom key falls through pavement selection and uses authored atlas UVs.
 finish.userData.finish='podium.facade';finish.userData.repeat=0;
 return finish;
}
