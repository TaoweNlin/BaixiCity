import {C,qpi,pi,tau,seeded} from './frame.js';
import {windowBay,backDoor,roofUnit,spine,louvre,condenser,junction,display,insetDoor,pendant,board,frame,tube} from './bits.js';
import {planter} from './garden.js';

const berry=0x8f3043,red=0xdb4335,peach=0xf9b983,cream=0xffe1b4,wall=0xead0b4;
const violet=0x292b4a,teal=0x19787d,sea=0x45b4af,metal=0x424556,black=0x121c29;
const AX=-5.371,AZ=2.644,W=3.004;
function corner(f){
 return f.at(AX,0,AZ,-pi/4);
}
function tripod(f,x,y,z,a){
 const l=f.lod,p=f.at(x,y,z,a);
 for(let j=0;j<3;j++){
   const leg=p.at(0,0,0,j*tau/3+.294);
   leg.beam([0,0,.478],[0,1.168,.061],.037,C.ochre,'wood');
   if(!l){
     leg.beam([0,.101,.441],[0,.585,.264],.023,C.brass,'brass');
     leg.beam([0,.74,0],[0,.456,.291],.017,C.edge,'metal');
     leg.box(0,.033,.463,.083,.066,.096,C.iron,'metal');
   }
 }
 p.rod(0,1.163,0,.139,.139,C.brass,'brass');
 p.box(0,1.459,0,.726,.526,.271,C.wood,'wood');
 p.box(0,1.458,.208,.531,.457,.209,black,'rubber');
 p.box(0,1.452,.376,.436,.396,.071,C.ochre,'wood');
 p.disc(0,1.443,.449,.162,.149,C.brass,'brass',14);
 p.disc(0,1.443,.532,.117,.029,black,'polish',14);
 if(!l){
   for(let j=0;j<5;j++)p.box(0,1.459,.126+.047*j,.583-.024*j,.512-.021*j,.028,metal,'textile');
   p.ring(0,1.443,.544,.133,.022,.796,C.brass,'brass');
   p.circle(-.036,1.481,.554,.024,sea,'lit');
   for(const k of [-1,1]){
     p.box(k*.322,1.461,.151,.031,.484,.074,C.brass,'brass');
     p.rod(k*.316,1.214,.243,.028,.389,C.brass,'brass',qpi);
   }
   p.box(0,1.727,.007,.58,.034,.192,C.dark,'paint');
   p.box(0,1.803,0,.256,.049,.041,C.wood,'wood');
   p.box(.351,1.589,.195,.071,.171,.074,C.brass,'brass');
 }
}
function gallery(f){
 const l=f.lod,p=corner(f);
 p.box(0,.303,0,W,.596,.173,berry,'slate');
 p.box(0,.637,.06,W+.062,.109,.246,C.brass,'metal');
 p.box(0,3.111,0,W+.097,.261,.183,violet,'metal');
 if(l===2)p.face(0,1.819,.023,W,2.32,C.glass,'glass');
 else{
   p.glass(0,1.814,0,W,2.407);
   for(const x of [-1.483,-.717,.717,1.483])p.box(x,1.861,.011,.072,2.476,.162,C.brass,'brass');
   p.box(0,2.541,.018,W,.061,.139,cream,'paint');
   p.box(0,1.652,-1.221,2.841,3.098,.088,violet,'wood');
   p.box(0,.449,-.65,2.911,.192,1.118,C.wood,'wood');
   for(const k of [-1,1])display(p,k*.833,1.685,-1.143,.779,1.207,k>0?'portrait':'studio',C.brass,k*.053);
   tripod(p,.033,.543,-.622,.19);
   p.art('phototag',0,2.758,.062,2.638,.319);
   p.box(0,2.756,.026,2.681,.404,.057,black,'metal');
 }
 f.box(-2.459,.391,3.651,3.788,.753,.294,berry,'slate');
 f.box(-2.459,.801,3.691,3.874,.111,.318,cream,'stone');
 f.box(-2.459,3.116,3.641,3.817,.245,.323,black,'metal');
 if(l===2){
   f.art('filmBay',-2.459,1.887,3.711,3.711,2.137,0,0,0xb1b8bb);
   f.face(-2.459,1.877,3.73,.063,2.077,C.brass);return;
 }
 f.glass(-2.459,1.857,3.706,3.717,2.304);
 frame(f,-2.459,1.924,3.684,3.761,2.293,.096,.14,C.brass,'brass');
 for(const x of [-3.056,-1.878])f.box(x,1.923,3.707,.061,2.198,.119,C.brass,'brass');
 f.box(-2.459,2.677,3.717,3.686,.055,.114,C.brass,'brass');
 f.box(-2.402,.663,2.712,3.623,.894,1.436,C.wood,'wood');
 f.box(-2.402,1.152,2.719,3.679,.096,1.434,C.ochre,'wood');
 for(let j=0;j<3;j++){
   const x=-3.619+j*1.183;
   display(f,x,2.218,2.759,.962,.673,['coast','dawn','castle'][j],j%2?cream:C.brass,.024*(j-1));
   display(f,x-.12,1.496,3.086,.644,.445,['sun','castle','coast'][j],C.wood);
   if(!l){
     for(let i=0;i<3;i++){
       const u=x+.273,v=1.28+i*.168;
       f.box(u,v,3.14,.173,.156,.21,red);
       f.art('box',u,v,3.249,.157,.149);
     }
     for(const k of [-1,1])f.box(x+k*.292,2.798,2.747,.017,.498,.019,C.edge,'metal');
   }
 }
}
function booth(f){
 const l=f.lod;
 f.box(4.183,1.594,2.552,4.393,3.136,1.857,berry,'ribs');
 f.box(4.181,2.893,3.734,4.422,.521,.638,violet,'paint');
 f.box(4.177,.154,3.839,4.518,.295,.899,black,'stone');
 for(const x of [2.093,4.121,6.296]){
   f.box(x,1.561,3.709,.201,3.066,.847,red,'paint');
   if(l!==2)f.box(x,1.72,4.143,.055,2.349,.039,C.brass,'brass');
 }
 f.art('shoot',3.112,2.873,4.06,1.702,.469);
 f.art('phototag',5.233,2.886,4.059,1.823,.281);
 if(l===2){
   f.face(3.108,1.46,3.607,1.818,2.28,berry,'ribs');
   f.art('portrait',5.183,1.476,3.671,1.534,2.163);return;
 }
 f.box(3.099,1.498,3.528,1.768,2.416,.081,black,'rubber');
 f.rod(3.105,2.57,3.961,.043,1.737,C.brass,'brass',0,qpi);
 const n=l?8:14;
 for(let j=0;j<n;j++){
   const x=2.297+j*1.559/(n-1),h=2.034+.029*Math.sin(j*41.);
   f.box(x,2.527-h*.5,3.842,h*.943/n,h,.194,j%3===1?0x922437:0xb6313a,'textile',j%2?.397:-.397);
   f.box(x,.64,3.943,h*.945/n,.074,.019,C.brass,'brass',j%2?.311:-.311);
   if(!l)f.ring(x,2.556,3.968,.058,.023,.641,C.brass,'brass');
 }
 f.box(3.838,1.535,3.976,.263,1.532,.114,violet,'metal');
 f.art('film',3.835,1.576,4.042,.232,.77);
 f.face(3.836,1.011,4.046,.16,.071,sea,'lit');
 f.box(5.194,1.493,3.63,1.879,2.266,.11,black,'paint');
 display(f,5.191,1.561,3.799,1.162,1.815,'studio',C.brass);
 for(const k of [-1,1])f.art('film',5.193+.816*k,1.562,3.781,.301,1.983);
 f.glass(5.177,1.513,4.026,1.946,2.22);
 if(!l){
   for(let i=0;i<11;i++)f.disc(2.284+i*.378,3.067,4.047,.035,.032,cream,'bulb',6);
   f.box(5.163,.461,4.011,1.739,.131,.121,C.ochre,'wood');
 }
}
function front(f){
 const l=f.lod;
 f.box(-.029,1.624,-1.525,12.821,3.247,3.312,wall,'ceramic');
 f.box(-6.293,1.626,.783,.292,3.244,1.683,violet,'ceramic');
 f.box(6.242,1.603,1.771,.247,3.202,3.652,red,'slate');
 f.box(.94,3.148,2.212,10.962,.172,3.049,violet,'paint');
 f.box(.974,.084,2.011,10.862,.162,3.259,C.gray,'stone');
 f.box(.632,1.551,1.227,2.782,3.057,.161,black,'ribs');
 if(l!==2){
   f.art('roomPhoto',-.157,1.663,.151,11.869,2.856);
   f.art('portrait',.639,1.538,1.324,1.136,1.741);
 }
 gallery(f);booth(f);
 insetDoor(f,.662,3.23,2.431,teal,C.brass,.102,2.637);
 for(const x of [-.608,1.927])f.box(x,1.597,3.469,.157,3.17,.579,metal,'metal');
 f.box(.663,2.923,3.451,2.602,.339,.443,violet,'paint');
 f.art('phototag',.656,2.91,3.686,2.328,.294);
 f.box(.666,.008,3.797,2.637,.015,.76,C.dark,'rubber');
 if(l!==2){
   for(const k of [-1,1]){
     f.art(k===-1?'negative':'phototag',.663+k*.579,1.748,3.295,.866,.299);
     f.face(.663+k*.579,1.027,3.347,.993,.038,sea,'lit');
   }
   f.box(.666,.016,4.116,2.539,.011,.065,C.brass,'metal');
   board(f,-1.379,4.484,'portrait',black);
   for(const x of [-3.293,-1.587,.639])pendant(f,x,2.813,3.03,.361,violet);
   planter(corner(f),0,.027,.519,2.203,883,[0xee8461,0xffab8a]);
 }
 const west=f.at(-6.448,0,-.776,-qpi);
 west.box(-.16,.314,.079,4.363,.627,.167,metal,'slate');
 west.box(.231,1.828,.079,3.994,2.223,.141,black,'metal');
 west.art('negative',.222,1.831,.161,3.799,1.813);
 if(l!==2){
   west.glass(.227,1.833,.198,3.886,1.893);
   west.box(.221,2.962,.244,4.189,.117,.484,berry,'metal');
   west.box(.223,2.876,.329,3.901,.037,.084,cream,'bulb');
   for(const k of [-1,1])west.box(.226+k*1.957,1.806,.167,.071,2.177,.127,C.brass,'brass');
   spine(west,-2.071,.081,3.172,.171,.056,C.iron,3);
 }
 const east=f.at(6.398,0,.19,qpi);
 windowBay(east,-1.422,1.694,2.458,1.793,berry,3,true);
 louvre(east,1.762,1.554,.217,1.651,1.719,metal,true);
 if(l!==2){
   spine(east,2.889,.057,3.228,.163,.066,berry,3);
   junction(east,.316);
   east.box(-1.413,.409,.185,2.741,.437,.266,black);
   east.art('phototag',-1.416,.398,.332,2.617,.329);
 }
 yard(f);
}


