import * as T from 'three';
import {PI} from '../../library/kit.js';
import {blockWall,faceMeta,steel,silver,grid,dark} from './skin.js';
import {floorPitch,reveal,lintel} from './body.js';

let arch;
function masonry(){
 if(arch)return arch;
 const p=[],uv=[],ix=[],n=10;
 // Follow the same elliptical spring line as the red-brick aperture.
 for(let j=0;j<=n;j++){
  const a=PI*j/n,x=Math.cos(a),y=Math.sin(a);
  const k=j*3;
  p.push(x*.502,.294+y*.212,.018,x*.501,.294+y*.213,.941,x*.539,.293+y*.271,.978);
  uv.push(j/n,0,j/n,.4,j/n,1);
  if(j<n)ix.push(k,k+1,k+4,k,k+4,k+3,k+1,k+2,k+5,k+1,k+5,k+4)
 }
 const g=arch=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g
}
export function windowSchedule(b,c){
 const sides=[[],[],[],[]];
 for(const part of c.parts){
  const {x,y,width,count,front,back}=part,depth=front-back,mid=(front+back)*.5;
  const faces=[[x,front,0,width],[x,back,PI,width],[x-width*.5,mid,-PI*.5,depth],[x+width*.5,mid,PI*.5,depth]];
  for(let f=0;f<4;f++){
   if(c.id===2&&((f===2&&x>0)||(f===3&&x<0))||c.id===3&&f===3||c.id===6&&f===3)continue;
   const [wx,wz,yaw,length]=faces[f],{n,ww,hh}=grid(c.id,length);
   const p=b.at(wx,0,wz,yaw);
   for(let j=0;j<count;j++)for(let k=0;k<n;k++){
    const u=((k+.5)/n-.5)*length,cy=y+(j+.502)*floorPitch;
    sides[f].push({p,u,y:cy,w:ww*length/n,h:hh*floorPitch})
   }
  }
 }
 // Round-robin the four elevations and advance from the pavement upwards.
 // Very large buildings retain complete lower courses before extra trim.
 const list=[];
 for(let k=0;k<Math.max(...sides.map(arr=>arr.length));k++)for(const side of sides)if(side[k])list.push(side[k]);
 return list
}
export function trimWindows(b,c,left){
 const cells=windowSchedule(b,c),id=c.id;
 const max=Math.min(cells.length,Math.floor(left()/4));
 const tint=id===1?0xbe774f:id===3?steel:id===2?0xede0c4:c.base;
 for(let i=0;i<max;i++){
   const {p,u,y,w,h}=cells[i];
   p.put(lintel(),u,y-h*.5-.024,-.013,w+.167,.092,.238,id===1?0xae8065:silver,'metal')
 }
 if(c.lod!==0)return;
 const geometry=id===1?masonry():reveal();
 const triangles=geometry.index.count/3;
 for(const {p,u,y,w,h} of cells){
  if(left()<triangles)break;
  p.put(geometry,u,y,-.006,w,h,id===1?.156:.124,tint,'metal')
 }
}
export function floorBands(b,c,left){
 if(c.lod!==0||left()<190)return;
 for(const part of c.parts){
  const {x,y,width,count,front,back}=part,d=front-back;
  for(let j=0;j<count;j++){
   const h=y+j*floorPitch;
   if(left()<54)return;
   b.box(x,h,back-.059,width+.267,.103,.141,c.trim,'metal');
   for(const s of [-1,1])b.box(x+s*(width*.5+.054),h,(front+back)*.5,.168,.092,d+.171,c.trim,'metal');
   if(c.id===1||c.id===4)b.box(x,h-.144,back-.043,width,.058,.089,dark,'metal')
  }
 }
}
