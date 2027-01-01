import * as T from 'three';
import {PI,TAU,seeded} from '../../library/kit.js';

let material;
export function foliage(){
 if(material)return material;
 const c=document.createElement('canvas');c.width=c.height=1024;
 const g=c.getContext('2d'),r=seeded(17537);
 const grey=v=>'rgb('+Math.floor(v*.979)+','+Math.floor(v)+','+Math.floor(v*.938)+')';
 const line=(x,y,X,Y,width,tint)=>{g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.lineWidth=width;g.strokeStyle=tint;g.stroke()};
 const oval=(x,y,a,w,h,col)=>{g.beginPath();g.ellipse(x,y,w,h,a,0,TAU);g.fillStyle=col;g.fill()};
 function tile(x,y,f){g.save();g.translate(x,y);g.beginPath();g.rect(3,3,506,506);g.clip();f();g.restore()}
 function needles(x,y,a,w,h,c){
   oval(x,y,a,w*.56,h*.61,grey(c*.877));
   for(let j=0;j<15;j++){
    const b=a+(r()-.5)*2.051,l=w*(.271+.762*r());
    const u=x+Math.cos(b)*l*.384,v=y+Math.sin(b)*l*.326;
    oval(u,v,b,l*.565,h*(.163+.316*r()),grey(c*(.846+.249*r())));
    line(u,v,u+Math.cos(b)*l*.831,v+Math.sin(b)*l*.86,1+r()*2,grey(c*(.763+.316*r())))
   }
 }
 tile(0,0,()=>{
  // Tall coastal cedar. Negative spaces between families of branches matter
  // as much as the highlights against a bright sky.
  line(248,501,258,18,12,'#674835');line(252,491,261,199,5,'#a88264');
  for(let k=0;k<32;k++){
   const t=(k+.31)/32,y=27+t*386,side=k%2?1:-1;
   const x=256+Math.sin(k*.27)*7,len=(16+t*185)*([1,.849,.718,.969][Math.floor(k/2)%4]+.141*r());
   const lift=16+t*23;
   line(x,y,x+side*len,y+lift,1.5+t*4,grey(112+t*26));
   for(let j=0;j<10;j++){
    const u=j/10,px=x+side*len*u,py=y+lift*u-8*Math.sin(PI*u)+r()*11;
    const dx=side*(.13+.21*r())*len;
    line(px,py,px+dx,py+18,2.9,grey(129+22*r()));
    needles(px,py,side===1?.31:PI-.31,13+r()*19,8+r()*9,126+74*u+27*r())
   }
  }
  for(let i=0;i<5;i++)needles(253,29+7*i,-PI*.5,22,17,191+9*r())
 });
 tile(512,0,()=>{
  // Pine pads occupy separate, wind-bent boughs on the near trees.
  for(let i=0;i<18;i++){
   const a=i*2.391,px=256+Math.cos(a)*(74+84*r()),py=267+Math.sin(a)*(68+r()*69);
   line(246,433,px,py,7,'#735949');
   for(let j=0;j<14;j++){
    const q=TAU*r(),x=px+Math.cos(q)*r()*72,y=py+Math.sin(q)*r()*61;
    needles(x,y,q,18+r()*37,21+r()*18,146+52*r()+31*(1-y/500))
   }
  }
 });
 tile(0,512,()=>{
  for(let i=0;i<24;i++){
   const a=(i/23-.5)*2.8,len=126+r()*212;
   const x=257+Math.sin(a)*len*.609,y=441-Math.cos(a)*len;
   line(256,479,x,y,3.1+r()*3,grey(77+52*r()));
   for(let j=0;j<39;j++){
    const q=r()*TAU,d=Math.sqrt(r())*88;
    const u=x+Math.cos(q)*d,v=y+Math.sin(q)*d*.862;
    const light=124+r()*78+(1-v/490)*34;
    oval(u,v,q,11+r()*17,6+r()*10,grey(light));
    if(j%6===0)line(u,v,u+Math.cos(q)*15,v+Math.sin(q)*15,1.5,grey(light+14))
   }
  }
 });
 tile(512,512,()=>{
  for(let i=0;i<93;i++){
   const x=86+r()*346,h=121+r()**1.862*321,dx=(r()-.425)*178,dy=r()*25;
   g.beginPath();g.moveTo(x-2,507);g.quadraticCurveTo(x+dx*.122,493-h*.52,x+dx,506-h-dy);
   g.quadraticCurveTo(x+dx*.291,497-h*.516,x+2,507);g.closePath();
   g.fillStyle=grey(118+121*r());g.fill();
   if(i%8===0){
    const u=x+dx,v=506-h-dy;
    for(let j=0;j<5;j++)oval(u+j*1.1,v+j*7,dx*.0034,4.3,11,'#ffefb5')
   }
  }
 });
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.name='松岬 / 针叶 灌丛 芒草';map.anisotropy=4;
 const m=material=new T.MeshStandardMaterial({map,vertexColors:true,side:T.DoubleSide,shadowSide:T.DoubleSide,alphaTest:.361,roughness:.95,envMapIntensity:.38});
 m.name='grove/cape';
 return m
}
const shapes={};
function tuft(key){
 if(shapes[key])return shapes[key];
 const pos=[],uv=[],col=[],idx=[];
 const count=key===1?4:3;
 const put=(x,y,z,u,v,l)=>{
  pos.push(x,y,z);uv.push((key%2)*.5+.004+.492*u,1-(key>>1)*.5-.496+.492*v);col.push(l,l,l)
 };
 for(let j=0;j<count;j++){
  const a=j*PI/count,c=Math.cos(a),s=Math.sin(a),v=pos.length/3;
  const width=key===1?.88:1;
  for(let k=0;k<=2;k++){
   const x=(k/2-.5)*width,z=key===0?0:k===1?.031:-.028;
   const y=key===1?(k===1?.953:.719):1;
   put(c*x+s*z,key===3?-.201:0,-s*x+c*z,k*.5,0,.326);
   const bend=key===0?0:.173;
   put(c*x+s*(z+bend),y,-s*x+c*(z+bend),k*.5,1,1.156);
   if(k!==2){
    const o=v+k*2;idx.push(o,o+2,o+1,o+2,o+3,o+1)
   }
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
 g.name=['柳杉','黑松枝盘','野灌木','沿阶芒草'][key];
 return shapes[key]=g
}
const pine=[0x275e50,0x28674e,0x326750,0x3c7d56,0x345b48,0x50794c];
const shrubs=[0x477a38,0x8fa339,0x629657,0x96ac43,0x7f9033,0x5c8031];
const meadow=[0x90b444,0xa5ac55,0xb4bf65,0x82b748,0xbea350,0x70a642];
export function cedar(b,x,y,z,height,r){
 const w=height*(.476+r()*.17);
 b.put(tuft(0),x,y-.096*height,z,w,height*1.097,w,r.pick(pine),foliage(),0,TAU*r())
}
export function coastalPine(b,x,y,z,height,r){
 const t=b.at(x,y,z,TAU*r()),bark=0x665242;
 const sign=r()>.5?1:-1;
 let last=[0,-height*.08,0];
 for(let j=1;j<=4;j++){
  const u=j/4;
  const next=[sign*(u*.181+.046*Math.sin(u*6))*height,height*(u*.853),height*(.052*Math.sin(u*4))];
  t.line(last,next,height*(.031-.019*u),bark,'coat',j>2);
  last=next
 }
 for(let i=0;i<7;i++){
  const a=2.399*i,h=.381+i*.079,w=(.254-.017*i)*height;
  const px=height*h*.148*sign+Math.cos(a)*w,pz=Math.sin(a)*w*.882;
  const target=[px,height*h,pz],source=[height*(h*.166+.044*Math.sin(h*7.1))*sign,height*(h-.126),height*.048*Math.sin(h*4.2)];
  t.line(source,target,height*.0113,bark,'coat',true);
  const d=(.446-.016*i)*height;
  t.put(tuft(1),px,height*(h-.056),pz,d,height*(.205+r()*.095),d,r.pick(pine),foliage(),-.074,a,.076*(i%3-1))
 }
}
export function bushes(b,x,y,z,radius,r){
 b.put(tuft(2),x,y-.231*radius,z,radius,radius*(.739+.326*r()),radius,r.pick(shrubs),foliage(),0,TAU*r())
}
export function grass(b,x,y,z,span,r){
 b.put(tuft(3),x,y-.072*span,z,span*.886,span*(.477+.264*r()),span*.89,r.pick(meadow),foliage(),0,TAU*r())
}
