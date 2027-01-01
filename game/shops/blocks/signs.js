import {printedSheet} from '../../library/printed-sheet.js'
import * as T from 'three';
import {seeded} from '../../library/kit.js';
import {paintIdentity,identities} from '../../library/marque.js';
const white='#fff8dd',night='#13273a',TAU=Math.PI*2;
const marks=[];
function raster(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=2048;
 const c=canvas.getContext('2d'),r=seeded(819);
 const fill=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
 const circle=(x,y,d,k)=>{c.fillStyle=k;c.beginPath();c.arc(x,y,d,0,TAU);c.fill()};
 const ring=(x,y,d,k,w=5)=>{c.strokeStyle=k;c.lineWidth=w;c.beginPath();c.arc(x,y,d,0,TAU);c.stroke()};
 const points=(clr,...q)=>{c.beginPath();for(let j=0;j<q.length;j+=2)c.lineTo(q[j],q[j+1]);c.closePath();c.fillStyle=clr;c.fill()};
 const text=(v,x,y,h,k,w,a='center',family='"Microsoft YaHei"')=>{
  c.font='900 '+h+'px '+family+',"Noto Sans SC",Arial,sans-serif';c.fillStyle=k;c.textBaseline='middle';c.textAlign=a;c.fillText(v,x,y,w)
 };
 function tile(id,bg,draw){
  const wide=id<8,x=wide?id%2*1024:id%8*256,y=wide?(id>>1)*256:1024+((id-8)>>3)*256,w=wide?1024:256;
  c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,256);c.clip();
  fill(0,0,w,256,bg);draw(w);c.restore()
 }
 for(let i=0;i<32;i++){
    tile(i,identities[i%8].face,w=>paintIdentity(c,i,w));
 }
 tile(32,'#aabfc9',()=>{
  circle(128,128,115,'#25323b');ring(128,128,101,'#758a9d',4);
  for(let i=0;i<5;i++){
   c.save();c.translate(128,128);c.rotate(i*TAU/5);
   c.beginPath();c.ellipse(33,38,21,55,-.7,0,TAU);c.fillStyle='#4b5960';c.fill();c.restore()
  }
  for(let j=0;j<8;j++)ring(128,128,19+j*12,'#93a7b1',2);
  for(let i=0;i<8;i++){
    c.save();c.translate(128,128);c.rotate(i*TAU/8);fill(0,-2,101,4,'#97abb5');c.restore()
  }
  circle(128,128,21,'#b6c8ce')
 });
 tile(33,night,()=>{
   for(let i=0;i<18;i++)fill(7,7+13.6*i,242,7,'#7c909b')
 });
 tile(34,'#e0dfcf',()=>{
   fill(9,9,238,44,'#b84329');text('消火栓',128,115,55,'#b83e2c',216);
   text('HYDRANT',128,172,24,night,196);fill(19,218,209,6,night)
 });
 tile(35,'#124638',()=>{
   text('出口',128,91,79,white,228);text('E X I T',128,173,43,white,199);fill(35,219,182,8,'#67efa6')
 });
 tile(36,'#3d3020',()=>{
  for(let i=0;i<5;i++){
   for(let j=0;j<17;j++){
     const x=10+j*14,y=10+i*49,h=23+r()*16;
     fill(x,y+39-h,12,h,r.pick(['#ecb360','#964b35','#6f8f68','#b2bfa8','#375464','#a0654e']));
     fill(x+2,y+26,7,2,'#ffffbc')
   }
   fill(3,49+i*49,250,4,'#b08953')
  }
 });
 tile(37,'#213844',()=>{
   for(let i=0;i<6;i++){
    fill(16,19+i*39,224,31,i%2?'#446775':'#263a49');circle(32,34+i*39,7,i%2?'#70e6bb':'#eb9e51');
    text(['机场','港口','海湾','新城','市区','学园'][i],78,36+i*39,23,white,61);
    text('0'+(i+1)+':'+(12+jitter(i)),176,35+i*39,22,'#79fcd3',103)
   }
   function jitter(k){return 7*k}
 });
 tile(38,'#748089',()=>{
   points('#121d22',128,13,247,232,9,232);
   points('#f3ca37',128,31,230,222,26,222);
   points('#262422',126,83,161,83,132,134,163,134,104,209,119,152,90,152)
 });
 tile(39,night,()=>{
   for(let i=0;i<4;i++){
    for(let j=0;j<7;j++){
     const x=j*33+17,y=i*57+17;
     fill(x+6,y,14,8,'#ebdabb');fill(x,y+7,26,37,r.pick(['#bbe3d6','#eb9259','#d45626','#ffd463']));
     fill(x+3,y+17,20,14,white)
    }
    fill(8,61+57*i,241,8,'#adb2b4')
   }
 });
 return canvas
}
function paintedAtlas(){
 const tex=printedSheet(raster);tex.anisotropy=4;tex.colorSpace=T.SRGBColorSpace;tex.name='白汐街屋 / 商业印刷';
 return tex
}
let mat;
export function branding(){
 if(mat)return mat;
 mat=new T.MeshBasicMaterial({map:paintedAtlas()});mat.name='街屋 / 一层店招图集';
 return mat
}
export function tag(b,id,x,y,z,w,h,power=.41,yaw=0,pitch=0){
 const key=id*128+Math.round(power*48);
 marks[key]??=new T.Color(id,power,1);
 b.plane(x,y,z,w,h,marks[key],branding(),yaw,pitch)
}
