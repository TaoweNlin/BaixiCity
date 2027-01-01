import {PI,TAU,seeded,ivory,pearl,smoke,silver,navy,black,gold,bronze,warm,frost,window,round,drum,ring,brace,compass,antenna} from '../skyline/kit.js';
import {arch,lantern} from '../skyline/forms.js';
import {faceMeta,blockWall,shopGlass} from '../../blocks/skin.js';
import {finish} from '../../../pipeline/finish.js';
import {solid} from './access.js';
import {doorway,drain,pot,cable} from '../habitat/life.js';
import {condenserBank,serviceBay,manifold} from '../habitat/service.js';
import {put,sail,wavePoint,fascia,portEnd,slat,tube} from './geometry.js';
import {sign,channel,print} from './graphics.js';
import {DoubleSide} from 'three';
import {glowTube} from '../../../library/letters.js';
let atrium;
function roofGlass(){
 if(!atrium){
   atrium=shopGlass().clone();atrium.side=DoubleSide;
 }
 return atrium;
}

const H=5.76,white=0xf3f1e6,teal=0x1a6f7a,sea=0x245572,lightBlue=0x7896a7,amber=0xffbe64;
const wood=0xa96c3b,copper=0xba8756;
function sailRoof(b,l){
 for(let i=0;i<5;i++){
   if(i===1||i===3){
     // Through-skylights interrupt the solid roof, and a perforated rail
     // prevents a continuous black strip from reading as an open seam.
     put(b,sail(l,i),0xffffff,roofGlass());
     continue;
   }
   put(b,sail(l,i),white,'paint');
   put(b,sail(l,i,true),i===2?0x92a7a6:0xc58a56,i===2?'metal':'wood');
 }
 for(const v of [-1,1]){
   put(b,fascia(l,v,-.143,.694,0),white,'ceramic');
   put(b,fascia(l,v,.008,.146,.073),teal,'metal');
   put(b,fascia(l,v,.157,.259,.079),0x96eee5,glowTube());
   if(l===0){
     put(b,fascia(l,v,.579,.698,.082),white,'paint');
   }
   put(b,portEnd(l,v),white,'ceramic');
 }
 if(l<2)for(const [j,v] of [-.727,-.61,.122,.253].entries()){
   put(b,fascia(l,v,-.052,.761,0),0x7896a2,'metal');
   if(!l)put(b,fascia(l,v,-.051,.75,j%2===0?-.013:.013),0x4b6776,'metal');
 }
 // A shallow aluminium rib follows the whole projection, tapering into
 // the edge. The deeper V struts below terminate on structural bays.
 const ribs=[26,12,6][l];
 for(const v of [[-.727,-.61],[.122,.253]])for(let i=1;i<ribs;i++){
   const u=(i/ribs-.5)*1.974;
   brace(b,wavePoint(u,v[0],.016),wavePoint(u,v[1],.053),l===2?.174:.076,white);
 }

 for(let i=0;i<=ribs;i++){
   const u=(i/ribs-.5)*1.964;
   if(l===2)continue;
   put(b,slat(l,u,-1,1,-.071,.0063,-1),i%3===0?white:copper,'metal');
   put(b,slat(l,u,-1,1,.739,.0048),white,'metal');
   if(l===0&&i%3===1)put(b,slat(l,u+.011,.288,.989,-.078,.0036,-1),warm,'lit');
 }
 // Long-spanning purlins visible from the public corridor.
 if(l===0)for(const v of [-.88,-.394,-.124,.562,.878]){
   const pts=Array.from({length:25},(_,i)=>wavePoint(i/12-1,v,-.126));
   put(b,tube('白浪檩条 '+v,pts,.104,44,6),white,'metal');
 }
 for(const s of [-1,1]){
   for(const [j,x] of [4.494,21.776].entries()){
     const z=j?1.959:2.264;
     const X=x*s;
     b.rod(X,H+1.472,z,.294,3.036,white,'paint',0,0,!l);
     b.rod(X,H+.149,z,.436,.297,0xa6a7a0,'stone');
     solid(b,'terminal.stanchion',X,H,z,.706,4.286,.706);
     for(const [k,du,dv] of [[0,.148,.767],[1,-.084,.762],[2,.105,-.341],[3,-.092,-.689]]){
       if(l===2&&k>1)continue;
       const to=wavePoint(X/29.55+s*du,dv,.087);
       const A=[X,H+2.697,z];
       b.line(A,to,k<2?.178:.135,white,'metal',l>0);
       if(l===0){
         const joint=A.map((v,i)=>v+(to[i]-v)*.792);
         const upper=joint.map((v,i)=>v+(to[i]-v)*.184);
         b.line(joint,upper,k<2?.202:.164,silver,'metal');
       }
     }
     if(l<2){
       b.rod(X,H+2.631,z,.346,.164,copper,'brass');
       b.rod(X,H+2.762,z,.327,.08,warm,'lit');
     }
   }
 }
}
function concourse(b,l,side,seed){
 const x=14.918*side,z=-3.116,w=17.704,d=16.164,front=z+d*.5;
 const p=b.at(x,0,z);
 const west=side<0;
 const trim=west?teal:0x246582;
 const skin=west?0x3e7581:0x456982;
 solid(p,'terminal.foyer',0,0,0,w,H-.077,d,7,0x6f8e8e);
 p.box(0,.289,0,w+.044,.578,d+.034,0xffffff,finish('fairface'));
 window(p,0,2.841,0,w,4.603,d,skin);
 p.box(0,4.884,0,w+.242,.493,d+.237,trim,'metal');
 const a=b.at(x,0,front);
 const hall=a.at(-2.46*side,0,0);
 hall.box(0,2.346,.23,6.762,4.593,.632,navy,'ribs');
 hall.box(0,3.807,.546,7.243,.577,.213,trim,'paint');
 if(l===2){
   hall.box(0,1.727,.579,4.384,3.373,.117,0x366074,'glass');
 }else{
   doorway(hall,l,0,.131,.602,4.406,3.167,silver);
   hall.box(0,3.516,1.151,6.017,.208,1.774,white,'paint');
   hall.box(0,3.504,2.019,6.095,.109,.091,trim,'metal');
   sign(hall,l,'gate'+(west?0:1),0,4.234,.779,3.595,.802,trim);
   for(const u of [-1,1]){
     hall.box(u*3.09,1.718,.598,.284,3.436,.317,white,'ceramic');
     hall.box(u*2.763,1.422,.589,.062,2.264,.149,warm,'lit');
     if(!l)brace(hall,[2.642*u,3.626,1.991],[2.642*u,4.529,.843],.031,silver);
   }
 }
 solid(hall,'terminal.reader',-2.583,0,1.234,.38,1.617,.483,5,smoke);
 solid(hall,'terminal.entry',0,0,.424,6.825,3.677,.917,7,0x3e5264);
 hall.anchor('foyer',0,0,2.042,PI,{title:west?'出发厅':'到达厅'});
 hall.anchor('light',0,3.349,1.725,0,{color:0xffcf92,power:4.862,reach:5.811});
 const n=west?7:8;
 if(l<2){
   for(const side of [-1,1]){
     const q=p.at(w*.5*side,0,0,side*PI*.5);
     for(let j=0;j<=6;j++)q.box(d*(j/6-.5),2.661,.041,.121,4.273,.138,smoke,'metal');
     q.box(0,1.187,.062,d,.103,.118,trim,'metal');
     q.box(0,3.551,.088,d,.153,.176,white,'ceramic');
   }
   for(let j=0;j<=n;j++){
     const X=(j/n-.5)*w;
     if(Math.abs(X+2.46*side)>3.568)a.box(X,2.623,.072,.121,4.339,.142,white,'metal');
   }
   sign(a,l,west?'departures':'map',side*4.418,2.279,.203,2.562,2.331);
   if(!l){
     const controls=hall.at(-2.583,0,1.234);
     controls.box(0,.782,0,.207,1.546,.313,silver,'metal');
     controls.box(0,1.653,.018,.359,.261,.377,smoke,'paint',0,0,-.273);
     controls.box(0,1.704,.161,.249,.07,.281,0x7ff1b7,'lit',0,0,-.273);
  
   }
 }
 const core=b.at(13.779*side,H,-3.175);
 const CW=13.854,CD=11.068;
 const h=4.744;
 solid(core,'terminal.waiting',0,0,0,CW,h,CD,7,0x719491);
 core.box(0,.257,0,CW+.068,.514,CD+.077,white,'ceramic');
 window(core,0,h*.516,0,CW,h-.563,CD,0x3f7082);
 core.box(0,h-.143,0,CW+.336,.359,CD+.353,white,'metal');
 round(core,l,0,h+.151,0,CW+.659,.344,CD+.628,trim,'metal',.107);
 if(l===2)return;
 const veranda=core.at(0,0,CD*.5);
 for(let i=0;i<=7;i++){
   const X=CW*(i/7-.5);
   veranda.box(X,h*.533,.062,.119,h-.417,.134,silver,'metal');
   if(!l&&i%3!==2){
     veranda.box(X+.116,h*.533,.226,.133,h-.519,.511,wood,'wood',.178*side);
     veranda.box(X+.228,h*.533,.214,.053,h-.528,.461,copper,'brass',.178*side);
   }
 }
 veranda.box(0,3.342,.129,CW+.174,.133,.264,white,'ceramic');
 veranda.box(0,4.249,.372,CW+.263,.181,.927,trim,'paint');
 veranda.box(0,4.147,.735,CW-.423,.067,.093,warm,'lit');
 if(!l)doorway(veranda,l,-3.696*side,.121,.241,2.621,2.819,silver);
 sign(veranda,l,'num'+(west?0:1),side*4.478,2.698,.407,1.744,1.77,trim);
 const rear=core.at(0,0,-CD*.5,PI);
 if(!l){
   for(let j=0;j<=4;j++)rear.box(CW*(j/4-.5),2.453,.084,.191,4.113,.287,white,'ceramic');
   rear.box(0,3.793,.311,CW+.211,.211,.783,trim,'metal');
 }
 const maintenance=p.at(0,0,-d*.5,PI);
 maintenance.box(-4.592*side,2.643,.071,7.808,5.012,.256,faceMeta(5,1,seed,2),blockWall());
 serviceBay(maintenance.at(-4.863*side,0,.134),l,{w:4.421,h:3.477,tint:teal});
 manifold(maintenance,l,{x:side*7.573,h:4.999,run:2.862,sign:-side});
 if(l===0){
   drain(maintenance,l,side*1.116,.308,.259,4.468,silver);
   for(const j of [-1,0,1])maintenance.box(-4.784*side,4.137+j*.126,.295,4.016,.078,.213,silver,'metal',0,0,.22);
   const outside=p.at(w*.5*side,0,-.527,side*PI*.5);
   outside.box(-.843,2.357,.159,6.469,4.578,.296,0xa3b1ac,'ribs');
 }
}
function bridge(b,l){
 const p=b.at(0,0,-4.94);
 p.box(0,9.959,0,15.064,.467,3.371,white,'ceramic');
 window(p,0,11.053,0,15.291,1.876,2.913,0x2f5d6d);
 p.box(0,12.097,0,15.399,.239,3.381,silver,'metal');
 solid(p,'terminal.bridge',0,9.738,0,15.362,2.423,3.389,7,0x709197);
 for(const s of [-1,1]){
   p.box(0,10.087,1.701*s,15.168,.133,.161,teal,'metal');
   if(l===2)continue;
   for(let k=-5;k<=5;k++)p.box(k*1.356,11.046,1.482*s,.108,1.831,.127,pearl,'metal');
   p.box(0,9.772,1.721*s,15.041,.071,.071,frost,'lit');
 }
 const dial=p.at(0,0,1.863);
 dial.rod(0,9.922,0,1.621,.316,teal,'metal',PI*.5,0,!l);
 if(l===2)return;
 dial.rod(0,9.926,.156,1.519,.18,navy,'metal',PI*.5,0,true);
 compass(dial,l,0,9.924,.277,1.359,gold);
 if(!l){
   for(let i=0;i<20;i++){
     const a=TAU*i/20;
     dial.box(Math.sin(a)*1.186,9.924+Math.cos(a)*1.186,.395,.042,.113,.049,i%5===0?gold:white,'lit',0,-a);
   }
 }
}


