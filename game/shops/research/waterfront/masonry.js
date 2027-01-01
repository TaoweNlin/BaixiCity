import * as T from 'three';
import {PI,TAU,seeded} from '../../../library/kit.js';
import {patch} from './geometry.js';

let stackMaterial;
// Tapered stacks use continuous circumferential courses. Pattern frequency
// is authored in metres rather than lifted from a rectangular window grid.
export function kiln(){
 if(stackMaterial)return stackMaterial;
 const n=512,size=n*n,r=seeded(812331);
 const H=new Float32Array(size),base=new Uint8Array(4*size),normal=new Uint8Array(4*size),orm=new Uint8Array(4*size);
 const shades=Array.from({length:98},r);
 const byte=x=>Math.round(Math.max(0,Math.min(255,x)));
 for(let i=0;i<size;i++){
   const u=(i%n)/n,v=(i/n|0)/n;
   const y=v*14,j=Math.floor(y),x=u*7+.5*(j%2),k=Math.floor(x)%7;
   const xx=x%1,yy=y%1;
   const fine=r()-.5,wake=Math.cos(6*PI*v+2.828*Math.sin(TAU*u))*.071;
   const score=Math.min(Math.min(xx,1-xx)*2,yy,1.-yy)+fine*.017;
   const clay=shades[j*7+k],t=Math.max(0,Math.min(1,(score-.031)/.059));const s=t*t*(3-2*t);
   const light=.771+.426*clay+.111*fine+wake;
   const oxide=.687+.327*clay;
   const blend=(a,b)=>byte((a+(b-a)*s)*light);
   base[i*4]=blend(133,171);base[i*4+1]=blend(113,74*oxide);base[i*4+2]=blend(92,48*oxide);base[i*4+3]=255;
   H[i]=s*.604+fine*.123+.093*clay;
   orm[i*4]=byte(174+71*s);orm[i*4+1]=byte(218+fine*42-25*s);
   orm[i*4+2]=3;orm[i*4+3]=255;
 }
 for(let i=0;i<size;i++){
   const x=i%n,a=H[i+(x===0?n-1:-1)]-H[i+(x===n-1?1-n:1)];
   const b=H[(i+size-n)%size]-H[(i+n)%size];
   const inv=1/Math.sqrt(1+a*a+b*b);
   normal[4*i]=byte(127.5+127.5*a*inv);normal[4*i+1]=byte(127.5+127.5*b*inv);
   normal[4*i+2]=byte(127.5+127.5*inv);normal[4*i+3]=255;
 }
 function map(a,srgb=false){
   const t=new T.DataTexture(a,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;
   t.generateMipmaps=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
   t.anisotropy=8;t.name='炉光 / 烧制砖';
   if(srgb)t.colorSpace=T.SRGBColorSpace;
   t.needsUpdate=true;return t;
 }
 stackMaterial=new T.MeshStandardMaterial({map:map(base,true),normalMap:map(normal),roughnessMap:map(orm),
   roughness:.982,metalness:.041,normalScale:new T.Vector2(.831,.831)});
 stackMaterial.name='炉光 / 旧窑砖柱';return stackMaterial;
}
const cache=new Map();
export function stack(l,r0,r1,h){
 const m=[39,21,11][l],n=[16,8,2][l],key='烟囱/'+[m,n,r0,r1,h];
 if(cache.has(key))return cache.get(key);
 const surface=patch(key,n,m,(u,v)=>{
   const a=TAU*u,r=r0+(r1-r0)*v;
   return [Math.sin(a)*r,h*v,Math.cos(a)*r];
 },(u,v)=>[Math.sin(TAU*u),0,Math.cos(TAU*u)]);
 const uv=surface.attributes.uv,normals=surface.attributes.normal;
 for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   const q=i*(m+1)+j,u=j/m,v=i/n,a=u*TAU,grade=(r0-r1)/h;
   uv.setXY(q,u*Math.round((r0+r1)*PI/1.83),v*h/1.83);
   const len=Math.sqrt(1.+grade*grade);normals.setXYZ(q,Math.sin(a)/len,grade/len,Math.cos(a)/len);
 }
 cache.set(key,surface);return surface;
}

