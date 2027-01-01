import {printedSheet} from '../../../library/printed-sheet.js'
import * as T from 'three';
import {seeded} from '../../../library/kit.js';

// One locally drawn sheet covers all three businesses, including the rear
// of each display bay. Only the farthest plane uses the room drawing.
export const slots=Object.freeze({
 wash:[0,0,680,150],flora:[680,0,680,150],photo:[1360,0,688,150],
 washtag:[0,150,680,88],floratag:[680,150,680,88],phototag:[1360,150,688,88],
 roomWash:[0,238,2048,352],roomFlora:[0,590,2048,352],roomPhoto:[0,942,2048,352],
 price:[0,1294,258,398],bubble:[258,1294,258,398],bloom:[516,1294,258,398],seeds:[774,1294,258,398],
 portrait:[1032,1294,258,398],studio:[1290,1294,258,398],
 soap:[1548,1294,250,250],rose:[1798,1294,250,250],vendor:[1548,1544,250,148],hours:[1798,1544,250,148],
 film:[0,1692,136,356],neon:[136,1692,136,356],portraitTag:[272,1692,136,356],
 dawn:[408,1692,288,198],coast:[696,1692,288,198],castle:[984,1692,288,198],sun:[1272,1692,288,198],
 negative:[1560,1692,488,198],
 washout:[408,1890,376,158],pot:[784,1890,376,158],shoot:[1160,1890,376,158],
 box:[1536,1890,160,158],lamp:[1696,1890,160,158],site:[1856,1890,192,158]
});
export const chart=Object.freeze({...slots,
 washBay:[261,238,492,352],washRight:[773,238,622,352],
 flowerBay:[518,590,449,352],winterBay:[768,590,662,352],
 filmBay:[1035,942,493,352]
});
const tau=2*Math.PI;
const c={teal:'#15778b',aqua:'#62d9ca',foam:'#e4f5e5',cream:'#fff0c8',yellow:'#f8c559',pink:'#f2898e',
  coral:'#e65440',red:'#b93d31',wine:'#762b45',ink:'#142b43',indigo:'#2a3153',dark:'#312e39',brown:'#7b5341',
  lime:'#b4d68b',pine:'#164c40',sage:'#59816a',jade:'#238473',pale:'#f3ecd4',white:'#fffafa',sand:'#d8b790'};
