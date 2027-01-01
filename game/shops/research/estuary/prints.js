import {printedSheet} from '../../../library/printed-sheet.js'
import * as T from 'three';
import {PI,TAU,seeded} from '../../../library/kit.js';
import {indigo,amber,fog,foam,ink,sand} from './forms.js';
const shell='#f8ead0',amberInk='#ffb339',coral='#f2412d',blue='#11465c',
 indigoInk='#15203d',sea='#28bea7',pale='#b1f5dd',gold='#e4b769',cream='#fffadf';
const atlas={
 tide:[0,0,704,1024],wave:[704,0,512,1024],kiln:[1216,0,416,1024],movie:[1632,0,416,1024],
 sign:[0,1024,1024,256],mat:[1024,1024,1024,256],
 floe:[0,1280,512,160],port:[512,1280,512,160],clay:[1024,1280,512,160],slow:[1536,1280,512,160],
 dive:[0,1440,512,160],leaf:[512,1440,512,160],vinyl:[1024,1440,512,160],books:[1536,1440,512,160],
 guide:[0,1600,448,448],dial:[448,1600,448,448],arrow:[896,1600,224,448],
 blade:[1120,1600,224,448],chart:[1344,1600,384,448],works:[1728,1600,320,448]
};
export const tenancy=Object.freeze({
 floe: ['浮径','FLOE   RUN CLUB',indigoInk,pale,amberInk,0x17223d],
 port: ['帆 箱','P O R T A G E',coral,cream,indigoInk,0xb04632],
 clay: ['窑 末','KILN   +   TABLE',shell,indigoInk,coral,0xe8d9ba],
 slow: ['午 后 半','S L O W   B R E W','#4b2d29',shell,amberInk,0x6b3b2a],
 dive: ['潜 线','THERMOCLINE',blue,pale,amberInk,0x174f6a],
 leaf: ['青屿花社','ISLET   FLOWERS','#164c3b',shell,'#f7918b',0x185445],
 vinyl:['卷浪唱片','R O L L    T I D E',amberInk,indigoInk,coral,0xeea642],
 books:['潮书局','READ   THE   BAY','#223a69',cream,sea,0x223a69]
});
function paint(g,key,w,h){
 const r=seeded(7301+w*3+h);
 const rect=(x,y,W,H,c)=>{g.fillStyle=c;g.fillRect(x,y,W,H);};
 const orb=(x,y,R,c,fill=true,line=2)=>{
   g.beginPath();g.arc(x,y,R,0,TAU);g.fillStyle=g.strokeStyle=c;
   if(fill)g.fill();else{g.lineWidth=line;g.stroke();}
 };
 const poly=(c,...xy)=>{
   g.fillStyle=c;g.beginPath();g.moveTo(xy[0],xy[1]);
   for(let j=2;j<xy.length;j+=2)g.lineTo(xy[j],xy[j+1]);g.closePath();g.fill();
 };
 const stroke=(c,weight,...xy)=>{
   g.strokeStyle=c;g.lineWidth=weight;g.beginPath();g.moveTo(xy[0],xy[1]);
   for(let j=2;j<xy.length;j+=2)g.lineTo(xy[j],xy[j+1]);g.stroke();
 };
 const word=(s,x,y,H,W,c,font='Microsoft YaHei',bold=900,align='center')=>{
   g.font=bold+' '+H+'px "'+font+'","Microsoft YaHei",sans-serif';g.fillStyle=c;
   g.textAlign=align;g.textBaseline='middle';g.fillText(s,x,y,W);
 };
 const star=(x,y,S,c)=>poly(c,x,y-S,x+.17*S,y-.18*S,x+S,y,x+.17*S,y+.18*S,x,y+S,x-.17*S,y+.18*S,x-S,y,x-.17*S,y-.18*S);
 const barcode=(x,y,W,H,c)=>{
   for(let k=0;k<58;k++)if(r()>.224)rect(x+W*k/58,y,W*(.25+.75*r())/58,H,c);
 };
 const ray=(x,y,scale,reverse=false)=>{
   g.save();g.translate(x,y);g.scale(scale,scale);g.rotate(-.184);
   const a=reverse?indigoInk:shell,b=reverse?gold:sea;
   poly(a,-24,-19,-99,-71,-61,0,-19,21,1,53,17,19,60,0,99,-71,24,-19,0,-30);
   poly(b,0,-30,-17,7,-99,-71,-61,0,-19,21,1,53);
   poly(reverse?shell:gold,4,-12,57,-21,99,-71,28,-17,0,-30);
   poly(reverse?coral:blue,3,-24,1,44,15,18,50,-13,6,2);
   poly(b,-3,20,3,43,-3,100,1,43);g.restore();
 };
 if(key==='tide'){
   const grad=g.createLinearGradient(0,0,0,h);
   grad.addColorStop(0,'#10264d');grad.addColorStop(.41,'#2c7990');grad.addColorStop(.605,'#ff9052');grad.addColorStop(1,'#c62c28');
   rect(0,0,w,h,grad);
   for(let i=0;i<131;i++){
     const x=r()*w,y=r()*574;
     if(i%13===0)star(x,y,5+r()*9,cream);else orb(x,y,1.1+r()*1.4,cream);
   }
   orb(339,540,286,'#ffbd53');orb(339,540,300,shell,false,2);orb(339,540,311,cream,false,1);
   for(let j=0;j<19;j++)rect(0,432+j*9,w,1+r()*6,'#ff9851');
   g.save();g.translate(348,383);g.rotate(-.168);
   for(let j=0;j<6;j++){
     g.beginPath();g.ellipse(0,0,443-11*j,106+j*5,-.117,0,TAU);
     g.strokeStyle=j?cream:indigoInk;g.lineWidth=j?1:8;g.stroke();
   }
   g.restore();
   ray(332,432,2.887,true);ray(112,632,.46,true);ray(549,218,.689);
   for(let j=0;j<3;j++){
     let pts=[];
     for(let k=0;k<22;k++)pts.push(k*36,604+j*66-47*Math.sin(.631*k+j)-46*r());
     poly([blue,indigoInk,'#223051'][j],0,953,...pts,w,953);
   }
   for(let i=0;i<59;i++)rect(w*r(),706+r()*207,12+r()*85,1.4+3*r(),r()>.67?gold:'#38618a');
   poly(indigoInk,0,820,374,786,704,901,704,h,0,h);
   for(let j=0;j<3;j++)stroke([coral,amberInk,shell][j],5,0,825+j*11,374,791+j*11,704,906+j*11);
   word('漂 浮 的 潮',348,107,103,632,cream);
   word('T I D A L    M I G R A T I O N',351,189,25,566,cream,'Arial');
   word('青  岸    夏  日    特  展',58,881,33,392,cream,'Microsoft YaHei',700,'left');
   word('06. 15    —    08. 27',52,948,62,477,amberInk,'Impact',900,'left');
   barcode(553,934,117,36,shell);word('B X   /   0 7',610,910,17,116,cream,'Arial');
 }else if(key==='wave'){
   rect(0,0,w,h,sea);orb(267,403,201,pale);
   for(let j=0;j<12;j++){
     const d=j*36;
     poly(j%2?blue:indigoInk,0,741+d,165,493+d,293,548+d,w,291+d,w,336+d,293,594+d,165,541+d,0,792+d);
   }
   word('FLOE',252,154,259,434,indigoInk,'Impact');word('R U N N I N G    L A B',257,325,28,421,indigoInk,'Arial');
   g.save();g.translate(274,540);g.rotate(-.53);
   poly(cream,-210,-49,-104,-52,-47,-101,51,-42,171,-3,212,29,212,65,59,83,-106,72,-211,44);
   poly(coral,-214,-46,-127,-23,-59,-96,-74,-35,42,-39,180,17,91,45,-211,27);
   poly(amberInk,-212,25,10,46,181,17,210,35,64,65,-206,44);
   for(let i=0;i<4;i++)stroke(indigoInk,11,-71+i*33,-32+i*5,-48+i*33,-57+i*6);
   for(let i=0;i<6;i++)rect(-175+i*58,66,32,12,shell);
   g.restore();
   word('伴 浪 而 行',256,875,73,441,cream);
   word('S E A S O N   /    0 4',256,955,29,442,amberInk,'Arial');
 }else if(key==='kiln'){
   rect(0,0,w,h,shell);orb(175,358,198,coral);
   word('窑',219,166,183,273,indigoInk);word('末',229,382,183,272,cream);
   for(let j=0;j<5;j++){
     const Y=566+j*59;
     orb(209,Y,148,j%2?blue:indigoInk);rect(0,Y-151,w,151,shell);rect(51,Y,316,12,gold);
   }
   // The bowl is banded with a brushed cobalt glaze.
   for(let j=0;j<13;j++)stroke(j%2?cream:sea,6,59+25*j,829,88+20*j,868);
   word('器 物 日 记',209,627,59,321,indigoInk);
   word('C L A Y   /   T A B L E',209,713,27,312,coral,'Arial');
   word('食  と  暮  ら  し',208,921,29,343,cream);
 }else if(key==='movie'){
   rect(0,0,w,h,indigoInk);
   for(let i=0;i<14;i++){
     const k=168-i*11.5;
     orb(174,586,k,[amberInk,coral,indigoInk,sea][i%4],false,10);
   }
   g.save();g.translate(239,554);g.rotate(.372);rect(-156,-65,314,165,coral);
   for(let i=0;i<5;i++){
     const x=i*63-149;
     rect(x,-57,54,18,cream);rect(x,65,54,18,cream);
     rect(x,-29,54,79,[indigoInk,blue,amberInk,shell,sea][i]);
   }g.restore();
   word('海 边',205,124,123,356,amberInk);word('放 映',205,266,122,351,shell);
   word('O U T D O O R    C I N E M A',208,384,25,339,pale,'Arial');
   word('19 : 30',209,837,112,357,shell,'Impact');
   word('每 周 六     ·     2F 花 园',208,940,38,357,amberInk);
 }else if(key==='mat'||key==='sign'){
   rect(0,0,w,h,indigoInk);ray(135,132,1);
   if(key==='sign'){
     word('洄 湾 里',594,104,143,725,cream);
     word('E S T U A R Y     G A L L E R I A',589,213,35,727,gold,'Arial');
   }else{
     word('ESTUARY',603,111,139,693,cream,'Arial');
     word('N O R T H     W H A R F     /     0 1',585,211,28,714,gold,'Arial');
   }
 }else if(tenancy[key]){
   const [cn,en,background,fg,accent]=tenancy[key];
   rect(0,0,w,h,background);
   if(key==='floe'){
     for(let j=0;j<3;j++)poly(j?fg:accent,20,76+j*24,77,18+j*24,135,35+j*24,72,42+j*24);
   }else if(key==='port'){
     rect(40,31,84,95,fg);rect(51,44,62,73,background);rect(61,19,42,19,fg);
     for(const x of [61,94])rect(x,45,8,71,accent);
   }else if(key==='clay'||key==='slow'){
     orb(82,76,53,accent);rect(24,18,116,57,background);rect(25,74,114,8,fg);
     if(key==='slow')for(let j=0;j<3;j++)stroke(fg,6,56+21*j,63,63+21*j,47,58+21*j,32);
     else orb(86,49,20,fg);
   }else if(key==='dive'){
     for(let j=0;j<3;j++)stroke(j===1?accent:fg,8,24,64+j*24,54,37+j*24,93,63+j*24,136,43+j*24);
   }else if(key==='leaf'){
     for(let j=0;j<5;j++)orb(81+36*Math.sin(j*TAU/5),77+36*Math.cos(j*TAU/5),22,accent);
     orb(81,77,17,fg);
   }else if(key==='vinyl'){
     orb(83,79,58,fg);orb(83,79,23,accent);orb(83,79,7,background);orb(83,79,43,background,false);
   }else{
     poly(fg,22,34,73,53,73,135,22,111);poly(accent,89,53,141,34,141,111,89,135);
   }
   word(cn,325,60,73,313,fg);word(en,324,126,24,314,fg,'Arial');
 }else if(key==='guide'){
   rect(0,0,w,h,indigoInk);
   word('楼 层 指 引',157,50,35,242,cream);word('GUIDE',359,52,29,121,sea,'Arial');
   for(let i=0;i<4;i++){
     const c=i===2?amberInk:cream,y=115+i*82;
     rect(24,y-35,404,2,'#486282');
     word(['RF','3F','2F','1F'][i],73,y+1,43,83,c,'Arial');
     word(['住宅花园','滨湾艺廊','开放露台','购物街区'][i],236,y,36,228,c);
     word(['●','↑','↗','↓'][i],378,y,37,59,c);
   }
 }else if(key==='dial'){
   rect(0,0,w,h,indigoInk);
   for(let j=0;j<5;j++)orb(224,224,198-j*19,j%2?blue:shell,false,j===0?9:2);
   for(let n=0;n<60;n++){
     const x=Math.sin(n*TAU/60),y=-Math.cos(n*TAU/60),t=n%5===0?148:167;
     stroke(n%5===0?amberInk:shell,n%5===0?7:2,224+184*x,224+184*y,224+t*x,224+t*y);
   }
   for(const [n,label] of [[0,'12'],[1,'3'],[2,'6'],[3,'9']]){
     word(label,224+101*Math.sin(n*PI/2),224-101*Math.cos(n*PI/2),35,55,shell,'Arial');
   }
   ray(223,221,.671);word('H W L',222,270,18,81,gold,'Arial');
 }else if(key==='arrow'||key==='blade'){
   rect(0,0,w,h,key==='arrow'?indigoInk:coral);
   if(key==='arrow'){
     stroke(amberInk,21,43,147,112,77,181,147);rect(101,79,22,149,amberInk);
     word('2F',112,327,97,152,cream,'Arial');word('GARDEN',112,402,29,159,pale,'Arial');
   }else{
     for(const [n,t] of [...'洄湾里'].entries())word(t,112,85+n*129,113,159,cream);
     word('E S T U A R Y',112,419,21,172,cream,'Arial');
   }
 }else if(key==='chart'){
   rect(0,0,w,h,cream);word('北 岸 漫 步',192,52,43,315,indigoInk);
   rect(19,95,346,270,pale);
   for(let j=0;j<6;j++)for(let i=0;i<6;i++)if(r()>.196)
     rect(30+54*i,109+40*j,47,33,[blue,sea,'#27577c'][j%3]);
   poly('#d1e5d5',21,252,244,270,327,128,364,105,364,365,19,365);
   stroke(coral,9,40,223,138,223,149,244,207,244,319,112,342,112);
   for(const [x,y] of [[41,223],[207,243],[339,112]]){orb(x,y,12,coral);orb(x,y,7,cream);}
   word('M A P  /  0 4   N O R T H',192,409,24,337,indigoInk,'Arial');
 }else if(key==='works'){
   rect(0,0,w,h,indigoInk);rect(17,17,286,414,cream);rect(26,26,268,396,indigoInk);
   word('B  /  02',160,101,59,241,cream,'Arial');word('后 勤 通 道',160,213,49,244,amberInk);
   barcode(61,263,192,64,cream);word('S E R V I C E',160,374,27,226,cream,'Arial');
 }
 // Minute offset ink grain gives the large festival panels some paper tooth.
 if(h>600)for(let n=0;n<23047;n++){
   g.globalAlpha=.053+r()*.091;
   rect(w*r(),h*r(),r()*1.682+.3,.89+r(),r()>.5?cream:indigoInk);
 }
}
let material=null;
const tiles=new Map();
function raster(){
 const c=document.createElement('canvas');c.width=c.height=2048;
 const g=c.getContext('2d',{alpha:false});
 for(const [key,[x,y,w,h]] of Object.entries(atlas)){
   g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();paint(g,key,w,h);g.restore();
 }
 return c
}
function canvas(){
 if(material)return material;
 const map=printedSheet(raster);map.name='洄湾里 / 导视与商业海报';map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 material=new T.MeshBasicMaterial({map});material.name='lit';return material;
}
export function mark(b,name,x,y,z,w,h,yaw=0,rx=0,tint=0xffffff){
 let g=tiles.get(name);
 if(!g){
   if(!Object.hasOwn(atlas,name)&&name!=='nameplate')throw Error('Unknown Estuary art '+name);
   const [u,v,W,H]=name==='nameplate'?[318,1040,552,170]:atlas[name];
   g=new T.PlaneGeometry(1,1);
   const a=g.attributes.uv;
   for(let i=0;i<a.count;i++)
     a.setXY(i,(u+3+(W-6)*a.getX(i))/2048,1-(v+3+(H-6)*(1-a.getY(i)))/2048);
   g.name='洄湾里 / '+name;tiles.set(name,g);
 }
 b.put(g,x,y,z,w,h,1,tint,canvas(),rx,yaw);
}
export function poster(b,l,key,x,y,z,w,h,tint=ink,edge=sand){
 b.box(x,y,z,w+.127,h+.127,.202,tint,'metal');
 mark(b,key,x,y,z+.111,w,h);
 if(l===2)return;
 for(const s of [-1,1]){
   b.box(x+s*(w*.5+.043),y,z+.113,.084,h+.129,.103,edge,'brass');
   b.box(x,y+s*(h*.5+.052),z+.11,w+.141,.085,.102,edge,'brass');
 }
 if(l===0&&w>2.5){
   b.box(x,y+h*.5+.211,z+.347,w+.217,.119,.718,indigo,'metal');
   b.box(x,y+h*.5+.138,z+.623,w-.112,.044,.09,amber,'lit');
   for(const k of [-1,1]){
     b.box(x+k*w*.388,y,z-.176,.139,h+.471,.164,fog,'metal');
     for(const j of [-1,1])b.rod(x+k*(w*.5+.039),y+j*h*.453,z+.169,.028,.045,foam,'metal',PI/2);
   }
 }
}
