import {PI,TAU,seeded,smoke,silver,black,navy,pearl,gold,warm,brace,bronze,ivory,antenna} from '../skyline/kit.js';
import {gable,lantern} from '../skyline/forms.js';
import {faceMeta,blockWall,shopGlass} from '../../blocks/skin.js';
import {room} from '../../blocks/depth.js';
import {rail,steps,drain,cable,unit,doorway} from './life.js';
import {channelLetters,print,plaque,stripTitle} from './art.js';
import {finish} from '../../../pipeline/finish.js';

const amber=0xf4a328,rust=0xaf4931,brick=0xac5138,iron=0x304452,green=0x335956;
const naveX=-6.527,naveZ=-2.87,W=20.38,D=22.41;
function truss(b,l,x,y,z,w,h,d){
 b.box(x,y,z,w,.156,d,iron,'metal');
 b.box(x,y+h,z,w,.152,d,iron,'metal');
 if(l===2)return;
 const n=Math.ceil(w/1.593);
 for(let j=0;j<n;j++){
   const x0=x+w*(j/n-.5),x1=x+w*((j+1)/n-.5);
   b.box(x0,y+h/2,z,.076,h,.081,iron,'metal');
   brace(b,[x0,y,z],[x1,y+h,z],.046,iron);
 }
}
function skylight(b,l,y,d){
 b.box(0,y+.622,0,2.445,.973,d-.147,0x487780,'glass');
 b.box(0,y+.137,0,2.897,.338,d+.099,iron,'metal');
 b.box(0,y+1.221,0,3.213,.251,d+.492,0x6d8684,'metal');
 if(l>0)return;
 for(const s of [-1,1]){
   for(let i=0;i<8;i++)b.box(s*1.221,y+.696,d*(i/7-.5),.126,.956,.095,iron,'metal');
   b.box(0,y+.617,s*d*.5,2.535,.13,.142,green,'metal');
 }
}
function warehouse(b,l,seed,w,d,y,h){
 const base=y*.617;
 b.box(0,base*.5,0,w,base,d,faceMeta(1,1,seed,2),blockWall());
 b.box(0,(base+y)*.5,0,w,y-base,d,faceMeta(1,1,seed),blockWall());
 b.box(0,.48,0,w+.119,.96,d+.129,0x736962,'stone');
 b.box(0,base-.087,0,w+.357,.328,d+.359,0x9d7558,'stone');
 b.box(0,y-.123,0,w+.462,.385,d+.481,iron,'metal');
 b.put(gable(),0,y+h*.5,0,w,h,d,brick,'stucco');
 const angle=Math.atan2(h,w*.5),span=Math.hypot(h,w*.5);
 for(const s of [-1,1]){
   const x=s*(w*.25+.094);
   b.box(x,y+h*.5+.029,0,span+.598,.23,d+.906,0xdbe0d9,finish('roof'),0,-s*angle);
   if(!l)for(let i=0;i<=Math.round(d/1.136);i++){
     const z=d*(i/Math.round(d/1.136)-.5);
     b.box(x,y+h*.5+.16,z,span+.57,.094,.068,0x4e6a69,'metal',0,-s*angle);
   }
   const front=b.at(0,0,d*.5*s,s===1?0:PI);
   for(const side of [-1,1]){
     front.box(side*(w*.5-.296),.5*y,.084,.548,y,.424,0x8b3f32,'stucco');
     if(l===2)continue;
     brace(front,[0,y+h+.157,.326],[side*(w*.5+.369),y-.151,.326],.147,0x253e43);
     front.box(side*w*.361,y+h*.083,.101,.461,h*.294,.38,0x965338,'stucco');
     if(!l)for(const top of [1.091,base+.106,y-.584])front.box(side*(w*.5-.296),top,.148,.693,.201,.476,0xc08c66,'stone');
   }
   const flank=b.at(s*w*.5,0,0,s*PI*.5);
   if(l===2)continue;
   const segments=Math.max(3,Math.round(d/4.13));
   for(let j=0;j<=segments;j++){
     const x=(j/segments-.5)*(d-.678);
     flank.box(x,y*.5,.092,.451,y,.424,0x934532,'stucco');
     if(l!==0)continue;
     flank.box(x,.762,.159,.595,1.524,.493,0x8d867b,'stone');
     flank.box(x,y-.653,.183,.62,.951,.532,0x9d694b,'stone');
     if(j<segments&&j%3!==1){
       const X=x+(d-.678)/(2*segments);
       flank.box(X,3.341,.112,2.47,2.214,.249,iron,'metal');
       flank.box(X,3.351,.242,2.214,1.979,.061,0x304556,'metal');
       flank.plane(X,3.351,.278,2.196,1.961,0x9399a3,room('foundry'));
       flank.plane(X,3.351,.291,2.208,1.973,0xffffff,shopGlass());
       for(let i=-2;i<=2;i++)flank.box(X+i*.361,3.35,.319,.038,2.016,.063,iron,'metal');
       for(let i=-1;i<=1;i++)flank.box(X,3.35+i*.493,.322,2.267,.044,.066,iron,'metal');
       flank.box(X,2.229,.188,2.747,.199,.589,0xb7956b,'stone');
     }
   }
   drain(flank,l,-d*.5+.866,.361,.379,y-.355,0x698783);
 }
 b.box(0,y+h+.121,0,.595,.192,d+.962,green,'metal');
}
function cargo(b,l,x,y,z,n){
 const p=b.at(x,y,z);
 p.box(0,.077,0,1.686,.154,1.251,0x82532f,'wood');
 for(let j=0;j<n;j++){
   const q=p.at(0,.167+1.222*j,0,j?.027:0);
   q.box(0,.601,0,1.529,1.202,1.133,0xaf8052,'wood');
   for(const s of [-1,1]){
     q.box(s*.537,.614,.021,.079,1.233,1.208,0x334b54,'metal');
     if(l)continue;
     q.box(0,.58+s*.516,.591,1.579,.097,.099,0xbe8b54,'wood');
     q.box(s*.718,.596,.617,.087,1.203,.108,0xbe8b54,'wood');
   }
   if(!l){
     q.box(-.012,.676,.58,.471,.35,.047,0xd6bf8e,'canvas');
     for(let k=0;k<5;k++)q.box(-.169+.056*k,.667,.617,.02,.234,.023,navy,'paint');
   }
 }
}
function bay(b,l,x,y,z,w,idx){
 const p=b.at(x,y,z),h=4.398;
 p.box(0,h*.5,.148,w+.415,h+.337,.354,iron,'metal');
 p.box(0,h*.5,.331,w,h,.113,idx===5?0x4f747e:0x60868c,'ribs');
 p.box(0,h+.11,.332,w+.554,.481,.631,navy,'metal');
 p.box(0,.137,.444,w,.183,.145,0x152230,'rubber');
 for(const s of [-1,1]){
   p.box(s*w*.5,h*.5,.492,.324,h,.36,iron,'metal');
   p.box(s*w*.5,.769,.638,.271,1.544,.151,amber,'metal');
 }
 if(l===2)return;
 plaque(p,idx===5?'bay05':'bay06',-w*.5+.854,3.224,.412,1.191,1.428,l);
 for(const s of [-1,1])p.box(s*w*.375,h+.144,.681,.403,.095,.063,warm,'lit');
 if(l)return;
 for(let j=1;j<24;j++)p.box(0,j*h/24,.391,w-.24,.027,.034,0x2f4e57,'metal');
 for(const s of [-1,1]){
   for(let j=0;j<4;j++)p.box(s*w*.5,.173+.336*j,.721,.294,.134,.043,navy,'paint',0,.271);
   p.box(s*.321,1.282,.445,.474,.097,.123,iron,'metal');
   p.box(s*w*.284,2.304,.412,1.226,.677,.084,navy,'metal');
   p.box(s*w*.284,2.317,.466,1.099,.551,.044,0x3a617b,'glass');
 }
 p.box(w*.5+.353,1.373,.212,.286,.476,.336,amber,'metal');
 p.rod(w*.5+.358,1.399,.412,.057,.073,rust,'lit',PI*.5);
}
function dock(b,l,seed){
 b.box(0,.386,1.783,21.387,.772,3.826,0x898b86,'concrete');
 b.box(0,.644,3.681,21.457,.137,.194,amber,'metal');
 for(const s of [-1,1])bay(b,l,s*4.796,.77,0,6.53,s<0?5:6);
 b.box(0,5.885,1.749,21.173,.229,4.217,green,'metal',0,0,.058);
 truss(b,l,0,5.311,3.918,20.988,.618,.187);
 if(l===2)return;
 steps(b,1.263,5.257,2.373,5,.154,.327);
 for(const x of [-9.369,-.221,9.397]){
   b.box(x,3.067,3.574,.203,4.654,.222,iron,'metal');
   b.box(x,1.284,3.563,.352,1.026,.366,amber,'metal');
   brace(b,[x,4.013,3.562],[x,5.364,2.449],.064,iron);
 }
 cargo(b,l,-8.987,.774,1.736,2);
 cargo(b,l,-6.998,.772,2.401,1);
 cargo(b,l,8.884,.774,1.774,1);
 if(!l){
   for(const s of [-1,1]){
     for(const i of [2.84,6.796])b.box(s*i,.503,3.784,.749,.454,.192,black,'rubber');
     b.box(4.967*s,5.693,2.767,3.871,.082,.223,warm,'lit');
   }
   plaque(b,'safety',-.361,2.628,.31,1.299,1.105,l);
   cable(b,l,[-9.633,6.844,.176],[.177,6.561,.372],.457,.021);
   for(let i=0;i<4;i++)b.box(-6.263+i*.616,.787,3.431,.402,.024,.313,amber,'paint',.264);
 }
 b.anchor('light',4.967,5.442,2.862,0,{power:2.931,color:warm,reach:6.1});
}


