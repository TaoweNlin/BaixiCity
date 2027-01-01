import {printedSheet} from '../../../library/printed-sheet.js'
import * as T from 'three';
import {seeded} from '../../../library/kit.js';
const ink='#172441',cream='#fff1cf',coral='#fe6348',gold='#ffbe59',aqua='#79f0d4',
 charcoal='#202140',green='#115748',shell='#fff9e4',red='#81263b',plum='#3b2434';
export const tenants=Object.freeze({
 atelier:{cn:'时棱',word:'F A C E T',line:'WATCH   &   OPTIC',dark:plum,base:red,light:cream,accent:gold,pale:'#c9a887'},
 grocer:{cn:'青果社',word:'青 果 社',line:'MARKET    •    FRESH   DAILY',dark:'#0b4035',base:green,light:shell,accent:'#ffb632',pale:'#acd899'},
 lounge:{cn:'浪频唱片',word:'浪 频 唱 片',line:'W A V E F O R M   AUDIO',dark:'#142040',base:'#244280',light:aqua,accent:coral,pale:'#9cacf7'}
});
const slots={lamp:[1920,1920,128,128]};
const names=Object.keys(tenants);
for(const [j,name] of names.entries()){
 const y=j*640,p=name+'/';
 Object.assign(slots,{
   [p+'left']:[0,y,512,512],[p+'right']:[512,y,512,512],[p+'sign']:[0,y+512,1024,128],
   [p+'poster']:[1024,y,512,640],[p+'blade']:[1536,y,256,640],
   [p+'logo']:[1792,y,256,256],[p+'menu']:[1792,y+256,256,192],[p+'pack']:[1792,y+448,256,192],
   [p+'bar']:[j*640,1920,640,128]
 });
}
for(const [n,kind] of names.entries()){
 for(let i=0;i<4;i++){
   slots[kind+'/bay'+i]=[n*640+i*160,1920,160,128];
   slots[kind+'/pack'+i]=[1792+(i%2)*128,n*640+448+(i>>1)*96,128,96];
 }
}
export function artUV(name,u,v){
 const q=slots[name];if(!q)throw Error('Unknown retail graphic '+name);
 const [x,y,w,h]=q,pad=name==='lamp'?42:3.45;
 return [(x+pad+u*(w-2*pad))/2048,1-(y+pad+(1-v)*(h-2*pad))/2048];
}
const {PI}=Math,TAU=PI*2;
function artist(g){
 const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
 const round=(x,y,w,h,c,r=4)=>{g.beginPath();g.fillStyle=c;g.roundRect(x,y,w,h,r);g.fill();};
 const dot=(x,y,r,c,stroke=0)=>{
   g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=g.strokeStyle=c;
   if(stroke){g.lineWidth=stroke;g.stroke();}else g.fill();
 };
 const line=(c,width,...p)=>{
   g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
   g.lineWidth=width;g.strokeStyle=c;g.stroke();
 };
 const polygon=(c,...p)=>{
   g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
   g.closePath();g.fillStyle=c;g.fill();
 };
 const text=(s,x,y,h,max,c,font='Microsoft YaHei',weight=900,align='center')=>{
   g.font=weight+' '+h+'px "'+font+'","Microsoft YaHei",sans-serif';g.fillStyle=c;g.textBaseline='middle';g.textAlign=align;g.fillText(s,x,y,max);
 };
 const grad=(a,b,x,y,w,h)=>{
   const f=g.createLinearGradient(x,y,x,y+h);f.addColorStop(0,a);f.addColorStop(1,b);box(x,y,w,h,f);
 };
 const glow=(x,y,r,alpha=.49)=>{
   const light=g.createRadialGradient(x,y,0,x,y,r);
   light.addColorStop(0,'rgba(255,214,139,'+alpha+')');light.addColorStop(1,'rgba(255,210,133,0)');
   box(x-r,y-r,r*2,r*2,light);
 };
 return {g,box,round,dot,line,polygon,text,grad,glow};
}
function watch(a,x,y,r,dark=plum,mark=cream,hour=.88){
 const {dot,line,text}=a;
 dot(x,y,r,dark);dot(x,y,.944*r,gold,.051*r);
 for(let j=0;j<60;j++){
   const u=Math.sin(TAU*j/60),v=-Math.cos(TAU*j/60),inner=j%5?.841:.736;
   line(j%5?mark:gold,r*(j%5?.011:.034),x+r*.898*u,y+r*.898*v,x+r*inner*u,y+r*inner*v);
 }
 if(r>56)text('F A C E T',x,y+r*.391,r*.132,r*.777,mark,'Georgia',700);
 for(const [angle,d] of [[hour,.577],[-.911,.723]])
   line(mark,r*.042,x,y,x+r*Math.sin(angle)*d,y-r*Math.cos(angle)*d);
 line(coral,r*.024,x-r*.148,y-r*.211,x+r*.415,y+r*.611);dot(x,y,r*.071,gold);
}
function orange(a,x,y,r,c='#ffaa13'){
 const {dot,line,polygon}=a;
 dot(x,y,r,cream);dot(x,y,r*.853,c);
 for(let k=0;k<8;k++){
   const ang=k*PI*.25+.144;
   line(cream,r*.057,x,y,x+Math.sin(ang)*r*.843,y+Math.cos(ang)*r*.843);
 }
 dot(x,y,r*.116,cream);
 polygon('#9dd372',x-.081*r,y-.839*r,x+.116*r,y-1.344*r,x+.824*r,y-1.514*r,x+.617*r,y-1.01*r);
}
function vinyl(a,x,y,r,accent=coral){
 const {dot,line,polygon}=a;
 dot(x,y,r,ink);for(let j=0;j<7;j++)dot(x,y,(.867-j*.071)*r,j===1?accent:'#586191',r*.011);
 polygon('#606fa2',x-.158*r,y-.327*r,x-.086*r,y-.946*r,x+.376*r,y-.843*r,x+.047*r,y-.334*r);
 polygon('#606fa2',x+.16*r,y+.344*r,x+.082*r,y+.952*r,x-.388*r,y+.85*r,x-.047*r,y+.339*r);
 dot(x,y,.317*r,accent);dot(x,y,.052*r,cream);
}
function icon(a,kind,x,y,r){
 const {dot,line,polygon}=a,o=tenants[kind];
 if(kind==='atelier'){
   polygon(gold,x,y-r,x+r*.894,y,x,y+r,x-r*.894,y);
   polygon(o.dark,x,y-r*.791,x+r*.697,y,x,y+r*.791,x-r*.697,y);
   line(cream,r*.111,x-r*.476,y,x+r*.47,y);line(cream,r*.104,x-r*.269,y+.297*r,x+.161*r,y-.488*r);
 }else if(kind==='grocer')orange(a,x,y,r*.839);
 else{
   dot(x,y,r,aqua);
   vinyl(a,x,y,.943*r,o.accent);
   for(let j=0;j<3;j++)line(aqua,r*.081,x+(.217*j-.293)*r,y+.21*r,x+(.217*j-.106)*r,y-.213*r);
 }
}
function poster(a,kind,o){
 const {g,box,round,line,text,dot,polygon,grad,glow}=a;
 if(kind==='atelier'){
   grad('#34152a','#a73741',0,0,512,640);
   for(let n=0;n<9;n++)line(n%3?o.pale:coral,2,0,213+n*28,512,36+n*28);
   g.save();g.translate(258,307);g.rotate(.413);
   for(let k=-8;k<9;k++){
     round(-75,k*39,150,34,'#b17b57',6);
     box(-57,k*39+3,111,8,cream);box(-24,k*39+2,46,29,'#865038');
   }
   dot(0,0,166,gold);dot(0,0,156,cream);watch(a,0,0,146);glow(-74,-91,116,.263);
   g.restore();box(0,478,512,162,plum);box(23,492,463,3,gold);
   text('时 刻 在 场',256,541,54,431,cream);text('M E C H A N I C A L   /   07',256,598,25,449,gold,'Georgia');
   text('FACET',253,65,77,465,cream,'Georgia');
 }else if(kind==='grocer'){
   box(0,0,512,640,'#fce9b0');
   for(let j=0;j<8;j++)polygon(j%2?gold:'#ffe897',244,339,Math.sin(j*PI/4)*651,Math.cos(j*PI/4)*651,
     Math.sin((j+.5)*PI/4)*651,Math.cos((j+.5)*PI/4)*651);
   dot(240,361,243,green);orange(a,239,349,153);orange(a,399,427,81,'#ff7148');orange(a,77,398,73,'#95ce41');
   text('新 鲜 到 港',257,97,82,443,green);text('P I C K E D    T O D A Y',254,164,28,429,green,'Arial');
   box(0,532,512,109,green);text('青果社  /  每日鲜市',256,584,42,440,cream);
 }else{
   box(0,0,512,640,o.dark);
   for(let j=0;j<32;j++){
     const high=83+103*(.5+.5*Math.sin(j*.679))+71*Math.sin(j*.317);
     box(j*17,311-high,11,2*high,j%3?o.base:coral);
   }
   dot(259,316,186,'#9088ff');vinyl(a,259,316,166,aqua);
   line(cream,13,417,183,402,327,344,378);dot(416,181,15,cream);
   text('WAVE',251,78,121,447,aqua,'Impact');
   text('晚 潮 试 听 会',256,542,61,456,cream);text('S I D E    B     /      2 0 : 0 0',253,603,26,446,coral,'Arial');
 }
}
function tile(a,kind,slot){
 const {g,box,round,dot,line,polygon,text,grad}=a,o=tenants[kind];
 if(slot==='poster'){poster(a,kind,o);return;}
 if(slot==='left'||slot==='right'){rear(a,kind,slot==='right');return;}
 if(slot==='sign'){
   box(0,0,1024,128,o.dark);icon(a,kind,92,68,48);
   text(o.word,402,67,88,429,o.light,kind==='atelier'?'Georgia':'Microsoft YaHei');
   box(631,29,4,73,o.accent);
   text(o.line,826,66,26,328,o.accent,'Arial');
 }else if(slot==='bar'){
   mezzanine(a,kind,o);
 }else if(slot==='blade'){
   box(0,0,256,640,o.base);
   box(12,13,232,614,o.accent);box(19,21,218,598,o.dark);icon(a,kind,129,107,67);
   const chars=[...o.cn],rise=359/chars.length;
   chars.forEach((s,k)=>text(s,128,184+rise*(k+.5),Math.min(132,rise*.859),149,o.light));
   text(['OPTICS','FRESH','VINYL'][names.indexOf(kind)],128,579,34,179,o.accent,'Arial');
 }else if(slot==='logo'){
   box(0,0,256,256,o.dark);
   if(kind==='atelier'){
     dot(128,128,126,plum);watch(a,128,128,112,cream,plum);
     dot(128,128,121,gold,5);
     for(let j=0;j<12;j++){
       const x=Math.cos(j*TAU/12),y=Math.sin(j*TAU/12);
       line(plum,6,128+82*x,128+82*y,128+101*x,128+101*y);
     }
   }else if(kind==='grocer'){
     orange(a,128,128,124);
   }else{
     dot(128,128,126,coral);vinyl(a,128,128,116,aqua);
     dot(128,128,86,'#e96054',3);
     line(cream,7,216,38,199,124,163,177);dot(219,40,10,cream);dot(162,176,8,coral);
   }
 }else if(slot==='pack'){
   packageArt(a,kind,o);
 }else if(slot==='menu'){
   box(0,0,256,192,o.dark);box(15,9,226,4,o.accent);
   text(o.cn,128,48,42,205,o.light);text('1F    /    2F',128,103,28,208,o.accent,'Arial');
   text(['WATCH   •   OPTIC','FOOD   MARKET','AUDIO    ROOM'][names.indexOf(kind)],128,151,22,217,o.light,'Arial');
 }
}