function veranda(b,l){
 channel(b,l,'name',0,4.401,8.366,11.779,1.921);
 solid(b,'terminal.sign',0,3.411,8.377,11.941,1.993,.717,2,teal);
 for(const s of [-1,1]){
   const x=s*4.521;
   const post=b.at(x,0,6.38);
   post.rod(0,2.621,0,.292,5.242,white,'ceramic',0,0,!l);
   post.rod(0,.248,0,.442,.496,0x8c9692,'stone');
   solid(post,'terminal.pillar',0,0,0,.711,5.172,.711,7,0xb9c1bb);
   for(let j=0;j<4;j++)solid(b,'terminal.pier',x,0,3.372-j*4.435,.448,5.117,.448,7,white);
   const info=b.at(s*3.684,0,11.576,-s*.203);
   solid(info,'terminal.board',0,0,0,2.117,3.612,.625,7,teal);
   solid(b,'terminal.guide',s*22.474,0,14.437,.197,2.118,.173,5,smoke);
   if(l<2){
     post.rod(0,3.977,0,.336,.122,teal,'metal');
     post.rod(0,1.623,0,.315,.07,amber,'lit');
     post.line([0,3.846,0],[s*1.423,5.266,1.327],.135,white,'metal',l>0);
     post.line([0,3.732,0],[-s*1.33,5.226,1.366],.113,white,'metal',l>0);
     for(let j=0;j<4;j++){
       const z=3.372-j*4.435;
       b.rod(x,2.613,z,.166,5.226,white,'metal');
       b.rod(x,.244,z,.226,.488,0x858678,'stone');

     }
     const leaf=info;
     leaf.box(0,1.786,0,1.977,3.572,.434,teal,'ribs');
     leaf.box(0,.127,0,2.137,.254,.662,silver,'metal');
     sign(leaf,l,s<0?'map':'departures',0,2.077,.237,1.769,1.769,smoke);
     print(leaf,'tickets',0,.778,.224,1.388,.418);
     leaf.box(0,3.484,.068,2.111,.156,.719,white,'ceramic');
     leaf.box(0,3.394,.323,1.961,.047,.053,warm,'lit');

   }
   const marker=b.at(21.299*s,0,10.363);
   marker.box(0,2.729,0,1.111,5.458,.616,teal,'metal');
   marker.box(0,.474,0,1.411,.948,.917,0x6e7880,'stone');
   marker.box(0,4.566,.031,1.827,1.977,.771,white,'ceramic');
   sign(marker,l,s===1?'num1':'num0',0,4.547,.472,1.527,1.527);
   if(l!==2){
     marker.box(0,2.261,.337,.053,2.27,.068,amber,'lit');
     marker.rod(0,5.668,0,.077,.408,smoke,'metal');
     marker.rod(0,5.911,0,.103,.184,amber,'lit');
   }
   solid(marker,'terminal.marker',0,0,0,1.326,5.617,.868,7,teal);
   if(l<2){
     const guide=b.at(s*25.156,0,14.437);
     // Mounted outside the usable width of the ascent.
     sign(guide,l,'deck',-s*2.682,1.857,.153,1.981,.851,teal);
     guide.box(-s*2.682,1.169,.015,.097,2.297,.123,smoke,'metal');

   }
 }
 if(l===2)return;
 const rear=b.at(0,0,-12.292,PI);
 sign(rear,l,'name',0,4.358,.034,10.248,1.697,teal);
 for(const s of [-1,1]){
   const X=s*4.461;
   b.box(X,4.717,-11.711,.143,.939,1.373,smoke,'metal');
   b.box(X,4.88,8.066,.172,.852,.951,smoke,'metal');
 }
 const spine=b.at(0,0,-1.679);
 for(let i=0;i<(l===0?12:5);i++){
   const w=(i/(l===0?11:4)-.5)*7.796;
   spine.box(w,4.946,0,.157,.232,19.474,i%4===0?ivory:wood,'wood');
   if(i%3===1)spine.box(w,4.829,0,.076,.057,18.117,warm,'lit');
 }
 for(const z of [-9,1,7])spine.anchor('light',0,4.14,z,0,{color:0xffd3a1,power:6.722,reach:6.431});
 for(const s of [-1,1])b.anchor('light',s*9.861,H+2.873,3.316,0,{color:0x98e6ff,power:3.871,reach:4.71});
}
function signalTower(b,l){
 const p=b.at(18.893,0,-4.016);
 drum(p,l,0,13.866,0,3.113,4.718,3.113,teal,'ribs');
 drum(p,l,0,15.934,0,4.359,.412,4.359,white,'paint');
 drum(p,l,0,16.132,0,4.227,.16,4.227,gold,'brass');
 p.put(lantern('白浪航标',[[0,1],[.166,1],[.911,.883],[1,.883]],l===2?8:14),
       0,16.773,0,2.838,1.299,2.838,0xffd089,'lit');
 drum(p,l,0,17.502,0,3.623,.217,3.623,teal,'metal');
 p.put(lantern('白浪锥帽',[[0,1],[.271,.701],[.873,.228],[1,.123]],l===2?8:16),0,17.894,0,3.411,.586,3.411,white,'metal');
 p.rod(0,18.508,0,.063,.826,silver,'metal');
 p.rod(0,18.911,0,.112,.178,0xff6353,'lit');
 if(l===2)return;
 ring(p,l,0,16.758,0,4.108,.079,4.108,smoke,'metal',.973);
 for(let k=0;k<10;k++){
   const q=p.at(0,0,0,TAU*k/10);
   q.box(0,16.773,1.428,.089,1.278,.164,teal,'metal');
   q.box(0,16.469,2.041,.058,.644,.067,smoke,'metal');
 }
 if(!l){
   const aerial=b.at(-20.306,0,-6.126);
   antenna(aerial,l,0,12.87,0,3.421);
   aerial.rod(0,13.747,0,.362,1.62,white,'metal');
   for(const s of [-1,1])aerial.box(.761*s,15.467,0,1.467,.06,.058,silver,'metal');
 }
}
export function terminal(b,l,seed){
 sailRoof(b,l);concourse(b,l,-1,seed);concourse(b,l,1,seed+15);
 bridge(b,l);veranda(b,l);signalTower(b,l);
 quayside(b,l,seed);
}