function crane(b,l){
 // Short rail crane over the secondary yard. The offset trolley and its
 // counterweight are carried by a pair of independent lattice columns.
 const span=10.134;
 for(const s of [-1,1]){
   const x=s*span*.5;
   b.box(x,.398,0,1.279,.796,2.139,0x92897f,'concrete');
   for(const k of [-1,1]){
     const z=.677*k;
     b.box(x,4.234,z,.343,7.142,.319,amber,'metal');
     b.box(x,1.173,z,.456,.794,.433,iron,'metal');
     if(l<2){
       brace(b,[x,6.532,z],[x-1.117*s,7.871,z],.097,amber);
       for(let j=0;j<4;j++)brace(b,[x,.889+j*1.692,z],[x,2.582+j*1.692,-z],.046,iron);
     }
   }
   b.box(x,7.857,0,.804,.371,1.925,iron,'metal');
 }
 b.box(0,8.47,0,11.814,.931,.469,amber,'metal');
 for(const side of [-1,1])b.box(0,8.474+.447*side,0,11.999,.13,.982,0xe29921,'metal');
 b.box(-2.354,7.717,0,2.178,.688,1.186,0xbd4626,'metal');
 b.box(-2.354,7.516,.621,1.391,.247,.123,iron,'metal');
 if(l===2)return;
 for(const k of [-1,1]){
   b.rod(-2.354+k*.223,6.337,.262,.026,2.267,navy,'metal');
   b.rod(-2.354,5.199,.262+.124*k,.303,.128,amber,'metal',PI*.5);
 }
 b.box(-2.354,4.965,.263,.213,.581,.251,navy,'metal');
 b.line([-2.354,4.761,.267],[-2.292,4.549,.267],.076,iron,'metal');
 b.line([-2.292,4.549,.267],[-2.117,4.614,.271],.074,iron,'metal');
 b.line([-2.117,4.614,.271],[-2.064,4.716,.272],.046,iron,'metal');
 rail(b,l,.198,8.938,.471,11.386,iron);
 if(l)return;
 for(let j=0;j<14;j++)b.box(-5.38+j*.831,8.486,.312,.079,.914,.262,0xbb7626,'metal');
 cable(b,l,[-5.104,8.666,-.461],[-2.383,8.435,-.692],.772,.038);
 cable(b,l,[-2.383,8.435,-.692],[4.889,8.515,-.511],.557,.031);
 for(const s of [-1,1])b.rod(5.638*s,9.168,.017,.128,.285,rust,'lit');
}
function furnace(b,l){
 b.rod(0,7.624,0,1.419,13.337,brick,'stucco',0,0,true);
 b.rod(0,.706,0,1.628,1.412,0x6f726f,'stone');
 b.rod(0,14.292,0,1.559,.813,0x933f2d,'stucco',0,0,true);
 b.rod(0,14.804,0,1.642,.329,0xd3b192,'stone',0,0,true);
 b.rod(0,14.963,0,1.338,.041,black,'grate',0,0,true);
 if(l===2)return;
 for(let j=0;j<5;j++)b.rod(0,3.811+j*2.173,0,1.466,.117,iron,'metal',0,0,true);
 for(const s of [-1,1])b.rod(.446*s,6.853,1.479,.043,13.632,silver,'metal');
 if(l)return;
 for(let j=0;j<37;j++)b.rod(0,.331+.364*j,1.48,.031,.931,iron,'metal',0,PI*.5);
}
export function depot(b,l,seed){
 const main=b.at(naveX,0,naveZ),small=b.at(11.882,0,-3.367);
 warehouse(main,l,seed,W,D,10.437,5.089);
 warehouse(small,l,seed+17,11.46,19.78,8.731,3.739);
 skylight(main,l,15.517,14.62);
 dock(main.at(0,0,D*.5),l,seed);
 const front=main.at(0,0,D*.5),staff=small.at(0,0,9.89);
 const rear=main.at(0,0,-D*.5,PI);
 furnace(b.at(4.983,0,-11.479),l);
 crane(b.at(11.732,0,12.704),l);
 front.box(0,12.281,.314,10.426,2.218,.478,iron,'metal');
 front.box(0,11.111,.467,11.108,.168,.827,0x8e6949,'metal');
 if(l>0)stripTitle(front,'store',0,12.237,.59,9.154,1.671);
 if(l===2){
   print(staff,'store',0,10.041,.455,2.886,2.639);
   staff.box(-2.128,1.854,.24,2.762,3.597,.271,navy,'glass');
   for(let k=0;k<6;k++)staff.box(3.929-(k%2)*.794,1.456+Math.floor(k/2)*.453,.292,.669,.311,.153,0xc0a164,'wood');
 }
 if(l<2){
   if(!l)channelLetters(front,'旧港仓库',0,12.332,.58,8.976,1.534,.172,0xffd7a1);
   for(const s of [-1,1]){
     front.rod(4.826*s,12.294,.6,.264,.172,amber,'brass',PI*.5);
     front.box(4.795*s,13.528,.719,.103,.112,1.017,iron,'metal');
     front.box(4.801*s,13.446,1.221,.392,.163,.28,warm,'lit');
   }
   truss(front,l,0,10.229,.441,19.598,.543,.193);
   plaque(staff,'store',0,10.041,.363,2.886,2.639,l);
   doorway(staff,l,-2.128,.187,.263,2.677,3.312,iron);
   staff.box(-2.129,3.908,1.119,4.229,.279,2.179,green,'metal');
   plaque(staff,'dock',2.37,2.819,.232,3.119,2.428,l);
   cargo(staff,l,2.863,0,2.209,2);
   cargo(staff,l,1.011,0,2.872,1);
   cargo(staff,l,3.216,0,3.794,1);
   for(let j=0;j<3;j++){
     const y=5.332+j*.426;
     rear.rod(1.683,y,.431,.148,15.911,j===1?rust:silver,'metal',0,PI*.5);
     rear.rod(9.637,y*.5,.431,.147,y,j===1?rust:silver,'metal');
   }
   doorway(rear,l,2.248,.122,.232,3.141,3.983,iron);
   unit(rear,l,-5.728,2.33,.414);
   unit(rear,l,-7.458,2.33,.414);
   if(!l){
     for(let j=0;j<7;j++)rear.box(-5.981+2.541*j,5.753,.663,.114,1.862,.106,iron,'metal');
     for(let j=0;j<5;j++){
       const u=-5.042+j*2.563;
       rear.box(u,8.387,.729,.067,1.151,.074,iron,'metal');
       brace(rear,[u,8.955,.049],[u,8.955,1.107],.042,iron);
       rear.box(u,8.893,.943,.381,.173,.309,warm,'lit');
     }
     for(const s of [-1,1])b.rod(5.138,4.674+s*.389,-7.204,.234,8.763,silver,'metal',PI*.5);
   }
 }
}

