import * as T from 'three';
import {bakeFinish} from '../../pipeline/finish.js';

// Instanced local wall shader. The shell dimensions, style, floor count and
// colourway survive the LOD boundary, so the window grid stays in place.
export const blockKinds=Object.freeze(['cafe','brick','residence','office','arcade','metro','library']);
import {identities} from '../../library/marque.js';
export const names=identities.slice(0,7).map(t=>t.name);
export const tones=[
 [0xe4d2b7,0x1a6358,0x92613c,0xffc96c],
 [0xac5135,0x233341,0xb69a78,0xff8954],
 [0xd6c5b1,0x526574,0xb98253,0xffb967],
 [0x516171,0x1e3543,0xc2a378,0x83e4f3],
 [0x698394,0x22304c,0xcf4d3a,0xffbe3d],
 [0xc7d3d6,0x193c4d,0x1a9776,0x69fdd0],
 [0xe8deca,0x445059,0xb07541,0xffca74]
];
const accents=[
 [0x1a6358,0x116483,0x9a4832],[0x25414a,0x3b403e,0x665141],
 [0x526574,0x7a5e4a,0x326567],[0x1e3543,0x2f3e4b,0x344764],
 [0x22304c,0x462845,0x244441],[0x166357,0x2168a2,0x79448d],
 [0x434757,0x593b2b,0x48605d]
];
export const steel=0x8996a1,dark=0x152734,pale=0xe7dcc0,silver=0xc6d1d4,bronze=0xb98857,light=0xffd996;
export function swatch(id,seed){
 const [wall,base,trim,lamp]=tones[id],pick=Math.abs((seed|0)-1)%3;
 return {wall,base:accents[id][pick],trim,lamp,pick}
}

let facade;
const opts=[
 [3.13,.766,.642],[3.57,.696,.696],[3.03,.639,.562],[2.12,.933,.822],
 [2.71,.837,.667],[2.68,.894,.703],[3.3,.675,.777]
];
export function grid(id,width){
 const [span,ww,hh]=opts[id];return {n:Math.max(1,Math.floor(width/span+.51)),ww,hh}
}
// 0 upper floors, 1 street level, 2 solid service bay or plinth.
export function faceMeta(id,storeys,seed,zone=0){
 return new T.Color(id+1,storeys,(Math.abs(seed|0)%229)+1+zone*256)
}
function grit(){
 const n=512,p=new Uint8Array(n*n*4);
 let state=1781;
 const next=()=>((state=Math.imul(1664525,state)+1013904223|0)>>>0)/4294967296;
 const streak=Array.from({length:n},next);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4,a=next(),b=next();
  const pore=next()<.013;
  p[i]=255*a;
  p[i+1]=255*(.36*a+.24*b+.4*streak[x]);
  p[i+2]=255*(.37+.11*Math.sin(.098*x+.12*Math.sin(y*.26))+.15*Math.sin(y*.049+x*.074)+.37*b);
  p[i+3]=pore?240:Math.floor(91*a)
 }
 const map=new T.DataTexture(p,n,n);map.generateMipmaps=true;map.anisotropy=8;
 map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true;
 map.name='街屋 / 墙砖微孔与雨痕';return map
}
export function blockWall(){
 if(facade)return facade;
 const weather=grit(),tilePack=bakeFinish('facade');
 const m=facade=new T.MeshStandardMaterial({roughness:.687,metalness:.07});
 m.name='街屋 / 窗洞与实墙';
 m.bxShopTextures=[tilePack.normal,tilePack.orm,tilePack.color,weather];
 return m
}
export {shopGlass} from '../../../assets/street/glass.js'
