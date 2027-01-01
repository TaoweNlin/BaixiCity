import * as T from 'three';
import {PI,TAU,smoke,navy,ivory,gold,warm} from '../skyline/kit.js';
import {channelLetters,glowTube} from '../../../library/letters.js';

const ink='#172735',cream='#fff0d5',ice='#e7f7f1',sea='#155c6b',aqua='#39d4c1',deep='#14425c',blue='#4166a1',yellow='#ffca61';
const brown='#853c2b',tangerine='#e9562f',lilac='#b7a4df',plum='#3b2340';
const boxes=new Map(),plates=new Map();
let poster;
function paint(){
 if(poster)return poster;
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1024;
 const g=canvas.getContext('2d',{alpha:false});
 const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
 function card(key,x,y,w,h,draw){
   g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();
   draw();g.restore();boxes.set(key,[x+3,1024-y-h+3,w-6,h-6]);
 }
 function word(text,x,y,s,max,c,font='Microsoft YaHei',align='center',weight=800){
   g.font=weight+' '+s+'px "'+font+'","Microsoft YaHei",sans-serif';
   g.textAlign=align;g.textBaseline='middle';g.fillStyle=c;g.fillText(text,x,y,max);
 }
 function line(color,width,...v){
   g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(v[0],v[1]);
   for(let j=2;j<v.length;j+=2)g.lineTo(v[j],v[j+1]);g.stroke();
 }
 function disc(x,y,r,c){
   g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
 }
 function ring(x,y,r,width,c,a=0,z=TAU){
   g.strokeStyle=c;g.lineWidth=width;g.beginPath();g.arc(x,y,r,a,z);g.stroke();
 }
 function wave(x,y,s,c,w){
   g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);
   g.bezierCurveTo(x+s*.24,y-s*.44,x+s*.51,y+s*.363,x+s,y-s*.11);g.stroke();
 }
 function sail(x,y,r){
   g.save();g.translate(x,y);g.scale(r,r);
   disc(0,0,98,aqua);disc(0,0,89,sea);
   disc(29,-37,22,yellow);
   g.fillStyle=cream;g.beginPath();g.moveTo(-57,12);g.lineTo(-7,-67);g.lineTo(-11,9);g.closePath();g.fill();
   for(let j=0;j<2;j++)wave(-56,37+17*j,117,j?ice:aqua,9);
   g.restore();
 }
 card('name',0,0,1024,256,()=>{
    box(0,0,1024,256,sea);sail(143,127,.948);
    word('白浪客运站',604,98,118,659,ice);
    word('W H I T E W A K E   T E R M I N A L',608,199,38,739,aqua,'Arial');
 });
 card('gallery',1024,0,1024,256,()=>{
   box(0,0,1024,256,ink);box(18,21,203,213,tangerine);
   disc(118,124,12,ink);
   for(let k=0;k<7;k++){
     const a=TAU*k/7;
     line(cream,12,118+29*Math.sin(a),124+29*Math.cos(a),118+67*Math.sin(a+.327),124+67*Math.cos(a+.327));
   }
   ring(118,124,83,9,cream);
   word('炉光美术馆',608,94,119,691,cream);
   word('F O U N D R Y    A R T   M U S E U M',602,196,34,694,yellow,'Arial');
 });
 card('map',0,256,512,512,()=>{
   box(0,0,512,512,deep);box(14,12,484,489,ice);box(18,16,476,481,deep);
   word('客船航线',38,62,46,272,ice,'Microsoft YaHei','left');
   word('FERRY MAP',469,66,21,135,aqua,'Arial','right');
   box(39,107,435,2,aqua);
   for(let j=0;j<15;j++)for(let k=0;k<9;k++)disc(52+29*j,149+33*k,1.497,'#5a929c');
   const route=[[87,369],[184,276],[308,306],[414,171]];
   for(let j=0;j<3;j++)line(aqua,9,...route[j],...route[j+1]);
   route.forEach(([x,y],j)=>{
     disc(x,y,14,ice);disc(x,y,9,j?sea:yellow);
     word(['白浪站','镜湾中心','夜航埠','灯塔岬'][j],x,y+(j===2?39:-36),24,129,j?ice:yellow);
   });
   word('01   →   04    /    WHARF SERVICE',256,455,23,443,cream,'Arial');
 });
 card('departures',512,256,512,512,()=>{
   box(0,0,512,512,ink);
   word('出发信息',29,49,46,254,cream,'Microsoft YaHei','left');
   word('DEPARTURES',479,56,23,164,aqua,'Arial','right');
   box(31,88,447,2,ice);
   for(const [j,label] of ['镜湾中心','灯塔岬','夜航埠','风车岭','镜湾中心','铸潮船坞'].entries()){
     const y=126+54*j;
     box(22,y-21,468,46,j%2?'#1e3b4b':'#294452');
     word(['08:10','08:45','09:10','09:30','10:05','10:20'][j],78,y,28,87,yellow,'Consolas');
     word(label,151,y,25,161,ice,'Microsoft YaHei','left');
     word('0'+(j%3+1),349,y,27,62,cream,'Arial');
     word(j?'候船':'检票',435,y,23,83,j?ice:aqua);
   }
   box(0,435,512,77,sea);word('请提前 10 分钟至登船口',256,473,28,438,ice);
 });
 card('force',1024,256,512,512,()=>{
   box(0,0,512,512,tangerine);
   for(let k=0;k<11;k++)ring(286,232,26+24*k,8,ink,.473+k*.262,PI*1.42+k*.262);
   disc(286,232,19,cream);
   word('应 力',21,75,109,328,cream,'Microsoft YaHei','left',900);
   box(21,376,470,109,ink);
   word('STRESS LINE',45,420,58,423,cream,'Impact','left');
   word('机械与绘画   /   GALLERY   01',46,465,20,404,yellow,'Microsoft YaHei','left');
 });
 card('water',1536,256,512,512,()=>{
   box(0,0,512,512,plum);disc(367,154,131,lilac);
   for(let k=0;k<17;k++)wave(-45,198+15*k,684,k%2?blue:aqua,9);
   word('向水而生',32,64,57,352,cream,'Microsoft YaHei','left',900);
   word('TIDAL',35,131,57,244,cream,'Impact','left');
   box(19,411,473,87,ink);word('海岸新作    /    GALLERY   02',247,456,23,418,ice);
 });
 for(let k=0;k<2;k++){
   card('gate'+k,k*512,768,512,128,()=>{
     box(0,0,512,128,sea);box(13,14,102,101,ink);
     word(k?'02':'01',63,64,62,84,yellow,'Impact');word(k?'到达厅':'出发厅',212,48,47,181,ice);
     word(k?'ARRIVALS':'DEPARTURES',212,95,18,183,aqua,'Arial');
     word(k?'↗':'↖',421,56,89,98,ice);
   });
 }
 for(const [j,key] of ['deck','tickets','cafe','lift'].entries())card(key,256*j,896,256,128,()=>{
    box(0,0,256,128,j>1?ink:deep);box(7,9,241,9,j>1?tangerine:aqua);
    word(['观景平台','票务中心','艺术商店','展览入口'][j],127,55,39,224,cream);
    word(['VIEW DECK','TICKETS','ART SHOP','ENTRANCE'][j],126,101,19,221,j>1?yellow:aqua,'Arial');
 });
 for(const [k,label] of ['01','02','03','04'].entries())card('num'+k,1024+256*k,768,256,256,()=>{
   box(0,0,256,256,k<2?deep:ink);
   box(8,10,238,235,k<2?sea:tangerine);
   word(label,127,108,156,186,cream,'Impact');
   word(k<2?'P I E R':'H A L L',127,219,27,198,cream,'Arial');
 });
 boxes.set('nameStamp',[33,1024-234,220,220]);
 boxes.set('galleryStamp',[1044,1024-234,202,213]);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;map.name='水岸 / 航线与展览图集';
 const material=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.392,roughness:.471,metalness:.086});
 material.name='paint';poster=material;return material;
}
function board(key){
 if(!plates.has(key)){
   const rect=boxes.get(key);if(!rect)throw Error('Unknown waterfront sign '+key);
   const g=new T.PlaneGeometry(),uv=g.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setXY(i,(rect[0]+rect[2]*uv.getX(i))/2048,(rect[1]+rect[3]*uv.getY(i))/1024);
   g.name='水岸导视 / '+key;plates.set(key,g);
 }
 return plates.get(key);
}
export function print(b,key,x,y,z,w,h){
 const m=paint();b.put(board(key),x,y,z,w,h,1,0xffffff,m);
}
export function sign(b,l,key,x,y,z,w,h,border=smoke){
 const p=b.at(x,y,z);
 p.box(0,0,0,w+.161,h+.162,.189,border,'metal');
 print(p,key,0,0,.101,w,h);
 if(!l){
   for(const s of [-1,1]){
     p.box((w*.5+.056)*s,0,.118,.077,h+.221,.098,border,'metal');
     p.box(0,(h*.5+.058)*s,.106,w+.176,.078,.117,border,'metal');
   }
   p.box(0,h*.5+.141,.207,w+.264,.092,.421,smoke,'metal');
   p.box(0,h*.5+.073,.339,w-.143,.047,.062,warm,'lit');
 }
}
export function channel(b,l,key,x,y,z,w,h){
 const p=b.at(x,y,z),station=key==='name',body=station?0x135363:0x302e32;
 p.box(0,0,0,w,h,.417,body,'paint');
 if(l>0){print(p,key,0,0,.216,w*.951,h*.926);return;}
 const title=station?'白浪客运站':'炉光美术馆';
 const latin=station?'WHITEWAKE  TERMINAL':'FOUNDRY  ART  MUSEUM';
 channelLetters(p,title,.058*w,.123*h,.381,w*.674,h*.477,.222,ivory);
 channelLetters(p,latin,.064*w,-.279*h,.318,w*.624,h*.131,.127,station?0x8df9f8:0xffbd75,{font:'Arial',weight:800});
 for(const s of [-1,1]){
   p.box(s*w*.489,0,.251,.083,h-.017,.096,gold,'brass');
   p.box(0,s*h*.453,.223,w*.981,.067,.076,gold,'brass');
 }
 const X=-w*.388;
 p.box(X,0,.289,h*.761,h*.771,.14,station?0x177073:0xb84b32,'metal');
 print(p,key+'Stamp',X,0,.372,h*.741,h*.749);
 for(let k=0;k<2;k++)p.box(X+h*.437+k*.048,.011,.263,.026,h*.619,.107,station?0x83f9f3:0xff8546,glowTube());
}

