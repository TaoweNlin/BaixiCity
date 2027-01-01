import {C,pi,halfPi,tau,bolt,bolts,tube,trim,spine,louvre,luminaire} from './kit.js';

function leaf(f,x,side){
 const lod=f.lod;
 f.box(x,1.317,.141,1.044,2.493,.091,C.red,'paint');
 if(lod===2){
   f.face(x+side*.081,1.787,.21,.308,.891,C.iron,'glass');
   f.face(x,.235,.21,1,.326,C.edge,'metal');
   return;
 }
 f.box(x,.235,.197,1.017,.309,.022,C.edge,'metal');
 const key=x+side*.081;
 f.box(key,1.787,.192,.351,.949,.023,C.dark,'rubber');
 trim(f,key,1.787,.218,.312,.91,.034,.043,C.nickel,'metal');
 f.label('grid',key,1.787,.214,.268,.861);
 if(side===1)f.label('alert',x+.258,.729,.195,.371,.294);
 const handle=x-side*.331;
 f.box(handle,1.026,.206,.095,.49,.035,C.iron,'metal');
 f.rod(handle,1.041,.289,.027,.367,C.metal,'metal',0,0,lod?6:10);
 for(const k of [-1,1])f.box(handle,1.046+.159*k,.25,.057,.057,.109,C.metal,'metal');
 if(lod)return;
 trim(f,x,1.382,.193,.939,2.217,.019,.018,0xab3029,'paint');
 f.box(x,1.219,.201,.891,.018,.026,0xe44e32,'paint');
 f.box(x+.039,2.441,.219,.371,.113,.05,C.iron,'metal');
 f.beam([x,2.449,.252],[x+side*.254,2.54,.281],.019,C.nickel);
 f.beam([x+side*.254,2.54,.281],[x+side*.421,2.59,.177],.019,C.nickel);
 f.disc(handle,.853,.234,.033,.031,C.brass,'brass',10);
 for(const y of [.446,1.473,2.347]){
   f.rod(x+.526*side,y,.218,.035,.191,C.nickel,'metal',0,0,8);
   f.box(x+.494*side,y,.195,.166,.139,.022,C.clay,'paint');
   bolt(f,x+.46*side,y,.211);
 }
 bolts(f,x,.235,.211,.977,.262,.012,C.iron);
 bolts(f,key,1.787,.243,.28,.869,.011,C.iron);
}
function exitSign(f){
 const p=f.at(0,2.91,0);
 p.box(0,0,.142,.907,.317,.157,C.dark,'metal');
 p.box(0,0,.224,.847,.257,.026,0x0ca55b,'lit');
 const bars=(a,b,r=.012)=>p.beam([...a,.245],[...b,.245],r,0xedffdf,'lit');
 bars([-.335,-.096],[-.335,.096]);bars([-.337,.096],[-.22,.096]);bars([-.22,.096],[-.22,-.096]);
 bars([-.161,.029],[-.085,.039]);bars([-.12,.043],[-.146,-.024]);
 bars([-.146,-.024],[-.213,-.081]);bars([-.146,-.024],[-.088,-.031]);bars([-.088,-.031],[-.062,-.091]);
 p.disc(-.104,.078,.246,.022,.018,C.light,'lit',8);
 bars([.064,0],[.334,0],.016);bars([.071,0],[.149,.069],.016);bars([.071,0],[.149,-.069],.016);
}
export function door(f){
 const lod=f.lod;
 f.box(0,1.372,.092,2.421,2.733,.11,C.dark,'paint');
 for(const side of [-1,1])leaf(f,.535*side,side);
 f.box(0,3.211,.288,3.126,.133,.472,C.petrol,'paint',0,0,.041);
 if(lod===2){
   f.face(0,2.916,.242,.848,.267,0x11ad65,'lit');
   return;
 }
 trim(f,0,1.363,.151,2.373,2.716,.119,.123,C.iron,'metal');
 f.box(0,.046,.221,2.368,.078,.224,C.nickel,'grate');
 f.box(0,3.139,.516,3.143,.167,.054,C.dark,'metal');
 f.box(0,3.099,.533,3.143,.037,.028,C.brass,'brass');
 f.box(0,3.137,.327,1.711,.034,.131,C.light,'lit');
 exitSign(f);
 if(lod)return;
 for(const k of [-1,1]){
   f.box(k*1.473,3.171,.286,.07,.227,.478,C.iron,'metal');
   f.box(k*1.425,3.252,.091,.18,.421,.087,C.iron,'metal');
   f.beam([k*1.423,3.41,.124],[k*1.423,3.281,.477],.023,C.metal,'metal',true);
   f.box(k*1.41,2.97,.086,.074,.304,.077,C.edge,'metal');
   f.beam([k*1.406,2.839,.096],[k*1.411,3.123,.416],.031,C.edge);
   for(const j of [0,1,2])bolt(f,k*1.42,3.416-j*.168,.14,.021,C.nickel);
   for(const i of [.44,.81,1.183])bolt(f,k*i,3.174,.544,.012,C.nickel);
 }
 for(let j=-5;j<=5;j++)f.box(j*.241,3.291,.28,.037,.048,.443,C.iron,'metal',0,0,.041);
 f.box(0,3.175,.543,1.321,.062,.012,C.edge,'metal');
 f.box(0,3.461,.072,2.391,.136,.042,C.iron,'ribs');
}
function hydrant(f){
 const x=1.431;
 spine(f,x,.107,3.994,.239,.086,C.red,4);
 if(f.lod===2)return;
 f.rod(x,.239,.239,.126,.407,C.iron,'metal');
 f.rod(x,1.056,.239,.114,.248,C.clay,'paint');
 f.disc(x,1.057,.35,.096,.174,C.red,'paint',12);
 f.disc(x,1.057,.436,.047,.093,C.brass,'brass',10);
 f.ring(x,1.057,.485,.181,.038,.806,C.red,'paint',f.lod?10:24);
 for(let j=0;j<3;j++)f.box(x,1.057,.481,.315,.019,.028,C.coral,'paint',0,j*pi/3);
 f.disc(x,1.057,.51,.039,.02,C.nickel,'metal',6);
 if(f.lod)return;
 for(const y of [.689,1.438,3.502]){
   f.rod(x,y,.239,.126,.097,C.clay,'paint');
   f.rod(x,y,.239,.131,.019,C.red,'paint');
   for(const k of [-1,1])f.rod(x+k*.069,y,.33,.015,.136,C.nickel,'metal');
 }
 tube(f,[[x,.741,.237],[1.689,.741,.237],[1.689,1.78,.237],[1.49,1.78,.239]],.037,C.coral);
 f.box(x,1.817,.201,.315,.337,.282,C.red,'paint');
 f.disc(x,1.817,.356,.128,.044,C.edge,'metal',20);
 f.label('meter',x,1.817,.381,.212,.212);
 f.label('fire',x,2.443,.369,.338,.277);
 f.box(x,2.443,.316,.383,.317,.083,C.red,'paint');
}
export function exit(f){
 const lod=f.lod;
 louvre(f,2.611,1.229,.248,1.566,1.476,C.iron,false,.101);
 louvre(f,2.611,2.947,.251,1.566,1.812,C.iron,false,.107);
 f.box(2.599,4.025,.261,2.011,.111,.412,C.petrol,'paint',0,0,.066);
 f.box(2.55,4.431,.113,1.646,.471,.122,C.petrol,'paint');
 f.box(-3.711,2.667,.105,.112,4.641,.108,C.petrol,'metal');
 hydrant(f);
 if(lod===2){
   f.box(-.999,4.422,.181,4.899,.146,.13,C.red,'paint');
   f.box(1.431,4.14,.239,.131,.694,.128,C.red,'paint');
   f.box(-3.441,4.737,.182,.135,.677,.137,C.red,'paint');
   f.label('number',-3.073,1.591,.101,1.132,.544);
   f.face(-3.137,3.951,.283,.512,.144,C.light,'lit');
   f.box(1.431,1.06,.309,.306,.309,.193,C.clay,'paint');
   f.label('fire',1.431,2.443,.376,.368,.28);
   return;
 }
 for(const k of [-1,1]){
   f.box(2.592+k*.899,3.982,.274,.063,.15,.419,C.iron,'metal');
   f.beam([2.592+k*.899,3.72,.095],[2.592+k*.899,3.95,.332],.024,C.iron);
 }
 f.face(2.55,4.431,.177,1.562,.372,C.iron,'ribs');
 f.label('number',-3.073,1.591,.145,1.132,.544);
 f.box(-3.073,1.591,.092,1.211,.624,.091,C.iron,'paint');
 f.box(-3.073,1.059,.093,.247,.381,.097,C.red,'metal');
 f.disc(-3.073,1.09,.166,.081,.068,C.coral,'paint',14);
 tube(f,[[1.433,3.893,.226],[1.433,4.422,.215],[-3.441,4.422,.176],[-3.441,5.069,.176]],.066,C.red,'paint',.147);
 luminaire(f,-3.137,3.951,.281,.511);
 if(lod)return;
 f.box(2.591,3.961,.465,2.022,.069,.041,C.edge,'metal');
 f.box(2.591,3.947,.287,1.229,.031,.097,C.light,'lit');
 f.box(-3.073,1.089,.208,.137,.045,.029,C.warm,'lit');
 bolts(f,-3.073,1.591,.151,1.127,.558);
 f.box(-3.073,.738,.094,.065,.323,.077,C.iron,'metal');
 f.box(-3.073,.71,.153,.471,.083,.023,C.nickel,'metal');
 for(let j=0;j<6;j++){
   const x=-3.062+j*.808;
   f.box(x,4.422,.152,.084,.194,.184,C.dark,'metal');
   f.rod(x,4.422,.188,.079,.077,C.nickel,'metal',0,halfPi,10);
 }
 for(let j=0;j<3;j++)f.face(2.011+j*.349,4.431,.182,.025,.326,C.amber,'metal');
 f.box(2.605,.371,.172,1.797,.068,.251,C.iron,'metal');
}

