import * as T from 'three';
import {bush} from '../research/skyline/green.js';
import {drawOnce,seeded} from '../../library/kit.js';
import {tag} from './signs.js';
import {steel,silver,dark} from './skin.js';

// All distances are in metres. Reuse the same trim, signage and sheet-metal
// materials as the street kit. A shared roof membrane adds seams at high sun.
const pi=Math.PI,Q=pi*.5,shadow=0x26303b,slate=0x495662,zinc=0x80929a,
 warm=0xc7ac8b,glass=0x446577,bronze=0x986044,stem=0x41594c;
function membrane(){
 return drawOnce('roof / granulated joints',512,512,(g,w,h)=>{
   const r=seeded(741);
   g.fillStyle='#e9e9eb';g.fillRect(0,0,w,h);
   for(let i=0;i<14;i++){
     const x=512*i/14;
     g.fillStyle=i%3?'#1b233008':'#ffffff17';g.fillRect(x,0,36.56,512);
     g.fillStyle='#2d323c48';g.fillRect(x,0,1.48,512);
     g.fillStyle='#fff9e4a0';g.fillRect(x+1.52,0,1.12,512);
     for(let j=0;j<4;j++){
       const y=(j*131+Math.floor(r()*69))%512;
       g.fillStyle='#171f2831';g.fillRect(x,y,36,1.31);
       g.fillStyle='#faf8eeaa';g.fillRect(x,y+1.53,36,1.09);
     }
   }
   for(let j=0;j<5300;j++){
     g.fillStyle=r()>.5?'#2c222316':'#ffffea8c';
     g.fillRect(r()*512,r()*512,.41+r()*2.83,.6+r()*1.26);
   }
   for(let i=0;i<4;i++){
     const s=g.createLinearGradient(0,0,0,49);
     s.addColorStop(0,'#121d269f');s.addColorStop(.152,'#1e29313d');s.addColorStop(1,'#19273200');
     g.fillStyle=s;g.fillRect(0,0,512,49);
     g.fillStyle='#45495962';g.fillRect(0,13,512,2);
     g.translate(512,0);g.rotate(Q);
   }
 },{unlit:false});
}
const rims=[];
function curbLoop(far=false){
 const key=far?1:0;
 if(rims[key])return rims[key];
 const vertices=[],normals=[],uv=[],index=[];
 const v=(i,r,y)=>[([1,1,-1,-1][i])*r,y,([1,-1,-1,1][i])*r];
 function face(a,b,c,d,n){
   const k=vertices.length/3;
   vertices.push(...a,...b,...c,...d);for(let i=0;i<4;i++)normals.push(...n);
   uv.push(0,0,1,0,1,1,0,1);index.push(k,k+1,k+2,k,k+2,k+3);
 }
 for(let i=0;i<4;i++){
   const j=(i+1)%4,n=[[1,0,0],[0,0,-1],[-1,0,0],[0,0,1]][i];
   face(v(i,.5,0),v(j,.5,0),v(j,.5,1),v(i,.5,1),n);
   if(!far)face(v(j,.487,0),v(i,.487,0),v(i,.487,1),v(j,.487,1),n.map(s=>-s));
   face(v(i,.5,1),v(j,.5,1),v(j,.487,1),v(i,.487,1),[0,1,0]);
 }
 const rim=rims[key]=new T.BufferGeometry();rim.name='建筑 / 空心压顶';
 for(const [key,data,size] of [['position',vertices,3],['normal',normals,3],['uv',uv,2]])
   rim.setAttribute(key,new T.Float32BufferAttribute(data,size));
 rim.setIndex(index);rim.computeBoundingSphere();return rim;
}
export function curb(p,w,d,h,colour,lod,deck=0x9b9da7){
 p.put(curbLoop(lod===2),0,-.023,0,w,h,d,colour,'paint');
 p.plane(0,.016,0,w-.171,d-.171,deck,membrane(),0,-Q);
 if(!lod)p.put(curbLoop(),0,h-.034,0,w+.062,.074,d+.073,zinc,'metal');
}
export function rail(p,x,y,z,w,colour=slate,steps=4){
 for(const h of [.417,.811])p.box(x,y+h,z,w,.046,.065,colour,'metal');
 for(let i=0;i<=steps;i++)p.box(x+w*(i/steps-.5),y+.421,z,.043,.842,.054,colour,'metal');
}
export function fanUnit(b,x,y,z,w,d,h,lod,tint=silver){
 const p=b.at(x,y,z);
 p.box(0,h*.5,0,w,h,d,tint,'ribs');
 if(lod===2)return;
 p.box(0,h+.021,0,w+.118,.101,d+.137,slate,'metal');
 const n=Math.max(1,Math.min(3,Math.round(w/d))),r=Math.min(d*.796,w/n*.806);
 for(let j=0;j<n;j++)tag(p,32,w*((j+.5)/n-.5),h+.083,0,r,r,.014,0,-Q);
 if(lod)return;
 p.box(0,.037,0,w+.314,.109,d+.237,shadow,'metal');
 tag(p,33,0,h*.566,d*.5+.014,w*.806,h*.532,.013);
 tag(p,33,0,h*.566,-d*.5-.014,w*.806,h*.532,.013,pi);
 for(const k of [-1,1]){
   p.box(k*(w*.5-.184),h*.43,d*.5+.137,.149,.149,.282,zinc,'metal');
   p.box(k*(w*.5-.184),h*.236,d*.5+.272,.149,h*.41,.149,zinc,'metal');
 }
}
export function solar(p,x,y,z,w,d,lod,angle=.271,rows=2){
 const t=p.at(x,y,z);
 for(let i=0;i<rows;i++){
   const v=d*(i-(rows-1)*.5)/rows,l=d/rows*.848;
   const h=.151+Math.sin(angle)*l*.53;
   t.box(0,h,v,w,.105,l,glass,'metal',0,0,angle);
   if(!lod){
     t.box(0,h*.581,v-l*.327,w*.93,h*.998,.091,slate,'metal');
     const n=Math.max(2,Math.round(w/1.29));
     for(let j=0;j<=n;j++)t.box(w*(j/n-.5),h+.062,v,.047,.032,l+.018,silver,'metal',0,0,angle);
     for(const k of [-1,0,1])t.box(0,h+.071-k*l*.447*Math.sin(angle),v+k*l*.447*Math.cos(angle),w+.054,.034,.051,zinc,'metal');
   }
 }
}
function penthouse(p,x,z,w,d,h,c,lod){
 const a=p.at(x,0,z);
 a.box(0,h*.497,0,w,h,d,c,'ribs');
 if(lod===2)return;
 a.box(0,h+.041,0,w+.238,.136,d+.254,zinc,'metal');
 a.box(-w*.156,h*.447,d*.5+.058,w*.323,h*.866,.122,shadow,'paint');
 if(lod)return;
 a.box(-w*.156,h*.441,d*.5+.121,w*.29,h*.821,.048,slate,'metal');
 a.box(-w*.071,h*.393,d*.5+.166,.129,.058,.068,silver,'metal');
 tag(a,38,-w*.156,h*.597,d*.5+.153,.332,.331,.025);
 tag(a,33,w*.223,h*.583,d*.5+.013,w*.269,h*.292,.041);
 a.box(0,h*.906,d*.5+.136,w+.163,.093,.344,shadow,'metal');
 for(const k of [-1,1])tag(a,33,k*(w*.5+.009),h*.573,0,d*.654,h*.314,.027,k*Q);
}
function waterTower(p,x,z,lod){
 const a=p.at(x,0,z);
 if(lod===2){a.box(0,1.097,0,1.809,2.194,1.832,steel,'metal');return;}
 a.box(0,.482,0,1.807,.977,1.672,slate,'ribs');
 a.rod(0,1.657,0,1.064,1.566,silver,'metal');
 a.rod(0,2.456,0,1.119,.129,shadow,'metal');
 if(lod)return;
 for(const h of [.993,1.657,2.169])a.rod(0,h,0,1.081,.067,zinc,'metal');
 a.rod(.568,2.637,.161,.254,.231,steel,'metal');
 a.box(.916,1.135,.527,.081,2.27,.095,warm,'metal');
 for(let j=0;j<7;j++)a.box(.919,.257+j*.31,.786,.079,.039,.556,zinc,'metal');
}
function frameSign(p,x,z,w,h,id,c,lod){
 const a=p.at(x,0,z);
 const ht=h+.94;
 if(lod===2){
   tag(a,id,0,ht,.096,w,h*1.861,.101);
   tag(a,id,0,ht,-.096,w,h*1.861,.036,pi);
   for(const k of [-1,1])a.plane(k*w*.371,.61,-.119,.13,1.213,slate,'metal');
   return;
 }
 a.box(0,ht,0,w,h*1.861,.173,dark,'metal');
 for(const k of [-1,1])a.box(k*w*.371,ht*.594,-.166,.109,ht*1.188,.113,slate,'metal');
 tag(a,id,0,ht,.104,w-.192,h*1.745,.187);
 tag(a,id,0,ht,-.106,w-.192,h*1.745,.087,pi);
 // An individual silhouette on the occasional sign. The cup and chevron
 // are recognisable at glancing angles where the face itself is unreadable.
 const u=-w*.516;
 if(id===0){
   a.rod(u,ht,.177,1.267,.332,0x173d3e,'paint',Q,0,!lod);
   a.rod(u,ht,.364,1.141,.061,0xc5984e,'metal',Q,0,!lod);
   a.rod(u,ht,.409,1.061,.056,0x16453d,'paint',Q,0,!lod);
   a.box(u-.066,ht-.173,.476,1.069,.537,.091,0xcfad77,'lit');
   a.box(u-.083,ht-.562,.492,1.398,.077,.091,0xca9657,'lit');
   for(const s of [-1,1])a.box(u+.553,ht-.131+s*.199,.473,.313,.076,.079,0xddb670,'lit');
   a.box(u+.731,ht-.131,.479,.067,.462,.079,0xddb670,'lit');
   if(!lod)for(const s of [-1,1]){
     a.line([u+s*.207,ht+.257,.471],[u+s*.207-.124,ht+.442,.479],.044,0xd9ae6a,'lit',true);
     a.line([u+s*.207-.124,ht+.442,.479],[u+s*.207+.016,ht+.678,.481],.041,0xd9ae6a,'lit',true);
   }
 }else{
   a.box(u,ht,.109,2.14,2.301,.307,shadow,'metal');
   tag(a,id+8,u,ht,.277,2.042,2.097,.299);
   for(const s of [-1,1])a.box(u+s*1.064,ht,.268,.052,2.231,.082,
     id===5?0x4e9a9b:0x8eabb4,'lit');
 }
 for(const k of [-1,1]){
   a.box(0,ht+k*h*.941,0,w+.142,.081,.226,c,'metal');
   if(!lod)a.line([k*w*.371,.093,-1.569],[k*w*.371,ht+.351,-.143],.047,slate,'metal',true);
 }
}
function strip(p,x,z,w,trim,lod){
 p.box(x,.233,z,w,.461,.741,trim,'paint');
 p.box(x,lod?.637:.511,z,w-.263,lod?.479:.163,.586,stem,'paint');
 if(lod)return;
 const n=Math.min(9,Math.floor(w*.96));
 for(let j=0;j<n;j++)bush(p,1,x+w*((j+.5)/n-.5),.831+Math.cos(j*1.996)*.048,z,
  1.21*w/n,.813+(j%3)*.12,.764,[0x48784c,0x6e8b43,0x567944][j%3],j*1.377);
}
function mast(p,x,z,lod,c=steel){
 p.box(x,.911,z,.124,1.839,.122,c,'metal');
 if(lod===2)return;
 p.box(x,2.42,z,.061,1.444,.066,silver,'metal');
 p.box(x+.157,1.546,z,.116,1.31,.327,shadow,'ribs');
 p.box(x,3.151,z,.098,.126,.098,0xa43c31,'paint');
 if(!lod)for(let j=0;j<4;j++)p.box(x,2.212+j*.236,z,1.077-j*.103,.043,.056,steel,'metal');
}


