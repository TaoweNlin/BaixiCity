import {text3} from './letters.js';
import {palette} from './pieces.js';
import {shopKinds,shopKeys} from './signs.js';
const {silver,nickel,ink,dark,cream,pearl,ice,lit,orange,green,mint}=palette;
const hi=Math.PI*.5,pi=Math.PI;
export function citrus(m,x,y,z,d){
 const {b,orb,solid}=m;
 solid('tube34',x,y,z,d,.176,d,0x23443c,'satin',0,0,hi);
 solid('loop.021',x,y,z+.102,d*.929,d*.929,d*.929,0xffab2d,'paint',2.137);
 solid('tube28',x,y-.021,z+.108,d*.872,.036,d*.872,0xffefd2,'ceramic',.543,0,hi);
 for(let j=0;j<7;j++)solid('citrus',x,y-.021,z+.146,d*.766,d*.766,.073,j%2?0xeb5710:0xfc740d,'vinyl',.69,0,0,j*pi*2/7);
 solid('tube12',x,y-.021,z+.189,d*.11,.041,d*.11,0xffe7b9,'ceramic',.57,0,hi);
 orb(x+d*.094,y+d*.433,z+.213,d*.42,d*.142,d*.091,0x25863c,'paint',.624,0,0,.298);
 orb(x-d*.122,y+d*.429,z+.205,d*.252,d*.095,d*.082,0x6ac637,'paint',.451,0,0,-.42)
}
export function fascia(m,x,y,z,w,h,c,lip=silver){
 const {b,solid}=m;
 b(x,y,z,w,h,.153,c,'satin');
 for(const s of [-1,1]){
  b(x+s*(w*.5-.022),y,z+.077,.044,h+.022,.046,lip,'steel');
  b(x,y+s*(h*.5-.025),z+.081,w,.05,.055,lip,'steel');
  for(const q of [-1,1])solid('tube7',x+s*(w*.5-.111),y+q*(h*.5-.097),z+.083,.035,.019,.035,nickel,'steel',0,0,hi)
 }
}
export function projecting(m,kind,x,y,span=.956){
 const {b,card,rod}=m,p=shopKinds[kind];
 const led=parseInt(p.accent.slice(1),16);
 for(const h of [-.301,.301])rod([x,y+h,.101],[x,y+h,.858],.076,silver);
 const z=.979;
 b(x,y,z,.187,span,span,p.frame,'satin');
 for(const sign of [-1,1]){
   b(x,y+sign*span*.499,z,.222,.029,span+.03,silver,'steel');
   b(x,y,z+sign*span*.494,.207,span,.039,led,'paint',1.327);
   card(kind+'-badge',x+sign*.097,y,z,span*.925,span*.925,.483,sign*hi)
 }
}
export function awning(m,x,y,z,w,d,tint,stripe,bulb,divide=5){
 const {b,rod,halo}=m;
 b(x,y,z,w,.137,d,tint,'satin');b(x,y-.079,z,w-.096,.038,d-.127,0x515860,'satin');
 const edge=z+d*.5;
 b(x,y,edge,w,.119,.034,stripe,'vinyl',.34);
 b(x,y-.048,edge+.023,w,.022,.024,bulb,'paint',1.73);
 for(const s of [-1,1]){
   b(x+s*w*.496,y,z,.048,.164,d+.024,silver,'steel');
   rod([x+s*w*.425,y+.315,.179],[x+s*w*.425,y+.068,edge-.142],.032,nickel)
 }
 for(let i=0;i<divide;i++){
   const u=x+((i+.5)/divide-.5)*w;
   b(u,y-.089,z+.087,w/divide-.134,.061,.113,dark,'satin');
   b(u,y-.124,z+.087,w/divide-.175,.027,.094,bulb,'ceramic',2.726)
 }
 halo(x,.034,edge-.489,w,1.92,bulb,.128,true,1);
}
export function foldedCloth(m,x,y,z,w,d,h,c1,c2,number=13){
 const {b,rod,solid}=m;
 const a=Math.atan2(h,d),L=Math.hypot(d,h);
 for(let i=0;i<number;i++){
  const u=x+((i+.5)/number-.5)*w,tint=i%2?c1:c2;
  b(u,y+h*.5,z,w/number+.0004,.032,L,tint,'fabric',0,0,a);
  b(u,y-.066,z+d*.5,w/number+.0004,.154,.028,tint,'fabric');
  solid('tube10',u,y-.106,z+d*.5,w/number*.992,.029,.183,tint,'fabric',0,0,hi)
 }
 for(const s of [-1,1]){
   rod([x+s*w*.495,y+h,.094],[x+s*w*.495,y,z+d*.5],.041,silver);
   rod([x+s*w*.464,y-.346,.071],[x+s*w*.464,y-.041,z+d*.5-.115],.032,nickel)
 }
}
function orangeMarket(m){
 const {b,cyl,card,rod,solid,halo,pane}=m;
 fascia(m,0,3.771,.244,11.794,1.267,0x193c38,0x4f6968);
 // Folded enamel, brush-trim rails and individual backlit characters.
 b(-1.629,3.78,.333,7.079,1.061,.065,0xf26a13,'paint',.54);
 b(1.755,3.786,.382,.179,.977,.135,0x195e51,'satin',0,0,0,-.319);
 b(1.919,3.786,.38,.036,.993,.138,cream,'paint',1.38,0,0,-.319);
 for(const s of [-1,1]){
   b(0,3.775+s*.568,.369,11.633,.032,.039,s===1?0xff9120:0xffd47c,'paint',1.68);
   for(let j=0;j<6;j++)b(5.37*s,3.417+j*.142,.356,.506,.066,.097,dark,'steel');
 }
 b(-4.763,3.793,.353,1.119,1.097,.122,0x163930,'paint');
 citrus(m,-4.716,3.739,.464,1.251);
 text3(m,'橘子便利店',-1.135,3.747,.473,.817,.15,0xfff4d2,.732,{bevel:true,space:1.197});
 card('brand0',3.554,3.979,.392,2.761,.299,.376);
 card('utility2',2.865,3.506,.403,1.507,.391,.433);
 b(4.368,3.525,.397,1.303,.494,.122,0x162b30,'steel');
 card('mart-hours',4.37,3.526,.463,1.244,.467,.408);
 halo(-1.606,3.744,.657,6.728,1.74,0xffb547,.063,false,1);
 projecting(m,'mart',-5.695,3.674,.896);
 awning(m,0,2.982,.53,3.461,1.186,0x16463f,orange,cream,4);
 // Two canvas blinds with real rolled edges and projecting arms.
 for(const s of [-1,1]){
   foldedCloth(m,s*3.656,2.735,.61,3.849,1.142,.335,0xff7c1c,0xffebbd,15);
   b(s*3.639,2.789,.045,3.869,.113,.12,lit,'ceramic',1.77);
   b(s*3.333,.815,-.041,4.379,.155,.039,0x155344,'satin');
   card('stripes',s*3.337,.853,-.016,4.283,.111,.132);
   b(s*3.308,.747,-.014,4.359,.029,.035,cream,'paint',.477);
   b(s*3.306,.153,-.071,4.388,.097,.158,nickel,'steel');
   for(let j=0;j<4;j++)b(s*(1.595+j*1.103),.16,.012,.996,.006,.015,silver,'steel')
 }
 // Door track, manual release, sensor and window lettering.
 b(0,2.85,-.013,.361,.09,.107,ink,'satin');
 b(0,2.826,.047,.065,.024,.019,mint,'vinyl',1.67);
 b(-1.234,1.453,-.038,.17,.358,.104,ink,'satin');
 card('mart-badge',-1.231,1.523,.021,.117,.12,.638);
 b(-1.231,1.373,.028,.111,.054,.03,mint,'vinyl',.567);
 card('utility4',1.612,1.476,-.063,.628,.168,.193);
 card('utility2',-1.621,1.516,-.063,.622,.163,.303);
 card('lightbox',3.803,2.117,-.232,.442,.478,.144)
}
function gameHall(m){
 const {b,rod,card,solid,halo}=m;
 const pink=0xfa3099,blue=0x18e0fd;
 const color=0x281a41;
 b(0,3.775,.182,11.804,1.166,.318,0x171529,'satin');
 for(let i=0;i<31;i++)b((i-15)*.357,3.75,.375,.188,1.126,.069,0x3b305c,'satin',0,0,0,.21);
 fascia(m,0,3.689,.495,7.611,1.324,0x231137,0x8354d3);
 text3(m,'星格街机',-.974,3.689,.694,.99,.164,0xffdef1,.948,{space:1.07});
 card('brand1',2.313,3.919,.59,2.559,.307,.9);
 card('arcade-hours',2.345,3.427,.597,1.655,.572,.931);
 for(const s of [-1,1]){
   const sign=s>0?pink:blue;
   const x=s*4.903;
   for(let j=0;j<3;j++){
    const u=s*(4.164+j*.445);
    for(const h of [-1,1])b(u,3.73+h*.224,.577,.142,.558,.135,j===1?pink:blue,'paint',1.566,0,0,-s*h*.628)
   }
   // Forward sloping arcade fins carry light guides.
   b(x,1.576,.099,.627,3.099,.52,color,'satin',0,0,0,-s*.183);
   for(const h of [-1,1]){
    b(x+h*.178,1.618,.377,.043,2.94,.057,sign,'paint',1.771,0,0,-s*.183);
    b(s*1.353+h*.129,1.563,-.051,.049,2.977,.175,h===1?pink:blue,'vinyl',1.672,0,0,-s*.118)
   }
   for(let j=0;j<11;j++)b(x+s*(j-4)*.036,1.167+j*.165,.383,.255,.053,.031,j>7?pink:blue,'paint',.977,0,0,-s*.3);
   halo(x,1.563,.423,.96,3.514,sign,.193,false,1)
 }
 for(const s of [-1,1])b(0,3.736+s*.647,.618,7.332,.063,.109,s>0?pink:blue,'paint',1.817);
 awning(m,0,2.933,.515,3.685,1.163,color,pink,blue,3);
 projecting(m,'arcade',5.677,3.7,1.012);
 b(0,3.004,.177,11.678,.055,.125,blue,'paint',1.147)
}
function musicShop(m){
 const {b,cyl,solid,card,rod,halo}=m;
 const acid=0xb3ec36,iris=0x9255f9;
 b(0,3.726,.212,11.79,1.354,.319,ink,'satin');
 for(let i=0;i<72;i++)b((i-35.5)*.154,3.756,.405,.097,1.223,.065,i%3===1?0x654368:0x3a344f,'wood');
 text3(m,'回声唱片',-.333,3.684,.618,.933,.199,acid,.694,{space:1.197});
 card('brand3',3.562,3.79,.493,2.879,.365,.467);
 for(let j=0;j<15;j++)b(2.517+j*.15,3.394,.516,.097,.051+.033*((j*7)%5),.057,j%4===0?acid:iris,'vinyl',1.317);
 // Oversize turntable is a projecting sculptural sign.
 const x=-4.092,y=3.454;
 cyl(x,y,.528,1.913,.227,1.913,0x111322,'vinyl',0,0,hi);
 for(let i=0;i<6;i++){
  const d=1.759-i*.198;
  solid('loop.009',x,y,.673,d,d,d,i===0?acid:i===3?iris:nickel,'satin',i===0?1.688:i===3?.978:0);
 }
 cyl(x,y,.69,.631,.076,.631,iris,'vinyl',.61,0,hi);
 cyl(x,y,.731,.083,.056,.083,silver,'steel',0,0,hi);
 rod([x+.743,y+.674,.785],[x+.573,y+.114,.785],.059,silver);
 rod([x+.573,y+.114,.785],[x+.188,y-.373,.785],.075,acid,'paint',.68);
 b(x+.177,y-.359,.79,.15,.088,.123,silver,'steel',0,0,0,.729);
 awning(m,1.625,2.969,.546,8.063,1.218,0x231f39,iris,acid,6);
 for(const s of [-1,1])for(let j=0;j<5;j++)b(s*(5.118+j*.101),1.56,.121,.077,2.919,.137,j===1?acid:0x785472,'satin',j===1?1.271:0);
 projecting(m,'record',5.708,3.702,.856)
}
export function lantern(m,x,y,z,d=.47){
 const {b,solid,rod,orb,cyl,halo}=m;
 rod([x,2.998,z],[x,y+.41,z],.024,ink);
 orb(x,y,z,d,d*1.517,d,0xf34b20,'fabric',1.13);
 for(let j=-3;j<=3;j++){
   const w=d*Math.sqrt(1-(j/4)**2)*1.014;
   solid('bead12',x,y+j*d*.178,z,w,.014,w,0x9e3e27,'fabric',.34)
 }
 for(const s of [-1,1])cyl(x,y+s*d*.742,z,d*.55,.077,d*.54,ink,'satin');
 halo(x,y,z+d*.561,d*1.793,d*2.277,0xf58520,.159,false,0)
}
function restaurant(m){
 const {b,cyl,rod,card,solid}=m;
 const oak=0x8d4121,brass=0xe19949;
 b(0,3.696,.141,11.754,1.338,.314,0x5a2a1b,'wood');
 for(let i=0;i<41;i++)b((i-20)*.278,3.747,.309,.238,1.232,.091,i%3===0?oak:0x763b21,'wood');
 b(0,4.347,.28,11.902,.128,.617,ink,'satin');
 b(0,4.293,.591,11.72,.031,.031,lit,'paint',1.847);
 fascia(m,0,3.732,.411,6.824,1.147,0x77211c,brass);
 text3(m,'弯月面馆',0,3.712,.588,.881,.163,0xffdd91,.914,{space:1.238,material:'wood'});
 for(const s of [-1,1]){
  card('noodle-badge',s*2.784,3.72,.513,.873,.873,.378);
  for(const a of [-1,1])b(4.64*s+a*.54,3.722,.37,.051,1.034,.054,brass,'steel');
  card('menu'+(s<0?4:6),s*4.654,3.73,.377,1.107,.505,.212);
  for(let j=0;j<9;j++)b(s*(4.384+j*.147),1.521,-.013,.072,2.98,.183,oak,'wood');
  for(const y of [.247,.514,.916,1.594,2.52])b(s*4.958,y,.046,1.326,.077,.117,0x61311e,'wood')
 }
 // Opaque wooden eaves with a rolled tiled lip.
 b(0,3.134,.629,11.88,.108,1.373,ink,'stone',0,0,.313);
 for(let i=0;i<53;i++)rod([(i-26)*.222,3.392,.057],[(i-26)*.222,2.95,1.314],.103,0x46444a,'ceramic');
 b(0,2.894,1.238,11.853,.147,.153,oak,'wood');
 b(0,2.817,1.321,11.81,.031,.043,lit,'paint',1.344);
 for(const x of [-4.44,-3.65,-2.85,2.85,3.65,4.44])lantern(m,x,2.359,.949,.447);
 rod([-1.893,2.742,.464],[1.893,2.742,.464],.054,brass);
 for(let i=0;i<6;i++){
   const u=(i-2.5)*.558,h=.673+.017*Math.cos(i);
   b(u,2.725-h*.5,.471,.538,h,.035,0x8c241b,'fabric');
   b(u,2.725-h+.055,.499,.527,.03,.034,brass,'fabric');
   if(i===0||i===5)card('noodle-badge',u,2.416,.494,.383,.383,.331)
 }
 text3(m,'夜间食堂',0,2.429,.515,.389,.024,cream,.44,{space:1.438});
}
function pharmacy(m){
 const {b,cyl,rod,card,solid,halo}=m;
 const frame=0xe0f6ee,light=0x3bffb8;
 b(0,3.751,.222,11.762,1.263,.389,0x11635a,'ceramic');
 for(const s of [-1,1]){
  b(0,3.75+s*.599,.418,11.735,.062,.083,silver,'satin');
  b(0,3.75+s*.524,.445,11.682,.038,.064,light,'paint',1.988)
 }
 text3(m,'薄荷药房',-.832,3.716,.544,.818,.179,0xeaffed,1.163,{space:1.262});
 card('brand4',3.69,3.816,.426,3.561,.417,.737);
 for(const s of [-1,1]){
   const x=s*5.366;
   cyl(x,1.517,.011,.592,2.907,.601,frame,'ceramic');
   for(const h of [.33,2.593])cyl(x,h,.011,.601,.065,.615,light,'paint',1.336)
 }
 cyl(-4.231,3.778,.553,1.331,.257,1.331,0x173743,'satin',0,0,hi);
 solid('loop.025',-4.231,3.778,.716,1.247,1.247,1.247,light,'vinyl',1.89);
 for(const [w,h] of [[.311,1.017],[1.033,.339]])b(-4.231,3.778,.767,w,h,w>.9?.141:.128,light,'vinyl',2.151);
 halo(-4.231,3.778,.892,1.799,1.84,light,.14,false);
 awning(m,0,2.965,.633,10.959,1.314,frame,0x257a72,ice,7);
 projecting(m,'pharmacy',5.641,3.743,.934)
}
export const fronts={mart:orangeMarket,arcade:gameHall,noodle:restaurant,record:musicShop,pharmacy};
export function crown(m,kind){fronts[kind](m)}

