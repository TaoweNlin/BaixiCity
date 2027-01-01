import {C,pi,qpi,tau,seeded,gable,arch} from './frame.js';
import {windowBay,service,spine,frame,display,board,insetDoor,pendant,bulb,condenser,louvre,tube} from './bits.js';
import {planter,pot,sprig,vine,bouquet} from './garden.js';

const fir=0x16483e,sage=0x347f69,olive=0x67734b,stone=0xf0dac2,cream=0xffedc6,coral=0xd4474a;
const tiles=[0xb84937,0xba4931,0xc84e3a,0xc15d38,0xdb6542,0xb94f36,0xbe5c45];
const X=-2.468,T=4.062,Q=.643;

function shopBay(f,x){
 const l=f.lod;
 f.box(x,.29,3.511,2.472,.572,.393,C.rust,'slate');
 f.box(x,.609,3.626,2.57,.113,.384,cream,'stone');
 f.box(x,3.051,3.49,2.562,.409,.386,stone,'ceramic');
 if(l===2){
   f.art('flowerBay',x,1.724,3.585,2.465,2.17,0,0,0xa6a199);
   f.face(x,1.724,3.601,.049,2.17,fir);return;
 }
 f.glass(x,1.719,3.556,2.438,2.196);
 frame(f,x,1.743,3.583,2.466,2.306,.096,.161,fir,'wood');
 for(const dx of [-.404,.404])f.box(x+dx,1.741,3.58,.052,2.216,.112,sage,'wood');
 f.box(x,2.287,3.565,2.323,.079,.121,fir,'wood');
 f.box(x,.731,3.432,2.312,.136,.337,C.wood,'wood');
 f.box(x,1.565,3.121,2.286,.088,.609,C.wood,'wood');
 f.box(x,.669,2.749,2.35,1.249,.492,C.ochre,'wood');
 const r=seeded((x+6)*93);
 if(!l)for(let j=0;j<4;j++){
   pot(f,x+.544*(j-1.5),1.621,3.125,.459+r()*.227,r,r.pick(bouquet),j%2?C.pale:C.rust);
   f.cone(x+.551*(j-1.5),1.106,3.254,.196,.57,.69,j%2?C.brass:sage,'paint');
 }
 f.card('rose',x,2.415,3.652,.419);
}
function greenhouse(f){
 const l=f.lod;
 const x=4.038;
 f.box(x,1.627,-2.064,4.819,3.244,4.592,fir,'ceramic');
 f.box(x,.172,1.977,4.847,.338,3.603,0xcd8154,'slate');
 f.box(x,.397,3.613,4.839,.217,.276,C.wood,'wood');
 f.box(x,.579,3.66,4.921,.081,.339,fir,'metal');
 f.box(6.327,.414,1.955,.289,.481,3.475,0xaa533b,'slate');
 if(l===2){
   f.art('winterBay',x,1.874,3.662,4.828,2.759,0,0,0xb0bbb9);
   for(let j=-2;j<=2;j++)f.face(x+j*1.052,1.858,3.716,.067,2.743,fir);
   f.face(6.382,1.893,1.971,3.416,2.712,fir,'glass',qpi);
 }else{
   f.art('roomFlora',x,1.687,.263,4.736,3.024);
   f.glass(x,1.889,3.659,4.831,2.68);
   f.glass(6.389,1.886,1.965,3.372,2.697,qpi);
   for(let i=0;i<=5;i++){
     const u=x+4.731*(i/5-.5);f.box(u,1.886,3.673,i===0||i===5?.113:.059,2.78,.102,fir,'metal');
     if(!l)f.box(u+.029,1.886,3.723,.016,2.745,.018,C.brass,'brass');
   }
   for(let i=0;i<4;i++)f.box(6.382,1.893,.286+i*.863,.103,2.726,.056,fir,'metal');
   for(const y of [.577,2.536,3.197]){
     f.box(x,y,3.669,4.834,.097,.126,fir,'metal');
     f.box(6.392,y,1.948,.133,.097,3.49,fir,'metal');
   }
   if(!l)for(let i=0;i<5;i++)f.box(x+.946*(i-2),2.863,3.697,.049,.994,.058,C.brass,'brass',0,i%2?.974:-.974);
   const r=seeded(442);
   for(let j=0;j<3;j++){
     const y=1.691-.579*j,z=.866+j*.938;
     f.box(x,y,z,4.31,.087,.741,C.wood,'wood');
     f.box(x,y-(j===2?.132:.347),z-.191,4.233,j===2?.242:.644,.077,fir,'wood');
     for(let i=0;i<5;i++){
       const u=x+(i-2)*.854;
       if(l)f.gem(u,y+.489,z,.659,.973,.651,r.pick([olive,sage,0x5b813c]),'leaf',r()*pi);
       else if(j===0){
         f.cone(u,y+.278,z,.233,.48,.761,i%2?olive:C.cream,'paint',8);
         sprig(f,u,y+.49,z,.844,r,0xf48376,i%2===0);
       }else pot(f,u,y+.048,z,.556+r()*.356,r,r.pick(bouquet),r.pick([C.silver,C.cream,C.rust]),i!==1);
     }
   }
   f.art('floratag',x-.827,.793,3.777,2.107,.271);
   f.box(x-.827,.788,3.732,2.188,.373,.077,fir,'metal');
   for(let j=0;j<3;j++)pendant(f,x+(j-1)*1.409,2.836,2.144,.416,C.ochre);
 }
 const east=f.at(6.454,0,-1.994,qpi);
 windowBay(east,.218,1.927,2.913,1.491,olive,3,true,true);
 east.box(0,.264,.086,4.49,.528,.199,C.rust,'slate');
 if(l!==2){
   planter(east,-.043,.057,.433,2.941,57,[0xe45752,0xffbf93]);
   spine(east,2.073,.051,3.211,.164,.067,C.rust,3);
 }
}
function flowerStand(f){
 const l=f.lod;
 if(l===2){
   f.box(4.843,.287,4.255,2.55,.571,.669,C.wood,'wood');
   for(const x of [-5.517,-4.436,.931,4.071,5.479])f.gem(x,x>2?.981:.589,4.371,1.064,.917,.769,sage,'leaf');
   return;
 }
 const r=seeded(3051);
 // Street stock is deliberately clustered on one edge to leave the door clear.
 for(const [x,z,s,dy] of [[-5.728,4.35,.99,0],[-5.001,4.024,.863,.26],[-4.556,4.572,.706,0],
   [-3.971,4.174,.696,0],[-5.529,4.846,.577,0],[.429,4.266,.886,0],[1.149,4.005,.76,.161]]){
   if(dy)f.box(x,dy*.5,z,.662,dy,.631,C.ochre,'wood');
   pot(f,x,dy,z,s,r,r.pick(bouquet),r.pick([C.rust,0x65643f,C.wheat,C.silver]));
 }
 board(f,-.514,4.618,'seeds',C.wood);
 const b=f.at(4.88,0,4.284,-.036);
 b.box(0,.511,0,2.677,.14,.679,C.ochre,'wood');
 b.box(0,.286,0,2.487,.377,.613,C.wood,'wood');
 for(const s of [-1,1])b.box(s*1.222,.281,0,.105,.56,.652,fir,'metal');
 for(let i=0;i<4;i++)pot(b,(i-1.5)*.626,.584,.019,.638+r()*.188,r,r.pick(bouquet),i%2?C.rust:C.cream);
 if(!l){
   b.art('pot',0,.33,.321,1.036,.291);
   f.disc(-5.731,.456,4.694,.113,.022,cream,'paint',12);
   for(const [x,z,y] of [[-5.662,4.34,1.165],[4.294,4.287,1.359],[1.154,4,1.077]]){
     f.beam([x,y-.576,z],[x+.061,y,z+.254],.012,C.wood,'wood');
     f.box(x+.069,y,z+.251,.24,.134,.022,C.cream,'paint',0,.07);
     f.art('pot',x+.068,y,z+.271,.226,.122,0,.072);
   }
 }
}
function base(f){
 const l=f.lod;
 f.box(X,1.621,-1.985,8.121,3.242,4.746,stone,'ceramic');
 f.box(X,.083,1.917,8.09,.161,3.427,C.stone,'stone');
 f.box(-6.331,1.61,1.944,.394,3.214,3.28,stone,'ceramic');
 f.box(1.399,1.616,1.964,.387,3.227,3.227,stone,'ceramic');
 f.box(X,3.186,1.973,8.08,.099,3.286,cream,'wood');
 if(l!==2)f.art('roomFlora',X,1.704,.398,7.777,2.859);
 for(const k of [-1,1]){
   f.box(X+k*1.269,1.606,3.14,.313,3.193,1.006,stone,'stone');
   f.box(X+k*1.269,.372,3.279,.36,.744,.817,C.rust,'slate');
   f.box(X+k*1.269,2.63,3.381,.423,.143,.639,C.wheat,'stone');
 }
 shopBay(f,-5.052);shopBay(f,.021);
 f.box(X,1.587,1.546,2.217,3.157,.127,olive,'ribs');
 if(!l)f.art('bloom',X,1.642,1.619,.922,1.392);
 insetDoor(f,X,3.219,2.233,fir,C.brass,.116,2.42);
 f.box(X,.009,3.527,2.328,.017,.714,0x997e60,'textile');
 f.box(X,2.849,3.187,2.284,.612,.134,fir,'wood');
 if(l!==2){
   f.put(arch(l,.799),X,2.913,3.354,2.214,.742,.248,cream,'stone');
   for(let j=1;j<6;j++){
     const t=j*pi/6;
     f.beam([X,2.544,3.302],[X+.963*Math.cos(t),2.544+.633*Math.sin(t),3.302],.023,C.brass,'brass');
   }
   f.card('rose',X,2.628,3.501,.461);
   for(const k of [-1,1])bulb(f,X+1.29*k,2.184,3.899,.137,C.light);
 }
 greenhouse(f);
 flowerStand(f);
 const west=f.at(-6.535,0,-.311,-qpi);
 west.box(0,.307,.049,7.901,.603,.128,C.rust,'slate');
 for(const x of [-1.736,1.694]){
   windowBay(west,x,1.97,1.819,1.568,fir,2,true);
   if(l!==2)for(const k of [-1,1]){
     west.box(x+1.241*k,1.971,.091,.481,1.601,.131,sage,'wood');
     if(!l)west.box(x+1.239*k,1.971,.174,1.424,.448,.043,fir,'ribs',0,qpi);
   }
 }
 if(l!==2){
   spine(west,3.552,.046,3.241,.177,.069,C.rust,3);
   planter(west,1.361,.061,.352,3.293,931,[0xea6377,0xffca47]);
   display(west,-.031,1.751,.106,.575,.951,'bloom',C.wood);
   vine(west,-1.234,2.92,.328,2.889,.853,736);
 }
 service(f.at(-.107,0,-4.373,pi),{w:12.767,c:fir,wood:true,side:-1});
 if(l!==2)planter(f.at(0,0,-4.39,pi),1.373,.031,.412,2.936,837,[0xff9559,0xffb8a1]);
}


