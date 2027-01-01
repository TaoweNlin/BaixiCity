import {PI,TAU,seeded,ivory,pearl,smoke,silver,navy,black,gold,bronze,warm,frost,window,windowGlass,drum,ring,brace} from '../skyline/kit.js';
import {arch,annulus,disc,gable,lantern} from '../skyline/forms.js';
import {faceMeta,blockWall} from '../../blocks/skin.js';
import {finish} from '../../../pipeline/finish.js';
import {sites} from './site.js';
import {solid,balustrade} from './access.js';
import {doorway,drain,cable} from '../habitat/life.js';
import {condenserBank,serviceBay,manifold} from '../habitat/service.js';
import {put,patch,triangle,tunnel,tube} from './geometry.js';
import {sign,channel,print} from './graphics.js';
import {glowTube} from '../../../library/letters.js';

const H=4.32,iron=0x2d3439,steel=0x566364,brass=0xbc8147,rust=0x9f432e,clay=0xbb5734,
 red=0xe44d24,stone=0xb7956e,sand=0xe1c29c,glass=0x355462,wood=0x986036,oldPaint=0x33655f;

function factoryWindow(b,l,x,y,z,w,h,arched=true){
 const p=b.at(x,y,z),rise=arched?.281*h:0,rect=h-rise;
 window(p,0,rect*.5,.041,w,rect,.117,glass);
 if(arched){
   const fan=patch('厂房/半圆窗',1,[17,10,5][l],(u,v)=>{
     const r=.01+.99*v;
     return [.5*r*Math.cos(u*PI),r*Math.sin(u*PI),0];
   },[0,0,1]);
   p.put(fan,0,rect,.126,w,rise,.064,0x304956,'glass');
   p.put(arch(l===0?0:2,.867),0,rect+rise*.5,.108,w+.346,rise,.287,0xaf734f,'stucco');
   if(l===0){
     for(let k=1;k<6;k++){
       const a=PI*k/6;
       brace(p,[0,rect,.159],[.5*w*Math.cos(a),rect+rise*.903*Math.sin(a),.152],.027,iron);
     }
     p.box(0,h+.023,.197,.263,.361,.36,sand,'stone');
   }
 }
 if(l===2)return;
 if(l===1){
   p.box(0,rect*.5,.134,.093,rect,.141,iron,'metal');
   p.box(0,rect,.126,w+.107,.119,.147,iron,'metal');
   p.box(0,.006,.076,w+.473,.193,.479,stone,'stone');
   return;
 }
 for(const s of [-1,1]){
   p.box(s*(w*.5+.078),rect*.5,.141,.168,rect,.251,0x9b604a,'stucco');
   p.box(s*w*.491,rect*.5,.144,.059,rect,.113,iron,'metal');
 }
 const bays=Math.max(3,Math.round(w/.641));
 for(let k=1;k<bays;k++)p.box(w*(k/bays-.5),rect*.5,.144,.047,rect,.083,iron,'metal');
 p.box(0,rect,.117,w+.107,.117,.148,iron,'metal');
 p.box(0,rect*.539,.172,w+.117,.094,.091,iron,'metal');
 p.box(0,.006,.073,w+.473,.193,.479,stone,'stone');
 if(!l){
   for(const t of [.286,.772])p.box(0,rect*t,.158,w,.041,.076,iron,'metal');
   p.box(0,-.119,.141,w+.223,.053,.374,0x624736,'stone');
 }
}
function trussed(b,l,x,y,z,w,h,d,c=iron){
 b.box(x,y,z,w,.139,d,c,'metal');
 b.box(x,y+h,z,w,.163,d,c,'metal');
 if(l>0)return;
 const n=Math.round(w/1.371);
 for(let j=0;j<n;j++){
   const X=x+w*(j/n-.5),Z=z+.056;
   brace(b,[X,y+h*(j%2),Z],[X+w/n,y+h*((j+1)%2),Z],.067,c);
   if(!l){
     b.box(X,y+h*.5,z,.071,h,.097,c,'metal');
     for(const t of [0,h])b.box(X,y+t,z+.113,.183,.196,.087,0x504841,'metal');
   }
 }
}
function sawRoof(b,l,w,d,base){
 const span=w/3,h=3.617,ratio=.774;
 for(let j=0;j<3;j++){
   const x0=(j-1.5)*span,x1=x0+span,peak=x0+span*ratio;
   const p=b.at(x0,base,0);
   put(p,triangle('采光锯齿',0,0,span,h,d,ratio),0xad5138,'stucco');
   const long=Math.hypot(span*ratio,h),short=Math.hypot(span*(1-ratio),h);
   const rise=Math.atan2(h,span*ratio),fall=-Math.atan2(h,span*(1-ratio));
   b.box((x0+peak)*.5,base+h*.5+.089,0,long+.37,.217,d+.814,0xd8c4b1,finish('roof'),0,rise);
   b.box((x1+peak)*.5,base+h*.5+.037,0,short+.173,.146,d+.386,0x456775,'glass',0,fall);
   b.box(peak,base+h+.189,0,.387,.263,d+.923,iron,'metal');
   for(const s of [-1,1]){
     const z=(d*.5+.343)*s;
     brace(b,[x0,base+.107,z],[peak,base+h+.173,z],.103,iron);
     brace(b,[peak,base+h+.173,z],[x1,base+.073,z],.118,iron);
     if(l===2)continue;
     for(let i=1;i<=3;i++){
       const u=i*.25;
       const X=x0+u*(peak-x0);
       b.box(X,base+u*h*.479,z,.122,u*h,.141,iron,'metal');
       if(i>1)brace(b,[X,base+u*h-.286,z],[X-1.749,base+.038,z],.057,iron);
     }
     const frame=b.at(x0+5.093,0,s*d*.5,s===1?0:PI);
     frame.box(0,base+1.188,.116,2.106,1.267,.131,0x4b5959,'grate');
     if(!l)for(let m=0;m<6;m++)frame.box(0,base+.709+.185*m,.198,2.054,.063,.147,iron,'metal',0,0,.334);
   }
   if(l<2)for(let i=0;i<8;i++){
     const z=d*(i/7-.5);
     b.box((x1+peak)*.5,base+h*.5+.161,z,short+.156,.123,.108,iron,'metal',0,fall);
     if(!l)b.box((x0+peak)*.5,base+h*.5+.239,z,long+.465,.131,.099,steel,'metal',0,rise);
   }
 }
}
function turbine(b,l){
 const p=b.at(-7.8,10.128,-1.752);
 // The former turbine rim is suspended from the two lintel posts. Curved
 // impeller vanes retain a visible blade profile in three-quarter views.
 for(const s of [-1,1]){
   p.box(s*2.593,.038,-.253,.183,5.23,.252,iron,'metal');
   brace(p,[s*2.617,-2.097,-.174],[0,0,-.194],.123,iron);
   brace(p,[s*2.617,2.129,-.174],[0,0,-.194],.116,iron);
 }
 p.put(annulus(l,.883),0,0,0,5.26,.518,5.26,red,'paint',PI*.5);
 p.rod(0,0,.093,.693,.876,iron,'metal',PI*.5,0,!l);
 p.rod(0,0,.539,.471,.113,gold,'brass',PI*.5);
 const K=l===2?7:13;
 for(let j=0;j<K;j++){
   const angle=j*TAU/K;
   const x=Math.sin(angle),y=Math.cos(angle);
   const x1=Math.sin(angle+.326),y1=Math.cos(angle+.326);
   if(l===0){
     const blade=patch('厂房/涡轮叶片',7,1,(s,t)=>{
       const a=.417*t+.214*(s-.5);
       const r=.494+1.961*t;
       return [Math.sin(a)*r,Math.cos(a)*r,(s-.5)*.369+.091*t];
     },[0,0,1]);
     p.put(blade,0,0,.083,1,1,1,j%3===0?brass:0xbf5834,'metal',0,0,-angle);
     p.put(patch('厂房/涡轮内侧',7,1,(s,t)=>{
       const a=.417*t+.214*(s-.5),r=.494+1.961*t;
       return [Math.sin(a)*r,Math.cos(a)*r,(s-.5)*.369+.091*t-.011];
     },[0,0,-1]),0,0,.083,1,1,1,0xa24d31,'metal',0,0,-angle);
     p.rod(x*2.478,y*2.478,.299,.074,.098,silver,'metal',PI*.5);
   }
   brace(p,[x*.48,y*.48,-.069],[x1*2.44,y1*2.44,-.071],.103,clay);
 }
 if(l<2){
   p.put(annulus(l,.958),0,0,.28,5.041,.069,5.041,0xff923a,glowTube(),PI*.5);
   p.put(annulus(l,.958),0,0,.103,3.413,.083,3.413,brass,'brass',PI*.5);
   for(let j=0;j<6;j++)p.rod(.336*Math.cos(j*PI/3),.336*Math.sin(j*PI/3),.622,.063,.129,iron,'metal',PI*.5);
 }
}
function turbineHall(b,l,seed){
 const w=28.212,d=12.369,h=11.601,x=-5.706,z=-8.603;
 const p=b.at(x,0,z),front=p.at(0,0,d*.5);
 p.box(0,h*.5,0,w,h,d,faceMeta(1,3,seed,2),blockWall());
 p.box(0,.481,0,w+.143,.962,d+.163,0x8f7c68,'stone');
 p.box(0,H-.231,0,w+.259,.614,d+.324,0x654236,'stucco');
 p.box(0,h-.159,0,w+.421,.324,d+.421,0x944627,'stucco');
 solid(p,'gallery.turbine',0,0,0,w,13.579,d,7,0xa44d31);
 const bays=7;
 for(let j=0;j<=bays;j++){
   const X=w*(j/bays-.5);
   front.box(X,7.928,.148,.483,6.832,.457,0x973d27,'stucco');
   if(j===bays)continue;
   const Q=X+w/(2*bays);
   factoryWindow(front,l,Q,5.021,.012,2.796,5.747,true);
   if(!l){
     front.box(X,10.959,.268,.631,.398,.546,stone,'stone');
     front.box(X,4.972,.293,.637,.789,.724,0x705342,'stone');
   }
 }
 trussed(front,l,0,h-.743,.452,w+.502,.631,.197);
 sawRoof(p,l,w,d,h);
 turbine(b,l);
 const porch=b.at(4.813,0,-2.316);
 porch.box(0,1.911,.091,6.351,3.713,.28,0x373b41,'ribs');
 doorway(porch,l,0,.143,.316,3.968,2.957,brass);
 sign(porch,l,'lift',0,3.389,.387,2.272,.422,iron);
 solid(porch,'gallery.innerDoor',0,0,.229,6.35,3.418,.526,7,iron);
 if(l===2)return;
 const wall=b.at(-19.83,0,-8.637,-PI*.5);
 for(const x of [-4.01,0,4.01])factoryWindow(wall,l,x,1.453,.072,2.317,5.217);
 wall.box(0,7.266,.152,12.46,.296,.413,iron,'metal');
 const rear=p.at(0,0,-d*.5,PI);
 for(let i=0;i<6;i++){
   const x=w*((i+.5)/6-.5);
   factoryWindow(rear,l,x,5.323,.022,3.103,5.407,false);
   rear.box(x-w/12,5.463,.142,.421,10.921,.446,rust,'stucco');
 }
 serviceBay(rear.at(-5.11,0,.08),l,{w:5.016,h:3.917,tint:oldPaint});
 manifold(rear,l,{x:8.552,h:10.954,sign:-1,run:3.744});
 if(!l){
   condenserBank(rear,l,3.197,3.433,.087,{n:3,tint:iron});
   cable(rear,l,[-11.621,4.631,.421],[2.913,4.334,.547],.617,.037);
   drain(rear,l,-11.781,.329,.113,11.148);
 }
}


