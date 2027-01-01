import * as T from 'three';
import {text3} from '../letters.js';
import {localShop} from '../corners.js';
import {tea} from './fixtures.js';
import {PI,half,metal,steel,dark,deep,jade,teal,surf,cream,sand,amber,salmon,orange,wood,gold,light} from './art.js';

let topShell=null;
function roundedCorner(){
 if(!topShell){
  topShell=new T.CylinderGeometry(.5,.5,1,9,1,false,0,half);
  topShell.rotateZ(-half)
 }
 return topShell
}
export function wheel(m,x,z,side){
 const {solid,b,rod}=m;
 const y=.467,outer=z+side*.146,rot=side===1?0:PI;
 solid('tube18',x,y,z,.912,.289,.912,0x111722,'rubber',0,0,half);
 solid('tube18',x,y,outer,.703,.037,.703,0x26323b,'rubber',0,0,half);
 solid('tube16',x,y,outer+side*.024,.568,.041,.568,steel,'satin',0,0,half);
 solid('tube12',x,y,outer+side*.043,.409,.031,.409,deep,'satin',0,0,half);
 solid('tube12',x,y,outer+side*.069,.203,.047,.203,sand,'steel',0,0,half);
 if(side>0)for(let i=0;i<6;i++){
   const a=i*PI/3,dx=Math.cos(a),dy=Math.sin(a);
   solid('tube6',x+.147*dx,y+.147*dy,outer+.064,.039,.023,.039,steel,'steel',0,0,half);
   b(x+.237*dx,y+.237*dy,outer+.043,.071,.029,.023,metal,'satin',0,0,0,a)
 }
 for(let i=0;i<9;i++){
   const a=i*PI/9,v=(i+1)*PI/9;
   rod([x+.492*Math.cos(a),y+.492*Math.sin(a),z+side*.133],[x+.492*Math.cos(v),y+.492*Math.sin(v),z+side*.133],.076,cream,'satin',0,5)
 }
}
function cabin(m){
 const {b,card,solid,rod,pane}=m;
 b(-2.567,.873,0,1.56,.747,2.106,teal,'paint');
 b(-2.614,1.209,0,1.401,.16,2.048,cream,'satin');
 b(-2.413,2.347,0,1.144,.148,2.117,jade,'satin');
 b(-2.378,2.445,0,1.219,.105,2.131,cream,'paint');
 b(-1.923,1.784,0,.137,1.223,2.132,jade,'satin');
 b(-2.668,1.355,0,1.259,.198,2.022,dark,'rubber');
 for(const s of [-1,1]){
   const z=s*1.02;
   rod([-3.258,1.26,z],[-2.895,2.386,z],.106,cream,'satin');
   b(-2.381,1.782,z,.052,1.071,.071,steel,'steel');
   b(-2.135,1.797,z,.383,.929,.053,0x1c4453,'vinyl');
   pane(-2.538,1.804,z,.976,1.005,.218,s>0?0:PI);
   b(-2.378,1.191,z,1.153,.072,.079,cream,'satin');
   b(-2.367,1.148,z+s*.047,.919,.048,.037,deep,'satin');
   b(-2.08,1.132,z+s*.083,.149,.042,.043,steel,'steel');
   b(-2.76,1.939,.98*s,.832,.012,.039,steel,'steel');
   rod([-2.953,1.416,z],[-3.092,1.494,1.27*s],.039,steel);
   b(-3.11,1.603,1.273*s,.073,.312,.192,deep,'satin',0,.087);
   b(-3.067,1.603,1.272*s,.014,.273,.167,steel,'steel',0,.087);
   b(-3.351,.995,.802*s,.088,.282,.277,metal,'steel');
   solid('tube10',-3.413,1.024,.814*s,.213,.083,.213,light,'paint',1.217,0,0,half);
   b(-3.391,.793,.801*s,.077,.068,.272,salmon,'paint',.628);
   b(-2.294,.598,z,1.069,.146,.163,metal,'steel');
   b(-2.475,1.719,s*.593,.203,.572,.553,0xae714c,'fabric',0,0,0,-.119);
   b(-2.523,1.983,s*.593,.226,.293,.296,wood,'fabric')
 }
 b(-3.106,1.768,0,.027,1.104,1.946,0x245066,'vinyl',.094,0,0,-.313);
 pane(-3.157,1.782,0,1.833,.946,.213,-half);
 b(-3.142,1.803,0,.068,1.141,.045,metal,'steel',0,0,0,-.315);
 for(const s of [-1,1])rod([-3.305,1.323,s*.859],[-3.232,1.528,s*.222],.022,dark);
 b(-3.366,.889,0,.066,.406,1.152,dark,'rubber');
 for(let j=0;j<5;j++)b(-3.406,.731+j*.073,0,.031,.033,1.123,steel,'steel');
 b(-3.434,.621,0,.196,.143,2.256,metal,'steel');
 card('plate',-3.539,.637,0,.513,.177,.233,-half);
}
function coffeeMachine(m,x,y,z){
 const {b,card,solid}=m;
 b(x,y+.319,z,.719,.636,.498,steel,'satin');
 b(x,y+.31,z+.242,.661,.416,.068,deep,'rubber');
 b(x,y+.573,z+.048,.743,.152,.517,teal,'satin');
 card('tag',x,y+.57,z+.311,.638,.139,.411);
 b(x,y+.039,z+.119,.753,.065,.592,dark,'rubber');
 for(const s of [-1,1]){
   const a=x+s*.163;
   solid('bead8',a,y+.745,z,.252,.239,.244,wood,'vinyl');
   solid('tube8',a,y+.867,z,.268,.024,.259,dark,'rubber');
   solid('tube8',a,y+.429,z+.288,.083,.156,.082,steel,'steel');
   solid('mug',a,y+.176,z+.298,.129,.202,.126,cream,'ceramic');
   solid('bead8',a,y+.183,z+.298,.139,.085,.137,teal,'vinyl')
 }
 for(let j=0;j<8;j++)b(x-.286+j*.08,y+.084,z+.34,.021,.014,.138,metal,'steel')
}
function counter(m,rnd){
 const {b,solid,card,pane,halo,rod}=m;
 b(.712,1.123,1.169,4.349,.107,.634,wood,'wood');
 b(.712,1.151,1.184,4.37,.059,.649,0xe2b675,'wood');
 b(.712,1.208,-.579,4.21,.126,.692,steel,'steel');
 for(let k=-1;k<=1;k++){
  const u=.682+k*1.516;
  rod([u,.719,1.027],[u,1.112,1.421],.047,metal,'steel');
  b(u,1.028,1.097,.082,.157,.136,deep,'satin')
 }
 b(.318,.827,1.279,1.596,.352,.042,deep,'satin');
 b(.612,1.047,1.491,4.209,.087,.043,jade,'satin');
 b(.619,1.038,1.513,4.064,.023,.025,light,'vinyl',1.397);
 card('work',.318,.827,1.306,1.432,.327,.315);
 card('sale',1.375,.831,1.093,.461,.264,.28);
 coffeeMachine(m,-.79,1.248,-.537);
 b(.146,1.442,-.593,.731,.359,.539,deep,'satin');
 b(.142,1.635,-.607,.719,.054,.563,metal,'steel');
 for(let j=0;j<6;j++){
   const x=-.113+j*.103;
   solid('tube7',x,1.766,-.547,.091,.201,.093,[teal,salmon,amber][j%3],'vinyl');
   solid('tube6',x,1.881,-.547,.053,.041,.054,cream,'paint')
 }
 b(1.792,1.856,-.919,1.958,1.143,.104,deep,'satin');
 card('menu',1.407,1.842,-.858,.898,1.027,.476);
 card('drink',2.316,1.871,-.856,.723,.935,.368);
 // Warm case with toasted sandwiches, folded cartons, paper wraps and tongs.
 b(1.869,1.249,1.103,1.412,.139,.494,deep,'satin');
 b(1.869,1.756,1.086,1.424,.067,.469,metal,'steel');
 b(1.869,1.726,1.279,1.331,.026,.044,light,'paint',1.992);
 b(1.869,1.492,1.09,1.341,.026,.452,gold,'steel');
 for(const s of [-1,1])b(1.868+s*.689,1.496,1.297,.029,.463,.021,steel,'steel');
 for(let j=0;j<5;j++)for(let k=0;k<2;k++){
   const x=1.347+j*.258,y=1.335+k*.199,z=1.129;
   const angle=(rnd()-.5)*.191;
   b(x,y,z,.227,.046,.246,0xe0a049,'fabric',.184,angle);
   b(x,y+.028,z,.209,.034,.264,j%2?0x8caa44:0xbf5641,'paint',.118,angle);
   b(x,y+.066,z,.234,.049,.249,0xd49344,'fabric',.267,angle);
   b(x,y+.054,z,.063,.112,.271,k?cream:0xf5d69b,'fabric',0,angle)
 }
 pane(1.868,1.499,1.309,1.359,.418,.163);
 card('price',1.861,1.249,1.356,.279,.104,.198);
 for(let i=0;i<3;i++)tea(m,-1.116+i*.226,1.178,1.113,[orange,teal,amber][i]);
 for(let i=0;i<8;i++)solid('bead7',.895,1.258+i*.029,1.102,.16,.136,.164,i%2?cream:salmon,'vinyl');
 b(.318,1.222,1.12,.328,.088,.301,dark,'rubber');
 b(.318,1.386,1.176,.39,.242,.041,deep,'satin',0,0,-.197);
 card('tag',.318,1.392,1.204,.368,.117,.334,0,-.197);
 b(.318,1.302,1.186,.327,.011,.029,0x46ffde,'paint',.829);
 for(const s of [-1,1]){
   b(.648+1.181*s,2.409,.891,1.616,.043,.069,light,'paint',1.944);
   halo(.648+1.181*s,1.271,1.388,2.474,.953,light,.172,false)
 }
}
function blind(m){
 const {b,rod,solid,card}=m;
 for(let i=0;i<17;i++){
   const x=.616+(i-8)*.276,c=i%2?cream:salmon;
   b(x,2.538,1.548,.274,.039,1.082,c,'fabric',.146,0,.284);
   b(x,2.303,2.069,.274,.147,.039,c,'fabric',.126);
   solid('tube7',x,2.246,2.069,.273,.027,.151,c,'fabric',.141,0,half);
   if(i%2===1)solid('egg',x,2.307,2.097,.053,.054,.043,light,'paint',1.934)
 }
 for(const s of [-1,1]){
   const x=.618+s*2.273;
   rod([x,1.809,1.037],[x,2.399,2.006],.036,metal);
   rod([x,2.716,1.089],[x,2.398,2.041],.034,metal)
 }
 b(.627,2.707,1.071,4.778,.126,.171,jade,'satin');
 b(.615,2.394,2.058,4.685,.029,.066,gold,'steel');
 b(.588,2.375,1.972,4.541,.026,.048,light,'paint',1.873)
}
export function foodVan(m,x,z,rnd,solidBox){
 const t=localShop(m,x,0,z,PI),{b,solid,cyl,card,ao,halo,rod}=t;
 b(0,.537,0,6.613,.364,1.891,dark,'rubber');
 b(.712,.899,0,4.885,.828,2.109,teal,'paint');
 b(.712,1.806,-.988,4.861,1.891,.143,cream,'paint');
 b(.702,2.676,0,4.914,.293,2.091,cream,'paint');
 b(.671,2.853,0,5.036,.177,1.824,cream,'paint');
 b(3.053,1.773,0,.189,1.873,2.109,cream,'paint');
 b(-1.614,1.749,0,.173,1.976,2.089,cream,'paint');
 for(const s of [-1,1]){
   b(.703,.704,s*1.061,4.886,.038,.038,gold,'satin');
   b(.655,1.118,s*1.064,4.811,.027,.041,cream,'vinyl');
   b(.681,.402,s*1.024,4.761,.087,.127,metal,'steel');
   solid(roundedCorner(),.677,2.722,.899*s,5.013,.371,.339,cream,'paint',.11,s<0?PI:0);
   wheel(t,-2.476,1.024*s,s);wheel(t,2.224,1.024*s,s);
   for(const u of [-1.397,2.786])b(u,1.81,s*1.05,.106,1.323,.159,deep,'satin');
 }
 b(3.186,1.127,0,.08,.103,2.142,jade,'satin');
 for(const s of [-1,1]){
  b(3.191,.823,s*.789,.127,.299,.193,dark,'satin');
  for(let i=0;i<2;i++)b(3.264,.749+.146*i,s*.789,.031,.116,.141,i?orange:salmon,'vinyl',.483);
 }
 b(3.203,.537,0,.203,.123,2.194,metal,'steel');
 card('plate',3.319,.581,0,.568,.159,.214,half);
 card('drink',3.164,1.891,.448,.724,.926,.156,half);
 for(let k=0;k<11;k++)b(3.163,1.607+k*.054,-.492,.047,.031,.654,metal,'steel');
 b(.617,1.035,0,4.276,.116,1.964,wood,'wood');
 b(.669,2.919,-.391,1.479,.389,.773,steel,'satin');
 for(let k=0;k<9;k++)b(.138+k*.126,2.99,-.784,.064,.176,.033,deep,'rubber');
 cabin(t);counter(t,rnd);blind(t);
 b(.581,3.231,.853,4.474,.692,.184,deep,'satin');
 for(const s of [-1,1])b(.58,3.236+s*.341,.906,4.476,.058,.108,gold,'steel');
 card('dockLogo',-.998,3.243,.963,.652,.656,.492);
 text3(t,'盐风小站',.692,3.239,1.019,.498,.125,cream,.831,{space:1.217});
 card('drink',2.404,3.231,.952,.413,.548,.428);
 card('coffee',.496,1.904,-1.069,3.92,.763,.293,PI);
 b(.541,1.41,-1.073,4.181,.043,.069,amber,'vinyl',.637);
 card('shore',.571,.889,-1.07,3.717,.381,.111,PI);
 ao(.178,.016,0,7.284,2.97,.762);
 for(const u of [-2.476,2.224])for(const s of [-1,1])ao(u,.018,s*1.01,1.453,.769,.763);
 halo(.719,.021,1.624,5.369,2.779,light,.219);
 solidBox('saltwind-van',x+.103,z,6.993,2.47,2.936);
 solidBox('pickup-counter',x-.715,z-1.344,4.538,.371,1.207);
 solidBox('service-shade',x-.62,z-1.548,4.718,1.114,.541,2.148);
 solidBox('roof-sign',x-.58,z-.882,4.476,.359,.701,2.902)
}