function rear(a,kind,right){
 const {box,round,dot,line,text,polygon,grad,glow}=a;
 const id=names.indexOf(kind),r=seeded(137+119*id+(right?1:0)),o=tenants[kind];
 const wood=['#87563a','#a7733c','#7c4d45'][id],tint=[cream,'#fff9de','#b0b6ff'][id];
 const rand=()=>r.pick([gold,aqua,coral,'#ff9651','#bc6745',shell,'#6697ce','#dd8767']);
 grad(o.dark,o.base,0,0,512,512);
 // Perspective ceiling coffers, return walls and a gridded floor.
 const vanish=right?226:302;
 grad(wood,o.dark,0,0,512,117);
 for(let j=-6;j<=6;j++)line(o.dark,6,vanish+j*84,0,vanish+j*42,121);
 for(let j=-2;j<=2;j++)line(tint,5,vanish+(j+.5)*132,0,vanish+(j+.5)*69,102);
 for(let j=0;j<4;j++)box(0,23+j*19,512,2,'#fff4cd44');
 box(31,113,450,263,'#1c2534');
 for(const x of [42,274]){
   box(x,126,196,237,wood);
   for(let row=0;row<4;row++){
     const y=138+55*row;
     grad(id===2?'#39527e':'#be9566',o.dark,x+4,y,187,49);
     box(x+8,y,178,4,tint);
     for(let j=0;j<4;j++){
       const X=x+27+45*j,Y=y+27;
       if(kind==='atelier'){
         if(!right){
           box(X-6,Y-19,12,42,r.pick([o.dark,ink,'#bf8456']));watch(a,X,Y,13,ink,shell,.3+r());
         }else{
           dot(X-8,Y,7,o.dark);dot(X+8,Y,7,o.dark);line(gold,2,X-3,Y-2,X+3,Y-2);
           line(cream,2,X-12,Y-3,X-8,Y-4);line(cream,2,X+4,Y-3,X+8,Y-4);
           box(X-18,Y+9,37,4,shell);
         }
       }else if(kind==='grocer'){
         for(let k=0;k<3;k++){
           const h=17+r()*15;
           round(X-18+13*k,Y+16-h,11,h,r.pick([o.pale,gold,coral,cream,green]),2);
           box(X-16+13*k,Y+19-h,7,3,cream);
         }
       }else if(right){
         box(X-17,Y-19,34,36,rand());vinyl(a,X,Y,14,r.pick([shell,coral,aqua]));
       }else for(let k=0;k<6;k++){
         const h=22+r()*15;
         box(X-18+k*6,Y+16-h,5,h,rand());box(X-17+k*6,Y+20-h,3,4,cream);
       }
     }
     box(x,y+48,194,6,o.dark);
   }
 }
 box(236,103,40,278,o.base);box(243,112,5,248,o.accent);
 box(31,99,448,47,o.dark);
 for(let i=0;i<5;i++){
   box(39+87*i,112,78,7,tint);box(44+87*i,123,67,4,wood);
   box(43+87*i,133,41,3,o.accent);
 }
 for(let i=0;i<2;i++){
   const x=i===0?146:370,y=right?167:158;
   box(x-2,0,4,y,o.dark);
   polygon(o.base,x-9,y-7,x+9,y-7,x+32,y+19,x-32,y+19);box(x-33,y+18,66,5,tint);glow(x,y+23,68);
 }
 grad('#493838','#b08569',0,375,512,139);
 for(let j=-4;j<=4;j++)line('#513a3b',2,vanish+42*j,371,vanish+j*106,512);
 for(let i=0;i<4;i++)box(0,389+8*i*i,512,2,'#cfa982');
 const X=right?28:164;
 box(X,333,321,98,wood);
 for(let i=0;i<33;i++)box(X+4+i*9.5,343,3,71,o.dark);
 box(X-7,326,336,11,o.pale);box(X,337,323,5,tint);
 box(X+33,354,241,55,o.dark);
 if(right)text(o.cn,X+154,382,32,207,o.light);else for(let i=0;i<4;i++)box(X+42+i*58,359,46,41,o.base);
 if(kind==='grocer')for(let i=0;i<49;i++){
   const y=316-r()*28,x=X+21+r()*274;
   dot(x,y,6+r()*5,r.pick(['#a6af39',coral,gold,'#e88025']));dot(x-3,y-3,2,shell);
 }else if(kind==='atelier')for(let i=0;i<3;i++){
   box(X+39+i*93,271,48,55,o.dark);watch(a,X+63+i*93,295,19);
 }else for(let i=0;i<4;i++)vinyl(a,X+46+i*77,297,27,rand());
 for(const x of [6,463]){
   box(x,17,42,453,o.dark);box(x+11,28,5,402,o.accent);
 }
 grad('#0a192000','#09152076',0,349,512,164);
}
let art;
function raster(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=2048;
 const g=canvas.getContext('2d',{alpha:false}),a=artist(g);
 for(const [key,[x,y,w,h]] of Object.entries(slots)){
   if(/(?:bay|pack)\d$/u.test(key))continue;
   g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();
   if(key==='lamp')a.box(0,0,w,h,'#ffffff');
   else tile(a,...key.split('/'));
   g.restore();
 }
 return canvas
}
export function lettering(){
 if(art)return art;
 const map=printedSheet(raster);map.name='塔下商街 / 室内纵深、招牌和灯具';map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 art=new T.MeshBasicMaterial({vertexColors:true,map});art.name='塔下商街 / 丝印与灯具';return art;
}