function brush(g){
 return {
   g,
   box(t,x,y,w,h){g.fillStyle=t;g.fillRect(x,y,w,h);},
   round(t,x,y,w,h,r=9){g.fillStyle=t;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();},
   dot(t,x,y,r,k=r,theta=0){g.fillStyle=t;g.beginPath();g.ellipse(x,y,r,k,theta,0,tau);g.fill();},
   path(t,d,l=0){
     const p=new Path2D(d);
     if(l){g.strokeStyle=t;g.lineWidth=l;g.lineJoin='round';g.lineCap='round';g.stroke(p);}
     else{g.fillStyle=t;g.fill(p);}
   },
   type(t,s,x,y,size,w,weight=900,font='Microsoft YaHei'){
     g.fillStyle=t;g.font=weight+' '+size+'px "'+font+'","Microsoft YaHei",sans-serif';
     g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y,w);
   },
   band(colors,x,y,w,h){
     const a=g.createLinearGradient(x,y,x,y+h);
     colors.forEach((t,i)=>a.addColorStop(i/(colors.length-1),t));
     g.fillStyle=a;g.fillRect(x,y,w,h);
   }
 };
}
function bloom(b,x,y,r,color,center=c.yellow,petals=6){
 const {dot}=b;
 for(let i=0;i<petals;i++){
   const a=tau*i/petals;
   dot(color,x+.55*r*Math.cos(a),y+.55*r*Math.sin(a),.53*r,.338*r,a);
 }
 dot(center,x,y,r*.281);
}
function jelly(b,x,y,size){
 const {g,dot,path}=b;
 g.save();g.translate(x,y);g.scale(size,size);
 path(c.teal,'M-82 6 Q-76 -76 0 -79 Q79 -77 81 6 Q83 19 59 26 Q52 89 29 61 Q16 86 -3 65 Q-26 94 -39 65 Q-62 71 -59 29 Q-79 30 -82 6Z');
 path(c.aqua,'M-72 2 C-51 -106 63 -74 71 0 Q51 36 -6 29 Q-75 29 -72 2Z');
 path(c.white,'M-47 -32 Q-29 -64 0 -54 Q-33 -41 -47 -32Z');
 for(const u of [-46,-22,3,30])path(c.foam,'M'+u+' 28 q-6 23 5 27',9);
 for(const k of [-1,1]){
   dot(c.ink,k*24,-6,7,10);dot(c.white,k*25,-9,2.7);dot(c.pink,k*41,7,10,5.6);
 }
 path(c.ink,'M-9 6 q9 13 18 0',5);g.restore();
}
function coast(b,key,x,y,w,h){
 const {g,box,dot,band,path}=b,r=seeded(key.charCodeAt(1)*79);
 const dawn=key==='dawn',castle=key==='castle',day=key==='coast';
 g.save();g.translate(x,y);g.scale(w/288,h/198);g.beginPath();g.rect(0,0,288,198);g.clip();
 const colors=dawn?['#583961','#e46a6b','#f8b87a']:castle?['#1c2448','#58679b','#df8b9f']:
  day?['#1771a9','#62c6cb','#ebf2cf']:['#ed6b46','#eb8a54','#f3c44f'];
 band(colors,0,0,288,153);
 const rim=dawn||castle?'#393965':'#39848c';
 const low=dawn||castle?'#192744':'#21556c';
 dot('#fff9d6',dawn?164:205,59,28);
 path(rim,'M-2 132 L46 72 95 96 143 78 195 85 226 61 290 51 293 161 -4 162Z');
 if(castle||dawn)for(let j=0;j<22;j++){
   const u=r()*288,v=33+81*r();
   box(low,u,v,r()*24+7,147-v);
   for(let k=0;k<9;k++)if(r()>.21)box(c.yellow,u+3,v+5+k*7,3+r()*6,2);
 }else{
   box(c.white,100,56,18,59);box(c.coral,100,81,18,13);box(low,95,51,29,8);
   path(c.coral,'M94 52L109 37 124 52Z');box(c.white,107,38,3,10);
   path(low,'M0 133 L55 78 119 109 143 93 162 117 291 105 290 147Z');
 }
 band([rim,low],0,135,288,63);
 for(let i=0;i<68;i++)box(i%4?colors[2]:c.cream,r()*288,136+r()*61,r()*17+2,1.4);
 for(let j=0;j<3;j++)path(c.pale,'M'+(73+19*j)+' '+(40-6*j)+' q5 -3 10 1 q3 -6 12 -4',2);
 g.restore();
}
function brand(b,key,w,h){
 const {box,type,dot}=b;
 const i=key.startsWith('wash')?0:key.startsWith('flora')?1:2;
 const base=[c.cream,c.pine,c.ink][i],fg=[c.teal,c.cream,c.yellow][i],acc=[c.coral,c.yellow,c.coral][i];
 box(base,0,0,w,h);
 if(!key.endsWith('tag')){
   const title=Array.from(['浪花洗衣','茜庭花房','瞬映写真'][i]);
   for(const [k,glyph] of title.entries())type(fg,glyph,w*(.5+(k-1.5)*.222),h*.495,106,w*.185,600);
   for(const k of [-1,1])dot(acc,w*.5+k*w*.46,h*.5,8);
 }else{
   type(fg,['SUDS   /   COIN  LAUNDRY     •     24H','FLEURS    •    GARDEN   &   GIFTS','PHOTO   STUDIO     /     FILM   LAB'][i],w*.5,h*.5,43,w*.89,800,'Arial');
   for(const k of [-1,1])box(acc,16,h*.5+31*k,w-32,4);
 }
}
function room(b,key){
 const {box,round,dot,type,band,path}=b;
 const r=seeded(376),wash=key==='roomWash',floral=key==='roomFlora';
 const dark=wash?'#456274':floral?'#3d4946':'#3c3141';
 const light=wash?'#b9d6cb':floral?'#ceb588':'#c49c8a';
 const accent=wash?c.teal:floral?c.jade:c.red;
 box(dark,0,0,2048,352);band([dark,light,'#a36649'],0,37,2048,264);
 for(let x=0;x<2048;x+=8)box('#16182020',x,0,2,320);
 for(let x=12;x<2048;x+=256){
   box('#29252f',x,22,211,262);
   if(wash){
     box('#6e9fa0',x+3,47,206,35);
     type(c.white,'WASH   /   '+(1+(x>>8)),x+104,64,22,177);
     for(let j=0;j<2;j++)for(let k=0;k<2;k++){
       const u=x+8+100*j,y=88+93*k;
       round('#c2dad5',u,y,94,88,4);
       dot('#547377',u+39,y+43,36);dot('#292c45',u+39,y+43,28);
       dot('#437883',u+39,y+43,21);dot('#9adedc',u+29,y+32,9,5,-.65);
       box(accent,u+77,y+19,11,24);dot('#82e8b7',u+83,y+25,2);
     }
   }else if(floral){
     for(let j=0;j<3;j++){
       const y=103+81*j;
       box('#94663f',x,y,213,8);
       for(let k=0;k<5;k++){
         const u=x+24+k*43;
         box(r()>.5?'#caa882':'#ad5240',u-14,y-25,27,24);
         for(let i=0;i<8;i++)dot(r.pick(['#356544','#6a844d','#437549']),u-11+22*r(),y-38-r()*18,16,4,r()*tau);
         for(let i=0;i<6;i++)bloom(b,u-15+r()*30,y-38-29*r(),4+r()*6,r.pick([c.cream,c.coral,c.pink,c.yellow]));
       }
     }
   }else{
     coast(b,r.pick(['dawn','coast','castle','sun']),x+12,45,187,117);
     for(let j=0;j<2;j++){
       const y=221+j*51;
       box('#a28463',x,y,211,5);
       for(let k=0;k<10;k++){
         box(r.pick([c.ink,c.red,c.sand,c.teal]),x+6+k*20,y-38,17,37);
         box(c.pale,x+9+k*20,y-29,10,12);
       }
     }
   }
   box(dark,x-13,0,14,302);
   band(['#c88636','#fff1b4','#ffe3b8'],x-2,22,215,13);
   band(['#fff1bc80','#ffe1ad00'],x-6,35,225,91);
 }
 box('#332537',0,299,2048,53);band(['#251e3100','#24233499'],0,219,2048,91);
}


