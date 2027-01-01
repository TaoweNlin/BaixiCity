// Roadside silhouettes: noise barriers, escape way markers, corner beacons,
// overhead lane signals. Curve samples match the same guard wall as physics.
import * as T from 'three'
import {road,level,A,B,H,Q} from './alignment.js'
import {PI,TAU,drawOnce,decalText as text,seeded} from './kit.js'
const ink=0x253347,cap=0x7e8b91,yellow=0xf7b841,rail=0xc6c4bd
function arrowPlate(dir,warning){
 const bg=warning?'#172537':'#f6ead3',fg=warning?'#ffc232':'#bc291d'
 return drawOnce('curve/guide/'+dir+'/'+warning,256,128,(g,w,h)=>{
  g.fillStyle=bg;g.fillRect(0,0,w,h)
  g.fillStyle=fg
  const n=warning?1:3
  if(dir<0){g.translate(w,0);g.scale(-1,1)}
  for(let i=0;i<n;i++){
   g.save();g.translate(w/n*i+4,0)
   g.beginPath();g.moveTo(0,0);g.lineTo(w/n*.42,0);g.lineTo(w/n,64)
   g.lineTo(w/n*.42,128);g.lineTo(0,128);g.lineTo(w/n*.54,64);g.fill();g.restore()
  }
  if(warning)g.strokeRect(0,0,w,h)
 },{unlit:false})
}
function overhead(label,n){
 return drawOnce('intercity/guidance.'+n,1024,256,(g,w,h)=>{
  g.fillStyle='#0c5364';g.fillRect(0,0,w,h)
  g.strokeStyle='#c9eee8';g.lineWidth=5;g.beginPath();g.roundRect(8,8,w-16,h-16,13);g.stroke()
  g.fillStyle='#f4e4cd';g.fillRect(28,31,153,192)
  text(g,n,103,133,86,'#176265',141,900,'Arial')
  text(g,label,503,94,104,'#f5fff7',531)
  text(g,'C O A S T    /    B A I X I',502,194,37,'#edffe9',493,900,'Arial')
  g.lineWidth=18
  for(const k of [832,936]){
    g.beginPath();g.moveTo(k,49);g.lineTo(k,191);g.moveTo(k-45,147);g.lineTo(k,191);g.lineTo(k+45,147);g.stroke()
  }
 },{bright:.89})
}
function portal(b,name,num){
 for(const sign of [-1,1]){
   b.box(sign*11.17,3.315,0,.287,6.6,.405,ink,'metal')
   b.box(sign*11.17,.753,0,.452,1.53,.662,0x8b9195,'concrete')
   b.line([11.2*sign,4.77,0],[sign*9.413,6.19,0],.094,ink,'coat',true)
   b.solid(11.17*sign,0,.485,.669,6.7,0,'portal')
 }
 b.box(0,6.325,0,22.62,.56,.845,0x475460,'ribs')
 b.box(0,6.021,0,22.75,.106,.97,ink,'metal')
 for(const z of [-.39,.39]){
   b.line([-11.12,7.389,z],[11.12,7.389,z],.041,0x8594a2,'metal')
   for(let i=-10;i<=10;i+=2)b.box(i,6.985,z,.041,.798,.054,cap,'metal')
 }
 for(const s of [-1,1]){
   const p=b.at(s*5.52,6.71,s*.49,s===1?0:PI)
   p.box(0,0,0,6.68,1.742,.211,ink,'metal')
   p.plane(0,0,.108,6.54,1.653,0xffffff,overhead(name,num))
 }
 for(let j=0;j<3;j++)for(const side of [-1,1]){
   const p=b.at(side*(2.98+j*3.425),5.643,0,side===1?0:PI)
   p.box(0,0,0,.718,.598,.438,0x0c141f,'rubber')
   for(const k of [-1,1]){
    p.box(.194*k,.31,0,.054,.19,.067,ink,'metal')
    p.line([0,-.206,.23],[k*.2,-.026,.23],.037,0x55ffb1,'neon',true)
   }
   p.line([0,.226,.23],[0,-.15,.23],.041,0x55ffb1,'neon',true)
 }
}
const glass=new T.MeshStandardMaterial({color:0x637c88,transparent:true,opacity:.195,side:T.DoubleSide,roughness:.29,metalness:.27,depthWrite:false})
glass.forceSinglePass=true;glass.name='glass'
export function expressway(b){
 const r=seeded(1551)
 for(const [s,label,num] of [[490,'花见大道','N4'],[652,'云渡西口','C3']]){
  const p=road(s);portal(b.at(p.x,p.y,p.z,p.yaw+PI),label,num)
 }
 for(let k=0;k<2;k++){
  const s=k?2*A+Q+2*B:320
  const E=s+Q
  for(let i=0;i<21;i++){
   for(const off of [1,-1]){
    const p=road(s+(i+.5)*Q/21,off>0?11.379:-11.394)
    const a=b.at(p.x,p.y+.443,p.z,p.yaw+off*PI/2)
    const span=(Q/21)*(1+off*11.38/55)
    a.plane(0,0,0,span-.035,.565,0xffffff,arrowPlate(off<0?1:-1,false))
    if(i%5===1){
     const sign=b.at(p.x,p.y+.903,p.z,p.yaw+(off>0?PI:0)+.21*off)
     sign.box(0,.37,0,.064,.826,.082,ink,'metal')
     sign.box(0,1.14,0,.815,.995,.112,0xf7b934,'paint')
     sign.plane(0,1.14,.061,.774,.954,0xffffff,arrowPlate(off<0?1:-1,true))
     sign.plane(0,1.14,-.061,.774,.954,0xffffff,arrowPlate(off>0?1:-1,true),PI)
    }
   }
  }
 }
 for(const side of [-1,1]){
  const n=89,offset=side*11.663
  for(let i=0;i<n;i++){
   const sa=376+284*i/n,se=376+284*(i+1)/n
   const p=road(sa,offset),q=road(se,offset)
   const x=(p.x+q.x)/2,z=(p.z+q.z)/2,y=(p.y+q.y)/2
   const yaw=Math.atan2(p.z-q.z,q.x-p.x)
   const d=Math.hypot(p.x-q.x,p.z-q.z)
   b.plane(x,y+1.54,z,d,1.55,0xb5cede,glass,yaw)
   if(i%3===0)b.box(x,y+.516,z,.287,.093,.112,0xf9bf4e,'lit',yaw)
  }
 }
 // Curved yellow trail follows the climbing inner lane, with its own grade.
 for(const side of [1,-1])for(let i=0;i<9;i++){
   const s=side>0?281+i*4.86:722-i*4.86
   const p=road(s,9.77*side)
   for(const j of [-1,1]){
    const back=road(s-1.665*side,9.77*side+j*1.07)
    b.line([p.x,p.y+.055,p.z],[back.x,back.y+.055,back.z],.071,0xffc65c,'paint',true)
   }
 }
}