function mezzanine(a,kind,o){
 const {g,box,line,polygon,grad,dot,round,text,glow}=a;
 const audio=kind==='lounge',fresh=kind==='grocer',r=seeded(audio?762:fresh?936:445);
 const timber=audio?'#392b44':'#664636',wall=audio?'#29536d':fresh?'#d3ac78':'#b7896c';
 for(let i=0;i<4;i++){
   g.save();g.translate(i*160,0);g.beginPath();g.rect(0,0,160,128);g.clip();
   grad(timber,o.dark,0,0,160,128);grad(i===1?o.base:wall,o.dark,18,18,124,86);
   for(let j=-2;j<=2;j++)line(o.pale,1,80+j*36,0,80+j*23,18);
   box(19,19,122,4,o.light);box(8,9,3,103,o.pale);
   box(146,8,4,104,o.pale);
   if(i===0||i===3){
     for(let j=0;j<7;j++){
       const x=19+j*17.429,h=43+11*r();
       grad(j%3===0?o.dark:o.pale,timber,x,28,15,h);
     }
     box(18,79,122,18,timber);
     for(let j=0;j<(i===3?3:2);j++){
       const x=45+j*38;
       round(x,75,31,14,o.base,3);round(x-3,85,38,6,o.dark,2);
     }
   }else{
     box(29,32,105,48,timber);
     for(let k=0;k<5;k++){
       const x=36+k*19;
       const c=[o.base,o.accent,o.pale,o.dark,o.light][k];
       box(x,38,16,35,c);if(audio)vinyl(a,x+8,55,7,cream);
     }
     box(23,83,116,5,o.pale);box(28,88,109,12,o.dark);
     if(!audio)box(26,73,113,4,cream);
   }
   for(const x of (i%2?[40,122]:[84])){
     const y=24+r()*14;
     line(o.dark,2,x,0,x,y);
     polygon(o.base,x-3,y-2,x+3,y-2,x+12,y+7,x-12,y+7);
     box(x-11,y+7,22,3,o.light);glow(x,y+11,29);
   }
   if(fresh||i===1){
     for(let j=0;j<3;j++){
       const x=(i%2?111:19)+9*j;
       for(let k=0;k<6;k++)dot(x+9*r(),82+r()*22,2+r()*5,r.pick(['#33643a','#508046','#aac968']));
       box(x,99,7,10,timber);
     }
   }
   polygon(o.dark,0,112,160,107,160,128,0,128);
   box(0,112,160,3,o.pale);
   g.restore();
 }
}
function packageArt(a,kind,o){
 const {g,box,line,polygon,dot,text}=a;
 for(let i=0;i<4;i++){
   const x=(i%2)*128,y=(i>>1)*96;
   g.save();g.translate(x,y);g.beginPath();g.rect(0,0,128,96);g.clip();
   const tint=[o.dark,o.accent,o.base,o.light][i],label=i%2===0?o.light:o.dark;
   box(0,0,128,96,tint);
   if(kind==='grocer'){
     if(i<2)orange(a,61,51,34,i===1?'#9eb03c':'#ff862d');
     else{
       dot(59,46,28,i===2?coral:'#cedc8a');
       dot(69,51,27,i===2?'#f6837c':green);
       polygon(green,67,27,77,6,99,7,87,28);
       box(37,51,49,5,cream);
     }
     text(['橙   子','青   柠','蜜   桃','苹   果'][i],68,81,17,87,label);
   }else if(kind==='atelier'){
     if(i===0)text('FACET',62,51,29,108,cream,'Georgia');
     else if(i===1)watch(a,61,51,36,plum,gold);
     else{
       for(const k of [-1,1])dot(63+k*23,46,20,label,4);
       line(label,3,54,48,74,48);text('OPTIC',63,81,13,91,label,'Georgia');
     }
   }else{
     if(i===0){
       dot(54,41,30,coral);polygon(aqua,0,77,46,38,96,73,128,51,128,96,0,96);
       text('SEA',69,34,30,88,cream,'Impact');
     }else if(i===1){
       for(let j=0;j<8;j++)box(7+j*16,12+j*6,7,63-j*4,j%2?o.dark:aqua);
       text('17 : 40',67,63,22,113,cream,'Impact');
     }else if(i===2){
       vinyl(a,52,58,45,coral);text('TIDE',75,22,22,88,cream,'Arial');
     }else{
       for(let j=0;j<4;j++)dot(64,48,46-10*j,[ink,coral,cream,ink][j]);
       box(3,42,124,9,o.dark);
     }
   }
   g.restore();
 }
}