function eastWing(b,l,seed){
 const x=15.054,w=13.308,z=-2.927,d=23.711,h=12.178,rise=4.377;
 const p=b.at(x,0,z),front=p.at(0,0,d*.5),side=p.at(w*.5,0,0,PI*.5);
 p.box(0,h/2,0,w,h,d,faceMeta(1,3,seed+417,2),blockWall());
 p.box(0,.593,0,w+.122,1.186,d+.171,0x867767,'stone');
 p.box(0,h-.164,0,w+.497,.387,d+.518,rust,'stucco');
 p.put(gable(),0,h+rise*.5,0,w,rise,d,0x93442a,'stucco');
 solid(p,'gallery.eastWing',0,0,0,w,h+2.124,d,7,rust);
 const angle=Math.atan2(rise,w*.5),span=Math.hypot(w*.5,rise);
 for(const s of [-1,1]){
   p.box(s*w*.25,h+rise*.5+.124,0,span+.873,.216,d+.89,0xcebdac,finish('roof'),0,-s*angle);
   front.box(s*(w*.5-.272),h*.5,.116,.611,h,.416,0x9a422b,'stucco');
   front.box(s*(w*.5-.266),h-.613,.238,.827,.711,.59,sand,'stone');
   brace(front,[0,h+rise+.221,.433],[s*(w*.5+.343),h-.167,.434],.124,iron);
   if(l===0){
     for(let k=0;k<11;k++)p.box(s*w*.25,h+rise*.5+.247,(k/10-.5)*d,span+.85,.137,.084,iron,'metal',0,-s*angle);
     for(let j=0;j<3;j++){
       const X=s*(j+1)*1.626;
       front.box(X,h+.5*rise*(1.-Math.abs(X)*2/w),.183,.121,rise*(1.-Math.abs(X)*2/w),.133,iron,'metal');
     }
   }
 }
 p.box(0,h+rise+.156,0,.591,.284,d+.962,iron,'metal');
 trussed(front,l,0,h-.684,.364,w+.391,.673,.312);
 const oculus=front.at(0,14.006,.294);
 oculus.rod(0,0,0,1.622,.254,iron,'metal',PI*.5,0,!l);
 oculus.rod(0,0,.118,1.426,.139,glass,'glass',PI*.5,0,!l);
 oculus.put(annulus(l,.939),0,0,.256,2.874,.092,2.874,0xe1a044,'brass',PI*.5);
 if(l<2)for(let j=0;j<6;j++)oculus.box(0,0,.267,2.674,.063,.064,iron,'metal',0,j*PI/6);
 channel(front,l,'gallery',.014,9.713,.707,11.347,2.107);
 for(const s of [-1,1])factoryWindow(front,l,s*4.273,1.117,.078,2.833,6.687);
 const entrance=front.at(.049,0,.172);
 entrance.box(0,3.328,.037,5.267,6.636,.321,iron,'ribs');
 window(entrance,0,5.199,.236,4.97,3.273,.206,0x3e6070);
 doorway(entrance,l,0,.159,.261,4.583,3.311,oldPaint);
 solid(entrance,'gallery.outerDoor',0,0,.206,5.491,7.316,.827,7,iron);
 entrance.box(0,3.982,1.341,7.194,.267,3.073,iron,'metal');
 entrance.box(0,3.979,2.847,7.317,.182,.159,red,'paint');
 if(l<2){
   sign(entrance,l,'cafe',0,3.457,2.323,2.233,.678);
   for(const s of [-1,1]){
     brace(entrance,[s*2.952,4.113,2.683],[s*2.952,6.186,.217],.054,silver);
     entrance.box(2.798*s,3.729,2.302,.077,.536,.082,iron,'metal');
   }
   for(let k=-2;k<=2;k++)entrance.box(k*1.168,5.512,.401,.081,2.871,.073,brass,'brass');
   entrance.box(0,3.801,1.921,5.663,.071,.121,warm,'lit');
 }
 entrance.anchor('galleryEntrance',0,0,1.608,PI,{title:'艺术商店'});
 entrance.anchor('light',0,3.614,1.312,0,{color:0xffce95,power:6.119,reach:5.639});
 for(const k of [-1,0,1]){
   const X=k*6.76;
   side.box(X-3.373,h*.472,.178,.424,h*.934,.431,0xaa5439,'stucco');
   factoryWindow(side,l,X,2.452,.101,3.777,7.517);
   if(k!==0){
     sign(side,l,k===-1?'force':'water',X,6.578,.753,4.573,7.516,iron);
     for(const s of [-1,1]){
       side.box(X+s*1.871,10.633,.391,.129,.194,1.383,iron,'metal');
       side.box(X+s*1.873,10.419,1.023,.373,.217,.343,0xf4b465,'lit');
     }
   }
 }
 if(l===2)return;
 const rear=p.at(0,0,-d*.5,PI);
 for(const k of [-1,0,1])factoryWindow(rear,l,k*4.103,4.986,.124,2.914,5.64);
 serviceBay(rear.at(-.867,0,.17),l,{w:6.783,h:4.227,tint:0x476561});
 manifold(rear,l,{x:5.794,h:10.91,sign:-1,run:1.327});
 const inside=p.at(-w*.5,0,6.764,-PI*.5);
 sign(inside,l,'water',.674,8.17,.259,4.481,5.621);
 for(let j=0;j<2;j++){
   const q=inside.at(-2.704+j*6.172,0,.327);
   q.rod(0,5.773,0,.133,11.303,j===0?red:oldPaint,'metal');
   if(!l)for(let i=0;i<6;i++)q.rod(0,1.312+1.763*i,0,.166,.11,iron,'metal');
 }
 if(!l){
   for(const s of [-1,1])drain(side,l,s*9.343,.281,.337,h-.267,oldPaint);
   cable(side,l,[-9.274,11.027,.379],[9.347,10.819,.441],.71,.031);
 }
}
function theatre(b,l){
 const runs=sites.gallery.seating,n=l===2?6:12;
 const d=(16.5-6.3)/n;
 for(const [j,[a,z]] of runs.entries()){
   const x=(a+z)*.5,w=z-a;
   for(let i=0;i<n;i++){
     const Z=16.5-d*(i+.5),top=H*(i+1)/n;
     b.box(x,top*.5,Z,w,top,d+.003,0xffffff,finish('fairface'));
     if(l<2){
       const breakAt=j===0?2:1;
       for(let k=0;k<breakAt;k++){
         const W=(w-.387)/breakAt;
         const X=x+(k+.5-.5*breakAt)*W;
         b.box(X,top+.022,Z+.119,W-.106,.061,.476,i%3===1?0xba7845:wood,'wood');
         if(!l){
           b.box(X,top+.029,Z+.393,W-.106,.054,.067,0x6b4227,'wood');
           b.box(X,top+.02,Z-.177,W-.107,.059,.082,wood,'wood');
           for(const s of [-1,1])b.box(X+s*W*.434,top+.056,Z+.116,.036,.011,.436,0x775a45,'metal');
         }
       }
       if(i%2===0)b.box(x,top-.123,Z+.437,w-.537,.059,.031,warm,'lit');
     }
   }
   for(let i=0;i<6;i++)solid(b,'gallery.terrace',x,0,16.5-1.7*(i+.5),w,.72*(i+1),1.7,7,0x9e7752);
   b.anchor('bench',x,0,16.121,0,{title:'坐在看台上',action:'sit',seatHeight:.414});
 }
}
function portico(b,l){
 const centre=b.at(4.072,0,5.31);
 const span=7.208;
 for(const s of [-1,1]){
   const X=span*.5*s;
   centre.box(X,1.827,0,.503,3.654,.577,0x973e28,'stucco');
   centre.box(X,.331,.044,.717,.662,.916,0xaa8b6d,'stone');
   centre.box(X,2.849,.076,.617,.217,.726,iron,'metal');
   solid(centre,'gallery.post',X,0,0,.773,3.64,.894,7,rust);
 }
 centre.put(arch(l,.79),0,3.193,0,span,.981,.583,stone,'stone');
 sign(centre,l,'lift',0,3.661,.707,3.37,.731,iron);
 const room=b.at(-9.328,0,1.77);
 room.box(0,1.852,0,19.177,3.704,8.366,faceMeta(1,1,41,2),blockWall());
 solid(room,'gallery.workshop',0,0,0,19.177,3.704,8.366,7,rust);
 centre.anchor('galleryEntrance',0,0,.883,PI,{title:'展览入口'});
 centre.anchor('light',0,2.982,-.963,0,{color:0xffbf78,power:5.627,reach:5.723});
 if(l===2)return;
 const wall=b.at(.377,0,1.672,PI*.5);
 sign(wall,l,'force',1.364,1.847,.041,1.914,2.212);
 sign(wall,l,'water',-1.414,1.847,.041,1.914,2.212);
 for(const s of [-1,1]){
   centre.box(2.867*s,3.503,-3.603,.141,.139,7.158,iron,'metal');
   centre.box(2.867*s,3.431,-3.612,.111,.061,6.931,warm,'lit');
 }
 if(l===0){
   for(let k=0;k<6;k++)centre.box(0,3.504,-.784-k*1.183,7.736,.196,.149,oldPaint,'metal');
   for(const s of [-1,1])centre.box(s*1.431,3.566,.226,.076,.117,.898,iron,'metal');
 }
}
function sculpture(b,l){
 const p=b.at(2.287,0,12.342,-.253);
 p.box(0,.214,0,2.841,.428,2.163,0x807974,'stone');
 p.box(0,.446,0,2.596,.093,1.997,iron,'metal');
 const hoops=[
  [2.057,.114,.161,2.978,3.618,.403,.737,red],
  [2.37,-.313,-.214,3.436,2.783,.248,.763,0xe5742c],
  [2.098,.516,-.109,2.471,3.937,.266,.87,brass]
 ];
 for(const [y,ry,rz,w,h,d,r,tint] of hoops)
   p.put(annulus(l,r),0,y,0,w,d,h,tint,'paint',PI*.5+ry,rz,.22-ry);
 if(!l){
   p.put(annulus(0,.971),0,2.071,.074,2.473,.122,3.327,warm,'lit',PI*.559,.169,.132);
   p.box(.844,.636,.996,.481,.266,.147,brass,'brass',0,0,-.307);
   for(let i=0;i<4;i++)p.box(.846,.582+i*.031,1.068,.319,.012,.021,iron,'paint',0,0,-.307);
 }
 solid(p,'gallery.mobile',0,0,0,2.994,3.831,2.498,7,red);
 p.anchor('light',-.431,.893,1.323,0,{color:0xff9855,power:2.393,reach:3.861});
}


