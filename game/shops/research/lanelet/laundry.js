import {C,qpi,pi,tau,seeded} from './frame.js';
import {windowBay,backDoor,service,roofUnit,spine,louvre,condenser,junction,display,insetDoor,pendant,board,frame,tube} from './bits.js';

const butter=0xffdd91,milk=0xfff1d2,blue=0x167897,sea=0x27acb0,suds=0x94e1d4,red=0xe55c44,navy=0x194665;
const R=1.969,X=4.365,Z=2.041;
function curved(f,y,h,r,out,c,m,glass=false){
 const n=[11,7,4][f.lod],a=qpi/n;
 const w=2*r*Math.tan(a*.5);
 for(let j=0;j<n;j++){
   const t=(j+.5)*a,p=f.at(X+Math.sin(t)*r,0,Z+Math.cos(t)*r,t);
   if(glass){
     if(f.lod!==2)p.glass(0,y,0,w+.009,h);
     else p.face(0,y,0,w+.018,h,C.glass,'glass');
     if(j%3===0&&f.lod!==2)p.box(-w*.5,y,0,.062,h,.133,c,m);
   }else p.box(0,y,0,w+out*Math.tan(a*.5)+.004,h,out,c,m);
 }
}
function corner(f){
 const lod=f.lod;
 curved(f,.288,.573,R,.17,blue,'ceramic');
 curved(f,1.819,2.53,R,.034,milk,'metal',true);
 curved(f,3.101,.242,R,.207,blue,'paint');
 if(lod===2)return;
 curved(f,.592,.099,R+.017,.218,milk,'metal');
 curved(f,2.667,.049,R,.132,milk,'metal');
 curved(f,1.314,.037,R,.031,milk,'metal');
 if(!lod)curved(f,1.376,.018,R,.022,sea,'paint');
 for(const a of [0,qpi]){
   const p=f.at(X+Math.sin(a)*R,0,Z+Math.cos(a)*R,a);
   p.box(0,1.604,0,.151,3.207,.218,milk,'metal');
 }
}
function glazing(f,left,right,n){
 const w=right-left,x=(left+right)*.5;
 f.box(x,.268,3.992,w,.535,.215,blue,'ceramic');
 f.box(x,.594,4.016,w,.133,.238,milk,'metal');
 f.box(x,3.075,4.001,w,.295,.231,blue,'paint');
 if(f.lod===2){
   f.art(x<0?'washBay':'washRight',x,1.767,4.014,w,2.417,0,0,0xa1b6c4);
   for(const k of [-1,1])f.face(x+k*w*.165,1.746,4.033,.082,2.277,milk);
   f.face(x,2.575,4.036,w,.049,milk);return;
 }
 for(let i=0;i<n;i++)f.glass(left+w*(i+.5)/n,1.76,4.012,w/n,2.476);
 for(let i=0;i<=n;i++)f.box(left+w*i/n,1.786,4.014,.064,2.573,.148,milk,'metal');
 f.box(x,2.667,4.021,w,.057,.146,milk,'metal');
 f.face(x,1.318,4.047,w,.041,milk);
 if(!f.lod){
   f.face(x,1.384,4.047,w,.017,sea);
   for(let j=0;j<n;j++){
     const u=left+(j+.5)*w/n;
     f.circle(u,1.33,4.062,.113,milk);
     f.circle(u,1.33,4.067,.096,blue);
     f.circle(u-.018,1.357,4.072,.041,milk);
   }
 }
}
// A single front drum prototype is instanced on the seven washing cabinets.
// X/Y fit independently of the wall so the chrome bezel always stays round.
function drum(f){
 f.circle(0,0,.017,.373,navy,'rubber');
 if(f.lod){
   f.circle(0,0,.047,.341,C.silver,'metal');
   f.circle(0,0,.071,.287,0x163850,'polish');return;
 }
 f.circle(0,0,.044,.322,0x26799a,'glass');
 f.circle(0,0,.071,.281,0x163850,'polish');
 f.ring(0,0,.099,.359,.078,.843,C.tin,'metal');
 f.bezel(0,0,.141,.293,.917,C.edge,'polish');
 f.bezel(0,0,.144,.339,.968,C.silver,'polish');
 f.face(-.112,.119,.121,.224,.039,suds,'glass',0,0,.528);
 f.face(.084,-.124,.129,.157,.026,blue,'glass',0,0,.421);
 f.box(.326,0,.139,.084,.188,.087,C.iron,'metal');
}
function machines(f){
 const lod=f.lod;
 if(lod===2)return;
 for(let j=0;j<4;j++){
   const x=.712+j*1.058;
   f.box(x,1.315,2.324,1.026,2.329,.874,C.silk,'paint');
   f.box(x,.198,2.348,.984,.248,.871,C.oil,'rubber');
   for(const y of [.793,1.894]){
     f.box(x,y+.439,2.785,.971,.158,.077,blue);
     f.face(x-.236,y+.441,2.831,.302,.095,C.coal,'glass');
     if(!lod){
       f.face(x-.208,y+.441,2.837,.148,.041,C.teal,'lit');
       f.disc(x+.321,y+.441,2.845,.055,.026,C.silver,'metal',10);
       f.box(x,y-.401,2.774,.917,.021,.019,C.edge,'metal');
     }
   }
 }
 f.box(2.302,2.515,2.312,4.438,.113,1.032,sea);
 f.art('washout',2.301,2.748,2.508,1.231,.409);
 for(const [j,key] of ['price','bubble'].entries()){
   const x=-5.542+j*1.109;
   f.box(x,1.458,2.286,.974,2.78,.879,j?butter:sea);
   f.box(x,1.724,2.757,.849,1.48,.092,C.tin,'metal');
   f.art(key,x,1.731,2.818,.829,1.324);
   f.box(x,.673,2.739,.817,.272,.103,navy,'rubber');
   f.face(x,.684,2.796,.571,.139,C.coal,'glass');
   f.art(j?'hours':'vendor',x,2.592,2.752,.847,.352);
 }
 f.box(-3.219,.611,2.512,1.235,1.186,.832,milk,'ceramic');
 f.box(-3.213,1.221,2.518,1.277,.118,.946,C.wood,'wood');
 if(!lod)for(let i=0;i<3;i++)for(let j=0;j<3;j++){
   f.box(-3.56+i*.338,1.358+j*.158,2.594,.303,.141,.494,[sea,C.white,C.melon,suds][(i+j)%4],'textile',j*.037);
 }
 const p=f.at(5.081,0,2.48,.832);
 p.box(0,.491,0,1.562,.959,.561,sea,'ceramic');
 p.box(0,1.011,.009,1.629,.126,.641,milk,'wood');
 if(!lod)for(let k=-2;k<=2;k++){
   const u=k*.249;
   p.box(u,1.277,.036,.221,.386,.27,k%2?butter:milk);
   p.art('lamp',u,1.279,.179,.201,.317);
 }
 for(let j=0;j<5;j++)pendant(f,-5.388+j*2.419,2.875,3.421,.32,j%2?blue:butter);
}
function basket(f,x,z){
 const k=f.at(x,0,z,-.12);
 for(const s of [-1,1])for(const j of [-1,1])k.disc(.39*s,.093,.216*j,.087,.051,C.iron,'rubber',9);
 k.box(0,.255,0,.859,.091,.503,C.edge,'grate');
 k.box(0,.489,0,.847,.338,.506,sea,'grate');
 k.box(0,.714,0,.913,.059,.545,C.silver,'metal');
 for(const s of [-1,1])k.box(s*.445,.493,0,.034,.471,.551,C.salt,'metal');
 if(!f.lod){
   k.box(0,.753,0,.823,.036,.451,C.dark,'rubber');
   for(let j=0;j<5;j++)k.box(-.391+j*.195,.506,.263,.018,.418,.022,C.silver,'metal');
   for(const j of [-1,1])k.beam([.418,.551,.214*j],[.519,.984,.218*j],.021,C.edge,'metal',true);
   k.rod(.521,.99,0,.035,.497,navy,'rubber',qpi);
   k.box(-.164,.824,.058,.362,.108,.357,C.cream,'textile',-.138);
 }
}
function ground(f){
 const l=f.lod;
 f.box(-.101,1.622,-1.965,12.87,3.241,5.033,butter,'ceramic');
 f.box(-.974,.096,2.225,11.076,.191,3.443,C.salt,'stone');
 f.box(4.862,.089,1.472,2.867,.174,1.926,C.salt,'stone');
 f.box(-6.293,1.608,2.292,.487,3.199,3.467,butter,'ceramic');
 f.box(6.201,1.617,1.301,.261,3.225,1.488,blue,'ceramic');
 f.box(-1.144,1.602,1.517,2.392,3.187,.211,navy,'ribs');
 if(l!==2)f.art('roomWash',-.042,1.671,.574,11.986,2.866);
 f.box(-.512,3.182,1.981,11.829,.119,3.912,milk,'paint');
 glazing(f,-6.041,-2.362,3);
 glazing(f,.085,X,3);corner(f);
 for(const k of [-1,1]){
   f.box(-1.145+k*1.225,1.589,3.719,.146,3.159,.661,blue,'metal');
   f.box(-1.145+k*1.236,.241,3.818,.192,.478,.579,navy,'stone');
 }
 f.box(-1.141,2.943,3.749,2.491,.561,.691,sea,'paint');
 insetDoor(f,-1.143,3.647,2.263,milk,C.silver,.084,2.544);
 if(l!==2){
   f.art('washout',-1.137,2.936,4.109,1.731,.473);
   f.box(-1.119,.008,4.026,2.209,.015,.589,C.oil,'rubber');
   for(const k of [-1,1])f.card('soap',-1.143+k*.57,1.616,3.726,.413);
   f.art('bubble',-1.145,1.781,1.639,.973,1.481);
   board(f,-2.891,4.897,'price',blue);
   basket(f,-5.331,4.589);
 }
 machines(f);
 const west=f.at(-6.543,0,-.223,-qpi);
 windowBay(west,1.914,1.757,2.803,1.627,blue,3,true);
 louvre(west,-1.341,1.688,.191,1.964,1.197,C.iron,true,.125);
 if(!l)spine(west,-3.639,.068,3.231,.152,.066,blue,3);
 const east=f.at(6.341,0,-1.438,qpi);
 windowBay(east,-1.343,1.831,2.649,1.686,blue,3,true,true);
 if(l!==2){
   east.box(-1.348,.471,.196,3.026,.932,.342,navy,'ceramic');
   east.art('washtag',-1.343,.519,.38,2.671,.338);
   condenser(east,1.661,2.318);
   spine(east,2.691,.077,3.214,.152,.069,C.salt,3);
   junction(east,1.693);
 }
 service(f.at(-.072,0,-4.492,pi),{w:12.622,c:blue});
}


