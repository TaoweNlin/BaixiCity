import {PI,brace,slab,pin,block,porticoLight,finish,shopGlass,glowTube,display,chart,DECK,deckPlan,paths,
 milk,chalk,cloud,alloy,grey,steel,blue,ink,deep,marine,cyan,brass,honey,warm,orange,rust} from './kit.js';
import {wedge} from '../waterfront/geometry.js';

function foundation(b){
 // A solid base sits behind the perimeter. Clipped returns use their own
 // short tangent walls instead of protruding into the two flight openings.
 const bed=(x1,x2,z1,z2)=>block(b,'upland.base',(x1+x2)*.5,0,(z1+z2)*.5,x2-x1,DECK,z2-z1,7,grey);
 bed(-20.54,20.201,-17.99,7.017);
 bed(-20.54,-2.52,7.017,7.464);bed(4.92,20.201,7.017,7.464);
 bed(-24.77,-20.54,-13.76,10.896);
 bed(-20.54,-19.804,7.464,10.896);
 bed(-19.804,-2.52,7.464,15.862);
 bed(4.92,16.396,7.464,14.379);
 bed(16.396,20.201,7.464,10.574);
 bed(20.201,20.82,-17.99,-11.991);
 bed(20.82,24.759,-14.051,-11.991);
 for(const j of [0,2,6,12]){
   const {p,w}=pin(b,deckPlan[(j+1)%deckPlan.length],deckPlan[j]);
   const d=Math.min(w*.491,j===2?2.66:3.241);
   block(p,'upland.return',0,0,-d*.5,w,DECK,d,7,grey);
 }
}
function parapet(p,l,width,wall){
 block(p,'upland.rail',0,DECK,0,width+.079,1.188,.142,5,blue);
 p.box(0,DECK+.097,0,width+.031,.183,.218,marine,'metal');
 p.box(0,DECK+1.13,0,width+.091,.092,.149,rust,'wood');
 if(l===2)return;
 const n=Math.max(1,Math.ceil(width/(l?3.431:1.921)));
 if(!wall){
   for(const k of [-1,1])p.plane(0,DECK+.633,k*.009,width-.027,.929,0xffffff,shopGlass(),k===1?0:PI);
 }else for(let k=0;k<3;k++)p.box(0,DECK+.353+k*.289,0,width,.046,.069,alloy,'metal');
 for(let j=0;j<=n;j++){
   const x=(j/n-.5)*width;
   p.box(x,DECK+.566,0,.079,1.087,.098,blue,'metal');
   if(!l){
     p.box(x,DECK+.223,0,.137,.143,.159,grey,'metal');
     p.box(x,DECK+1.071,0,.176,.092,.156,brass,'brass');
   }
 }
 if(!l)p.box(0,DECK+1.042,-.041,width-.049,.036,.033,warm,'lit');
}
function baseWall(p,l,width,index){
 p.box(0,2.102,-.085,width,4.162,.221,0xd5d6d0,finish('fairface'));
 p.box(0,.341,.045,width,.679,.183,steel,'stone');
 p.box(0,4.117,.148,width+.041,.457,.47,ink,'ribs');
 p.box(0,4.361,.137,width+.047,.139,.552,chalk,'ceramic');
 if(l===2)return;
 p.box(0,4.016,.403,width,.062,.063,brass,'brass');
 const n=Math.max(2,Math.round(width/3.686));
 for(let j=0;j<=n;j++){
   const x=width*(j/n-.5);
   p.box(x,2.14,.048,.179,3.743,.323,grey,'stone');
   if(!l)p.box(x,2.864,.252,.107,1.829,.129,marine,'metal');
 }
 if(index===1||index===13){
   for(let i=0;i<n;i++){
     const x=width*((i+.5)/n-.5);
     p.box(x,2.631,.049,width/n-.39,1.174,.172,ink,'ribs');
     if(!l)for(let k=0;k<4;k++)p.box(x,2.31+k*.217,.156,width/n-.587,.071,.112,alloy,'metal',0,0,-.212);
   }
 }else if(index===11||index===7){
   const w=width*.5;
   for(const sign of [-1,1]){
     const x=w*sign*.707;
     display(p,l,sign<0?'saturn':'moon',x,2.282,.302,1.316,2.179);
     if(!l)porticoLight(p,x,3.691,.852,3.668,4.071,0xffce8f,.175,PI);
   }
   p.box(0,2.548,.137,width*.486,1.449,.324,marine,'ribs');
   chart(p,index===11?'title':'wing',0,2.558,.311,width*.459,1.142);
   if(!l)p.box(0,1.747,.23,width*.43,.056,.103,brass,'brass');
 }else if((index===0||index===6||index===12)&&width>3){
   display(p,l,index===0?'optics':'visit',0,2.062,.296,2.398,1.461);
 }
}
function terrace(b,l){
 b.box(0,.005,0,51.924,.01,39.908,0xffffff,finish('granite'));
 slab(b,deckPlan,2.082,4.152,grey,'stone');
 slab(b,deckPlan,4.259,.214,ink,'metal');
 slab(b,deckPlan,4.428,.144,0xdacfc1,'ceramic');
 foundation(b);
 for(let i=0;i<deckPlan.length;i++){
   const {p,w}=pin(b,deckPlan[(i+1)%deckPlan.length],deckPlan[i]);
   if(i===4||i===9)continue;
   parapet(p,l,w,i<4||i===13);
   if(i===5||i===8||i===10){
     p.box(0,2.233,-.029,w,4.447,.138,grey,'stone');
     continue;
   }
   baseWall(p,l,w,i);
 }
}
function rails(b,l,path,a,bz,lo,hi){
 const depth=a-bz,width=path.w;
 const len=Math.hypot(depth,hi-lo),angle=Math.atan2(hi-lo,depth),z=(a+bz)*.5,y=(lo+hi)*.5;
 const n=Math.max(1,Math.ceil(depth/(l?3.062:1.746)));
 for(const side of [-1,1]){
   const x=path.x+side*(width*.5-.114);
   const strip=(rise,w,h,c,m,dx=0)=>b.box(x+side*dx,y+rise,z,w,h,len+.006,c,m,0,0,angle);
   b.put(wedge(side,lo+.123,hi+.123,depth),x+side*.097,0,z,1,1,1,steel,'stone');
   strip(.126,.227,.231,grey,'stone');strip(1.069,.127,.109,marine,'metal');
   if(l===2)strip(.627,.076,.893,ink,'ribs');
   else{
     strip(.422,.058,.064,steel,'metal');strip(.962,.049,.061,brass,'brass');
     if(!l){
       strip(.934,.037,.046,warm,'lit',-.034);
       strip(.158,.041,.038,honey,'lit',-.119);
       strip(.687,.054,.051,steel,'metal');
     }
     for(let j=0;j<=n;j++){
       if(j===n&&bz!==path.end)continue;
       const k=j/n,Z=a-depth*k,h=lo+(hi-lo)*k;
       b.box(x,h+.637,Z,.097,.848,.093,blue,'metal');
       if(!l)b.box(x,h+.304,Z,.157,.156,.141,alloy,'metal');
     }
   }
 }
 const pieces=Math.max(1,Math.ceil(depth/2.92));
 for(let i=0;i<pieces;i++){
   const mid=(i+.5)/pieces,Y=lo+(hi-lo)*mid,Z=a-mid*depth;
   block(b,'upland.flight',path.x,0,Z,width-.125,Y,depth/pieces+.003,6,grey);
   for(const side of [-1,1])
     block(b,'upland.flightWall',path.x+side*(width*.5-.111),0,Z,.234,Y+1.188,depth/pieces+.011,5,steel);
 }
}
function approach(b,l,path){
 const {x,start,end,rest,w,steps}=path,half=(start-end-rest)/2;
 const spans=[[start,start-half,0,DECK*.5],[start-half,end+half,DECK*.5,DECK*.5],[end+half,end,DECK*.5,DECK]];
 if(steps&&l<2){
   const h=DECK/steps,run=(start-end-rest)/steps;
   for(let j=0;j<steps;j++){
     const y=h*(j+.5),z=start-(j+.5)*run-(j>=steps*.5?rest:0);
     b.box(x,y*.5,z,w-.086,y,run+.0005,0xffffff,finish('granite'));
     if(!l){
       b.box(x,y-.049,z+run*.5,w-.418,.072,.034,blue,'metal');
       b.box(x,y-.012,z+run*.5+.007,w-.382,.024,.049,alloy,'metal');
       if(j%3===0)for(const k of [-1,1])b.box(x+(w*.5-.816)*k,y-.052,z+run*.5+.016,.727,.026,.026,warm,'lit');
     }
   }
   const mid=(start+end)*.5;
   b.box(x,DECK*.25,mid,w-.083,DECK*.5,rest+.002,0xffffff,finish('granite'));
   if(!l){
     for(const k of [-1,1])b.box(x,DECK*.5+.006,mid+k*.543,w-.456,.012,.276,0xf5bb79,finish('alert'));
     b.box(x,.022,start+.273,w-.393,.023,.356,0xecbe73,finish('alert'));
     b.box(x,DECK+.008,end-.337,w-.451,.017,.33,0xecbe73,finish('alert'));
   }
 }else{
   for(const [a,z,low,high] of spans){
     const angle=Math.atan2(high-low,a-z),len=Math.hypot(high-low,a-z);
     const H=.5*(low+high),Z=.5*(a+z);
     b.plane(x,H+.014,Z,w-.041,len,0xd3cec3,finish('granite'),0,angle-PI/2);
     if(l<2){
       for(const k of [-1,1]){
         b.box(x+(w*.5-.497)*k,H+.024,Z,.074,.011,len-.04,brass,'metal',0,0,angle);
         if(!l)b.box(x+(w*.5-.654)*k,H+.019,Z,.088,.013,len-.046,steel,'metal',0,0,angle);
       }
       const n=Math.floor(len/1.674);
       for(let i=1;i<n;i++)b.box(x,low+(high-low)*i/n+.019,a-(a-z)*i/n,w-.627,.009,.081,grey,'metal',0,0,angle);
     }
   }
 }
 for(const [a,z,low,high] of spans)rails(b,l,path,a,z,low,high);
 for(const k of [-1,1]){
   const X=x+k*(w*.5-.147);
   b.box(X,.695,start,.382,1.39,.49,ink,'ribs');
   b.box(X,1.398,start,.438,.111,.541,brass,'brass');
   if(!l){
     b.box(X,.807,start+.248,.213,.712,.063,cyan,'lit');
     for(let j=0;j<3;j++)b.box(X,.627+j*.124,start+.296,.237,.049,.037,marine,'metal');
   }
 }
 b.anchor('walkway',x,0,start+.578,PI,{title:path.title});
}
function embankment(b,l){
 const slope=paths[1],d=(slope.start-slope.end-slope.rest)*.5;
 const x=slope.x+slope.w*.5-.012;
 const points=[[slope.start,0],[slope.start-d,2.25],[slope.end+d,2.25],[slope.end,4.5]];
 for(let j=0;j<3;j++){
   const [z,h]=points[j],[Z,H]=points[j+1],r=Math.atan2(H-h,z-Z);
   const len=Math.hypot(z-Z,H-h);
   b.box(x,(h+H)*.5+.117,(z+Z)*.5,.15,.211,len+.04,marine,'metal',0,0,r);
   if(!l)b.box(x+.074,(h+H)*.5+.196,(z+Z)*.5,.039,.046,len,brass,'brass',0,0,r);
   const n=j===1?1:5;
   for(let k=1;k<=n;k++){
     const y=h+(H-h)*k/n,position=z-(z-Z)*k/n;
     b.box(x+.049,y*.5,position,.219,y,.172,steel,'metal');
     if(!l){
       b.box(x+.114,y-.151,position,.146,.151,.276,alloy,'metal');
       b.box(x+.161,y-.252,position,.074,.063,.169,warm,'lit');
       if(y>1.8)for(let i=0;i<3;i++)b.box(x+.167,.352+.163*i,position,.053,.069,.135,ink,'metal');
     }
   }
 }
 b.box(x,.162,2.271,.19,.29,27.648,grey,'stone');
 const f=b.at(x+.254,0,-3.283,PI/2);
 if(l<2)display(f,l,'visit',-.107,1.741,.183,2.581,1.589);
 if(!l)for(const k of [-1,1])for(let i=0;i<2;i++){
   const X=k*(1.931+.431*i);
   brace(f,[X,1.223,.213],[X+.483,1.794,.216],.067,brass,'brass');
   brace(f,[X+.483,1.794,.216],[X,2.332,.213],.067,brass,'brass');
 }
 const rear=b.at(-8.231,0,-18.237,PI);
 rear.box(0,1.862,.147,6.677,3.712,.311,blue,'ribs');
 rear.box(0,1.786,.298,6.192,3.532,.237,steel,'metal');
 rear.box(0,3.424,.354,6.849,.424,.671,deep,'metal');
 rear.box(0,3.193,.65,6.374,.076,.121,warm,'lit');
 for(const k of [-1,1])rear.box(k*3.14,1.617,.478,.274,3.192,.398,alloy,'metal');
 if(!l){
   for(let i=1;i<13;i++)rear.box(0,.227*i,.441,6.011,.042,.065,grey,'metal');
   display(rear,1,'optics',-.627,1.628,.527,1.298,.794);
   for(const x of [-4.285,4.126])rear.rod(x,1.868,.424,.117,3.71,ink,'metal');
 }
 block(rear,'upland.loading',0,0,.267,6.601,3.774,.817,7,steel);
}
export function approachAndDeck(b,l){
 terrace(b,l);for(const path of paths)approach(b,l,path);embankment(b,l);
 if(l<2)for(const f of paths){
   for(const side of [-1,1]){
     const x=f.x+(f.w*.5-.121)*side,z=(f.start+f.end)*.5;
     b.anchor('light',x,3.168,z,0,{power:2.849,reach:4.119,color:0xffb87d,fixture:'neon'});
   }
 }
}