function yard(f){
 const l=f.lod,rear=f.at(0,0,-3.191,pi);
 backDoor(rear,-4.706,red);
 windowBay(rear,-1.529,2.113,2.792,.964,teal,3,false,true);
 windowBay(rear,3.891,1.817,2.849,1.117,teal,3);
 if(l!==2){
   spine(rear,-5.931,.067,3.196,.148,.064,metal,3);
   spine(rear,5.883,.088,3.202,.136,.076,berry,3);
   junction(rear,-3.214);
   louvre(rear,1.248,1.604,.177,1.12,1.232,C.edge,true);
   tube(rear,[[-3.239,1.78,.131],[-3.239,2.966,.136],[5.891,2.966,.121]],.038,black);
 }
 // Folded steel external service stair below the laboratory catwalk.
 const u=-2.08,length=4.792,z=1.316,n=l?9:17;
 if(l===2){
   rear.beam([u,.163,z],[u+length,3.171,z],.152,metal);
   return;
 }
 for(let i=0;i<n;i++){
   const t=(i+.5)/n;
   rear.box(u+t*length,.123+t*3.109,z,length/n+.02,.064,1.06,C.iron,'grate');
   if(!l)rear.box(u+t*length-length/n*.49,.142+t*3.109,z,.038,.041,1.072,peach,'paint');
 }
 for(const k of [-1,1])rear.beam([u,.127,z+k*.491],[u+length,3.179,z+k*.491],.081,metal);
 for(let j=0;j<=6;j++)rear.box(u+j*length/6,.591+3.055*j/6,z+.514,.052,.976,.052,teal,'metal');
 rear.beam([u,1.056,z+.514],[u+length,4.102,z+.514],.041,teal);
 if(!l)rear.beam([u,.627,z+.514],[u+length,3.673,z+.514],.022,C.edge);
 rear.box(3.643,3.131,1.071,1.99,.154,1.668,metal,'grate');
 for(const x of [2.801,4.507])rear.box(x,1.591,1.827,.096,3.176,.083,metal,'metal');
}
function marquee(f){
 const l=f.lod;
 f.box(-.878,3.989,3.597,7.738,1.484,.484,violet,'paint');
 f.plate(-.877,4.014,3.891,7.61,1.287,.189,.175,red,'paint');
 f.plate(-.877,4.014,4.003,7.449,1.114,.074,.177,black,'paint');
 if(l)f.art('photo',-.879,4.011,4.076,5.24,1.042);
 else f.lettering('瞬映写真',-.873,4.018,4.081,.936,.766,.078,1.231,0xb17b47);
 for(const k of [-1,1]){
   f.box(-.879,4.017+k*.654,4.023,6.184,.048,.078,0xb3312a,'lit');
   if(l!==2){
     for(let j=0;j<3;j++){
       f.box(-.877+k*3.142,4.036+(j-1)*.229,4.079,.591-.19*Math.abs(j-1),.061,.057,sea,'lit');
     }
   }
 }
 f.box(-.733,3.194,4.011,8.351,.269,1.682,red,'metal');
 f.box(-.732,3.017,4.026,8.211,.126,1.54,black,'metal');
 f.box(-.747,3.206,4.858,8.351,.054,.048,cream,'bulb');
 if(l!==2){
   for(let j=0;j<4;j++)f.box(-3.839+j*2.053,2.946,4.216,1.654,.051,.296,cream,'bulb');
   for(const k of [-1,1])f.beam([-.728+k*3.771,3.86,3.741],[-.728+k*3.771,3.243,4.831],.033,C.brass,'brass',true);
   const cnt=l?9:22;
   for(let j=0;j<cnt;j++)f.disc(-4.456+j*7.423/(cnt-1),3.047,4.823,.041,.034,C.light,'bulb',6);
 }
}
function studio(f){
 const l=f.lod;
 f.box(-.089,3.337,-.812,13.122,.298,5.217,violet,'metal');
 f.box(1.018,3.351,2.566,10.894,.329,2.58,violet,'metal');
 const p=corner(f);
 p.box(-.077,3.491,-.004,3.633,.812,.437,berry,'metal');
 p.art('negative',-.012,3.475,.229,3.161,.723);
 for(let j=0;j<3;j++){
   p.box(-.047,3.88+j*.166,-.034,3.762,.09,.489,j===1?red:C.brass,'metal');
   f.box(-6.471,3.877+j*.166,-.798,.352,.087,5.021,j===1?red:C.brass,'metal');
 }
 f.box(-.437,4.561,-.262,11.84,2.667,5.778,berry,'ceramic');
 f.box(-2.884,5.923,-.289,6.889,.343,5.838,black,'metal');
 f.box(-2.597,6.277,-.417,5.304,.441,5.438,red,'ceramic');
 f.box(-2.139,6.574,-.981,3.641,.293,4.378,peach,'metal');
 f.box(-1.619,6.903,-1.726,2.437,.457,2.865,violet,'metal');
 f.box(3.449,5.917,-.803,4.386,.269,5.11,C.salt,'metal');
 for(const j of [0,1,2])f.box(-2.483,6.041+j*.211,2.411,.14+4.643-j*.381,.058,.133,j===1?red:cream,j===1?'lit':'metal');
 f.box(4.137,4.413,2.852,3.824,1.369,.794,black,'metal');
 for(const x of [2.423,4.634,5.533]){
   f.box(x,4.693,3.176,.189,1.94,.509,metal,'metal');
   if(!l)f.beam([x,3.654,3.147],[x,5.247,2.368],.064,C.iron,'metal');
 }
 const top=f.at(-1.408,0,2.647);
 windowBay(top,-.614,5.241,7.504,.927,black,6,true,true);
 if(l===2){
   for(let j=-2;j<=2;j++)top.face(-.61+j*1.23,5.241,.061,.073,1.062,black);
 }
 if(l!==2){
   for(let i=-3;i<=3;i++)top.box(-.612+i*1.232,5.186,.124,.066,.987,.054,peach,'metal');
   for(let j=0;j<=3;j++)f.box(-3.682+1.828*j,3.884,3.092,.109,1.261,.923,metal,'metal');
   f.box(-5.862,4.617,2.633,.193,1.891,.36,black,'metal');
 }
 const lw=f.at(-6.369,0,-.216,-qpi);
 windowBay(lw,-.691,4.984,3.728,1.351,black,4,false);
 if(l!==2){
   for(let i=0;i<3;i++)lw.box(-.164,4.091-i*.121,.067,4.936,.059,.134,i===1?teal:C.brass,'metal');
   lw.box(1.936,4.967,.092,1.188,1.636,.143,black,'metal');
   lw.art('portrait',1.934,4.967,.175,.986,1.507);
 }
 const right=f.at(5.493,0,-.548,qpi);
 windowBay(right,-.83,4.841,2.61,1.337,black,3,true);
 if(l!==2){
   condenser(right,1.519,4.712);
   right.box(.17,3.488,.541,4.389,.129,1.073,metal,'grate');
   for(let j=0;j<7;j++)right.box(-1.896+j*.681,3.859,1.019,.038,.781,.056,metal,'metal');
   right.box(.131,4.229,1.016,4.198,.082,.083,teal,'metal');
 }
 const back=f.at(0,0,-3.186,pi);
 windowBay(back,-1.619,4.989,3.667,1.247,black,4);
 back.box(3.619,4.402,.049,1.584,2.263,.113,black,'metal');
 back.box(3.607,4.354,.097,1.389,2.173,.09,teal,'metal');
 back.art('site',3.612,4.751,.15,.584,.378);
 if(l!==2){
   back.box(3.587,5.614,.209,1.808,.137,.461,metal,'metal');
   back.box(3.088,4.31,.183,.059,.316,.082,C.brass,'brass');
   back.box(3.771,4.112,1.798,1.953,.068,.079,teal,'metal');
   for(let j=0;j<6;j++)back.box(2.796+j*.392,3.67,1.798,.047,.89,.047,teal,'metal');
   condenser(back,-4.373,4.891);
   spine(back,1.089,3.239,5.843,.119,.063,black,3);
   roofUnit(f,3.263,6.046,-1.209,2.377,1.977,.867);
 }
 // Double-faced film-strip blade and a real ground-facing lightbox.
 f.box(6.065,3.804,4.234,.302,2.966,1.168,red,'metal');
 for(const k of [-1,1])f.art('portraitTag',6.065+k*.162,3.804,4.241,1.033,2.798,k*qpi);
 f.art('film',6.066,3.805,4.841,.298,2.833);
 if(l!==2){
   for(const y of [3.318,4.627])f.box(6.046,y,3.053,.147,.123,1.44,C.iron,'metal');
   for(const k of [-1,1])f.box(6.061+k*.161,3.802,4.812,.053,2.921,.069,red,'lit');
   f.box(4.017,3.701,3.216,3.94,.851,.674,black,'metal');
   f.art('negative',4.023,3.744,3.567,3.852,.661);
 }
 marquee(f);
}


