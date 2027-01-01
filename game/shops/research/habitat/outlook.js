import {Matrix4,BufferGeometry,Float32BufferAttribute} from 'three';
import {PI} from '../../../library/kit.js';
import {bush} from '../skyline/green.js';
import {curb,fanUnit,solar,rail} from '../../blocks/roofline.js';
import {archiveBay} from '../../blocks/depth.js';
import {faceMeta,blockWall} from '../../blocks/skin.js';
import {tag} from '../../blocks/signs.js';
import {plaque,print} from './art.js';

const half=PI/2,ivory=0xe9deca,pine=0x1c5557,brick=0xab533a,sand=0xb69262,
 wood=0x80573f,oil=0x243845,cream=0xf3eddd,ink=0x192b3d,turquoise=0x217389,
 silver=0xb2bdc1,metal=0x65747c,green=0x4d7944,trim=0x353448;
function fins(p,x,y,z,w,h,n,c,tilt=.22){
 for(let j=0;j<n;j++)p.box(x+w*((j+.5)/n-.5),y,z,.076,h,.222,c,'metal',tilt);
}
function strip(p,x,y,z,w,d,c,l){
 p.box(x,y,z+d*.5,w,.147,d,c,'metal',0,0,.057);
 p.box(x,y-.096,z+d,w+.062,.135,.042,metal,'metal');
 if(l)return;
 for(const side of [-1,1])p.line([x+side*w*.427,y-.501,z],[x+side*w*.427,y-.076,z+d*.782],.032,metal,'metal',true);
 p.box(x,y-.098,z+d*.707,w*.746,.029,.092,0x886b4d,'lit');
}
function balconyBox(p,x,y,z,w,col,l){
 p.box(x,y+.221,z,w,.441,.522,col,'paint');
 p.box(x,y+.471,z,w+.113,.078,.612,metal,'metal');
 if(l===2)return;
 p.box(x,y+(l?.661:.531),z,w-.146,l?.366:.123,.503,green,'paint');
 if(l)return;
 const count=Math.ceil(w/.861);
 for(let i=0;i<count;i++)bush(p,0,x+w*((i+.5)/count-.5),y+.886+.055*Math.cos(1.7*i),z,
   1.287*w/count,.941+.212*(i%2),.792,i%3===0?0x82a148:0x416d3e,i*.628);
}
function roofHood(p,x,z,w,h,d,l,c){
 p.box(x,h,z,w,.164,d,c,'ribs');
 for(const a of [-1,1])for(const b of [-1,1])p.box(x+a*w*.439,h*.5,z+b*d*.436,.132,h,.133,oil,'metal');
 if(l)return;
 for(let j=0;j<8;j++)p.box(x+w*(j/7-.5),h+.096,z,.071,.081,d+.156,sand,'metal');
 p.box(x,h*.531,z-d*.443,w*.851,h*.962,.098,pine,'ribs');
}
function arcade(b,l,seed){
 const cap=b.at(-2.887,24.817,-2.509);
 // The existing antenna is the high point at 27 m. All new plant and
 // sun-screening is below the cap, behind the original public lettering.
 curb(cap,18.863,16.569,.51,ivory,l,0x88909a);
 const pergola=(seed&1)===1;
 if(pergola)roofHood(cap,-4.945,3.41,6.668,1.834,3.251,l,0xb3734d);
 if(l===2){
   if(!pergola)cap.plane(-4.914,.163,2.771,6.479,4.177,0x426176,'metal',0,-half);
   cap.plane(4.772,.188,3.614,4.339,2.181,0x505e6c,'metal',0,-half);
   return;
 }
 if(!pergola)solar(cap,-4.914,.027,2.771,6.479,4.177,l,.204,2);
 balconyBox(cap,-4.19,.036,5.65,7.963,pine,l);
 fanUnit(cap,4.772,.024,3.614,4.339,2.181,.998,l);
 const east=b.at(8.671,21.305,-4.021);
 curb(east,5.223,11.624,.521,pine,l,0x727b88);
 fanUnit(east,0,.014,-2.98,3.71,2.243,1.119,l);
 if(!l){
   if(pergola){
     cap.box(-4.959,.458,3.364,4.763,.138,.584,wood,'wood');
     cap.box(-4.965,.742,3.129,4.761,.391,.089,wood,'wood',0,0,-.139);
     for(const x of [-6.763,-3.132])cap.box(x,.241,3.356,.116,.413,.477,oil,'metal');
   }
   rail(cap,4.819,.114,5.317,6.876,metal);
   cap.box(2.021,.169,-.197,.203,.337,8.263,metal,'metal');
   cap.box(3.217,.183,3.414,2.326,.301,.296,metal,'metal');
   solar(east,-.022,.027,1.689,3.834,4.319,0,.236);
 }
 const west=b.at(-12.729,0,-.193,-half);
 // A dark service box occupied most of the west podium. Two tenant
 // windows and a directory sit between the stair and the corner store.
 const end=west.at(6.816,0,0);
 end.box(0,2.131,.011,4.257,4.133,.037,0x274456,'ribs');
 archiveBay(end,.024,2.037,3.381,2.218,sand,true,l);
 strip(end,.028,3.658,.102,4.718,.963,brick,l);
 end.box(0,7.104,.218,3.993,3.081,.077,faceMeta(4,1,seed+271),blockWall());
 if(!l){
   end.box(0,.529,.133,4.239,.187,.204,cream,'stone');
   for(const s of [-1,1])end.box(s*2.016,2.034,.153,.166,3.876,.26,sand,'metal');
   plaque(west,'guide',1.553,2.593,.199,1.031,1.049,l);
   fins(west,1.66,6.791,.198,1.349,3.529,5,0xa75e41);
 }
 const rear=b.at(0,0,-11.878,PI);
 rear.box(.271,1.987,.062,2.651,3.723,.121,0x263d4c,'ribs');
 plaque(rear,'poster',.272,2.034,.163,1.953,2.836,l,oil);
 strip(rear,3.323,3.914,.07,10.383,.744,pine,l);
 if(!l){
   plaque(rear,'notice',2.954,1.643,.146,1.007,1.27,l);
   rear.box(-8.791,2.152,.127,.191,3.969,.176,sand,'metal');
   rear.box(-9.448,2.824,.139,1.046,.302,.286,ivory,'metal');
 }
}
function residence(b,l,seed){
 // The original planted roof and its photovoltaics stay open. Equipment
 // uses the adjacent lift slab where the shaft can actually terminate.
 const core=b.at(8.353,29.717,-.925);
 curb(core,6.948,15.533,.584,pine,l,0xaaa59c);
 const baffle=seed%3!==0;
 if(baffle)core.box(-1.171,1.083,-4.986,2.847,2.164,3.607,oil,'ribs');
 if(l===2){
   core.plane(.139,.163,1.271,4.391,6.71,0x294763,'metal',0,-half);
   b.plane(2.302,27.814,-3.236,4.23,8.271,0x284562,'metal',0,-half);
   return;
 }
 if(!baffle)fanUnit(core,-.718,.039,-4.339,3.846,2.413,.96,l);
 else{
   core.box(-1.182,2.173,-4.991,3.038,.158,3.79,ivory,'ceramic');
   tag(core,33,-1.19,1.171,-3.169,2.183,1.348,.024);
 }
 solar(core,.139,.013,1.271,4.391,6.71,l,.218,2);
 balconyBox(core,.113,.047,6.279,5.413,metal,l);
 if(!l){
   const wing=b.at(-2.693,27.598,-.771);
   wing.box(0,.024,.029,17.216,.062,16.264,0x706b65,'metal');
   wing.box(1.941,.291,-2.174,.143,.53,8.469,metal,'metal');
   rail(core,-.042,.044,5.427,5.916,metal,6);
 }
 const east=b.at(11.302,0,-1.052,half);
 east.box(.314,1.914,.013,11.961,3.755,.034,ivory,'ceramic');
 for(const s of [-1,1])archiveBay(east,s*3.542,1.892,3.279,1.729,pine,s<0?'wash':false,l);
 strip(east,.133,3.679,.077,11.45,1.027,pine,l);
 if(!l){
   plaque(east,'notice',.879,1.942,.16,.902,1.257,0);
   east.box(-.739,1.468,.116,1.751,2.12,.186,metal,'metal');
   for(let i=0;i<3;i++)for(let j=0;j<4;j++){
      const x=-1.303+i*.558,y=.731+j*.488;
      east.box(x,y,.214,.532,.468,.081,j%2===0?0x8ea6a5:0xc6beae,'paint');
      east.box(x+.161,y,.269,.142,.073,.047,oil,'metal');
   }
   fins(east,5.389,1.938,.247,.714,3.583,4,sand);
 }
 const west=b.at(-11.497,0,-.771,-half);
 archiveBay(west,-3.197,2.051,3.779,1.948,pine,'wash',l);
 if(!l){
   const mail=west.at(1.009,0,.019);
   mail.box(0,1.215,.109,2.391,1.571,.204,pine,'metal');
   for(let j=0;j<4;j++)for(let k=0;k<3;k++){
     const x=(j-1.5)*.56,y=.768+.439*k;
     mail.box(x,y,.202,.531,.403,.081,(k+j*2)%3===0?0xb99c74:0x92a39c,'metal');
     mail.box(x,y+.05,.248,.381,.044,.027,oil,'metal');
     mail.box(x+.134,y-.088,.251,.094,.046,.027,ivory,'paint');
   }
   strip(west,1.011,2.264,.026,2.765,.409,pine,0);
 }
}


