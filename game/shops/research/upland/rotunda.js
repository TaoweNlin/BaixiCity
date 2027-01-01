import {exhibit} from './exhibits.js';
import {PI,TAU,brace,window,drum,ring,block,porticoLight,glowTube,annulus,chart,display,
 DECK,dome,milk,chalk,cloud,alloy,grey,steel,blue,ink,deep,marine,cyan,brass,honey,warm,orange,rust} from './kit.js';

const bearing=dome.y-DECK,foot=9.431;
const at=(b,r,a,y=0)=>b.at(r*Math.sin(a),y,r*Math.cos(a),a);
const course=(b,l,r,y,h,c,m='metal')=>drum(b,l,0,y,0,r*2,h,r*2,c,m);
const lip=(b,l,r,d,y,h,c,m='metal')=>ring(b,l,0,y,0,r*2,h,r*2,c,m,1-d/r);
function base(b,l){
 course(b,l,l===2?foot-.141:foot-1.381,1.96,3.67,blue,'ribs');
 course(b,l,foot+.17,.232,.464,grey,'stone');
 lip(b,l,foot+.244,.611,.489,.168,ink);
 lip(b,l,foot+.217,.48,3.391,.25,marine,'paint');
 lip(b,l,10.261,1.126,3.648,.313,milk,'ceramic');
 course(b,l,9.476,3.966,.569,chalk,'paint');
 lip(b,l,10.209,1.361,3.875,.129,brass,'brass');
 if(l===2)return;
 lip(b,l,10.107,.271,3.467,.091,warm,'lit');
 const n=l?18:26,w=2*foot*Math.tan(PI/n);
 for(let j=0;j<n;j++){
   const a=(j+.5)*TAU/n,p=at(b,foot,a);
   const covered=(a>.879&&a<1.927),blind=j%7===5;
   if(!covered){
     if(j===0||j===1||j>=n-4)exhibit(p,l,w,j<2?j:j-n);
     else if(blind){
       p.box(0,1.923,-.031,w+.038,2.921,.218,milk,'ribs');
       if(!l)for(let k=0;k<4;k++)p.box((k-1.5)*.271,1.891,.154,.087,2.653,.292,marine,'metal',.262);
     }else{
       window(p,0,1.947,0,w+.064,2.95,.222,j%2?0x1c5465:0x30657a);
       p.box(0,2.834,.091,w,.128,.162,alloy,'metal');
       if(!l)p.box(0,1.958,.136,.061,2.826,.107,grey,'metal');
     }
   }
   const col=at(b,foot+.107,j*TAU/n);
   col.box(0,1.913,.046,.211,3.147,.371,chalk,'ceramic');
   if(!l){
     col.box(0,.711,.071,.261,.476,.437,blue,'metal');
     col.box(0,3.362,.191,.273,.19,.558,steel,'metal');
     col.box(0,3.299,.39,.131,.058,.171,warm,'lit');
     brace(col,[0,2.832,.244],[0,3.412,.629],.059,alloy);
   }
   if(j%5===0&&!covered)porticoLight(col,0,3.033,1.143,4.049,4.764,0xffc37a,.072);
 }
}
function upper(b,l){
 const r=9.127;
 course(b,l,r-.078,6.267,4.404,cloud,'paint');
 lip(b,l,r+.119,.413,4.315,.211,blue);
 lip(b,l,r+.16,.378,8.187,.614,marine,'ribs');
 if(l<2){
   const n=l?18:27,w=2*r*Math.tan(PI/n);
   for(let j=0;j<n;j++){
     const a=j*TAU/n,p=at(b,r,a);
     const band=j===0||j===n-1||j===1;
     const vents=[3,4,6,10,12,13,17,20,23].includes(j);
     p.box(0,6.231,-.016,w+.015,3.587,.194,band||vents?blue:milk,band?'metal':'paint');
     p.box(w*.499,6.224,.092,.038,3.687,.094,grey,'metal');
     if(vents){
       const nRows=l?3:9;
       for(let i=0;i<nRows;i++)p.box(0,5.239+1.874*i/(nRows-1),.207,w-.267,.097,.311,steel,'metal',0,0,-.296);
       p.box(0,7.304,.119,w-.161,.182,.369,chalk,'ceramic');
     }else if(!band){
       window(p,0,6.453,.098,.431,2.499,.146,0x143f53);
       p.box(0,5.202,.159,.523,.111,.202,ink,'metal');
       if(!l)for(const k of [-1,1])p.box(k*.259,6.42,.189,.044,2.519,.123,brass,'brass');
     }
   }
 }
 const badge=b.at(0,6.299,9.427);
 badge.box(0,0,.046,5.498,2.937,.287,ink,'ribs');
 if(l<2){
   for(const k of [-1,1]){
     badge.box(k*2.703,0,.228,.106,2.984,.374,brass,'brass');
     badge.box(0,k*1.463,.206,5.484,.113,.291,steel,'metal');
     for(let j=0;j<3;j++){
       const x=k*(1.78+.301*j);
       badge.box(x,.062,.225,.148,1.721-.267*j,.092,honey,'lit',0,.218);
     }
   }
   badge.rod(0,0,.239,1.568,.344,marine,'metal',PI/2,0,true);
   badge.put(annulus(l===0?1:2,.888),0,0,.459,3.187,.174,3.187,brass,'brass',PI/2);
   badge.rod(0,0,.536,.776,.296,0x47aab1,'paint',PI/2,0,true);
   badge.put(annulus(1,.877),0,0,.721,2.503,.074,1.246,milk,'ceramic',.542,.276,-.542);
   badge.put(annulus(1,.937),0,0,.791,2.599,.067,1.39,cyan,'lit',.542,.276,-.542);
   if(!l){
     badge.rod(-.831,.677,.717,.187,.194,honey,glowTube(),PI/2);
     for(let i=0;i<24;i++){
       const a=i*TAU/24;
       badge.box(1.331*Math.sin(a),1.331*Math.cos(a),.45,.047,i%3?.1:.268,.064,i%3?alloy:honey,i%3?'metal':'lit',0,-a);
     }
     badge.anchor('light',.116,.047,1.289,0,{power:2.334,reach:3.517,color:0x76ddde,fixture:'neon'});
   }
 }else{
   badge.rod(0,0,.279,1.29,.238,marine,'metal',PI*.5);
   badge.put(annulus(2,.828),0,0,.407,3.014,.139,3.014,brass,'brass',PI/2);
 }
 lip(b,l,10.243,1.629,8.473,.346,ink);
 lip(b,l,10.327,1.448,8.618,.211,alloy);
 lip(b,l,10.344,1.471,8.389,.093,brass,'brass');
 course(b,l,8.831,9.572,2.421,ink,'ribs');
 lip(b,l,9.39,.758,10.547,.391,marine,'metal');
 lip(b,l,9.582,.817,10.898,.297,grey,'metal');
 lip(b,l,9.474,.738,bearing-.074,.183,chalk,'paint');
 if(l===2)return;
 lip(b,l,9.592,.364,10.989,.067,honey,'lit');
 lip(b,l,10.359,.173,8.441,.066,cyan,'lit');
 lip(b,l,10.222,.143,9.821,.051,warm,'lit');
 for(const y of [8.986,9.881])lip(b,l,10.217,.106,y,.074,y>9.8?brass:ink,y>9.8?'brass':'metal');
 const n=l?20:36;
 for(let j=0;j<n;j++){
   const t=j*TAU/n,p=at(b,10.149,t);
   p.box(0,9.281,0,.086,1.193,.117,blue,'metal');
   if(j%3===0){
     p.box(0,8.924,-1.016,.621,.439,.846,steel,'metal');
     p.rod(0,9.383,-1.065,.341,.638,alloy,'metal',0,PI/2);
     p.box(0,9.877,-.995,.681,.62,.932,grey,'ribs');
     if(!l){
       p.box(0,10.177,-.691,.461,.057,.037,orange,'paint');
       p.box(0,9.906,-.527,.31,.123,.048,honey,'lit');
     }
   }
   if(!l){
     brace(p,[0,7.717,-.849],[0,8.337,-.046],.114,steel);
     p.box(0,9.562,.016,.098,.127,.139,alloy,'metal');
   }
 }
}
function ladder(b,l){
 const p=at(b,9.443,-1.641);
 p.box(0,7.081,.151,1.177,6.128,.421,ink,'ribs');
 for(const sign of [-1,1])p.rod(sign*.372,7.103,.467,.052,6.137,grey,'metal');
 if(l)return;
 for(let j=0;j<17;j++)p.rod(0,4.206+j*.352,.474,.034,.787,j%3?alloy:honey,'metal',0,PI/2);
 for(let j=0;j<5;j++)p.put(annulus(1,.922),0,6.046+j*.823,.589,1.098,.049,1.031,alloy,'metal');
 for(let j=0;j<3;j++)p.rod((j-1)*.371,7.661,.876+.197*(j%2),.026,3.423,alloy,'metal');
 const q=at(b,9.443,PI);
 q.box(0,1.868,.126,2.236,2.861,.274,marine,'ribs');
 display(q,l,'optics',0,1.936,.327,1.263,.867);
}
export function rotunda(b,l){
 const q=b.at(dome.x,DECK,dome.z);
 base(q,l);upper(q,l);ladder(q,l);
 course(q,l,9.237,10.727,.143,deep,'metal');
 // A radial band plus a central core provides a smooth exterior collision
 // hull without the protruding corners of a single box.
 const n=24,w=2*9.644*Math.tan(PI/n);
 for(let j=0;j<n;j++){
   const p=at(q,7.933,j*TAU/n);
   block(p,'upland.drum',0,0,0,w+.011,bearing,3.448,7,milk);
 }
 block(q,'upland.axis',0,0,0,12.84,bearing,12.84,7,milk);
 for(const [height,r] of [[0,8.811],[3.489,7.495],[6.019,5.868],[7.741,3.617]]){
   const h=height===0?3.489:height<5?2.53:height<7?1.722:1.84;
   for(const side of [-1,1]){
     const x=(r+2.628)*.5*side;
     block(q,'upland.shell',x,bearing+height,0,r-2.411,h,r*1.497,6,milk);
   }
 }
}