function camera(f){
 const l=f.lod;
 f.plate(0,0,0,3.669,2.167,1.067,.112,black,'paint');
 f.plate(0,.131,.561,3.518,1.714,.159,.103,violet,'textile');
 f.plate(-.032,.843,.101,3.693,.493,1.134,.081,C.silver,'metal');
 f.plate(-.032,-.908,.041,3.698,.227,1.123,.138,C.salt,'metal');
 f.box(.279,1.181,.104,.993,.491,.823,black,'rubber');
 f.box(.279,1.223,.529,.823,.271,.069,cream,'bulb');
 f.rod(-1.373,1.183,.01,.307,.239,red,'metal',0,0,12);
 f.rod(1.299,1.137,.012,.341,.253,C.iron,'ribs',0,0,12);
 f.disc(.191,-.102,.689,1.038,.447,black,'rubber',24);
 f.disc(.191,-.102,.961,.883,.273,C.salt,'metal',24);
 f.disc(.191,-.102,1.152,.809,.174,violet,'paint',24);
 if(l===2){f.circle(.191,-.102,1.247,.717,teal,'lit');f.circle(.191,-.102,1.283,.607,black,'glass');return;}
 f.ring(.191,-.102,1.219,.817,.087,.94,sea,'lit');
 f.ring(.191,-.102,1.246,.719,.081,.938,C.gold,'brass');
 f.disc(.191,-.102,1.277,.632,.093,black,'polish',24);
 for(let j=0;j<7;j++){
   const a=j*tau/7;
   const p=f.at(.191,-.102,1.337,0,a);
   p.cut('lens',[[-.427,.383],[.28,.383],[.471,.139],[-.047,-.272],[-.336,-.121]],
     .016,.365,0,.579,.448,.022,j%2?0x2b6c87:0x325879,'glass',.09);
 }
 f.circle(.191,-.102,1.363,.288,0x122337,'polish');
 f.circle(-.064,.163,1.375,.103,sea,'lit');
 f.circle(.054,.292,1.378,.044,C.white,'bulb');
 f.ring(.191,-.102,.971,.874,.054,.967,red,'lit');
 f.plate(-1.384,-.061,.614,.71,1.396,.269,.179,berry,'rubber');
 f.disc(-1.091,.857,.719,.107,.107,red,'lit',10);
 f.face(1.364,.831,.675,.461,.227,C.dark,'glass');
 if(l)return;
 f.box(.286,1.204,.583,.043,.271,.059,C.iron,'metal');
 for(let j=0;j<23;j++){
   const p=f.at(.191,-.102,1.277,0,j*tau/23);
   p.box(0,.737,0,.021,.042,.021,C.cream,'metal');
 }
 for(const k of [-1,1]){
   f.box(k*1.841,.117,.092,.138,.24,.273,C.brass,'brass');
   f.disc(k*1.602,.856,.689,.043,.032,metal,'metal',8);
 }
 for(let i=0;i<9;i++)f.box(-1.382,.462-i*.133,.753,.583,.029,.027,red,'paint');
 f.face(.262,1.227,.581,.719,.024,peach);
 f.box(.252,-1.102,0,1.724,.167,.699,black,'metal');
}
export function photo(){
 return {ground:front,upper:studio,features:[{name:'35mm',build:camera,locations:[[3.934,5.268,3.214]],high:true}]};
}