const sails=new Map();
const corners=[[-2.633,2.281,-1.891],[2.631,2.978,-1.076],[-.216,2.219,2.283]];
function sailCloth(lod){
 const n=lod===0?6:lod===1?3:2;
 if(sails.has(n))return sails.get(n);
 const vertices=[],uv=[],faces=[];
 const index=(i,j)=>i*(n+1)-i*(i-1)/2+j;
 // Barycentric cut with a shallow catenary on the free edges. The
 // three load points stay exactly on the stainless steel stay pins.
 for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++){
   const a=i/n,b=j/n,c=1-a-b,s=a*b+b*c+c*a;
   const at=k=>a*corners[0][k]+b*corners[1][k]+c*corners[2][k];
   const x=at(0),z=at(2);
   vertices.push(x*(1-s*.29),at(1)-1.063*s,z*(1-s*.29));uv.push(a,b);
   if(i+j<n)faces.push(index(i,j),index(i,j+1),index(i+1,j));
   if(i+j<n-1)faces.push(index(i+1,j),index(i,j+1),index(i+1,j+1));
 }
 const count=vertices.length/3;
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(vertices.concat(vertices),3));
 g.setAttribute('uv',new Float32BufferAttribute(uv.concat(uv),2));
 g.setIndex(faces.concat(faces.slice().reverse().map(j=>j+count)));g.computeVertexNormals();
 g.name='白帆露台 / 三点张拉蓬';g.computeBoundingSphere();sails.set(n,g);return g;
}
function sundeck(b,l,seed){
 const p=b.at(1.921,17.811,-8.613,-.062);
 p.put(sailCloth(l),0,0,0,1,1,1,(seed&1)?0xf8e2b2:0xc9e5df,'canvas');
 for(const [x,y,z] of corners){
   p.box(x,y*.5+.072,z,.084,y+.143,.084,pine,'metal');
   if(!l)p.box(x,y,z,.139,.081,.139,sand,'brass');
 }
 if(l===2)return;
 p.box(0,.061,0,6.372,.121,5.578,wood,'wood');
 p.box(0,.452,-1.174,3.528,.597,.785,ivory,'canvas');
 p.box(0,.713,-1.467,3.518,.591,.194,pine,'canvas');
 if(l)return;
 for(const k of [-1,1]){
   p.box(k*1.996,.351,.266,.83,.489,1.643,ivory,'canvas');
   p.box(k*2.331,.632,.266,.177,.563,1.65,pine,'canvas');
   p.box(k*1.092,.764,-1.136,.827,.107,.528,k<0?0xc86337:0x31868c,'canvas');
 }
 p.rod(0,.382,.223,.101,.529,metal,'metal');
 p.rod(0,.699,.223,.643,.109,ivory,'ceramic');
 for(let i=0;i<11;i++)p.box(0,.128,(i-5)*.504,6.322,.015,.023,sand,'metal');
}
function resort(b,l,seed){
 const top=b.at(-9.359,24.313,-7.387);
 if(Math.abs(seed)%3!==0)sundeck(b,l,seed);
 curb(top,12.112,10.631,.507,ivory,l,0xc3bca7);
 if((seed&1)===0)roofHood(top,1.933,-2.926,5.862,2.111,2.679,l,0x167080);
 if(l===2){
   if(seed&1)top.plane(1.241,.162,-2.915,6.389,2.991,0x42617a,'metal',0,-half);return;
 }
 if(seed&1)solar(top,1.241,.013,-2.915,6.389,2.991,l,.208,1);
 balconyBox(top,-4.283,.01,-2.886,2.031,turquoise,l);
 if(!l){
   fanUnit(top,-3.573,.026,1.124,2.881,1.927,1.331,0,0xc5bebb);
   rail(top,.069,.052,-4.537,9.847,0x926743);
 }
 // The upper rooms retain their sea-facing balconies. Sun screens and the
 // narrow projecting maintenance deck face the road at the back instead.
 const rear=b.at(0,0,-12.832,PI);
 for(let j=0;j<(l?2:4);j++){
   const y=4.35+j*3.25;
   rear.box(10.601,y+.113,.396,6.587,.186,.912,ivory,'ceramic');
   rear.box(10.61,y+.799,.777,6.478,.649,.138,0x286878,'ribs');
   if(!l){
     rail(rear,10.591,y+.261,.972,6.491,sand);
     if(j===0||j===3)strip(rear,10.611,y+2.923,.136,6.832,1.191,turquoise,l);
     if(j===1)balconyBox(rear,10.193,y+.131,.447,3.167,sand,l);
   }
 }
 archiveBay(rear,10.586,1.877,4.647,2.274,pine,'lobby',l);
 strip(rear,10.607,3.677,.04,7.103,1.141,turquoise,l);
 const apron=b.at(11.842,0,-12.819,PI);
 for(const j of [-1,1])archiveBay(apron,2.436*j,2.182,3.446,1.88,ivory,j===1?'lobby':false,l);
 if(!l){
   apron.box(0,1.781,.093,.931,3.463,.193,turquoise,'paint');
   print(apron,'tide',0,2.311,.193,.836,1.022);
   for(let j=0;j<3;j++){
     const x=-3.692+3.705*j;
     fins(apron,x,7.471,.126,1.141,5.9,4,sand,.228);
   }
   apron.box(-.338,6.916,.177,9.723,.104,.352,cream,'metal');
   strip(apron,2.346,3.73,.039,4.356,1.24,0xca643a,l);
 }
 const east=b.at(17.538,0,-3.868,half);
 for(const k of [-1,1])archiveBay(east,k*4.627,1.83,3.136,1.964,turquoise,'lobby',l);
 if(!l){
   for(let j=0;j<2;j++){
     const y=4.35+3.25*j;
     balconyBox(east,-2.087,y+.149,.481,4.046,ivory,l);
     strip(east,-2.093,y+2.867,.069,4.258,.924,j===0?0xbf5735:pine,l);
   }
 }
}
function hamlet(b,l,seed){
 const main=b.at(-3.637,0,-5.733);
 // Capped ridge tiles belong to the older houses. Keep the pitched roofs
 // free of commercial cladding and mechanical equipment.
 if(l===2)return;
 for(const side of [-1,1]){
   main.box(side*8.098,9.986,0,.213,.347,.351,0x495960,'ceramic',0,side*.299);
   main.box(side*8.218,10.131,0,.373,.164,.317,0x526683,'ceramic',0,side*.316);
 }
 function fence(p,x,w,colour){
   p.box(x,.998,.158,w,.633,.081,oil,'wood');
   for(const side of [-1,1]){
     p.box(x,.989+side*.319,.226,w+.108,.077,.127,colour,'wood');
     p.box(x+side*w*.5,.989,.226,.071,.648,.127,colour,'wood');
   }
   if(!l){
     const n=Math.round(w/.178);
     for(let j=0;j<n;j++)p.box(x+((j+.5)/n-.5)*w,.988,.212,.063,.614,.087,colour,'wood',-.333);
   }
 }
 const front=b.at(6.638,0,10.443);
 fence(front,2.99,3.843,wood);
 if(!l)fence(front,-1.561,2.388,wood);
 const side=b.at(-13.813,0,-1.139,-half);
 fence(side,3.871,3.122,0x715342);
 if(!l){
   fence(side,-3.436,4.357,wood);
   const yard=main.at(0,0,-4.727,PI);
   strip(yard,1.711,2.894,.04,5.636,.814,wood,l);
   yard.box(1.608,1.339,.141,3.831,1.713,.211,wood,'wood');
   for(let j=0;j<6;j++)yard.box(1.624,1.017+j*.179,.254,3.374,.116,.116,j%2?0x85603e:0x654530,'wood',0,0,.21);
   for(const k of [-1,1]){
     const x=k*6.957;
     yard.rod(x,3.139,.351,.042,5.788,0x654b38,'metal');
     for(let i=0;i<7;i++)yard.rod(x,.728+.749*i,.35,.081,.073,0xb99354,'brass');
   }
 }
}
function depot(b,l,seed){
 const main=b.at(-6.527,0,-2.87),small=b.at(11.882,0,-3.367);
 const pitch=Math.atan2(3.739,5.73);
 // A short ridge vent on the lower bay echoes the big rooflight on the
 // neighbouring hall, visually tying the two different spans together.
 small.box(0,12.913,-.891,1.787,.845,8.163,0x37636a,'ribs');
 small.box(0,13.378,-.891,2.245,.186,8.719,0x3e5158,'metal');
 for(const k of [-1,1]){
   const g=small.at(0,12.556,-.139);
   g.xf.multiply(new Matrix4().makeRotationZ(-k*pitch));
   if(l===2){g.plane(k*3.91,.219,0,2.41,13.562,0x558696,'metal',0,-half);continue;}
   g.box(k*3.91,.135,0,2.591,.127,13.723,oil,'metal');
   g.box(k*3.91,.221,0,2.41,.117,13.562,0x558696,'glass');
   if(!l){
     for(const s of [-1,1])g.box(k*3.91+s*1.214,.308,0,.096,.077,13.749,ivory,'metal');
     for(let i=0;i<8;i++)g.box(k*3.91,.298,-6.79+i*1.941,2.54,.071,.094,metal,'metal');
   }
 }
 if(l===2)return;
 const east=small.at(5.771,0,0,half);
 const west=main.at(-10.217,0,0,-half);
 for(const [side,span,top] of [[east,3.819,8.731],[west,4.35,10.437]]){
   // The original steel pilasters divide these otherwise opaque bays.
   // Fill the one without a manufacturing window, leaving each pier clear.
   archiveBay(side,-span,3.141,2.841,2.33,ink,'foundry',l);
   strip(side,-span,4.741,.116,3.348,.798,0x934b37,l);
   if(!l)for(const k of [-1,1]){
     side.box(k*span*1.532,top*.431,.331,.086,top*.784,.142,metal,'metal');
     for(const j of [.281,.536,.673])side.box(k*span*1.532,top*j,.366,.207,.128,.166,sand,'metal');
   }
 }
 const rear=main.at(0,0,-11.262,PI);
 const location=-1.579;
 rear.box(location,2.151,.098,3.819,4.093,.167,ink,'metal');
 tag(rear,33,location,2.176,.192,3.448,3.808,.036);
 strip(rear,location,4.517,.039,4.579,.876,pine,l);
 if(!l){
   for(const sign of [-1,1])rear.box(location+sign*1.823,2.124,.228,.103,4.099,.182,sand,'metal');
   plaque(rear,'safety',-4.202,1.811,.117,.763,.946,l);
   plaque(rear,'bay06',location,3.426,.204,.921,.762,l);
   const back=small.at(0,0,-9.94,PI);
   archiveBay(back,-2.393,2.139,3.117,2.344,oil,'foundry',l);
   back.box(2.447,1.842,.014,3.197,3.603,.311,0x426066,'ribs');
   plaque(back,'dock',2.463,2.124,.182,1.634,1.392,l);
   strip(back,.104,3.918,.029,9.33,.787,metal,l);
 }
}
const plans={arcade,residence,resort,hamlet,depot};
export function enrichOutlook(b,kind,lod,seed){
 plans[kind](b,lod,seed);
}