import {kiln,stack} from './masonry.js';
function chimney(b,l,x,z,base,h,r0,r1,major=true){
 const p=b.at(x,base,z);
 put(p,stack(l,r0,r1,h),0xffffff,kiln());
 const radius=y=>r0+(r1-r0)*y/h;
 const rim=2*r1;
 drum(p,l,0,h+.091,0,rim+.773,.514,rim+.773,0x8b442f,'stucco');
 drum(p,l,0,h+.433,0,rim+.941,.256,rim+.941,stone,'stone');
 drum(p,l,0,h+.603,0,rim-.169,.103,rim-.169,black,'grate');
 for(let j=0;j<(l===2?3:7);j++){
   const y=h*(1.-.746*j/(l===2?3:7))-.831,w=2*radius(y)+.163;
   if(l===0)drum(p,l,0,y,0,w,.126,w,iron,'metal');else p.rod(0,y,0,w*.5,.126,iron,'metal');
 }
 const gallery=h-2.674,R=radius(gallery)+.974;
 ring(p,l,0,gallery,0,2*R,.183,2*R,iron,'metal',.531);
 if(l===2)return;
 ring(p,l,0,gallery+1.027,0,2*R,.087,2*R,silver,'metal',.972);
 const n=l===0?17:9;
 for(let j=0;j<n;j++){
   const side=p.at(0,0,0,TAU*j/n);
   side.box(0,gallery+.513,R-.053,.057,1.027,.059,iron,'metal');
   if(!l&&j%2===0)brace(side,[0,gallery-.793,radius(gallery)],[0,gallery,R-.183],.061,iron);
 }
 if(major){
   for(const s of [-1,1]){
     const X=s*.438;
     p.rod(X,h+.948,0,.069,.916,iron,'metal');
     p.rod(X,h+1.42,0,.134,.194,0xff6243,'lit');
   }
   const ladder=p.at(0,0,0,-.631);
   const Y=4.246,yTop=gallery+.967;
   for(const s of [-1,1])brace(ladder,[s*.346,Y,radius(Y)+.191],[s*.346,yTop,radius(yTop)+.22],.037,steel);
   if(!l){
     const count=Math.floor((yTop-Y)/.298);
     for(let j=0;j<count;j++){
       const y=Y+j*.298;
       ladder.rod(0,y,radius(y)+.206,.027,.773,steel,'metal',0,PI*.5);
       if(j%5===0)ring(ladder,1,0,y,radius(y)+.388,.973,.053,.769,iron,'metal',.909);
     }
     for(const s of [-1,1])brace(ladder,[s*.346,Y,radius(Y)+.656],[s*.346,yTop,radius(yTop)+.617],.025,iron);
   }
 }else if(!l){
   p.rod(0,h+.923,0,.123,.872,oldPaint,'metal');
   p.rod(0,h+1.366,0,.149,.171,red,'lit');
 }
}
function ducts(b,l){
 const p=b.at(22.432,0,-2.674,PI*.5);
 const tankY=7.836;
 for(const k of [-1,1]){
   const X=k*1.97;
   p.rod(X,tankY*.5,1.117,1.181,tankY,oldPaint,'ribs',0,0,!l);
   p.put(lantern('炉光气仓',[[0,1],[.298,.925],[.839,.412],[1,.167]],l?8:16),X,tankY+.479,1.117,2.423,.958,2.423,0x56716f,'metal');
   p.rod(X,.37,1.117,1.373,.74,0x877671,'stone');
   solid(p,'gallery.tank',X,0,1.117,2.432,8.323,2.428,7,oldPaint);
   if(l===2)continue;
   for(let j=0;j<4;j++)p.rod(X,1.733+j*1.873,1.117,1.217,.145,j===1?red:silver,'metal',0,0,!l);
   p.rod(X,8.891,1.117,.172,.459,iron,'metal');
 }
 balustrade(p,l,-.832,1.921,.832,1.921,6.179,true);
 if(l===2)return;
 p.rod(0,9.079,1.117,.201,4.289,0x996448,'metal',0,PI*.5);
 p.box(0,6.134,1.228,4.037,.176,1.449,iron,'grate');
 if(!l){
   for(let k=0;k<3;k++){
     const y=5.832+k*.371;
     const lines=[[-4.047,.117,1.793],[-4.047,y-.834,1.793],[-3.981,y-.119,1.793],[-3.746,y,1.793],[-3.378,y,1.727],[-2.982,y,1.446]];
     put(p,tube('炉光回水 '+k,lines,.093,19,8),k===1?rust:steel,'metal');
   }
   for(let k=0;k<3;k++)p.box(-4.047,1.244+k*1.691,1.793,.228,.134,.347,iron,'metal');
 }
}
export function gallery(b,l,seed){
 turbineHall(b,l,seed);eastWing(b,l,seed);
 theatre(b,l);portico(b,l);sculpture(b,l);
 chimney(b,l,-16.133,-5.549,10.01,17.403,2.118,1.458);
 chimney(b,l,-12.161,-10.887,10.05,10.717,1.326,.833,false);
 ducts(b,l);
 exhibition(b,l,seed);
}