function dispenser(b,l,tone){
 b.box(0,.234,0,.967,.468,.628,navy,'metal');
 b.box(0,1.077,0,.883,1.416,.582,tone,'paint');
 b.box(0,1.662,.024,.919,.216,.623,smoke,'metal');
 b.box(0,1.232,.303,.681,.536,.091,black,'metal',0,0,-.089);
 print(b,'map',0,1.247,.373,.57,.429);
 b.box(0,.649,.343,.788,.519,.214,ivory,'ceramic');
 b.box(0,.596,.463,.474,.125,.052,navy,'metal');
 if(l===0){
   b.box(0,1.556,.348,.639,.031,.073,0x63ffdc,glowTube());
   for(const sign of [-1,1])b.box(.278*sign,.741,.453,.089,.126,.073,smoke,'metal');
   b.box(-.112,.818,.456,.211,.043,.036,black,'rubber');
   b.rod(.289,.761,.49,.042,.032,0x65e49c,'lit',PI*.5);
 }
}
function quayside(b,l,seed){
 const marker=finish('guide');
 const route=(x,z,w,d,col=0xe3b064)=>b.box(x,.018,z,w,.015,d,col,marker);
 if(l<2){
   route(0,.148,.431,35.173);
   for(const side of [-1,1]){
     route(side*6.323,13.752,12.158,.424);
     route(side*12.454,10.974,.419,5.127);
     b.box(side*12.459,.021,8.048,1.278,.018,.531,0xf2ba61,finish('alert'));
   }
   b.box(0,.028,13.754,.749,.019,.719,0xffde87,finish('alert'));
   for(const s of [-1,1]){
     const q=b.at(s*2.449,0,-.071);
     sign(q,l,s===1?'gate1':'gate0',0,3.757,0,3.582,.944,teal);
     for(const k of [-1,1])q.box(k*1.37,4.557,0,.073,.738,.071,silver,'metal');
   }
 }
 for(const s of [-1,1]){
   const side=b.at(30*s,0,s===1?-5.918:-7.172,s*PI*.5);
   const w=s===1?9.912:7.813;
   solid(side,'terminal.service',-1.417,0,.377,4.713,3.929,.792,7,0x48747b);
   if(l<2){
     side.box(0,.482,.074,w,.958,.118,0x8b9087,'stone');
     side.box(0,4.611,.083,w-.149,.739,.111,teal,'ribs');
     serviceBay(side.at(-1.417,0,.087),l,{w:3.947,h:3.728,tint:0x3f6671});
     side.box(1.877,2.466,.084,1.882,2.373,.203,smoke,'ribs');
     for(let j=0;j<7;j++)side.box(1.877,1.622+.277*j,.231,1.813,.156,.189,0x879da5,'metal',0,0,.14);
     if(!l)drain(side,0,s===1?3.429:3.314,.291,.194,4.904,smoke);
     const flank=b.at(s*30,0,5.89,PI*.5*s);
     sign(flank,l,'gate'+(s===1?1:0),s*2.919,1.679,.079,4.77,1.123,teal);
   }
   const back=b.at(s*26.924,0,-11.269,PI);
   if(l<2){
     back.box(0,3.042,.063,5.531,3.481,.216,0xa3b0b3,'ribs');
     sign(back,l,s===1?'map':'departures',-.461,2.89,.346,2.274,2.271);
     if(!l)manifold(back,l,{x:2.231,h:5.124,run:2.673,sign:-1});
   }
   const deck=b.at(20.707*s,H,-3.648,PI*.5*s);
   if(l<2){
     deck.box(.139,3.657,.123,7.237,.677,.221,teal,'metal');
     for(const j of [-2,-1,0,1,2])deck.box(j*1.699,1.921,.072,.11,3.817,.091,silver,'metal');
     sign(deck,l,'deck',.122,3.586,.276,2.461,.67,teal);
   }
   const bulb=s===1?0x92efff:0xffce91;
   // Asymmetric uplights are mounted to the V-joints under the wave edge.
   if(l<2)for(const [j,x] of [4.494,21.776].entries()){
     const z=j?1.959:2.264;
     const uplight=b.at(x*s,H+2.862,z);
     uplight.box(0,.361,.378,.443,.229,.546,smoke,'metal',0,0,.348);
     uplight.box(0,.472,.433,.354,.04,.396,bulb,glowTube(),0,0,.348);
     uplight.anchor('light',0,.693,.503,0,{fixture:'street',tilt:2.591,power:8.774,reach:9.49,color:bulb});
   }
   if(l<2){
     b.anchor('light',s*21.157,4.349,11.488,0,{fixture:'neon',secondary:true,power:4.321,reach:6.526,color:bulb});
     b.anchor('light',s*11.892,4.23,7.945,0,{fixture:'street',tilt:.246,power:3.813,reach:6.371,color:bulb});
   }
 }
 const machines=b.at(-5.318,0,-1.441,PI*.5);
 solid(machines,'terminal.kiosk',0,0,.315,3.351,1.803,.868,7,0x368282);
 if(l===2)return;
 for(let j=-1;j<=1;j++)dispenser(machines.at(j*1.097,0,.249),l,j===0?teal:0x2f4e67);
 sign(machines,l,'tickets',0,2.699,.219,2.73,.676);
 machines.box(0,2.197,.054,3.633,1.921,.219,teal,'metal');
 machines.box(0,3.261,.376,3.871,.214,1.27,white,'metal');
 machines.box(0,3.139,.818,3.437,.083,.072,warm,'lit');
 machines.anchor('light',0,2.987,1.242,0,{color:0xffd78c,power:3.381,reach:3.917});
}

