import * as T from 'three';
const tau=2*Math.PI;
export const screenSlots=Object.freeze({
 orca:[0,0,1024,1024],race:[1024,0,512,1024],drop:[1536,0,512,1024],
 bakery:[0,1024,1024,384],play:[1024,1024,1024,384],
 bread:[0,1408,384,448],cake:[384,1408,384,448],
 token:[768,1408,256,448],soda:[1024,1408,256,448],
 party:[1280,1408,256,448],beans:[1536,1408,256,448],fresh:[1792,1408,256,448],
 run:[0,1856,1024,192],oven:[1024,1856,1024,192]
});
const keys=Object.keys(screenSlots);
const red='#cf281e',hot='#fa4a22',sun='#ffb82e',aqua='#63e7e7',dark='#10273e',ivory='#fff1d5',green='#136b60',coral='#ec734c',cocoa='#623921';
let book;
function original(c,key,W,H){
 const box=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
 const dot=(x,y,r,k)=>{c.fillStyle=k;c.beginPath();c.arc(x,y,r,0,tau);c.fill()};
 const ring=(x,y,r,k,w=7)=>{c.strokeStyle=k;c.beginPath();c.arc(x,y,r,0,tau);c.lineWidth=w;c.stroke()};
 const form=(k,...pts)=>{c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath();c.fillStyle=k;c.fill()};
 function type(v,x,y,h,col,w,family='"Microsoft YaHei"',weight=900){
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;
  c.font=weight+' '+h+'px '+family+',"Noto Sans SC",Arial,sans-serif';c.fillText(v,x,y,w)
 }
 function star(x,y,s,k){
  form(k,x,y-s,x+s*.209,y-s*.203,x+s,y,x+s*.209,y+s*.207,x,y+s,x-s*.22,y+s*.21,x-s,y,x-s*.214,y-s*.239)
 }
 function tide(x,y,w,k,weight){
  c.beginPath();c.moveTo(x,y);
  for(let i=0;i<5;i++)c.bezierCurveTo(x+(i+.333)*w/5,y-weight*2.3,x+(i+.719)*w/5,y+weight*2.3,x+(i+1)*w/5,y);
  c.lineWidth=weight;c.strokeStyle=k;c.stroke()
 }
 function bun(x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  for(let j=-4;j<=4;j++){
   const p=Math.abs(j),q=1-p*.144,px=Math.sin(j*.383)*122,py=72-114*Math.cos(j*.354);
   c.save();c.translate(px,py);c.rotate(j*.344);
   for(const [v,w,h,k] of [[4,43,77,'#9e4823'],[-1,38,73,'#e99a3d'],[-16,29,51,'#ffbf60'],[-47,17,11,'#ffe6a0']]){
    c.beginPath();c.ellipse(0,v,Math.max(3,w*q),Math.max(5,h*q),0,0,tau);c.fillStyle=k;c.fill()
   }
   c.restore()
  }
  c.restore()
 }
 function pad(x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  for(const t of [-1,1]){
   dot(t*77,0,67,ivory);dot(t*97,43,42,ivory)
  }
  box(-79,-61,158,114,ivory);
  box(-103,-8,62,17,dark);box(-81,-31,18,63,dark);
  dot(73,10,14,red);dot(101,-12,14,dark);dot(4,-14,8,red);c.restore()
 }
 function orca(x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  form(dark,-63,-37,-24,-111,9,-32);
  form(dark,-73,27,-143,-14,-113,41,-156,87,-53,55);
  c.fillStyle=dark;c.beginPath();c.ellipse(13,4,124,86,-.181,0,tau);c.fill();
  c.fillStyle=ivory;c.beginPath();c.ellipse(31,43,96,35,-.161,0,tau);c.fill();
  c.fillStyle=aqua;c.beginPath();c.ellipse(-27,-32,30,12,-.48,0,tau);c.fill();
  dot(51,-12,12,ivory);dot(54,-11,7,dark);dot(56,-14,3,ivory);dot(36,8,7,coral);
  c.restore()
 }
 if(key==='orca'){
   box(0,0,W,H,red);
   c.save();c.translate(520,508);
   for(let i=0;i<37;i++){
    c.rotate(tau/37);
    form(i%3?hot:sun,-18,-91,13,-102,99,-753,5,-811)
   }
   c.restore();
   for(let i=0;i<9;i++)ring(512,509,120+i*49,i%2?dark:ivory,i%2?6:10);
   dot(512,514,378,dark);
   for(let i=0;i<36;i++){
     const a=i*tau/36;
     dot(512+351*Math.cos(a),512+351*Math.sin(a),9,i%4?sun:aqua)
   }
   for(const s of [-1,1]){
    star(512+s*399,254,57,ivory);star(512+s*396,759,46,aqua);
    for(let i=0;i<5;i++)box(512+433*s,337+i*72,21,39,ivory)
   }
   box(124,37,777,146,dark);box(131,44,763,132,ivory);
   type('沫 浪 电 玩 港',516,117,103,red,701);
   box(107,845,803,142,dark);type('ORCA   ARCADE',510,916,82,sun,738,'Arial');
   star(73,88,42,aqua);star(950,926,42,ivory);
 }else if(key==='race'){
   box(0,0,W,H,dark);
   for(let i=-1;i<17;i++)form(i%2?'#16435d':'#114c6a',0,89*i,512,89*i-201,512,89*i-169,0,89*i+28);
   dot(257,392,231,sun);dot(257,392,179,hot);
   for(let i=0;i<11;i++){
    const h=41+i*9;box(0,356+i*22,512,4+i*1.4,dark)
   }
   for(let i=0;i<18;i++){
    const x=i*29,h=38+(i*17)%153;
    box(x,603-h,27,h,dark);
    for(let j=0;j<5;j++)box(x+6,593-h+j*17,14,5,aqua)
   }
   form('#111931',194,546,309,546,495,1009,2,1009);
   for(const s of [-1,1])form(aqua,254+s*61,555,254+s*68,555,254+s*253,984,254+s*213,984);
   for(let i=0;i<8;i++)box(252-i*1.6,573+i*i*8,7+i*2,5+3*i,ivory);
   pad(253,676,1.064);type('街机风暴',254,109,96,ivory,456);
   type('NEON   DRIVE',256,199,48,aqua,448,'Arial');
   box(49,832,415,107,hot);type('极速挑战',256,887,69,ivory,378);
   type('P L A Y   /   0 1',256,976,22,ivory,404,'Arial')
 }else if(key==='drop'){
   box(0,0,W,H,ivory);
   for(let i=0;i<8;i++)for(let j=0;j<16;j++)box(64*i,64*j,61,61,(i+j)%4===0?'#ffe396':'#fff1c7');
   dot(252,508,236,red);dot(252,508,205,sun);
   orca(252,526,1.283);
   star(443,264,41,red);star(76,764,32,red);
   type('沫浪杯',256,121,112,dark,456);type('OMEGA   LEAGUE',256,219,41,red,429,'Arial');
   box(47,789,414,133,dark);type('双人对决',255,855,76,ivory,366);
   type('2 P   /   V E R S U S',256,966,38,red,443,'Arial')
 }else if(key==='bakery'||key==='play'){
   const bakery=key==='bakery',t=bakery?green:red;
   box(0,0,W,H,t);box(15,16,W-30,H-32,bakery?'#e6ab65':ivory);box(24,24,W-48,H-48,t);
   if(bakery)bun(204,193,.936);else orca(199,196,.873);
   type(bakery?'潮汐烘焙':'沫浪电玩港',665,151,bakery?148:109,ivory,606);
   type(bakery?'TIDE   BAKERY':'ORCA   ARCADE',664,268,53,bakery?'#ffde94':sun,563,'Arial');
   star(347,86,22,ivory);star(955,284,24,ivory)
 }else if(key==='bread'||key==='cake'){
   const cake=key==='cake';box(0,0,W,H,cake?green:ivory);
   dot(192,186,153,cake?'#f6d9b7':coral);ring(192,186,137,ivory,4);
   if(cake){
    for(let j=0;j<5;j++)box(104,141+j*24,176,26,j%2?'#d5944c':ivory);
    for(let j=0;j<5;j++)dot(122+j*35,136,21,ivory);
    for(let j=0;j<3;j++)dot(155+j*38,108,21,red);
    star(273,78,29,whiteColor)
   }else bun(196,204,.953);
   type(cake?'莓果奶油':'海盐可颂',192,359,62,cake?ivory:cocoa,323);
   type(cake?'BERRY   CREAM':'SALT   CROISSANT',191,414,29,cake?ivory:green,328,'Arial')
 }else if(key==='run'||key==='oven'){
   const food=key==='oven';box(0,0,W,H,food?coral:red);
   for(const s of [-1,1]){
    for(let i=0;i<3;i++){
     const x=512+s*(292+62*i);
     form(ivory,x-42,36,x,36,x+43,96,x,156,x-42,156,x+1,96)
    }
   }
   type(food?'现烤出炉':'投入硬币',512,91,107,ivory,475)
 }else{
   const i=['token','soda','party','beans','fresh'].indexOf(key),bg=[red,dark,'#ec6c21',green,coral][i];
   box(0,0,W,H,bg);box(14,12,228,424,i<3?sun:ivory);box(21,19,214,410,bg);
   const word=['街机游戏','音乐派对','奖品兑换','现磨咖啡','手作面包'][i];
   [...word].forEach((v,j)=>type(v,126,78+j*96,77,ivory,189));
   for(let j=0;j<5;j++)for(const s of [-1,1])dot(127+s*92,52+j*84,6,sun)
 }
}
const whiteColor='#fff';
function paint(canvas,key,fn){
 const rect=screenSlots[key];if(!rect)throw Error('Unknown screen '+key);
 const [x,y,w,h]=rect,g=canvas.getContext('2d');
 g.save();
 try{
  g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();g.clearRect(0,0,w,h);
  if(fn)fn(g,w,h);else original(g,key,w,h)
 }finally{g.restore()}
}
export function screenMaterial(){
 if(book)return book.material;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=2048;
 for(const key of keys)paint(canvas,key);
 const map=new T.CanvasTexture(canvas);map.name='转角商业 / 可替换画面';map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 const material=new T.MeshBasicMaterial({map});material.name='转角立屏与环屏';
 book={canvas,map,material};return material
}
export function replaceScreen(key,paintContents=null){
 screenMaterial();paint(book.canvas,key,paintContents);book.map.needsUpdate=true
}
export function screenInk(key,gain=.634,motion=false){
 const id=keys.indexOf(key);if(id<0)throw Error('Unknown panel '+key);
 return new T.Color(id,gain,motion?1:0)
}
export function board(b,key,x,y,z,w,h,gain=.637,motion=false,yaw=0,pitch=0){
 b.plane(x,y,z,w,h,screenInk(key,gain,motion),screenMaterial(),yaw,pitch)
}