function mascot(f){
 const l=f.lod;
 f.disc(0,0,0,1.082,.277,navy,'paint',l===2?12:30);
 f.disc(0,0,.154,1.001,.072,milk,'paint',l===2?12:30);
 if(l===2){f.card('soap',0,0,.201,1.886);return;}
 f.ring(0,0,.184,.975,.085,.939,sea,'lit');
 f.ball(0,.177,.293,1.418,1.246,.623,sea,'polish',0,0,0,16);
 f.ball(0,.068,.453,1.343,.841,.413,suds,'paint',0,0,0,16);
 for(const k of [-1,1]){
   f.ball(k*.241,.084,.663,.119,.178,.048,C.night,'polish',0,0,0,10);
   f.ball(k*.431,-.031,.614,.188,.083,.056,0xf98784,'paint');
   if(!l)f.ball(k*.236,.113,.691,.039,.041,.017,C.white,'lit');
 }
 if(!l){
   f.ball(-.286,.598,.512,.295,.097,.026,C.white,'paint',0,.41);
   tube(f,[[-.094,.002,.677],[-.025,-.048,.677],[.031,-.048,.677],[.107,.013,.675]],.021,navy,'paint',.046);
   f.ball(.422,.61,.412,.132,.141,.147,C.cream,'lit');
 }
 for(let j=0;j<4;j++){
   const x=-.416+j*.27;
   f.ball(x,-.419,.387,.217,.531,.211,j%2?suds:sea,'paint',0,j%2?.207:-.227);
 }
 for(const [x,y,r] of [[-.95,.883,.182],[.881,.993,.284],[1.175,.532,.115],[-1.081,-.424,.123]]){
   f.ball(x,y,.219,r*2,r*2,r*2,suds,'paint',0,0,0,10);
   if(!l)f.ball(x-r*.233,y+r*.304,.219+r*.896,r*.514,r*.395,r*.23,C.cream,'lit');
 }
}
function awning(f){
 const l=f.lod;
 // Offset roof slab, curved corner coping, thin copper drip edge.
 f.box(-.095,3.291,-1.561,13.569,.234,6.229,milk,'paint');
 f.round(-.073,3.448,.379,13.811,.412,8.213,.118,butter,'paint');
 f.round(-.073,3.629,.379,13.854,.084,8.289,.119,blue,'paint');
 f.round(-.073,3.273,.379,13.866,.114,8.331,.123,navy,'metal');
 f.box(-2.097,3.294,4.286,8.447,.133,.589,sea,'paint');
 if(l!==2){
   f.box(-2.097,3.219,4.448,8.39,.048,.104,milk,'bulb');
   f.box(-1.143,3.249,4.568,3.115,.116,1.264,blue,'metal',0,0,.036);
   f.box(-1.143,3.237,5.191,3.142,.134,.048,suds,'paint');
   for(const k of [-1,1])f.beam([-1.147+k*1.411,3.77,4.075],[-1.147+k*1.411,3.313,5.107],.034,C.edge,'metal',true);
   curved(f,3.398,.082,R+.423,.089,C.cream,'lit');
 }
}
function lineDry(f){
 if(f.lod===2)return;
 const p=f.at(-6.144,0,-1.198,-qpi);
 p.box(0,4.041,.29,4.721,.149,.847,C.iron,'metal');
 for(const k of [-1,1])p.box(k*2.283,4.622,.58,.064,1.206,.058,blue,'metal');
 p.box(0,5.661,.563,4.746,.041,.057,C.edge,'metal');
 p.box(0,5.148,.652,4.666,.061,.073,suds,'metal');
 p.box(0,4.218,.65,4.666,.054,.051,blue,'metal');
 if(f.lod)return;
 for(let i=-7;i<=7;i++)p.box(i*.291,4.656,.651,.031,.962,.032,C.iron,'metal');
 for(let j=0;j<5;j++){
   const x=(j-2)*.784;
   const color=[C.white,suds,red,C.cream,C.sky][j];
   p.box(x,5.128,.472,.648,1.004-j*.029,.062,color,'textile',0,.026*(j-2));
   p.box(x,5.437,.501,.65,.063,.026,j%2?C.white:sea,'textile');
   for(const k of [-1,1])p.box(x+.244*k,5.666,.532,.047,.111,.047,C.brass,'wood');
 }
}
function upper(f){
 const l=f.lod;
 awning(f);
 f.box(-1.785,5.084,-1.068,8.696,3.154,6.276,butter,'ceramic');
 f.box(3.813,4.666,-1.474,4.454,2.378,5.49,sea,'ceramic');
 f.rod(3.865,4.734,.334,2.381,2.372,blue,'paint',0,0,l===2?12:30);
 f.rod(3.865,5.911,.334,2.476,.144,milk,'paint',0,0,l===2?12:30);
 f.box(-1.789,6.632,-1.059,8.947,.27,6.489,blue,'metal');
 f.box(-1.789,6.814,-1.059,9.017,.143,6.558,milk,'metal');
 const top=f.at(-1.783,0,2.077);
 windowBay(top,0,5.763,7.921,1.119,navy,7,true);
 if(l!==2){
   for(let j=0;j<8;j++)top.box(-3.612+j*1.032,5.728,.143,.052,1.39,.074,milk,'metal');
   f.rod(3.865,5.767,.334,2.396,.131,suds,'lit',0,0,26);
   for(const u of [-.041,1.073,2.383,3.299,4.307]){
     const p=f.at(3.865,0,.334,u);
     p.box(0,4.874,2.382,.972,1.356,.065,navy,'ribs');
     p.box(0,4.856,2.424,.84,1.191,.058,suds,'glass');
     p.box(0,5.108,2.461,.93,.056,.034,C.tin,'metal');
   }
 }
 // Letter caps and the mascot are freestanding, with braced attachments to
 // the round-edged roof. The high parapet retains its own windows behind.
 f.box(-1.878,4.343,3.762,7.007,1.245,.266,blue,'metal');
 f.plate(-1.879,4.344,3.891,6.913,1.158,.146,.103,milk,'paint');
 if(l===0){
   f.lettering('浪花洗衣',-1.842,4.388,4.011,.955,.82,.089,1.183,0x1b6b8c,600);
   for(const k of [-1,1])f.disc(-1.852+3.09*k,4.374,3.993,.101,.081,red,'paint',12);
 }else f.art('wash',-1.884,4.362,3.981,6.003,1.014);
 f.box(-1.874,3.771,4.021,5.641,.353,.126,milk);
 f.art('washtag',-1.873,3.775,4.098,5.52,.326);
 if(l!==2){
   f.box(-1.881,4.992,3.967,7.124,.069,.116,C.light,'bulb');
   for(const x of [-4.88,-1.882,1.211,3.069,4.25]){
     f.box(x,4.138,3.593,.099,1.033,.119,C.iron,'metal');
     f.beam([x,4.721,3.557],[x,3.613,2.741],.047,C.iron);
   }
   const badge=f.at(-5.988,0,4.756,qpi);
   badge.box(0,4.115,0,.974,2.034,.233,navy,'metal');
   for(const k of [-1,1])badge.art('neon',0,4.115,k*.124,.914,1.93,k===1?0:pi);
   badge.box(-.494,4.115,0,.037,1.979,.222,sea,'lit');
   for(const y of [3.706,4.625])f.box(-5.988,y,4.072,.115,.113,.513,C.iron,'metal');
   f.box(-5.991,4.159,4.223,.096,1.083,.132,C.iron,'metal');
 }
 if(l===2){
   f.face(-5.982,4.115,4.796,.309,1.987,blue);
   f.art('washout',-1.137,2.936,4.109,1.731,.473);
   for(let j=-3;j<=3;j++)f.face(-1.781+j*1.017,5.762,2.172,.038,1.069,milk);
 }
 const back=f.at(-1.785,0,-4.216,pi);
 windowBay(back,-1.474,5.696,4.124,1.06,blue,4,false,true);
 windowBay(back,2.238,5.696,2.442,1.06,blue,2);
 const west=f.at(-6.143,0,-1.041,-qpi);
 windowBay(west,-.178,5.199,4.676,1.526,blue,4);
 if(l!==2){
   for(const x of [-3.51,.221,2.874])condenser(back,x,4.456);
   spine(back,3.941,3.269,6.428,.167,.069,blue,3);
   const east=f.at(6.048,0,-2.114,qpi);
   louvre(east,.412,4.697,.173,2.111,1.224,C.silver,true,.14);
   lineDry(f);
   roofUnit(f,3.489,5.987,.251,2.139,1.757,.764,C.silver);
 }
 if(!l){
   for(let j=0;j<5;j++)f.box(-5.619+1.934*j,6.934,-1.066,.061,.1,6.489,blue,'metal');
   f.box(-2.73,6.898,-2.618,4.071,.044,1.761,C.iron,'grate');
   for(let j=0;j<12;j++)f.rod(-4.556+.339*j,6.982,-2.62,.069,1.594,C.salt,'metal',qpi);
   f.rod(.051,6.137,.671,.172,1.819,C.silver,'metal');
   f.rod(.051,7.072,.671,.264,.127,blue,'metal');
 }
}
export function laundry(){
 return {ground,upper,features:[
   {name:'foam',build:mascot,locations:[[3.605,4.657,3.726]],high:true},
   {name:'washers',build:drum,locations:Array.from({length:8},(_,j)=>[.712+1.058*(j%4),j<4?.793:1.894,2.774]),max:1}
 ]};
}