function exhibition(b,l,seed){
 const q=b.at(-7.8,H,-2.177);
 q.box(0,1.459,.039,5.711,2.919,.381,iron,'grate');
 doorway(q,l,0,.164,.276,4.206,2.373,oldPaint);
 q.box(0,2.852,.651,6.117,.226,1.716,iron,'metal');
 q.box(0,2.836,1.508,6.168,.117,.133,red,'paint');
 q.box(0,2.712,1.171,4.912,.076,.078,0xffba6c,glowTube());
 solid(q,'gallery.turbinePortal',0,0,.181,5.733,2.89,.743,7,0x594335);
 q.anchor('galleryEntrance',0,0,1.912,PI,{title:'展览平台'});
 for(const s of [-1,1]){
   const X=s*2.551;
   q.box(X,1.393,.267,.388,2.774,.366,oldPaint,'metal');
   if(l!==2)q.box(X,1.524,.479,.089,1.737,.091,0xffb77a,glowTube());
 }
 if(l===2)return;
 q.anchor('light',0,2.573,1.344,0,{fixture:'neon',power:4.594,reach:4.723,color:0xffa457});
 for(const [j,X] of [-15.782,-11.751,-3.688,4.371].entries()){
   const p=b.at(X,0,-2.02);
   p.box(0,10.854,.502,.123,.186,1.123,iron,'metal');
   p.box(0,10.749,.968,.451,.282,.441,iron,'metal',0,0,-.28);
   p.box(0,10.627,.921,.367,.094,.317,warm,glowTube(),0,0,-.28);
   p.anchor('light',0,10.396,1.029,PI,{fixture:'street',tilt:.168,power:7.336,reach:8.472,color:0xff9850});
   if(!l)brace(p,[0,11.39,.043],[0,10.931,.929],.038,steel);
 }
 const artist=b.at(-1.84,0,-1.688);
 const width=2.178;
 sign(artist,l,'force',0,8.452,.076,width,3.647,iron);
 for(const s of [-1,1]){
   artist.box(s*width*.413,10.587,-.133,.153,.152,.973,iron,'metal');
   if(l===0)brace(artist,[s*.89,11.172,-.474],[s*.91,10.616,.189],.046,iron);
 }
 b.anchor('light',-16.132,15.193,-2.203,PI,{fixture:'street',tilt:2.873,color:0xff9455,power:6.961,reach:11.467});
 b.box(-16.132,14.691,-2.336,.411,.277,.437,iron,'metal',0,0,-.257);
 b.box(-16.132,14.846,-2.389,.336,.067,.352,0xff9266,glowTube(),0,0,-.257);
 brace(b,[-16.132,14.573,-2.413],[-16.132,13.484,-4.019],.084,iron);
 b.anchor('light',11.578,8.721,10.557,PI,{fixture:'street',color:0xff9a57,power:7.076,reach:8.184,tilt:.237});
 b.anchor('light',18.369,8.741,10.44,PI,{fixture:'street',color:0xffb876,power:7.079,reach:8.617,tilt:.236});
 b.anchor('light',7.41,9.162,2.645,PI*.5,{fixture:'neon',color:0x738eff,power:5.816,reach:5.619});
 b.anchor('light',4.121,3.232,5.069,0,{color:0xffc997,power:7.29,reach:5.643,fixture:'street',tilt:.021});
 const focal=b.at(15.054,0,9.629);
 for(const s of [-1,1]){
   const X=s*3.437;
   focal.box(X,9.213,.176,.119,.348,.661,iron,'metal');
   focal.box(X,8.641,.597,.491,.217,.329,silver,'metal',0,0,-.239);
   focal.box(X,8.517,.561,.397,.061,.247,warm,glowTube(),0,0,-.239);
   if(!l)brace(focal,[X,9.417,.051],[X,8.671,.554],.043,iron);
 }
 const stone=finish('guide');
 b.box(4.061,.022,9.217,.361,.018,16.937,0xe8af7e,stone);
 b.box(-7.817,H+.016,2.687,.431,.024,6.479,0xebb476,stone);
 b.box(-7.821,H+.022,5.797,2.159,.017,.513,0xf1bd87,finish('alert'));
 const south=b.at(-24.46,0,-.729,-PI*.5);
 south.box(.924,1.947,0,5.072,3.527,.188,iron,'metal');
 sign(south,l,'water',1.851,1.92,.261,2.313,2.449);
 south.box(-.453,2.284,.106,1.281,2.211,.253,oldPaint,'ribs');
 if(!l){
   for(let j=0;j<6;j++)south.box(-.48,1.56+.29*j,.249,1.1,.126,.152,iron,'metal',0,0,.289);
   for(const [j,x] of [-16.408,-13.103,-2.412].entries()){
     for(const k of [2,5,9]){
       const y=(k+1)*.36,z=16.5-(k+.5)*.85;
       const w=j===2?2.967:2.612;
       const p=b.at(x,y,z);
       p.box(0,.259,-.198,w,.212,.059,k===2?oldPaint:wood,'wood',0,0,-.111);
       p.box(0,.39,-.221,w,.032,.083,brass,'brass');
       for(const s of [-1,1])brace(p,[s*w*.421,.034,-.093],[s*w*.421,.329,-.227],.032,iron);
     }
   }
   const duct=b.at(22.432,0,-2.674,PI*.5);
   for(const y of [1.241,2.937,4.612]){
     duct.box(-4.047,y,.574,.124,.114,2.743,iron,'metal');
     duct.box(-4.047,y,-.668,.441,.491,.153,silver,'metal');
   }
 }
}