function roof(f){
 const l=f.lod,r=seeded(782);
 const a=Math.atan2(2.873,4.538),span=Math.hypot(4.538,2.873);
 f.put(gable(),X,5.457,-.368,8.162,2.607,8.063,stone,'ceramic');
 f.box(X,3.743,-.37,8.162,1.029,8.077,stone,'ceramic');
 // Eave, bargeboard, terracotta rolls and water courses. Faces keep
 // their cross-section all the way to the ridge, including the rear.
 for(const k of [-1,1]){
   const s=f.at(X,6.864,-.328,0,-k*a);
   s.box(k*span*.5,0,0,span+.036,.167,9.171,tiles[2],'paint');
   s.box(k*(span-.079),-.123,0,.172,.261,9.213,C.wood,'wood');
   s.box(k*(span-.052),-.034,0,.217,.141,9.258,C.rust,'paint');
   if(l===2)continue;
   for(const side of [-1,1]){
     s.box(k*span*.5,-.137,4.549*side,span+.112,.267,.211,C.wood,'wood');
     s.box(k*span*.5,-.126,4.658*side,span+.112,.177,.029,C.wheat,'paint');
     s.box(k*span*.5,.023,4.672*side,span+.106,.124,.062,tiles[3],'paint');
   }
   const count=l?8:27;
   for(let j=0;j<count;j++){
     const z=(j/(count-1)-.5)*8.952;
     s.beam([k*.06,.094,z],[k*(span+.012),.094,z],l?.05:.069,r.pick(tiles),'paint',!l);
   }
   if(!l){
     for(let j=0;j<13;j++)s.box(k*(j+.5)*span/13,.086,0,span/13-.018,.063,9.078,r.pick(tiles),'paint',0,k*.044);
     for(let j=0;j<10;j++){
       const z=.931*j-4.188;
       s.box(k*(span-.284),-.239,z,.751,.133,.112,C.wood,'wood');
     }
   }
 }
 f.rod(X,6.931,-.317,.166,9.297,C.rust,'paint',qpi,0,12);
 if(!l)for(let j=0;j<16;j++)f.rod(X,6.918,-4.797+.603*j,.176,.042,tiles[2],'paint',qpi,0,12);
 f.box(X-1.861,5.664,-2.907,.832,2.127,.721,C.rust,'slate');
 f.box(X-1.861,6.722,-2.907,.953,.141,.866,cream,'stone');
 f.box(X-1.861,6.9,-2.907,.76,.302,.603,fir,'grate');
 f.box(X-1.861,7.054,-2.907,.949,.097,.791,C.rust,'paint');
}
function winter(f){
 const l=f.lod,x=4.039,center=-.308;
 for(const k of [-1,1])f.box(x+2.46*k,3.295,center,.216,.165,8.55,fir,'metal');
 f.put(gable(),x,4.102,center,5.149,1.533,8.572,l===2?0x41696d:0xffffff,l===2?'glass':'pane');
 const span=Math.hypot(2.581,1.539);
 const slope=Math.atan2(1.539,2.581);
 f.box(x,4.882,center,.164,.151,8.978,C.ochre,'metal');
 for(const k of [-1,1]){
   const s=f.at(x,4.862,center,0,-k*slope);
   s.box(k*span*.5,.015,4.37,span+.104,.142,.132,fir,'metal');
   s.box(k*span*.5,.015,-4.361,span+.101,.141,.117,fir,'metal');
   if(l===2)continue;
   s.box(k*span*.526,.031,0,.057,.076,8.831,C.brass,'brass');
   s.box(k*span,.013,0,.102,.092,8.911,fir,'metal');
   const n=l?5:11;
   for(let j=1;j<n;j++)s.box(k*span*.5,.033,8.69*(j/n-.5),span+.063,.089,.059,fir,'metal');
 }
 if(l!==2){
   for(const k of [-1,1]){
     const p=f.at(x,3.369,center+4.314*k,k===1?0:pi);
     p.box(0,.702,0,.082,1.463,.127,fir,'metal');
     p.box(0,-.044,0,5.127,.172,.126,fir,'metal');
     p.beam([-1.529,0,0],[0,1.385,0],.031,C.brass,'brass');
     p.beam([1.529,0,0],[0,1.385,0],.031,C.brass,'brass');
     for(const i of [-1,1])p.box(i*1.17,.39,0,.049,.78,.074,fir,'metal');
     p.card('rose',0,.468,.081,.553);
   }
   vine(f,4.136,3.248,3.927,4.57,.709,366);
   f.box(x,3.284,3.939,5.116,.12,.169,fir,'metal');
   f.box(x,3.212,3.943,4.935,.032,.14,C.light,'bulb');
 }
}
function loft(f){
 const l=f.lod;
 roof(f);winter(f);
 f.box(X,4.317,3.829,5.992,1.049,.326,fir,'wood');
 f.box(X,4.317,4.001,5.847,.91,.056,sage,'paint');
 f.box(X,4.331,4.037,5.757,.854,.042,fir,'paint');
 f.box(X,3.683,3.876,5.296,.342,.209,fir,'wood');
 f.art('floratag',X,3.697,3.989,5.139,.293);
 if(l===0)f.lettering('茜庭花房',X,4.33,4.095,.759,.633,.069,.993,0xb89661);
 else f.art('flora',X,4.328,4.073,4.273,.722);
 for(const k of [-1,1]){
   f.disc(X+2.39*k,4.319,4.084,.169,.056,C.gold,'brass',10);
   const x=X+2.509*k;
   f.box(x,3.241,4.113,2.557,.077,1.143,sage,'textile',0,0,.323);
   f.box(x,3.022,4.633,2.578,.235,.091,fir,'textile');
   if(l===2){
     for(const k of [-1,0,1])f.face(x+.736*k,3.027,4.691,.347,.223,cream);
     continue;
   }
   for(let j=-3;j<=3;j++){
     const ox=x+.369*j;
     if(j%2===0){
       f.box(ox,3.284,4.128,.363,.013,1.119,cream,'textile',0,0,.323);
       f.box(ox,3.013,4.685,.363,.218,.018,cream,'textile');
     }
     f.disc(ox,2.953,4.655,.18,.049,j%2===0?cream:fir,'textile',10);
   }
   f.box(x,3.436,3.608,2.711,.086,.174,C.wood,'wood');
   for(const j of [-1,1])f.beam([x+j*1.111,3.051,4.537],[x+j*1.111,3.174,3.613],.031,C.wood,'metal');
 }
 const front=f.at(X,0,3.688),rear=f.at(X,0,-4.426,pi);
 for(const p of [front,rear]){
   p.disc(0,5.613,.029,.598,.179,C.wood,'wood',l===2?10:22);
   p.disc(0,5.613,.131,.514,.056,C.light,'bulb',l===2?10:22);
   if(l===2)continue;
   p.ring(0,5.613,.155,.541,.111,.904,cream,'paint');
   p.box(0,5.611,.181,.056,.982,.066,fir,'wood');
   p.box(0,5.611,.181,.951,.052,.071,fir,'wood');
   for(const k of [-1,1]){
     p.box(k*1.153,5.088,.074,.109,1.516,.117,C.wood,'wood');
     p.beam([k*.511,6.081,.071],[k*2.623,4.691,.071],.067,C.wood,'wood');
   }
   p.box(0,4.887,.061,5.745,.123,.132,C.wood,'wood');
 }
 if(l===2)return;
 const west=f.at(-6.558,0,-.361,-qpi);
 west.box(0,3.502,.061,8.221,.124,.161,C.wood,'wood');
 vine(west,1.413,3.718,.171,3.772,.535,447);
 rear.box(0,3.513,.071,8.173,.116,.163,C.wood,'wood');
 rear.box(0,3.924,.072,8.174,.113,.147,C.wood,'wood');
 for(const j of [-2,0,2])rear.box(j,3.803,.083,.111,.902,.114,C.wood,'wood');
 if(!l){
   f.box(1.512,3.372,3.572,.115,.571,.179,C.wood,'wood');
   f.box(1.512,3.538,4.066,.121,.114,1.312,C.wood,'wood');
   for(const i of [-1,1])f.box(1.512+.22*i,3.454,4.643,.041,.46,.058,C.brass,'brass');
   vine(f,-5.701,3.671,3.797,1.128,.974,612);
 }
}
function emblem(f){
 const l=f.lod;
 f.disc(0,0,0,.624,.176,fir,'wood',l===2?10:20);
 if(l){f.card('rose',0,0,.109,1.109);return;}
 f.ring(0,0,.101,.591,.076,.932,C.brass,'brass');
 f.disc(0,0,.102,.51,.058,cream,'paint',24);
 for(let i=0;i<7;i++){
   const p=f.at(0,0,0,0,tau*i/7);
   p.ball(0,.266,.175,.231,.371,.173,i%2?coral:0xf47969,'paint',0,.218,0,8);
 }
 f.ball(0,0,.229,.279,.279,.149,C.gold,'bulb');
}
export function florist(){
 return {ground:base,upper:loft,features:[{name:'rose',build:emblem,locations:[[1.512,3.511,4.798]]}]};
}