function industrial(b,c){
 const {width:w,depth:d,mid,lod,H,seed}=c;
 if(lod===2)return;
 const n=c.w<26?3:4,span=w/n,angle=Math.atan2(2.18,span-.094);
 // The sawteeth already rise from the structure. Wrap the ridge and
 // give only the selected slopes framed rooflights.
 for(let j=0;j<n;j++){
   const x=w*((j+.5)/n-.5);
   b.box(x+span*.5-.069,H+2.17,mid,.261,.131,d-.011,0x927561,'metal');
   if((j+seed)%3===0)continue;
   const v=b.at(x,H+1.187,mid);
   v.box(0,.022,0,span*.541,.129,d*.698,0x739bad,'metal',0,angle);
   if(!lod){
     const m=6;
     for(let k=0;k<=m;k++)v.box(0,.101,d*.698*(k/m-.5),span*.561,.048,.066,zinc,'metal',0,angle);
     for(const s of [-1,1])v.box(s*span*.266,.098+s*span*.266*Math.tan(angle),0,.074,.061,d*.711,silver,'metal',0,angle);
   }
 }
 if(lod===0){
   const p=b.at(-w*.277,H,mid+.211*d);
   for(const x of [-.441,.441]){
     p.rod(x,1.489,0,.199,2.713,steel,'metal');
     p.rod(x,2.879,0,.273,.119,zinc,'metal');
   }
 }
}
function layer(c){
 const {id,width:w,depth:d,mid:m}=c;
 switch(id){
  case 0:return [.086*w,.392,m-.541,.809*w,d-1.517];
  case 2:return [0,.289,m,w+.762,d+.839];
  case 3:return [-.097*w,.386,m,.834*w,d+.523];
  case 4:return [0,.408,m,w+.694,d+.854];
  case 5:return [-.135*w,.457,m-.916,.719*w,d-2.268];
  case 6:return [-.057*w,.469,m+.381,.925*w,d+.719];
 }
}
export function roofline(b,c){
 if(c.id===1)return industrial(b,c);
 const [x,y,z,w,d]=layer(c);
 const {lod,id,H,trim,base,seed}=c,lot=Math.abs(seed|0);
 const p=b.at(x,H+y,z),r=seeded(seed+2417*id+6014);
 const rim=[.583,0,.631,.646,.547,.614,.494][id];
 const main=[0xb3a192,0x8f9197,0xbbad9c,0x85949c,0x939f97,0x929fad,0xb7aea1][id];
 const facing=id===0||id===2||id===6?c.wall:id===4?steel:c.base;
 curb(p,w-.179,d-.166,rim,facing,lod,main);
 // Only a few lots own a skyline board. Existing music-store signage is
 // intentionally left on its original wall and receives no competing sign.
 const sign=(id===0&&lot%7===3)||(id===3&&lot%9===4)||(id===5&&lot%8===1);
 if(sign)frameSign(p,id===5?w*.172:-w*.105,d*.401,Math.min(w*.621,8.593),.984,id,trim,lod);
 if(id===0){
   const s=lot%2?1:-1;
   penthouse(p,-.254*w,-.196*d,Math.min(3.544,.241*w),Math.min(2.995,.267*d),2.148,base,lod);
   if(!sign&&s>0)strip(p,-.083*w,.408*d,w*.491,bronze,lod);
   if(lod===2){
     if(s>0){
       const width=Math.min(4.827,.373*w),depth=Math.min(3.159,.297*d);
       p.box(.272*w,1.861,.229*d,width,.153,depth,0xac8054,'metal');
       for(const k of [-1,1])p.plane(.272*w+k*width*.436,.923,.229*d,.114,1.849,slate,'metal');
     }else p.plane(.199*w,.158,.209*d,.421*w,.286*d,glass,'metal',0,-Q);
     return;
   }
   if(s>0){
     const a=p.at(.272*w,0,.229*d),width=Math.min(4.827,.373*w),depth=Math.min(3.159,.297*d);
     for(const k of [-1,1])for(const j of [-1,1])a.box(k*width*.467,.928,j*depth*.442,.083,1.852,.096,bronze,'metal');
     a.box(0,1.847,0,width,.152,depth,0xb48c61,'ribs');
     if(!lod)for(let k=0;k<8;k++)a.box((k/7-.5)*width,1.958,0,.107,.126,depth+.197,0xcfae78,'metal');
   }else solar(p,.199*w,0,.209*d,.424*w,.291*d,lod);
   if(!lod)rail(p,-.279*w,.034,-.371*d,w*.264);
 }else if(id===2){
   // The raised circulation spine divides the two residential wings.
   b.box(0,H+1.574,c.mid+.15,c.width*.198,.105,c.depth+.987,zinc,'metal');
   if(lot%5<3)waterTower(p,w*.288,-d*.263,lod);
   if(lod===2){
     p.plane(-w*.291,.158,d*.26,w*.254,d*.268,glass,'metal',0,-Q);
     return;
   }
   solar(p,-w*.291,.009,d*.26,w*.26,d*.286,lod,.258,lot%2?2:3);
   if(lot%3)strip(p,w*.263,d*.409,w*.25,base,lod);
   if(!lod){
     rail(p,.269*w,.047,-d*.119,w*.314);
     mast(p,-.152*w,-d*.259,0);
   }
 }else if(id===3){
   const q=b.at(.387*c.width,H+2.088,c.mid-.297);
   const stripW=.219*c.width;
   curb(q,stripW,d-.968,.312,zinc,lod,0x6d7684);
   if(lot%3!==2)fanUnit(q,0,.011,d*.209,Math.min(stripW*.73,3.71),1.658,.989,lod);
   if(lod===2){
     p.plane(0,.168,-d*.343,w*.667,d*.156,glass,'metal',0,-Q);
     q.plane(0,.167,-d*.181,Math.min(stripW*.696,3.149),2.002,zinc,'metal',0,-Q);return;
   }
   fanUnit(q,0,.007,-d*.181,Math.min(stripW*.696,3.149),2.002,1.163,lod);
   const aisle=b.at(-.101*c.width,H+1.791,c.mid-.296);
   if(!lod)rail(aisle,0,.016,-c.depth*.188,.421*c.width);
   solar(p,0,.074,-d*.343,w*.667,d*.156,lod,.037,1);
   if(lot%3===1)mast(p,-w*.427,d*.163,lod,trim);
 }else if(id===4){
   // Rearward cluster leaves the cantilevered billboard legible.
   if(lot%2)mast(p,.338*w,-d*.301,lod,trim);
   const access=p.at(.179*w,0,-.269*d,pi);
   penthouse(access,0,0,Math.min(3.912,w*.198),Math.min(2.937,d*.167),2.621,slate,lod);
   if(lod===2)return;
   fanUnit(p,-w*.328,.025,-.293*d,w*.217,2.302,.954,lod);
   if(!lod){
     fanUnit(p,-.329*w,.019,.081*d,w*.216,1.758,.891,0);
     rail(p,-.191*w,.074,-.387*d,w*.504);
     p.box(w*.118,.147,-d*.264,w*.541,.274,.314,steel,'metal');
     p.box(.373*w,.132,-d*.162,.262,.272,d*.23,steel,'metal');
   }
 }else if(id===5){
   if(!sign)penthouse(p,.222*w,.171*d,.267*w,2.693,2.513,base,lod);
   if(lod===2){
     p.plane(.313*w,.144,-.144*d,.218*w,d*.452,glass,'metal',0,-Q);return;
   }
   solar(p,.313*w,.015,-.144*d,.221*w,.461*d,lod,.146);
   const low=4.5+Math.min(c.levels-1,2)*3.24;
   const shelf=b.at(.308*c.width,low+1.385,c.mid);
   if(c.levels>3)fanUnit(shelf,0,.032,.133*d,c.width*.128,2.191,1.027,lod);
   if(!lod){
     rail(shelf,-c.width*.073,.011,0,c.width*.141);
     if(c.levels>3)fanUnit(shelf,0,.007,-.249*d,c.width*.134,1.763,.849,0);
   }
 }else{
   const s=lot%2?1:-1;
   if(lot%3)strip(p,w*.104,d*.414,w*.541,bronze,lod);
   if(lod===2){
     p.plane(.313*w,.171,.013,.152*w,d*.628,0x477185,'metal',0,-Q);return;
   }
   const v=p.at(.313*w,0,0);
   v.box(0,.421,.013,.152*w,.783,d*.628,0x477185,'metal');
   if(!lod){
     for(let j=0;j<7;j++)v.box(0,.839,d*.102*(j-3),w*.159,.082,.117,silver,'metal');
     for(const k of [-1,1])v.box(k*w*.073,.823,0,.099,.066,d*.628,silver,'metal');
     rail(p,.189*w,.063,s*.372*d,.315*w);
   }
   if(lot%3===0)solar(p,-.049*w,.011,.311*d,w*.573,d*.149,lod,.098,1);
 }
 if(!lod){
   // Break one parapet run rather than putting four repeated details
   // on every edge. The opening faces the service end of the block.
   const L=w*(.093+r()*.107);
   p.box(-w*.294,rim*.561,-d*.491,L,rim*.966,.331,trim,'metal');
   p.box(w*.294,.131,-d*.416,w*.32,.194,.305,zinc,'metal');
 }
}

