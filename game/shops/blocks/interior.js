import * as T from 'three';
import {seeded} from '../../library/kit.js';

// Brand-specific views through glazed door pairs. Front glass and the
// mullions are separate meshes; the perspective image sits deeper in.
function paintRoom(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
 const c=canvas.getContext('2d'),r=seeded(9771),tau=Math.PI*2;
 const f=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
 const tri=(k,...v)=>{c.beginPath();for(let j=0;j<v.length;j+=2)c.lineTo(v[j],v[j+1]);c.closePath();c.fillStyle=k;c.fill()};
 const dot=(x,y,d,k)=>{c.fillStyle=k;c.beginPath();c.arc(x,y,d,0,tau);c.fill()};
 const type=(v,x,y,h,k,w)=>{c.textAlign='center';c.textBaseline='middle';c.font='900 '+h+'px "Microsoft YaHei",Arial,sans-serif';c.fillStyle=k;c.fillText(v,x,y,w)};
 const cream='#fff3d5',blue='#62ecff',orange='#f9b338';
 for(let j=0;j<4;j++){
  c.save();c.translate(j%2*512,Math.floor(j/2)*512);c.beginPath();c.rect(0,0,512,512);c.clip();
  if(j<2){
    const food=j===1,deep=food?'#61351b':'#16132a',wood=food?'#8a512b':'#263367',frame=food?'#0e574c':'#a2264d';
    const beam=food?'#ffdb7e':'#6fdfff',wall=food?'#c39261':'#2c264b';
    f(0,0,512,512,wall);
    tri(food?'#e0b679':'#27234e',0,0,512,0,327,194,184,194);
    tri(food?'#e2c8a7':'#242845',0,512,512,512,330,323,182,323);
    for(let i=0;i<8;i++){
     const y=338+2.72*i*i;
     f(0,y,512,1.71,food?'#a7815e':'#554d89')
    }
    for(let i=-4;i<=4;i++)tri(food?'#876248':'#5d5585',256+i*113,512,259+i*113,512,258+i*20,331,256+i*20,331);
    for(let i=-3;i<=3;i++){
      tri(wood,254+i*101,0,262+i*101,0,260+i*24,191,257+i*24,191);
    }
    for(let k=0;k<5;k++){
     const t=1/(1+.568*k),y=202-179*t;
     for(let i=-1;i<=1;i++){
       const x=258+i*t*151;
       f(x-47*t,y,94*t,17*t,food?cream:beam)
     }
    }
    f(161,176,190,169,wood);f(167,183,177,42,frame);
    type(food?'潮汐烘焙':'沫浪电玩港',256,204,25,cream,151);
    for(let i=0;i<13;i++){
      f(172+i*13,232,11,72,deep);
      for(let n=0;n<5;n++)f(173+i*13,235+n*14,7,8,r.pick([beam,orange,'#f29342','#82d36c']))
    }
    f(144,303,225,39,frame);f(142,301,229,4,beam);
    for(const s of [-1,1])for(let i=4;i>=0;i--){
     const q=1/(1+i*.27),x=256+232*q*s,y=265+48*q,w=98*q,h=204*q;
     f(x-w*.5,y-h*.795,w,h,deep);
     f(x-w*.45,y-h*.746,w*.9,h*.14,frame);
     f(x-w*.41,y-h*.567,w*.82,h*.512,food?'#edc57a':'#2352a4');
     f(x-w*.5,y-h*.578,w,h*.028,beam);
     if(food){
       for(let row=0;row<3;row++)for(let a=0;a<3;a++){
        const u=x+(a-1)*w*.243,v=y-h*(.421-.15*row);
        dot(u,v,.113*w,'#b85519');dot(u-2,v-2,.085*w,'#f0a337');
        f(u-w*.123,v+.117*w,w*.246,.037*h,wood)
       }
       for(let u=-1;u<=1;u++)dot(x+u*w*.238,y-h*.671,w*.056,cream)
     }else{
       for(let n=0;n<5;n++)f(x+(n-2)*w*.147,y-.11*h,w*.084,-(.073+r()*.342)*h,n%2?blue:'#ff5c85');
       f(x-w*.513,y-h*.084,w*1.026,.052*h,beam);
       f(x-w*.388,y-h*.72,w*.771,.024*h,cream)
     }
     f(x-w*.473,y+.068*h,w*.947,h*.057,frame);
     if(i===0)for(let n=0;n<3;n++){
       const u=x+(n-1)*w*.247;
       f(u,y-212*q,3,42*q,deep);dot(u,y-173*q,7.9*q,beam)
     }
    }
    for(const s of [-1,1])f(251+s*146,142,7,186,beam)
  }else if(j===2){
    f(0,0,512,512,'#18365f');dot(241,143,121,'#fd8652');
    for(let i=0;i<27;i++){
     const h=35+r()*147,x=i*19.36;
     f(x,266-h,19,h,'#212447');
     for(let z=0;z<6;z++)f(x+5,268-h+z*15,6,5,blue)
    }
    tri('#201843',205,223,292,223,496,512,15,512);
    for(const s of [-1,1])tri(blue,250+s*52,225,250+s*62,225,256+s*242,512,256+s*210,512);
    for(let i=0;i<8;i++)f(249-i*1.3,246+4.83*i*i,9+i*1.88,5+3*i,cream);
    tri('#fb474a',161,422,196,356,305,356,351,429,346,464,155,464);
    tri('#203450',197,397,211,366,297,366,317,397);
    for(const s of [-1,1])f(228+s*62,424,47,9,orange);
    type('LAP   03',95,46,38,cream,164);
    type('219',428,45,43,blue,111)
  }else{
   f(0,0,512,512,'#171e42');
   for(let i=0;i<6;i++){
     const x=22+i*79,col=[blue,'#ef4f6a',orange][i%3];
     f(x-2,57,2,418,'#e977ff');
     for(let k=0;k<5;k++)f(x+5,66+Math.floor(r()*11)*32,61,16,col);
     dot(x+32,428,22,col)
   }
   type('HIT  ×  729',256,47,39,cream,394);
   f(7,467,498,9,orange)
  }
  c.restore()
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.name='沫浪与潮汐 / 入口透景';map.anisotropy=6;return map
}
let material;
export function shopDepth(b,key,x,y,z,w,h,rx=0){
 if(!material){
  material=new T.MeshBasicMaterial({map:paintRoom()});
  material.name='转角 / 入口和机台';
 }
 b.plane(x,y,z,w,h,new T.Color(key,1,1),material,0,rx)
}
