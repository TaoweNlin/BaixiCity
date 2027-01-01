import * as T from 'three';
import {seeded,PI,TAU} from '../../library/kit.js';
import {road} from '../../library/alignment.js';

export const sStart=948.18,sEnd=1163.82,dMin=16.29,dMax=88.73;
const clamp=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x)),mix=(a,b,t)=>a+(b-a)*t;
const cubic=u=>u*u*(3-2*u);
export const edge=(a,b,p)=>cubic(clamp((p-a)/(b-a)));
const hash=(i,j)=>{
 let t=(Math.imul(i,0x6e59151f)^Math.imul(j,0x8172d47d))|0;
 t=Math.imul(t^(t>>>15),0x85ebca77);return ((t^(t>>>16))>>>0)/4294967296
};
export function noise(x,y){
 const i=Math.floor(x),j=Math.floor(y),u=cubic(x-i),v=cubic(y-j);
 return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)
}
const mountains=[
 // Upper saddle, weather-cut twin spurs, a wooded inlet and an open point.
 [955,55,15,21,11],[972,70,14,13,28],[980,39,13,13,11],[994,66,11,18,19],
 [1002,32,22,9,6],[1015,50,13,11,12],[1034,63,17,18,21],[1041,31,14,10,8],
 [1051,43,11,9,12],[1073,52,14,18,8],[1089,66,14,14,25],[1095,32,13,8,7],
 [1111,48,10,13,13],[1128,66,18,13,19],[1131,25,10,6,3.3],[1151,51,13,13,8]
];
export function relief(seed){
 const h=seed*.783,r=seed*.192;
 function raw(s,d){
  const rim=edge(sStart,sStart+12,s)*edge(sEnd,sEnd-15,s)*edge(dMax,dMax-34.5,d);
  const bank=edge(dMin,22.4,d);
  const swell=edge(17.09,50,d),head=edge(34,67,d);
  let height=.147+bank*(.658+noise(s*.074+h,1)*1.545);
  const warp=(noise(s*.063+r,d*.047)-.5)*7.5;
  const u=s+warp,v=d+4.57*noise(d*.05,s*.031+h)-2;
  let base=0;
  for(const [x,z,w,b,y] of mountains){
    const dx=(u-x)/(w*1.194),dz=(v-z)/(b*1.126),l=dx*dx+dz*dz;
    if(l<1)base+=.652*y*(1-l)**1.684
  }
  const q=noise(.044*u+r,.041*v),t=noise(.137*u,.103*v+h),f=noise(.33*s+h,.297*d);
  const reed=1-Math.abs(2*noise(u*.074+h,d*.042+r)-1);
  height+=base*bank*(.705+.43*q+.122*t)+swell*(3.784+8.512*q+5.632*t+1.854*f+4.994*reed);
  height+=head*(6.383*q+3.52*reed+1.277*f);
  height+=bank*(.237*Math.sin(.86*s+.266*d)+.417*(f-.5));
  const relief=rim*height*edge(dMin,dMin+3.626,d)-.079;
  const baseEdge=-.078+.091*edge(dMin,17.527,d);
  return mix(baseEdge,relief,edge(18.04,19.655,d))-.449*(1-edge(0,.094,rim))
 }
 // Sampling the same triangle under each stone, tuft and tree eliminates
 // floating roots on the steep switchback. Distances remain in road metres.
 const columns=145,rows=[dMin,16.83,17.39,18.21,19.03,20.01,21.06,22.19,23.58,24.98,26.49,28.04,29.61,31.47,33.37,35.52,37.66,40.17,42.71,45.65,48.84,52.21,55.84,59.73,63.71,67.98,72.84,77.58,82.7,86.36,dMax];
 const dx=(sEnd-sStart)/(columns-1),n=rows.length;
 const a=new Float32Array(columns*n);
 for(let i=0;i<columns;i++)for(let j=0;j<n;j++)a[i*n+j]=raw(sStart+i*dx,rows[j]);
 function at(s,d){
   const k=clamp((s-sStart)/dx,0,columns-1.001),i=Math.floor(k),u=k-i;
   let j=0;while(j<n-2&&rows[j+1]<d)j++;
   const v=clamp((d-rows[j])/(rows[j+1]-rows[j])),g=i*n+j;
   if(u+v<=1)return a[g]+u*(a[g+n]-a[g])+v*(a[g+1]-a[g]);
   return a[g+n+1]+(1-u)*(a[g+1]-a[g+n+1])+(1-v)*(a[g+n]-a[g+n+1])
 }
 function grade(s,d){
  const ds=(at(s+.5,d)-at(s-.5,d))*(s<1019.17?55/(55+d):1);
  return Math.hypot(ds,at(s,d+.5)-at(s,d-.5))
 }
 return {at,grade,columns,dx,rows,a,shadows:[]}
}
const surfacePool={};
export function terrainMaterial(rock=false){
 const key=rock?'rock':'ridge';
 if(surfacePool[key])return surfacePool[key];
 const m=new T.MeshStandardMaterial({roughness:.866,metalness:.023,vertexColors:true});
 m.name=rock?'松岬 / 石英砂岩':'松岬 / 林缘草坡';
 m.userData.metro=true;m.userData.earth=true;m.userData.cape=rock?2:1;
 return surfacePool[key]=m
}
export function hillside(b,land){
 const {columns,dx,rows,a}=land,n=rows.length;
 const p=[],uv=[],c=[],idx=[];
 const leaf=new T.Color(0x456f4d),heath=new T.Color(0x9fb65c),straw=new T.Color(0xb6ae72),tint=new T.Color();
 for(let i=0;i<columns;i++){
  const s=sStart+i*dx,point=road(s);
  for(let j=0;j<n;j++){
   const k=i*n+j,o=rows[j],y=a[k];
   p.push(point.x+o*point.nx,y,point.z+o*point.nz);uv.push((s-sStart)/(sEnd-sStart),(o-dMin)/(dMax-dMin));
   const light=noise(s*.064,o*.096);
   tint.copy(leaf).lerp(heath,edge(.17,.79,light)).lerp(straw,edge(.57,.899,noise(s*.055,o*.127+17))*.77);
   tint.multiplyScalar(.889+.221*noise(.211*s,.38*o));
   c.push(tint.r,tint.g,tint.b);
   if(i+1<columns&&j+1<n)idx.push(k,k+1,k+n,k+1,k+n+1,k+n)
  }
 }
 const g=surfaceGeometry(p,c,uv,idx);
 const template=terrainMaterial(),material=template.clone();
 material.map=footprint(land.shadows);
 b.put(g,0,0,0,1,1,1,0xffffff,material);
 return g
}
function surfaceGeometry(p,c,uv,idx){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();return g
}

