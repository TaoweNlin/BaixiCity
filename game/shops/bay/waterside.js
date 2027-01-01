import * as T from 'three';
import {PI,half,metal,steel,dark,deep,jade,teal,surf,cream,sand,amber,salmon,orange,wood,gold,light} from './art.js';
export function guide(m,solidBox){
 const {b,card,rod,cyl,solid,halo}=m;
 const x=-2.912,z=.986;
 for(const s of [-1,1]){
  b(x+s*.934,1.127,z,.112,2.228,.129,teal,'satin');
  b(x+s*.934,.154,z,.208,.293,.224,metal,'steel')
 }
 b(x,1.483,z,1.904,1.541,.159,deep,'satin');
 card('map',x+.262,1.412,z-.088,1.216,1.331,.27,PI);
 card('flag',x-.638,1.774,z-.088,.479,.502,.282,PI);
 card('drink',x-.632,1.109,z-.089,.486,.654,.326,PI);
 card('pier',x,1.492,z+.088,1.844,.417,.234);
 b(x,2.324,z,2.195,.131,.43,jade,'satin');
 b(x,2.269,z-.202,1.881,.063,.057,light,'paint',1.539);
 b(x,2.522,z,2.154,.419,.176,deep,'satin');
 card('pier',x,2.52,z-.094,2.132,.392,.559,PI);
 solidBox('tourist-map',x,z,2.038,.212,2.735);
 const u=2.546;
 cyl(u,1.641,z,.099,3.272,.099,metal,'steel');
 cyl(u,.201,z,.248,.391,.243,deep,'satin');
 for(let j=0;j<2;j++){
  const x=u+(j?1:-1)*.493,y=2.436+j*.434;
  b(x,y,z-.084,1.657,.395,.084,steel,'steel');
  card(j?'station':'pointer',x,y,z-.131,1.635,.356,.187,PI)
 }
 solid('tube10',u,3.351,z,.199,.194,.199,amber,'vinyl',.925);
 solidBox('direction-post',u,z,.25,.25,3.436);
 const k=3.099,l=2.971;
 for(const s of [-1,1]){
  b(k+s*.402,.699,l,.054,1.378,.066,wood,'wood',0,.143);
  b(k+s*.403,.557,l+.184,.049,1.142,.062,wood,'wood',0,-.171)
 }
 b(k,.799,l-.033,.904,1.064,.143,sand,'wood');
 card('menu',k,.804,l-.111,.855,1.013,.203,PI);
 solidBox('cafe-menu',k,l+.05,.939,.467,1.389)
}
export function harborLights(m,solidBox){
 const {b,card,rod,solid,ao,halo}=m;
 const points=[[-11.21,12.045],[-2.071,9.331],[2.74,8.311],[10.109,10.541]];
 for(let k=0;k<points.length;k++){
  const [x,z]=points[k];
  solid('tube9',x,1.912,z,.091,3.804,.091,metal,'steel');
  solid('tube10',x,.229,z,.269,.432,.269,teal,'satin');
  solid('tube9',x,3.856,z,.276,.218,.276,light,'paint',2.213);
  solid('tube8',x,4.01,z,.366,.078,.366,deep,'satin');
  halo(x,3.844,z-.15,1.138,.955,light,.427,false);
  ao(x,.015,z,.775,.68,.662);
  solidBox('pier-light'+k,x,z,.247,.247,4.036)
 }
 for(let k=1;k<4;k++){
  const [x,z]=points[k-1],[u,v]=points[k],count=Math.ceil(Math.hypot(x-u,z-v)/.712);
  const pos=i=>{const t=i/count;return [x+(u-x)*t,3.722-.506*Math.sin(t*PI),z+(v-z)*t]};
  for(let j=0;j<count;j++){
   const a=pos(j);rod(a,pos(j+1),.023,dark,'rubber',0,4);
   if(!j)continue;
   b(a[0],a[1]-.057,a[2],.049,.143,.059,dark,'rubber');
   solid('fruit',a[0],a[1]-.18,a[2],.121,.146,.118,j%5?light:surf,'vinyl',2.843);
   halo(a[0],a[1]-.172,a[2]-.056,.51,.563,light,.263,false)
  }
 }
 return [points[0],points[3]]
}
export function flags(ends,art){
 const pos=[],uv=[],idx=[],colors=[],rest=[];
 const n=16;
 ends.forEach(([x,z],i)=>{
   const slot=art.rects[i?'pennant':'flag'],off=pos.length/3;
   for(let j=0;j<=n;j++)for(let k=0;k<=4;k++){
    const u=j/n,v=k/4;
    pos.push(x+u*1.329,3.55-v*.893,z);rest.push([u,v,x,z,i]);
    uv.push(slot[0]+slot[2]*(1-u),slot[1]+slot[3]*(1-v));
    colors.push(.94,.95,.93);
    if(j<n&&k<4){const a=off+j*5+k;idx.push(a,a+5,a+6,a,a+6,a+1)}
   }
 });
 const geo=new T.BufferGeometry();
 for(const [name,a,size] of [['position',pos,3],['uv',uv,2],['color',colors,3]])geo.setAttribute(name,new T.Float32BufferAttribute(a,size));
 geo.setIndex(idx);
 const material=new T.MeshBasicMaterial({map:art.texture,vertexColors:true,side:T.DoubleSide});
 const mesh=new T.Mesh(geo,material);mesh.name='南岸 · 风旗';mesh.frustumCulled=false;
 function move(clock,night){
  const p=geo.attributes.position,c=geo.attributes.color;
  for(let i=0;i<rest.length;i++){
   const [u,v,x,z,k]=rest[i],a=8.2*u-clock*3.8+k+v*.937,q=Math.sin(a)+.347*Math.sin(2.4*a-v);
   p.setXYZ(i,x+1.323*u-.027*q*u,3.494-v*.887+u*(.081*q-.093),z+.133*q*u);
   const b=(night?.787:.937)+.113*Math.cos(a);c.setXYZ(i,b,b,b)
  }
  p.needsUpdate=c.needsUpdate=true
 }
 return {mesh,move,material}
}
