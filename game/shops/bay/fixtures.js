import * as T from 'three';
import {localShop} from '../corners.js';
import {PI,half,dark,metal,steel,cream,teal,deep,amber,orange,gold,light,wood,jade,surf,salmon,sand} from './art.js';
const forms=new Map();
function mesh(name,points,indices,opts={}){
 if(forms.has(name))return forms.get(name);
 const g=new T.BufferGeometry(),pos=points.flat(),idx=indices.slice();
 if(opts.double){pos.push(...points.flat());idx.push(...indices.slice().reverse().map(i=>i+points.length))}
 const uv=[];for(let i=0;i<pos.length;i+=3)uv.push(pos[i]+.5,pos[i+2]+.5);
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 forms.set(name,g);return g
}
function fabric(){
 const points=[],idx=[],n=12;
 for(const [r,y] of [[.027,.494],[.449,.347],[.815,.168],[1,0],[1,-.157]]){
   for(let j=0;j<=3;j++){
     const u=j/3,a=2*PI*(u-.5)/n,v=Math.sin(PI*u);
     points.push([Math.sin(a)*r,y-v*(y===0?.024:y<0?.095:.053*r),Math.cos(a)*r])
   }
 }
 for(let i=0;i<4;i++)for(let j=0;j<3;j++){const k=i*4+j;idx.push(k,k+4,k+5,k,k+5,k+1)}
 return mesh('parasol',points,idx,{double:true})
}
export function parasol(m,x,z,tint=salmon,r=1.706,h=2.353){
 const {solid,b,rod,ao}=m,shape=fabric();
 solid('tube10',x,h*.51,z,.065,h*1.024,.065,metal,'steel');
 solid('tube8',x,.084,z,.479,.143,.479,deep,'satin');
 solid('tube8',x,h-.294,z,.103,.131,.103,teal,'satin');
 solid('tube10',x,h+.508,z,.132,.136,.132,gold,'satin');
 for(let i=0;i<12;i++){
  const a=i*PI/6,dx=Math.sin(a-PI/12),dz=Math.cos(a-PI/12);
  solid(shape,x,h,z,r,1,r,i%2?tint:cream,'fabric',.089,a);
  rod([x,h+.408,z],[x+r*dx,h-.011,z+r*dz],.022,steel,'satin',0,5);
  rod([x,h-.302,z],[x+r*.557*dx,h+.182,z+r*.557*dz],.018,metal,'steel',0,5);
  if(i%2)m.card('dockLogo',x+.97*r*Math.sin(a),h-.116,z+.97*r*Math.cos(a),.157,.186,.097,a)
 }
 ao(x,.018,z,r*2.626,r*2.147,.241)
}
export function tea(m,x,y,z,tint=amber){
 const {solid,b,card,rod}=m;
 solid('mug',x,y+.116,z,.146,.212,.146,tint,'vinyl');
 solid('bead9',x,y+.208,z,.161,.017,.161,cream,'satin');
 solid('tube8',x,y+.224,z,.149,.011,.149,cream,'vinyl');
 rod([x,y+.221,z],[x+.038,y+.364,z-.032],.012,salmon,'paint',0,5);
 for(const s of [-1,1])card('dockLogo',x,y+.12,z+s*.073,.092,.092,.01,s<0?PI:0);
 solid('tube8',x-.058,y+.218,z,.081,.021,.081,amber,'vinyl',.147,0,half)
}
export function cafeChair(m,x,z,angle=0,tint=jade){
 const t=localShop(m,x,0,z,angle);
 for(const s of [-1,1]){
  const a=s*.237;
  t.rod([a,.033,-.218],[a,.52,.175],.034,steel,'steel',0,6);
  t.rod([a,.033,.222],[a,.965,-.247],.034,metal,'steel',0,6);
  t.b(a,.051,.221,.043,.067,.042,dark,'rubber');
  t.b(a,.051,-.218,.043,.067,.044,dark,'rubber');
  t.solid('tube6',a,.281,-.02,.038,.056,.037,gold,'steel',0,0,0,half)
 }
 for(let j=0;j<4;j++)t.b(0,.475,-.141+j*.098,.467,.045,.089,j===2?0xc38442:0xc99661,'wood');
 t.b(0,.823,-.186,.482,.228,.042,tint,'fabric',0,0,-.432);
 t.card('dockLogo',0,.821,-.214,.152,.152,.041,PI,.432);
 t.b(0,.222,.118,.478,.028,.032,metal,'steel');
 t.ao(0,.014,0,.769,.814,.593)
}
export function tableSet(m,x,z,index,col,solidBox,radius=1.628){
 const {b,rod,cyl,card,ao}=m;
 parasol(m,x,z,col,radius);
 for(const s of [-1,1]){
  const u=x+s*.414;
  rod([u,.036,z-.349],[u,.759,z+.318],.043,steel,'steel',0,6);
  rod([u,.036,z+.349],[u,.759,z-.318],.043,steel,'steel',0,6);
  b(x,.697,z+.272*s,1.047,.089,.057,jade,'satin')
 }
 for(let j=-4;j<=4;j++)b(x+j*.13,.771,z,.123,.073,.856,j%2?0xca985a:0xb57f43,'wood');
 b(x,.812,z,.136,.014,.128,metal,'steel');
 b(x+.385,.89,z-.217,.245,.163,.146,cream,'ceramic');
 b(x+.385,.978,z-.217,.158,.021,.053,metal,'steel');
 b(x+.381,1.023,z-.211,.123,.067,.016,0xfff7e6,'paint',.119,0,0,.16);
 tea(m,x-.321,.804,z+.081,index%2?orange:surf);tea(m,x+.317,.804,z+.126,amber);
 card('tag',x-.342,.81,z-.257,.356,.139,.069,.189,-half);
 ao(x,.014,z,1.623,1.43,.49);
 solidBox('table'+index,x,z,1.208,.917,.843);
 solidBox('parasol-pole'+index,x,z,.081,.081,2.603);
 solidBox('parasol-top'+index,x,z,radius*1.78,radius*1.78,.764,2.091);
 for(const s of [-1,1]){
   const dz=z+s*.914;
   cafeChair(m,x+.136*s,dz,s===1?PI-.117:-.131,col);
   solidBox('chair'+index+'-'+s,x+.136*s,dz,.588,.545,.977)
 }
}
export function harborBench(m,x,z,id,solidBox){
 const {b,rod,solid,ao}=m;
 for(let i=-2;i<=2;i++){
  b(x,.442,z+i*.104,2.491,.069,.096,i%2?0xc58d52:0xb8773f,'wood');
  if(i!==2)b(x,.644+(i+2)*.111,z-.281-(i+2)*.022,2.493,.098,.053,i%2?0xb37a44:0xc58a4c,'wood',0,0,-.194)
 }
 for(const u of [-1.053,1.053]){
  const a=x+u;
  b(a,.217,z,.112,.399,.398,deep,'satin');
  b(a,.059,z,.245,.097,.571,metal,'steel');
  b(a,.398,z,.168,.056,.564,jade,'satin');
  b(a,.718,z-.362,.108,.754,.072,metal,'steel',0,0,-.194);
  b(a,.663,z,.075,.046,.502,jade,'satin');
  b(a,.588,z+.214,.061,.255,.061,deep,'satin');
  for(let i=0;i<4;i++)solid('stamp',a,.65+i*.111,z-.252-i*.022,.029,.028,.024,steel,'steel',0,0,-.199);
  ao(a,.015,z,.77,.813,.667)
 }
 b(x,.253,z,2.196,.081,.087,metal,'steel');ao(x,.016,z,3.27,.97,.532);
 solidBox(id,x,z-.045,2.478,.693,1.094)
}
export function binoculars(m,x,z,solidBox){
 const {b,solid,rod,card,ao}=m;
 solid('tube14',x,.077,z,.648,.136,.648,metal,'steel');
 solid('tube10',x,.178,z,.372,.11,.37,jade,'satin');
 solid('tube10',x,.709,z,.155,1.031,.155,steel,'steel');
 for(const y of [.33,1.095])solid('tube10',x,y,z,.214,.074,.214,deep,'satin');
 b(x,1.239,z,.692,.107,.178,teal,'satin');
 b(x,1.098,z-.127,.433,.149,.063,metal,'steel');
 card('scope',x,1.101,z-.167,.406,.112,.336,PI);
 for(const s of [-1,1]){
  const a=x+s*.303,u=x+s*.117;
  b(a,1.386,z,.076,.346,.133,teal,'satin');
  solid('tube10',a,1.517,z,.139,.121,.139,gold,'satin',0,0,0,half);
  solid('tube10',u,1.531,z,.214,.396,.214,metal,'steel',0,0,half);
  solid('tube12',u,1.539,z+.177,.262,.175,.262,teal,'satin',0,0,half);
  solid('tube10',u,1.531,z-.227,.157,.132,.157,dark,'rubber',0,0,half);
  solid('tube10',u,1.531,z-.299,.124,.034,.124,0x183345,'vinyl',.137,0,half);
  solid('stamp',u,1.531,z-.319,.089,.089,.096,0x4db9d9,'vinyl',.262,PI);
  solid('stamp',u,1.539,z+.269,.231,.231,.12,dark,'vinyl');
  b(u-.013,1.553,z-.321,.046,.014,.005,cream,'paint',.305,0,0,-.724)
 }
 b(x,1.511,z,.539,.145,.221,teal,'satin');
 b(x,1.6,z,.181,.085,.193,deep,'satin');
 for(let i=0;i<6;i++)b(x-.074+i*.029,1.647,z,.013,.01,.172,silver,'steel');
 for(let i=0;i<8;i++){
   const a=i*PI/4;
   solid('tube6',x+.249*Math.cos(a),.151,z+.249*Math.sin(a),.041,.018,.041,steel,'steel')
 }
 ao(x,.014,z,1.196,1.126,.656);
 solidBox('binoculars',x,z,.737,.629,1.684)
}
const silver=0xb5c9ce;
function frond(){
 const p=[[0,0,0],[-.428,.318,.239],[0,.428,.334],[.428,.318,.239],[-.29,.661,.686],[0,.769,.719],[.29,.661,.686],[0,.657,1]];
 return mesh('leaf',p,[0,1,2,0,2,3,1,4,5,1,5,2,2,5,6,2,6,3,4,7,5,5,7,6],{double:true})
}
export function planter(m,x,z,w,angle,seed,rnd,solidBox){
 const t=localShop(m,x,0,z,angle),depth=.786;
 t.b(0,.252,0,w,.468,depth,0x94613c,'wood');
 t.b(0,.452,0,w-.073,.041,.658,0x443e24,'stone');
 t.b(0,.502,0,w-.127,.014,.661,0x463522,'stone');
 for(const s of [-1,1]){
   t.b(0,.493,.37*s,w+.079,.086,.066,metal,'steel');
   t.b(s*w*.495,.473,0,.068,.119,.826,deep,'satin');
   t.b(0,.108,.39*s,w+.028,.05,.041,deep,'satin')
 }
 for(let j=0;j<=Math.ceil(w/.56);j++){
  const u=(j/Math.ceil(w/.56)-.5)*w;
  t.b(u,.278,-.4,.032,.391,.026,steel,'steel')
 }
 const n=Math.max(3,Math.floor(w/.488));
 for(let j=0;j<n;j++){
  const a=(j-(n-1)*.5)*w/n,b=(rnd()-.5)*.258;
  for(let i=0;i<8;i++){
   const c=[0x407950,0x517e3e,0x259469,0x84ad4d,0x589c5b][(i+j)%5];
   t.solid(frond(),a,.489,b,.132+rnd()*.137,.341+.569*rnd(),.156+.172*rnd(),c,'paint',.058,2.399*(i+seed+j),-.23+.312*rnd())
  }
  for(let k=0;k<3;k++){
    const tint=[0xff6e62,amber,cream][(j+seed)%3];
    t.solid('fruit',a+.069*k-.142,.893+.061*rnd(),b+.061*k,.123,.116,.117,tint,'ceramic',.239)
  }
 }
 t.ao(0,.017,0,w+.686,1.128,.656);
 solidBox('planter'+seed,x,z,angle?.873:w+.079,angle?w+.079:.871,1.049)
}