// Compact baked contact field, visible even when PCF shadows are disabled.
function footprint(items){
 const w=1024,h=256,p=new Uint8Array(w*h*4).fill(255),du=w/(sEnd-sStart),dv=h/(dMax-dMin);
 for(const [s,o,wide,deep,strength] of items){
   const u=(s-sStart)*du,v=(o-dMin)*dv;
   const fade=s<1019.17||s>1139.17?55/(55+o):1;
   const rx=Math.max(1.11,wide*du*fade),ry=Math.max(1.11,deep*dv);
   const left=Math.max(0,Math.floor(u-rx)),right=Math.min(w-1,Math.ceil(u+rx));
   for(let j=Math.max(0,Math.floor(v-ry));j<=Math.min(h-1,Math.ceil(v+ry));j++){
     const dy=((j+.5-v)/ry)**2;
     for(let i=left;i<=right;i++){
       const amt=dy+((i+.5-u)/rx)**2;if(amt>=1)continue;
       const id=(j*w+i)*4,mask=1-strength*(1-cubic(amt));
       const shade=Math.max(73,p[id]*mask);
       p[id]=shade;p[id+1]=Math.max(69,shade*.968);p[id+2]=Math.min(255,shade*1.031)
     }
   }
 }
 const t=new T.DataTexture(p,w,h);t.generateMipmaps=true;t.anisotropy=4;
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;t.name='松岬 / 坡脚遮蔽';
 return t
}
const stoneForms=[];
export function outcrop(id){
 if(stoneForms[id])return stoneForms[id];
 const r=seeded(271+id*217),n=7+id%2;
 const t=Array.from({length:n},(_,i)=>(i+.451*r())*TAU/n);
 const width=Array.from({length:n},()=>.711+.316*r()),peak=Array.from({length:n},()=>.245+.249*r());
 const layers=[[-.961,.785],[-.216,1.035],[.154,.946],[.431,.733]];
 const row=layers.map(([v,d],j)=>t.map((a,i)=>{
   const f=width[i]*d*.5;
   const x=Math.cos(a)*f+.132*v,z=Math.sin(a)*f-.094*v;
   const h=(j===3?peak[i]:v+(r()-.5)*.12)+.103*x-.211*z;
   return [x,h,z]
 }));
 const pos=[],uv=[],col=[],idx=[];
 const add=(P,v)=>{pos.push(...P);uv.push(P[0],P[2]);col.push(v,v*.993,v*.987)};
 for(let i=0;i<n;i++){
  const j=(i+1)%n;
  // Preserve hard, fractured sides while the stone cap and bevels stay broad.
  const shade=.795+.231*r();
  for(let k=0;k<3;k++){
   const a=pos.length/3;
   add(row[k][i],shade*(.646+.143*k));add(row[k+1][i],shade*(.798+.124*k));
   add(row[k][j],shade*(.663+.137*k));add(row[k+1][j],shade*(.822+.105*k));
   idx.push(a,a+1,a+2,a+2,a+1,a+3)
  }
  const a=pos.length/3;add([-.051,.456,.076],1.126);add(row[3][j],1.086);add(row[3][i],1.078);idx.push(a,a+1,a+2)
 }
 const g=surfaceGeometry(pos,col,uv,idx);g.name='海岸风化石 '+id;
 return stoneForms[id]=g
}
