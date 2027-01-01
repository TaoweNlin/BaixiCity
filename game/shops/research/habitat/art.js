import {printedSheet} from '../../../library/printed-sheet.js'
import * as T from 'three';
import {TAU,seeded} from '../../../library/kit.js';
import {channelLetters,glowTube} from '../../../library/letters.js';

export {channelLetters,glowTube};
const frames=new Map();
let book=null;
const names=['cape','cloud','tide','store','bay05','bay06','safety','poster','notice','call','vending','dock','books','ice','archive','guide'];
function draw(g,slot){
 const r=seeded(451+slot*17),ink='#112f42',paper='#fff2d9',rust='#c7442a',salmon='#f7623a';
 const navy='#142332',jade='#157667',amber='#ffc75d',teal='#65e6cf',azure='#307eac';
 const box=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
 const disk=(x,y,a,col)=>{g.beginPath();g.fillStyle=col;g.arc(x,y,a,0,TAU);g.fill();};
 function word(v,x,y,h,w,c,f='Microsoft YaHei',weight=800){
   g.fillStyle=c;g.font=weight+' '+h+'px "'+f+'","Microsoft YaHei",sans-serif';
   g.textBaseline='middle';g.textAlign='center';g.fillText(v,x,y,w);
 }
 function polygon(c,...p){
   g.beginPath();g.moveTo(p[0],p[1]);for(let j=2;j<p.length;j+=2)g.lineTo(p[j],p[j+1]);g.closePath();
   g.fillStyle=c;g.fill();
 }
 function waves(x,y,width,tint){
   for(let j=0;j<3;j++){
     g.beginPath();g.lineWidth=13;g.strokeStyle=tint;
     g.moveTo(x,y+j*24);
     for(let k=0;k<3;k++){
       const X=x+width*k/3;
       g.bezierCurveTo(X+width*.122,y+j*24+31,X+width*.213,y+j*24-31,X+width/3,y+j*24);
     }
     g.stroke();
   }
 }
 if(slot<4){
   const base=[rust,ink,jade,navy][slot],foil=[amber,paper,amber,teal][slot];
   box(0,0,512,512,base);box(13,13,486,486,foil);box(20,20,472,472,base);
   if(slot===0){
     disk(256,174,103,amber);disk(256,174,78,rust);
     polygon(paper,147,213,259,44,366,218,284,186,256,142,218,215);
     waves(126,234,260,amber);
   }else if(slot===1){
     for(let j=0;j<3;j++)for(const side of [-1,1]){
       const x=256+side*j*54;
       box(x-13,69+36*j,26,226-48*j,paper);
     }
     polygon(amber,122,286,256,238,389,286,256,269);
   }else if(slot===2){
     disk(256,167,98,amber);
     polygon(jade,152,225,241,56,240,224);
     polygon(paper,262,222,259,48,359,223);
     box(158,231,209,38,jade);waves(127,229,258,paper);
   }else{
     for(let j=0;j<3;j++)polygon(amber,108+j*74,89,141+j*74,89,225+j*74,226,191+j*74,226);
     box(97,247,320,7,teal);word('05',256,166,162,136,paper,'Impact');
   }
   word(['海角百货','云庭公寓','白帆旅馆','旧港仓库'][slot],256,351,69,394,paper);
   word(['C A P E     M A R K E T','C L O U D     C O U R T','S A I L     H O T E L','O L D     P O R T'][slot],256,439,32,411,foil,'Arial');
   return;
 }
 if(slot===4||slot===5){
   box(0,0,512,512,navy);box(7,7,498,498,amber);box(16,16,480,480,ink);
   word('LOADING',256,80,69,399,paper,'Impact');
   word(slot===4?'05':'06',256,267,297,387,amber,'Impact');
   word('卸    货    区',256,443,45,346,paper);
 }else if(slot===6){
   box(0,0,512,512,amber);
   for(let i=-1;i<6;i++){
     const x=87*i;
     polygon(navy,x,0,x+41,0,x+119,93,x+77,93);
     polygon(navy,x,419,x+41,419,x+119,512,x+77,512);
   }
   polygon(navy,258,107,365,277,147,277);
   word('!',256,216,118,81,amber,'Impact');word('注意车辆',256,346,74,431,navy);
 }else if(slot===7){
   box(0,0,512,512,azure);
   disk(348,105,154,amber);
   for(let j=0;j<5;j++)polygon([teal,paper,jade,ink,salmon][j],0,180+j*61,199,100+j*58,512,211+j*42,512,512,0,512);
   box(11,211,438,106,ink);
   word('海风集市',227,261,94,418,paper);
   word('SUMMER  WEEKEND',246,343,46,397,teal,'Impact');
   word('6.15     —     8.31',253,452,51,341,paper,'Arial');
 }else if(slot===8){
   box(0,0,512,512,paper);box(14,14,484,484,'#c3b093');box(18,18,476,476,'#ece3cd');
   word('居民公告栏',256,57,47,389,ink);
   for(let j=0;j<3;j++)for(let k=0;k<2;k++){
     const x=32+k*228,y=104+j*127;
     box(x,y,214,119,['#fff9de','#d9ebd6','#f9d9cd','#bacdd1'][Math.floor(4*r())]);
     word(['楼道自治','新规通知','便民服务','物业公告','错峰出行','社区活动'][2*j+k],x+104,y+23,26,181,ink);
     for(let z=0;z<6;z++)box(x+19,y+48+z*10,91+84*r(),3,'#708191');
     disk(x+103,y+3,7,rust);
   }
 }else if(slot===9){
   box(0,0,512,512,navy);
   box(43,26,425,145,'#476975');
   disk(245,95,55,navy);disk(245,95,37,ink);disk(233,82,8,teal);
   word('门 禁',415,119,23,70,paper);
   for(let j=0;j<4;j++)for(let k=0;k<3;k++){
     const x=52+k*137,y=208+j*68;
     box(x,y,126,57,'#395466');
     word('123456789*0#'[3*j+k],x+63,y+32,36,99,paper,'Arial');
   }
 }else if(slot===10){
   box(0,0,512,512,azure);
   for(let i=0;i<3;i++)for(let j=0;j<6;j++){
     const x=17+j*80,y=9+i*164,c=[rust,jade,amber,paper,ink,salmon][(i+j)%6];
     box(x+4,y+19,58,106,c);box(x+13,y+1,39,19,ink);
     disk(x+34,y+63,17,paper);box(x+7,y+85,49,5,teal);
     box(x,y+126,74,26,paper);word((j%3+2)+'.00',x+34,y+139,17,54,ink,'Arial');
   }
 }else if(slot===11){
   box(0,0,512,512,'#faedc4');
   box(22,22,468,469,navy);box(37,37,438,441,paper);
   word('B X    2 4',256,104,61,386,navy,'Impact');
   for(let j=0;j<71;j++)if(r()>.33)box(61+5.38*j,176,2+4*r(),124,navy);
   word('S E A    F R E I G H T',256,356,37,349,navy,'Arial');
   word('白  汐  港  务',256,424,48,347,navy);
 }else if(slot===12){
   box(0,0,512,512,ink);
   for(let j=0;j<4;j++){
     for(let k=0;k<20;k++){
       const x=9+25*k,h=69+r()*39,y=118+j*128-h;
       box(x,y,21,h,[paper,rust,salmon,teal,amber,azure][Math.floor(r()*6)]);
       box(x+4,y+4,13,3,ink);box(x+5,y+13,11,2,ink);
     }
     box(0,j*128+117,512,9,'#cc975e');
   }
 }else if(slot===13){
   box(0,0,512,512,rust);disk(251,226,196,amber);
   polygon(azure,10,337,174,183,257,212,318,156,512,321,512,512,0,512);
   word('汽',181,188,179,157,ink);word('水',339,236,179,157,ink);
   word('汽',179,181,179,157,paper);word('水',336,229,179,157,paper);
   waves(31,339,447,teal);word('M E L O N   S O D A',265,458,34,414,paper,'Arial');
 }else if(slot===14){
   box(0,0,512,512,paper);
   word('旧物新生',256,69,79,439,navy);
   for(let j=0;j<5;j++)disk(256,287,176-j*32,[navy,azure,rust,amber,paper][j]);
   word('VINYL · FLOW',261,475,29,388,navy,'Arial');
 }else{
   box(0,0,512,512,navy);
   for(let k=0;k<5;k++){
     const y=54+99*k;
     word((5-k)+'F',76,y,51,99,amber,'Impact');
     word(['空中花园','影院·剧场','家居生活','运动户外','购物中心'][k],311,y,44,289,paper);
     box(27,y+46,456,3,'#7d919e');
   }
 }
}
function raster(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=2048;
 const g=canvas.getContext('2d');
 for(let i=0;i<16;i++){
   g.save();g.translate(i%4*512,(i>>2)*512);
   g.beginPath();g.rect(0,0,512,512);g.clip();
   draw(g,i);g.restore();
 }
 return canvas
}
function sheet(){
 if(book)return book;
 const map=printedSheet(raster);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 map.name='生活圈 / 标识与陈列图集';
 book=new T.MeshBasicMaterial({map});book.name='lit';return book;
}
function plate(slot,cut=false){
 const id=slot+(cut?16:0);
 if(frames.has(id))return frames.get(id);
 const g=new T.PlaneGeometry(),a=g.attributes.uv;
 for(let i=0;i<a.count;i++){
   const U=cut?.174+.652*a.getX(i):.005+.99*a.getX(i);
   const V=cut?.216+.203*a.getY(i):.005+.99*a.getY(i);
   a.setXY(i,(slot%4+U)*.25,(3-(slot>>2)+V)*.25);
 }
 g.name='生活圈图版 / '+names[slot];
 frames.set(id,g);return g;
}
export function stripTitle(b,key,x,y,z,w,h){
 const slot=names.indexOf(key);
 if(slot<0||slot>3)throw Error('No title on '+key);
 b.put(plate(slot,true),x,y,z,w,h,1,0xffffff,sheet());
}
export function print(b,key,x,y,z,w,h,tint=0xffffff,yaw=0,pitch=0){
 const slot=names.indexOf(key);if(slot<0)throw Error('Unknown habitat graphic '+key);
 b.put(plate(slot),x,y,z,w,h,1,tint,sheet(),pitch,yaw);
}
export function plaque(b,key,x,y,z,w,h,l,tint=0x1c3345){
 b.box(x,y,z,w+.13,h+.13,.174,tint,'metal');
 print(b,key,x,y,z+.095,w,h);
 if(!l)for(const sign of [-1,1]){
   b.box(x+sign*(w*.5+.041),y,z+.121,.054,h+.137,.104,0x9f9782,'brass');
   b.box(x,y+sign*(h*.5+.042),z+.121,w+.127,.046,.082,0x9f9782,'brass');
 }
}