function poster(b,key,w,h){
 const {box,round,type,path,band,dot,g}=b;
 box(c.pale,0,0,w,h);
 if(key==='price'){
   box(c.teal,10,10,w-20,h-20);
   type(c.cream,'洗 衣 自 助',129,51,38,207);
   type(c.foam,'COIN    /    RATES',129,93,21,195);
   ['标准洗     08','轻柔洗     10','大件洗     16','低温烘干   06'].forEach((s,k)=>{
     box(c.aqua,27,127+53*k,203,2);type(c.white,s,129,155+53*k,25,189,700);
   });
   type(c.yellow,'24 H     全天营业',129,357,20,187);
 }else if(key==='bubble'){
   box('#187e95',0,0,w,h);dot(c.cream,129,177,107);
   jelly(b,127,191,1.17);
   type(c.white,'泡 沫 日',129,43,40,211);type(c.cream,'BUBBLE CLUB',129,314,26,214,900,'Arial');
   type(c.yellow,'双 倍 积 分',129,354,23,188);
 }else if(key==='bloom'){
   box('#933249',0,0,w,h);dot(c.cream,129,162,103);
   path(c.pine,'M58 145 L121 240 197 145 176 255 84 255Z');
   for(const [x,y,r,k] of [[84,136,37,c.coral],[171,138,39,c.pink],[126,104,31,c.yellow],[128,161,35,'#d54976']])bloom(b,x,y,r,k);
   type(c.cream,'春 汐 花 事',129,302,37,215);type('#f9be8a','MARCH   07   /   27',129,353,22,194);
 }else if(key==='seeds'){
   box(c.pine,8,8,w-16,h-16);bloom(b,129,72,44,c.cream);
   type(c.cream,'今 日 鲜 花',129,147,36,202);
   ['洋桔梗    16','小雏菊    10','向日葵    21'].forEach((s,j)=>type(c.lime,s,129,197+45*j,24,182,600));
   type(c.pale,'可定制花束',129,352,27,193);
 }else if(key==='portrait'){
   box(c.indigo,0,0,w,h);coast(b,'dawn',15,18,227,157);
   type(c.cream,'留住光影',129,218,42,205);
   type(c.white,'胶卷冲印  /  证件照',129,269,23,208);
   box(c.coral,24,307,212,57);type(c.cream,'FILM    /    35',129,334,26,193);
 }else{
   box(c.red,12,12,w-24,h-24);
   type(c.cream,'即影即有',129,54,38,209);
   coast(b,'coast',31,90,198,126);coast(b,'castle',31,225,198,116);
   type(c.cream,'STUDIO   •    PORTRAIT',129,361,18,209);
 }
}
function small(b,key,w,h){
 const {box,type,path,dot,round,band}=b;
 box(c.cream,0,0,w,h);
 if(['dawn','coast','castle','sun'].includes(key))coast(b,key,0,0,w,h);
 else if(key==='soap'){
   box(c.teal,0,0,w,h);dot(c.pale,125,125,106);jelly(b,125,132,1.135);
 }else if(key==='rose'){
   box(c.pine,0,0,w,h);dot(c.cream,125,125,106);bloom(b,125,125,85,c.coral,c.yellow,7);
 }else if(key==='vendor'){
   box(c.teal,0,0,w,h);type(c.pale,'洗 衣 液',125,47,47,196);
   type(c.aqua,'DETERGENT',125,105,24,177);
 }else if(key==='hours'){
   box(c.coral,0,0,w,h);type(c.pale,'24H',125,72,99,211,900,'Arial');
 }else if(key==='film'){
   box(c.ink,0,0,w,h);
   for(let i=0;i<13;i++)for(const x of [8,116])round(c.pale,x,i*27+8,12,18,2);
   for(let i=0;i<3;i++)coast(b,['coast','dawn','sun'][i],28,12+i*114,80,105);
 }else if(key==='neon'||key==='portraitTag'){
   const wash=key==='neon';
   box(wash?c.teal:c.red,0,0,w,h);
   for(const [i,s] of Array.from(wash?'自助洗烘':'照相冲印').entries())type(c.cream,s,68,49+i*85,72,109);
 }else if(key==='negative'){
   box(c.ink,0,0,w,h);
   for(let j=0;j<21;j++)for(const y of [9,173])round(c.pale,9+23*j,y,14,15,2);
   for(let i=0;i<3;i++)coast(b,['dawn','castle','coast'][i],11+i*159,31,148,136);
 }else if(key==='washout'||key==='pot'||key==='shoot'){
   const j=key==='washout'?0:key==='pot'?1:2;
   box([c.teal,c.pine,c.red][j],0,0,w,h);
   type(c.cream,['24 H    洗 烘','鲜花  /  花束','证 件 照'][j],188,50,54,327);
   type(c.cream,['COIN   LAUNDRY','FRESH  •  FLORAL','PORTRAITS'][j],188,112,31,312,800,'Arial');
 }else if(key==='box'){
   box(c.red,0,0,w,h);box(c.yellow,10,14,w-20,87);
   type(c.red,'135',80,56,56,119);type(c.white,'F I L M',80,126,23,114);
 }else if(key==='lamp'){
   box(c.teal,0,0,w,h);box(c.aqua,10,10,w-20,h-20);dot(c.cream,80,73,58);jelly(b,80,72,.61);
   type(c.ink,'SOFT',80,132,19,89);
 }else{
   box(c.ink,0,0,w,h);box(c.yellow,11,12,w-22,39);
   type(c.ink,'维 修 专 用',95,33,21,157);
   type(c.pale,'B  /  21',96,84,32,157);type(c.pale,'KEEP CLEAR',96,126,19,146);
 }
}
let stock;
function raster(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=2048;
 const g=canvas.getContext('2d',{alpha:false}),b=brush(g);
 for(const [key,[x,y,w,h]] of Object.entries(slots)){
   g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();
   if(y<238)brand(b,key,w,h);
   else if(y<1294)room(b,key);
   else if(x<1548&&y===1294)poster(b,key,w,h);
   else small(b,key,w,h);
   g.restore();
 }
 return canvas
}
export function ink(){
 if(stock)return stock;
 const atlas=printedSheet(raster);atlas.name='巷角微店 / 三店共用印刷及展廊';
 atlas.anisotropy=8;atlas.colorSpace=T.SRGBColorSpace;
 stock=new T.MeshStandardMaterial({vertexColors:true,map:atlas,roughness:.462,metalness:.027,
  emissive:0x92887e,emissiveMap:atlas,emissiveIntensity:.96});
 stock.name='巷角微店 / 彩印';return stock;
}
