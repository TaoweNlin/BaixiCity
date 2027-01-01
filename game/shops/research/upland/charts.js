import * as T from 'three';
import {scopes} from './site.js';
import {PI,TAU,seeded} from '../../../library/kit.js';
const slots={
 saturn:[0,0,512,832],moon:[512,0,512,832],stars:[1024,0,512,512],dial:[1536,0,512,512],
 visit:[1024,512,512,320],optics:[1536,512,512,320],title:[0,832,1024,192],wing:[1024,832,1024,192]
};
const sky='#101f38',dusk='#263353',aqua='#67d9d2',amber='#ffc060',shell='#ffeacf',coral='#fa7559';
function draw(g,key,w,h){
 const random=seeded(h*63+w+key.length*91);
 const rect=(x,y,W,H,c)=>{g.fillStyle=c;g.fillRect(x,y,W,H);};
 const circle=(x,y,r,c,edge=0)=>{
   g.strokeStyle=g.fillStyle=c;g.lineWidth=edge||1;
   g.beginPath();g.arc(x,y,r,0,TAU);if(edge)g.stroke();else g.fill();
 };
 const line=(x,y,u,v,c,size=2)=>{
   g.strokeStyle=c;g.lineWidth=size;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
 };
 const text=(t,x,y,H,W,c,font='Microsoft YaHei',weight=900)=>{
   g.fillStyle=c;g.font=weight+' '+H+'px "'+font+'","Microsoft YaHei",sans-serif';
   g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y,W);
 };
 const star=(x,y,r,c)=>{
   g.beginPath();g.fillStyle=c;
   for(let j=0;j<8;j++){
     const R=j%2===0?r:.241*r,a=j*PI/4;
     g.lineTo(x+R*Math.cos(a),y+R*Math.sin(a));
   }
   g.closePath();g.fill();
 };
 const stars=(n=476)=>{
   for(let i=0;i<n;i++){
     const x=random()*w,y=random()*h,r=.48+random()*1.17;
     if(i%51===0)star(x,y,r*5.631,shell);
     else circle(x,y,r,i%3===0?aqua:shell);
   }
 };
 const orbit=(x,y,a,b,tilt,c,thickness=4,partial=false)=>{
   g.strokeStyle=c;g.lineWidth=thickness;
   g.beginPath();g.ellipse(x,y,a,b,tilt,0,partial?PI:TAU);g.stroke();
 };
 const gradient=g.createLinearGradient(0,0,0,h);
 gradient.addColorStop(0,sky);gradient.addColorStop(.59,'#164466');gradient.addColorStop(1,dusk);
 rect(0,0,w,h,gradient);
 if(key==='saturn'||key==='moon'){
   stars();
   const isRing=key==='saturn',X=isRing?268:223,Y=isRing?412:427;
   if(isRing)for(const [d,c,weight] of [[291,amber,16],[313,shell,8],[334,aqua,5]])orbit(X,Y,d,d*.247,-.547,c,weight);
   g.save();circle(X,Y,isRing?144:172,shell);g.clip();
   if(isRing){
     const fade=g.createLinearGradient(X-112,Y-117,X+113,Y+126);
     fade.addColorStop(0,'#fffac6');fade.addColorStop(.4,amber);fade.addColorStop(.72,coral);fade.addColorStop(1,'#5f3366');
     rect(0,0,w,h,fade);
     for(let j=0;j<67;j++){
       g.globalAlpha=.17+random()*.28;
       line(56,321+j*5,480,132+j*5,j%2?'#ffaf8f':'#ffd18a',.51+random()*5);
     }
   }else{
     const light=g.createRadialGradient(X+52,Y-91,38,X+51,Y-73,266);
     light.addColorStop(0,'#fff2c9');light.addColorStop(.55,'#e0caa0');light.addColorStop(1,'#7b859b');rect(0,0,w,h,light);
     for(let j=0;j<153;j++){
       const x=X-170+random()*340,y=Y-170+random()*340,r=1+Math.pow(random(),4)*32;
       g.globalAlpha=.217+random()*.229;
       circle(x,y,r,'#e9d3af');circle(x+1,y-2,r*.862,'#697c93');circle(x+3,y-4,r*.779,'#b2aca0');
     }
     g.globalAlpha=.743;circle(X-116,Y+38,171,'#1f3d5b');
   }
   g.restore();
   if(isRing){
     for(const [d,c,weight] of [[291,amber,16],[313,shell,8],[334,aqua,5]])orbit(X,Y,d,d*.247,-.547,c,weight,true);
     circle(100,314,26,coral);star(386,537,31,shell);
   }else{
     for(let j=0;j<3;j++){
       g.fillStyle=['#307890','#214769',sky][j];g.beginPath();g.moveTo(0,h);
       for(let i=0;i<27;i++)g.lineTo(i*20,544+j*41+76*random()+34*Math.sin(i*.37));
       g.lineTo(w,h);g.closePath();g.fill();
     }
   }
   rect(0,702,w,143,sky);rect(0,699,w,4,amber);
   text(isRing?'看 见 星 环':'月 面 漫 游',256,108,78,424,shell);
   text(isRing?'R I N G   S Y S T E M S':'L U N A R    A T L A S',256,183,29,417,aqua,'Arial');
   text(isRing?'星空放映厅   /   A':'天文观测室   /   B',256,751,36,411,shell);
   text('Q I A N B A N    O B S E R V A T O R Y',256,795,17,435,amber,'Arial');
 }else if(key==='stars'||key==='dial'){
   const dial=key==='dial';
   rect(0,0,w,h,sky);circle(256,256,231,dial?'#19304b':'#223960');
   for(let j=1;j<7;j++)circle(256,256,38*j,dial?amber:'#4a808d',j===6?4:1.3);
   if(!dial)stars(563);
   for(let i=0;i<96;i++){
     const a=i*TAU/96,s=Math.sin(a),c=Math.cos(a),distance=i%8===0?193:214;
     line(256+s*distance,256-c*distance,256+s*225,256-c*225,i%8===0?shell:aqua,i%8===0?5:2);
     if(i%8===0&&dial)line(256+s*178,256-c*178,256+s*18,256-c*18,'#ba946f',1.4);
   }
   if(dial){
     for(let j=0;j<4;j++)text(['北','东','南','西'][j],256+163*Math.sin(j*PI/2),256-163*Math.cos(j*PI/2),44,59,shell);
     circle(256,256,79,sky);star(256,256,69,amber);circle(256,256,17,shell);
   }else{
     for(let i=0;i<9;i++){
       let x=84+random()*286,y=123+random()*242;
       for(let j=0;j<5;j++){
         const u=x+61*random()-26,v=y+56*random()-25;
         line(x,y,u,v,'#78abc8',1.6);circle(u,v,2.3+random()*2.42,shell);x=u;y=v;
       }
     }
     text('星 图',256,84,27,106,shell);
     text('N O R T H',256,423,17,113,amber,'Arial');
   }
 }else if(key==='visit'||key==='optics'){
   const visit=key==='visit';
   rect(0,0,512,10,amber);text(visit?'参 观 导 览':'D   /   01',258,57,47,439,shell);
   const rows=visit?['↑     观测室   ·   A','→     球幕厅   ·   B','↓     海湾观景台']:['赤 道 仪  ·  A X I S','光 学 镜  ·  O P T I C S','穹 顶  ·  D O M E'];
   rows.forEach((s,i)=>{rect(33,96+i*65,447,2,'#7c9cad');text(s,256,129+i*65,34,413,i===0?amber:shell);});
 }else{
   const name=key==='title';
   rect(0,0,w,h,sky);circle(104,98,49,name?aqua:amber);orbit(104,93,82,22,-.569,shell,6);star(68,45,15,shell);
   text(name?'浅 坂 天 文 台':'仰 星 展 厅',596,74,83,781,shell);
   text(name?'Q I A N B A N    O B S E R V A T O R Y':'S K Y W A R D    T H E A T R E',599,151,24,764,name?aqua:amber,'Arial');
 }
}
let book;
const panels=new Map();
function material(){
 if(book)return book;
 const c=document.createElement('canvas');c.width=2048;c.height=1024;
 const g=c.getContext('2d',{alpha:false});
 for(const [key,[x,y,w,h]] of Object.entries(slots)){
   g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();draw(g,key,w,h);g.restore();
 }
 const map=new T.CanvasTexture(c);map.name='浅坂 / 星图与观测导览';map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 book=new T.MeshBasicMaterial({map});book.name='lit';return book;
}
export function chart(b,key,x,y,z,w,h,yaw=0,rx=0,tint=0xffffff){
 if(!panels.has(key)){
   if(!Object.hasOwn(slots,key))throw Error('Unknown observatory panel '+key);
   const [X,Y,W,H]=slots[key],g=new T.PlaneGeometry(),a=g.attributes.uv;
   for(let k=0;k<a.count;k++)a.setXY(k,(X+3+(W-6)*a.getX(k))/2048,1-(Y+3+(H-6)*(1-a.getY(k)))/1024);
   g.name='浅坂 / '+key;panels.set(key,g);
 }
 b.put(panels.get(key),x,y,z,w,h,1,tint,material(),rx,yaw);
}
export function display(b,l,key,x,y,z,w,h){
 b.box(x,y,z,w+.157,h+.157,.193,0x223757,'metal');
 chart(b,key,x,y,z+.108,w,h);
 if(l>0)return;
 for(const k of [-1,1]){
   b.box(x,y+k*(h*.5+.042),z+.086,w+.133,.075,.116,0xe2ae64,'brass');
   b.box(x+k*(w*.5+.046),y,z+.091,.079,h+.132,.113,0xd8dede,'metal');
 }
 b.box(x,y+h*.5+.136,z+.194,w+.256,.127,.479,0x2c405d,'metal');
 b.box(x,y+h*.5+.069,z+.386,w-.031,.048,.076,0xffcb82,'lit');
}

