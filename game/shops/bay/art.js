import * as T from 'three';
export const PI=Math.PI,half=PI*.5;
export const metal=0x6b8793,steel=0xc7d8d4,dark=0x172d36,deep=0x103944,jade=0x0d6769,teal=0x118990,surf=0x3dcfc3;
export const cream=0xffefc6,sand=0xe6ba7e,amber=0xffb526,salmon=0xf65932,orange=0xf77726,wood=0x925934,gold=0xe5aa51,light=0xffcd76;
const ink='#0b3840',milk='#fff2d0',sea='#127473',lime='#1fb7a6',lemon='#ffbc27',peel='#ee512e';
const outline=()=>new T.Color(0xf9f1d2);
export function bayArt(){
 const c=document.createElement('canvas');c.width=1024;c.height=2048;
 const g=c.getContext('2d'),rects={};
 const f=(x,y,w,h,k)=>{g.fillStyle=k;g.fillRect(x,y,w,h)};
 const circle=(x,y,r,k)=>{g.beginPath();g.arc(x,y,r,0,PI*2);g.fillStyle=k;g.fill()};
 const line=(w,k,...pts)=>{g.beginPath();for(let j=0;j<pts.length;j+=2)g.lineTo(pts[j],pts[j+1]);g.strokeStyle=k;g.lineWidth=w;g.stroke()};
 const poly=(k,...pts)=>{g.beginPath();for(let j=0;j<pts.length;j+=2)g.lineTo(pts[j],pts[j+1]);g.closePath();g.fillStyle=k;g.fill()};
 function text(v,x,y,d,col,width,align='center',font='"Microsoft YaHei"'){
  g.font='900 '+d+'px '+font+',"Noto Sans SC",Arial,sans-serif';
  g.textAlign=align;g.textBaseline='middle';g.fillStyle=col;g.fillText(v,x,y,width)
 }
 function tile(key,x,y,w,h,bg,paint){
  g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();
  if(bg)f(0,0,w,h,bg);paint(w,h);g.restore();
  rects[key]=[(x+2)/1024,1-(y+h-2)/2048,(w-4)/1024,(h-4)/2048]
 }
 function wave(x,y,w,h,k,weight=6){
  g.beginPath();g.moveTo(x,y);
  for(let j=0;j<4;j++)g.bezierCurveTo(x+(j+.25)*w/4,y+h,x+(j+.75)*w/4,y-h,x+(j+1)*w/4,y);
  g.lineWidth=weight;g.strokeStyle=k;g.stroke()
 }
 function mark(x,y,s){
  g.save();g.translate(x,y);g.scale(s,s);
  circle(0,0,81,milk);circle(0,0,74,ink);circle(0,0,71,sea);
  circle(-12,-13,44,lemon);
  poly(milk,-37,15,9,-48,8,16);poly(milk,15,-28,46,10,15,10);
  poly(ink,-50,19,54,12,37,32,-34,33);
  wave(-59,38,119,13,milk);
  wave(-43,50,82,7,lime,4);
  line(5,milk,-43,-45,-33,-39,-24,-47);g.restore()
 }
 tile('pier',0,0,1024,196,ink,()=>{
  mark(106,96,1.03);text('白汐湾栈道',223,85,94,milk,569,'left');
  text('B A I X I    •    B A Y',222,157,34,lemon,539,'left','Arial');
  f(759,31,4,137,lime);text('B3',894,81,92,lemon,173,'center','Arial');
  text('南岸观景区',892,157,28,milk,209)
 });
 tile('coffee',0,196,1024,170,sea,()=>{
  mark(95,84,.889);
  text('SALTWIND',522,73,101,milk,642,'center','Arial');
  text('C O F F E E   &   S A N D W I C H E S',528,139,22,lemon,617,'center','Arial');
  wave(855,66,137,36,milk,8);wave(855,86,137,36,lemon,8);wave(855,106,137,36,lime,8)
 });
 tile('dockLogo',0,366,256,256,null,()=>mark(128,128,1.463));
 tile('tag',256,366,504,128,milk,()=>{
   text('盐 风 小 站',251,49,54,ink,396);
   text('SALTWIND     COFFEE',251,98,23,sea,436,'center','Arial')
 });
 tile('open',256,494,504,128,peel,()=>{
   text('海盐柠檬   /   现磨咖啡',253,46,38,milk,449);
   text('OPEN   08 : 00   —   21 : 30',251,96,24,milk,429,'center','Arial')
 });
 tile('flag',760,366,264,256,sea,()=>{
   wave(0,21,264,39,lime,12);wave(0,235,264,39,lemon,11);
   mark(131,103,.953);text('BAIXI   BAY',132,199,32,milk,215,'center','Arial')
 });
 function juice(x,y,s,col){
   g.save();g.translate(x,y);g.scale(s,s);
   poly(milk,-29,-37,28,-37,24,32,-22,32);
   poly(col,-24,-25,24,-25,18,26,-18,26);
   line(5,milk,4,-31,13,-54,31,-54);circle(-22,-32,16,lemon);
   for(let j=0;j<7;j++)line(2,milk,-22,-32,-22+Math.cos(j*PI/3.5)*15,-32+Math.sin(j*PI/3.5)*15);
   g.restore()
 }
 tile('menu',0,622,512,576,ink,()=>{
   f(12,14,489,549,lemon);f(16,18,481,541,sea);f(23,26,466,528,ink);
   text('海风特饮',255,76,62,milk,426);text('SALTWIND   /   MENU',256,125,22,lemon,375,'center','Arial');
   wave(52,162,406,23,lime);
   juice(91,245,1.09,lemon);juice(244,245,1.09,peel);juice(391,245,1.09,sea);
   const drinks=['盐柠气泡水','蜜桃冰茶','鲜萃美式','炙烤三明治'];
   drinks.forEach((v,i)=>{
    const y=326+54*i;
    text(v,59,y,34,milk,264,'left');
    for(let j=0;j<7;j++)circle(276+j*11,y+4,2,lime);
    text('¥ '+[18,20,16,26][i],441,y,34,lemon,114,'right','Arial')
   });
   wave(63,528,389,14,milk,3)
 });
 tile('drink',512,622,288,342,lemon,()=>{
  circle(145,158,108,peel);circle(145,158,91,sea);
  g.save();g.translate(145,158);g.rotate(-.168);juice(0,16,1.903,lemon);g.restore();
  text('鲜榨柠檬',143,38,43,ink,239);
  text('LEMON   SODA',143,293,25,ink,248,'center','Arial')
 });
 tile('plate',800,622,224,93,'#254f66',()=>text('汐B·3072',114,48,39,milk,201));
 tile('sale',800,715,224,137,peel,()=>{
   text('取餐口',111,49,44,milk,196);text('PICK   UP',111,102,24,lemon,184,'center','Arial')
 });
 tile('price',800,852,224,112,milk,()=>{
   text('限时热卖',112,31,28,ink,192);text('¥ 26.00',114,78,39,peel,194,'center','Arial')
 });
 tile('pointer',512,964,512,117,sea,()=>{
   text('防波堤',109,41,41,milk,179);text('BREAKWATER',109,85,18,milk,189,'center','Arial');
   text('120 m',291,61,43,lemon,151,'center','Arial');
   poly(milk,395,47,434,47,434,19,483,58,434,99,434,73,395,73)
 });
 tile('station',512,1081,512,117,'#244858',()=>{
   poly(milk,22,58,69,19,69,47,112,47,112,73,69,73,69,99);
   text('电车站',242,41,42,milk,189);text('TRAM  STOP',244,87,19,lime,178,'center','Arial');
   text('80 m',421,61,39,lemon,136,'center','Arial')
 });
 tile('map',0,1198,512,545,milk,()=>{
  f(0,0,512,98,ink);mark(49,50,.44);
  text('海滨步行导览',102,41,42,milk,381,'left');text('BAY  WALK   /   SOUTH   PIER',105,78,17,lemon,386,'left','Arial');
  f(22,118,468,288,'#e4cf98');
  for(let i=0;i<5;i++)for(let j=0;j<4;j++)f(33+i*91,127+j*60,78,44,i===1&&j===2?'#82ba7d':'#a8bcb9');
  poly(lime,22,347,166,328,279,354,379,310,490,342,490,406,22,406);
  wave(32,377,430,40,milk,4);
  line(12,milk,93,139,93,235,269,235,269,343,369,343);
  line(6,peel,93,139,93,235,269,235,269,343,369,343);
  for(const [x,y,name] of [[93,176,'电车站'],[269,250,'商店街'],[369,343,'栈道']]){
   circle(x,y,13,milk);circle(x,y,8,peel);text(name,x+17,y-7,21,ink,98,'left')
  }
  text('您在这里   •   南岸栈道',254,445,32,ink,414);
  text('请勿翻越护栏      当心落水',255,498,25,peel,389)
 });
 tile('warning',512,1198,512,129,lemon,()=>{
  poly(ink,21,105,71,15,126,105);text('!',73,75,47,milk,42);
  text('当心落水',318,47,47,ink,321);text('KEEP   BEHIND   THE   RAIL',312,94,22,ink,326,'center','Arial')
 });
 tile('scope',512,1327,512,119,ink,()=>{
   text('观 景 镜',133,61,47,milk,214);text('SEA   VIEW',372,61,35,lemon,209,'center','Arial')
 });
 tile('shore',512,1446,512,168,sea,()=>{
  for(let i=0;i<4;i++)wave(2,41+26*i,508,76,i%2?milk:lemon,11)
 });
 tile('work',512,1614,512,129,milk,()=>{
   text('请在此点单',143,61,43,ink,246);text('ORDER',373,64,44,peel,197,'center','Arial')
 });
 tile('stripe',0,1743,1024,94,null,()=>{
   for(let i=-1;i<14;i++)poly(i%2?milk:lemon,74*i,0,74*i+63,0,74*i+21,94,74*i-42,94);
 });
 tile('pennant',0,1837,250,211,peel,()=>{
   text('B3',125,81,92,milk,172,'center','Arial');wave(38,146,171,35,lemon,10)
 });
 tile('way',250,1837,774,211,null,()=>{
   poly(milk,23,114,92,35,167,114,124,114,124,177,69,177,69,114);
   text('看海去',394,99,104,milk,343);text('B3',680,91,88,lemon,116,'center','Arial');
   text('W A L K   •   T O   T H E   P I E R',452,179,27,milk,476,'center','Arial')
 });
 const texture=new T.CanvasTexture(c);texture.name='白汐湾 · 导视与餐牌';texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 return {texture,rects}
}
export function pigment(shared,art){
 const print=shared.mat.map.print.clone();print.map=art.texture;
 return {...shared.mat.map,print}
}
