import {PI,seeded,pearl,navy,black,bronze,ivory,gold,warm,silver,brace,garden,terraceTree} from '../skyline/kit.js';
import {lantern} from '../skyline/forms.js';
import {roof} from './tiles.js';
import {channelLetters,plaque,glowTube} from './art.js';
import {pot,steps,linen,cable,unit,bench} from './life.js';
import {finish} from '../../../pipeline/finish.js';
const wood=0x68402b,cedar=0x91603c,dark=0x3e3029,cream=0xe8d8b9,tile=0x33465a,red=0xda542a;
export function paperLamp(b,l,x,y,z,r=.518){
 const paper=lantern('谷灯',[[0,.447],[.093,.714],[.317,.952],[.551,1],[.826,.92],[.968,.669],[1,.413]],l?6:12);
 b.put(paper,x,y,z,r,1.396*r,r,red,glowTube());
 for(const s of [-1,1])b.rod(x,y+.709*r*s,z,.245*r,.13*r,navy,'wood');
 if(l)return;
 for(let j=-2;j<=2;j++)b.rod(x,y+.206*j*r,z,r*(.512-.019*j*j),.024*r,wood,'wood');
 b.rod(x,y+.927*r,z,.022,.361*r,black,'metal');
 b.rod(x,y-.982*r,z,.037,.493*r,gold,'canvas');
}
function screen(b,l,x,y,z,w,h,on=false,door=false){
 const p=b.at(x,y,z);
 p.box(0,h*.5,0,w+.21,h+.214,.171,wood,'wood');
 p.box(0,h*.5,.097,w,h,.087,on?0xffba62:0x2f454a,on?'lit':'glass');
 if(l>0)return;
 for(const s of [-1,1])p.box(s*w*.496,h*.5,.148,.079,h+.224,.152,dark,'wood');
 for(const k of [0,.52,1])p.box(0,k*h,.161,w+.175,.067,.097,cedar,'wood');
 p.box(0,.5*h,.147,.078,h+.082,.163,dark,'wood');
 if(door)p.box(0,.245,.182,w,.474,.053,cedar,'wood');
 if(l)return;
 const n=2*Math.max(2,Math.round(w/.521));
 for(let i=1;i<n;i++)if(i!==n*.5)p.box((i/n-.5)*w,h*.5,.16,.024,h,.064,wood,'wood');
 if(door){
   for(const s of [-1,1])p.box(s*.107,1.217,.257,.043,.242,.037,bronze,'metal');
   p.box(0,h-.268,.179,w,.033,.081,wood,'wood');
 }
 p.box(0,-.062,.179,w+.386,.134,.358,wood,'wood');
}
function shell(b,l,w,d,h,attic,seed,second=false){
 const lit=(k,j,f)=>seeded(seed+1351*(j+8*f+(k<0?17:0)))()<.128;
 const surface=second?0xf2e2c2:0xead7b8;
 b.box(0,h*.5,0,w,h,d,surface,'stucco');
 b.box(0,.387,0,w+.151,.774,d+.166,0x827d77,'stone');

 for(const k of [-1,1]){
   const q=b.at(0,0,k*d*.5,k===1?0:PI),count=second?5:4;
   q.box(0,.887,0,w+.181,.179,.289,dark,'wood');
   for(let j=0;j<=count;j++){
     const x=w*(j/count-.5);
     q.box(x,h*.5,.076,.168,h,.199,wood,'wood');
     if(j===count)break;
     const u=x+w/(2*count);
     if(k>0&&j===1){
       screen(q,l,u,.341,.114,w/count-.281,2.289,false,true);
     }else if(k>0||(!l&&j%3===0))screen(q,l,u,1.061,.112,w/count-.51,1.381,lit(k,j,0));
     if(!second)continue;
     if(j!==3)screen(q,l,u,4.052,.119,w/count-.513,1.551,lit(k,j,1));
     else if(!l){
       q.box(u,4.811,.109,w/count-.87,1.672,.248,wood,'wood');
       for(let t=0;t<10;t++)q.box(u,4.136+t*.153,.245,w/count-.934,.093,.128,cedar,'wood',0,0,.188);
     }
   }
   if(second)q.box(0,3.238,.061,w+.352,.214,.27,wood,'wood');
   const side=b.at(k*w*.5,0,0,k*PI*.5);
   side.box(0,h-.343,.092,d+.347,.271,.206,wood,'wood');
   side.box(0,h+attic*.328,.044,.207,attic*.941,.174,wood,'wood');
   if(l<2){
     if(second)side.box(0,3.231,.061,d+.283,.182,.218,wood,'wood');
     for(const t of [-1,1]){
       side.box(t*d*.293,h+.103,.061,.124,attic*.277,.139,wood,'wood');
       brace(side,[0,h+attic*.547,.077],[t*d*.346,h-.123,.077],.052,wood,'wood');
     }
     screen(side,l,-1.482,1.211,.093,1.862,1.154);
     if(second)screen(side,l,.334,4.221,.093,2.417,1.182);
   }
 }
 roof(b,l,h,w,d,attic,second?tile:0x46535e,wood,second?.853:.732);
}
function house(b,l,seed){
 const p=b.at(-3.637,0,-5.733);
 const w=15.082,d=9.413,z=d*.5;
 shell(p,l,w,d,6.438,3.356,seed,true);
 const e=p.at(0,0,z);
 e.box(0,.206,.966,w+.152,.412,2.093,cedar,'wood');
 roof(e.at(.11,0,.827),l,2.925,w-.273,1.892,.542,tile,wood,.319);
 for(const X of [-7.41,-4.531,1.537,6.022]){
   e.box(X,1.657,1.832,.142,2.49,.144,wood,'wood');
   e.box(X,.557,1.835,.213,.29,.214,0x797575,'stone');
 }
 e.box(.152,2.682,1.817,15.632,.221,.151,dark,'wood');
 const entry=-3.017;
 steps(e,entry,2.627,2.807,2,.198,.362);
 if(l===2)return;
 for(const s of [-1,1])paperLamp(e,l,entry+s*1.593,2.092,1.922,.514);
 e.anchor('light',entry,2.183,1.721,0,{power:1.72,color:0xff9f58,reach:4.3});
 e.box(entry,2.383,1.833,2.413,.071,.085,black,'metal');
 for(let k=-1;k<=1;k++)e.box(entry+k*.748,2.113,1.881,.732,.526,.052,0x203f4b,'canvas',0,0,.114);
 e.rod(entry,2.114,1.933,.153,.043,0xffdc91,'paint',PI*.5);
 e.rod(entry+.046,2.13,1.957,.119,.027,0x203f4b,'paint',PI*.5);
 const ledge=e.at(2.822,0,0);
 ledge.box(0,3.741,.665,7.197,.183,1.311,wood,'wood');
 ledge.box(0,4.667,1.254,7.275,.104,.126,wood,'wood');
 ledge.box(0,3.973,1.251,7.191,.114,.127,wood,'wood');
 for(let i=0;i<=(l?5:25);i++)ledge.box((i/(l?5:25)-.5)*7.084,4.227,1.26,.067,.843,.081,dark,'wood');
 if(l)return;
 for(let t=0;t<32;t++)e.box(t*.456-7.117,.432,.978,.434,.044,1.991,t%4?cedar:wood,'wood');
 linen(ledge,-.713,5.559,.982,3.612,seed);
 pot(e,l,6.721,.454,.921,.895);
 bench(e,l,3.573,.451,.656,2.428,wood);
 e.box(5.035,.724,1.019,.644,.563,.683,dark,'wood');
 e.rod(5.071,1.068,1.071,.172,.121,0x678d87,'ceramic');
 const rear=p.at(0,0,-z,PI);
 unit(rear,l,-3.123,2.676,.251);
 unit(rear,l,-4.554,2.659,.261);
 rear.rod(-5.492,3.368,.313,.061,5.863,0xa69c8e,'metal');
}
function annex(b,l,seed){
 const p=b.at(9.189,0,1.783,-PI*.5);
 shell(p,l,11.561,7.812,3.589,2.484,seed+143);
 const e=p.at(0,0,3.92);
 e.box(-1.416,.199,.694,4.782,.398,1.409,0x8b827a,'stone');
 if(l===2)return;
 e.box(-1.415,2.917,.7,5.057,.144,1.727,0x355260,'metal',0,0,.119);
 for(const s of [-1,1])e.box(-1.416+s*2.182,1.597,1.382,.149,2.539,.147,cedar,'wood');
 if(!l){
   pot(e,l,-3.832,.021,1.73,.893);
   pot(e,l,-4.729,.021,1.602,.627);
   plaque(e,'notice',1.613,1.638,.407,1.074,.717,l);
   unit(e,l,4.218,.859,.379);
   const side=p.at(0,0,-3.921,PI);
   side.box(0,1.214,.146,11.324,.791,.221,0x6a4638,'wood');
   side.box(-3.901,1.624,.338,.593,.826,.521,0x849392,'metal');
   side.rod(-3.901,2.579,.298,.038,1.218,silver,'metal');
 }
}
function kiln(b,l){
 const shed=b.at(-10.303,0,5.818);
 shed.box(0,.181,0,6.008,.362,4.368,0x948577,'stone');
 shed.box(0,1.61,-1.972,5.843,2.783,.324,cream,'stucco');
 for(const u of [-1,1]){
   shed.box(u*2.829,1.646,.089,.193,2.833,4.051,wood,'wood');
   shed.box(u*2.791,1.665,2.094,.214,2.718,.196,dark,'wood');
 }
 roof(shed,l,3.043,5.947,4.261,1.412,0x586475,wood,.476);
 if(l===2)return;
 shed.box(0,1.03,.352,4.925,.174,1.186,wood,'wood');
 for(const k of [-1,1])shed.box(1.917*k,.705,.374,.197,.713,.821,dark,'wood');
 for(let j=0;j<7;j++){
   const x=(j-3)*.617;
   const scale=.663+.208*Math.sin(j*2.71);
   shed.put(lantern('陶罐',[[0,.771],[.26,1],[.725,.874],[.911,.498],[1,.584]],10),x,1.111+.5*scale,.546,.471,scale,.466,[0x607e7d,0x965138,0x436087][j%3],'ceramic');
 }
 if(l)return;
 for(let j=0;j<3;j++)for(let k=0;k<4-j;k++)
   shed.rod((k+.5*j)*.263-1.453,.507+j*.229,1.792,.131,1.041,cedar,'wood',PI*.5);
 shed.box(1.528,.729,1.648,1.051,.736,.827,wood,'wood');
 for(const u of [-1,1])shed.box(1.528+.394*u,.727,2.084,.091,.738,.083,cedar,'wood');
}
function wall(b,l,x,z,w,yaw=0){
 const p=b.at(x,0,z,yaw);
 p.box(0,.776,0,w,1.552,.31,cream,'stucco');
 p.box(0,.238,0,w+.05,.476,.389,0x767572,'stone');
 p.box(0,1.586,0,w+.118,.212,.548,tile,'ceramic');
 if(l===2)return;
 for(const s of [-1,1]){
   p.box(s*(w*.5-.154),.81,0,.396,1.62,.462,0xa39a85,'stone');
   p.box(s*(w*.5-.156),1.711,0,.531,.168,.569,wood,'wood');
 }
 if(!l)for(let j=0;j<Math.floor(w/.303);j++)p.rod((j+.5)*.303-w*.5,1.715,0,.069,.544,0x45546b,'ceramic',PI*.5);
}
export function hamlet(b,l,seed){
 house(b,l,seed);annex(b,l,seed);kiln(b,l);
 wall(b,l,-9.439,10.443,8.984);
 wall(b,l,6.638,10.443,14.587);
 wall(b,l,13.764,-7.486,7.183,PI*.5);
 wall(b,l,-13.813,-1.139,19.938,PI*.5);
 const gate=b.at(-2.787,0,10.451);
 roof(gate,l,2.861,4.688,1.171,.947,tile,wood,.315);
 for(const k of [-1,1]){
   gate.box(2.114*k,1.431,0,.244,2.862,.347,wood,'wood');
   gate.box(2.114*k,.316,0,.356,.632,.484,0x767573,'stone');
 }
 gate.box(0,2.543,0,4.488,.248,.318,wood,'wood');
 gate.box(0,2.358,0,1.774,.512,.422,0x264042,'paint');
 if(l===2)return;
 for(const k of [-1,1])paperLamp(gate,l,1.714*k,2.063,.428,.476);
 if(!l)channelLetters(gate,'浅坂瓦院',0,2.37,.25,1.416,.31,.046,0xffd797);
 const paving=finish('sandstone');
 for(let j=0;j<8;j++){
   const u=j/7;
   b.box(-2.784-3.812*u*u,.034,10.624-j*1.075,2.243,.064,1.033,0xffffff,paving,.124*u);
 }
 terraceTree(b,l,-11.871,.14,-.396,4.925,seed+7);
 terraceTree(b,l,2.076,.098,6.317,4.169,seed+23);
 garden(b,l,8.551,.022,-7.56,6.678,seed+983,true);
 pot(gate,l,2.868,.02,.827,.951);
 if(l)return;
 pot(gate,l,3.673,.015,.742,.628);
 plaque(gate,'notice',3.186,1.089,.234,.919,.711,l);
 cable(b,l,[-10.66,5.821,-.89],[-11.917,3.599,5.661],.267,.014);
 cable(b,l,[3.247,4.337,-1.161],[9.512,3.984,-4.067],.541,.012);
 b.anchor('light',-2.761,2.172,10.753,0,{color:warm,power:1.82,reach:4.57});
}