const nameplates=new Map();
let plates;
export function scopeTitle(p,title){
 if(!plates){
   const c=document.createElement('canvas');c.width=512;c.height=512;
   const g=c.getContext('2d');g.fillStyle=sky;g.fillRect(0,0,512,512);
   for(const [j,pose] of scopes.entries()){
     g.save();g.translate(0,j*128);
     g.fillStyle=amber;g.fillRect(4,4,504,120);g.fillStyle=sky;g.fillRect(11,11,490,106);
     g.textAlign='center';g.textBaseline='middle';g.font='bold 66px "Microsoft YaHei",sans-serif';
     g.fillStyle=shell;g.fillText(pose[3],297,66,374);g.fillStyle=aqua;
     g.font='bold 53px Arial';g.fillText('0'+(j+1),61,68,68);g.restore();
     const panel=new T.PlaneGeometry(),uv=panel.attributes.uv;
     for(let k=0;k<uv.count;k++)uv.setY(k,(3-j+uv.getY(k))*.25);
     nameplates.set(pose[3],panel);
   }
   g.save();g.translate(0,384);
   g.fillStyle=sky;g.fillRect(0,0,512,128);
   g.textAlign='center';g.textBaseline='middle';g.fillStyle=shell;
   g.font='bold 54px "Microsoft YaHei",sans-serif';g.fillText('双 筒 观 景 镜',256,38,467);
   g.fillStyle=aqua;g.font='bold 35px Arial';g.fillText('−     F O C U S     +',256,98,423);
   g.restore();
   const label=new T.PlaneGeometry(),uv=label.attributes.uv;
   for(let k=0;k<uv.count;k++)uv.setY(k,uv.getY(k)*.25);
   nameplates.set('focus',label);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
   plates=new T.MeshBasicMaterial({map});plates.name='lit';
 }
 p.box(0,.588,-.167,.498,.136,.237,0x253b5b,'metal');
 p.put(nameplates.get(title),0,.588,-.292,.492,.124,1,0xffffff,plates,0,PI);
 p.put(nameplates.get('focus'),0,.838,-.266,.233,.125,1,0xffffff,plates,0,PI);
}
