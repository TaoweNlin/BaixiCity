import * as T from 'three';
import {TAU,seeded} from '../../../library/kit.js';
import {tenancy} from './prints.js';

const ids=['floe','port','clay','slow','dive','leaf','vinyl','books'];
const navy='#14243f',chalk='#fff1cd',steel='#607e8b',sand='#d5a073',
 tea='#653b30',teal='#247375',fire='#cb5339',green='#315c39',sun='#ffc950';
// Each painting represents another room behind the modelled cabinets.
// A common 4x2 atlas layout allows the native market shader to move the
// rear wall against the real glass along the local view direction.
function draw(g,key,seed){
 const rand=seeded(seed);
 const [name,en,bg,fg,accent]=tenancy[key];
 const cool=['floe','dive'].includes(key),book=key==='books'||key==='vinyl',
 cafe=key==='slow',flower=key==='leaf',clay=key==='clay';
 const timber=cool?'#544b49':'#975d3b',wall=cool?'#465578':flower?'#40716b':clay?'#c5b293':'#ad7e56';
 const metal=cool?'#17253f':'#4a352c';
 const col=[navy,fire,teal,sand,chalk,'#586fa5','#84b28a',sun,'#a05947'];
 const drawRect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
 const box=(x,y,w,h,c,r=3)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();};
 const oval=(x,y,w,h,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,TAU);g.fill();};
 const line=(x,y,u,v,r,c)=>{g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=r;g.stroke();};
 const poly=(c,...p)=>{g.beginPath();g.fillStyle=c;g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill();};
 const type=(s,x,y,h,w,c,font='Arial')=>{
   g.fillStyle=c;g.font='700 '+h+'px "'+font+'","Microsoft YaHei",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y,w);
 };
 const gradient=(x,y,w,h,a,b,vertical=true)=>{
   const fill=g.createLinearGradient(x,y,vertical?x:x+w,vertical?y+h:y);
   fill.addColorStop(0,a);fill.addColorStop(1,b);drawRect(x,y,w,h,fill);
 };
 const bloom=(x,y,r,alpha=.45)=>{
   const lamp=g.createRadialGradient(x,y,0,x,y,r);
   lamp.addColorStop(0,'rgba(255,234,155,'+alpha+')');lamp.addColorStop(1,'rgba(255,194,77,0)');
   drawRect(x-r,y-r,r*2,r*2,lamp);
 };
 const suit=(x,y,h,c)=>{
   box(x-17,y-h,34,h-3,c,6);
   for(let k=0;k<4;k++)drawRect(x-11+k*7,y-h+4,3,h-12,'#f9ebc54a');
   drawRect(x-8,y-h-5,16,5,navy);for(const d of [-1,1])oval(x+d*11,y-2,3,3,navy);
 };
 const plant=(x,y,h)=>{
   poly(rand.pick([tea,sand,steel]),x-14,y-h*.39,x+14,y-h*.39,x+10,y,x-10,y);
   for(let k=0;k<17;k++){
     g.save();g.translate(x,y-h*.39);g.rotate((rand()-.5)*2.31);
     const length=h*(.1+rand()*.31);
     oval(0,-length,4+rand()*3,length,rand.pick([green,'#558749','#93ad5d','#324c37','#79a267']));
     if(k%4===0)oval(0,-length*1.9,4,4,rand.pick(['#f79284','#e8886b',chalk]));
     g.restore();
   }
 };
 const record=(x,y,r,c)=>{
   drawRect(x-r,y-r,2*r,2*r,c);oval(x,y,r*.871,r*.871,navy);oval(x,y,r*.278,r*.278,rand.pick([fire,sun,chalk]));
 };
 const shelf=(x,y,w,h)=>{
   drawRect(x,y,w,h,metal);
   for(let j=0;j<4;j++){
     const rowH=(h-14)*.25,base=y+7+(j+1)*rowH;
     gradient(x+6,base-rowH+3,w-12,rowH-4,wall,metal);
     drawRect(x+6,base-rowH+1,w-12,3,fg);
     if(key==='books'||cafe){
       for(let k=0;k<16;k++){
         if(rand()<.126)continue;
         const W=(w-13)/16,H=rowH*(.368+.418*rand()),X=x+7+k*W;
         drawRect(X,base-H,W-.83,H,rand.pick(col));
         drawRect(X+1,base-H+3,W-3,2,chalk);
         drawRect(X+1,base-6,W-3,1.5,metal);
       }
     }else for(let k=0;k<4;k++){
       const X=x+8+(k+.5)*(w-16)/4,H=rowH*(.546+.21*rand()),t=rand.pick(col);
       if(key==='floe'){
         poly(t,X-21,base-4,X-19,base-19,X-12,base-14,X-2,base-21,X+9,base-12,X+19,base-8,X+19,base-3);
         drawRect(X-21,base-5,41,4,chalk);line(X-6,base-11,X+1,base-15,3,navy);
       }else if(key==='port')suit(X,base-1,H,t);
       else if(clay){
         oval(X,base-13,15,11,t);drawRect(X-6,base-28,12,15,t);drawRect(X-7,base-27,14,3,chalk);
         drawRect(X-13,base-11,26,2,sun);
       }else if(flower)plant(X,base,H*1.2);
       else if(key==='vinyl')record(X,base-23,18,t);
       else{
         oval(X,base-19,21,14,t);oval(X,base-21,16,8,navy);drawRect(X-14,base-2,31,2,steel);
       }
     }
     drawRect(x+4,base-1,w-8,4,timber);
   }
 };
 drawRect(0,0,1024,512,navy);
 gradient(0,0,1024,154,cool?'#7e92a3':'#cfaf82',metal);
 gradient(0,135,1024,377,wall,metal);
 // Perspective joinery and floor seams share one vanishing point.
 poly(timber,0,84,136,133,135,380,0,473);
 poly(timber,1024,84,888,133,889,380,1024,473);
 for(let i=-8;i<=8;i++)line(512+i*87,0,512+i*41,141,5,metal);
 for(let j=0;j<6;j++)drawRect(0,8+19*j,1024,3,'#ffe3ac68');
 for(let i=0;i<3;i++)for(const s of [-1,1]){
   const x=512+s*(135+i*178);
   line(x,17,x-(x-512)*.38,115,6,metal);
   line(x,17,x-(x-512)*.38,115,3,'#fff9d8');
 }
 gradient(0,367,1024,145,metal,cool?'#6f8395':'#c89665');
 for(let j=-7;j<=7;j++)line(512+j*62,367,512+j*146,512,2,'#271a303d');
 for(const y of [379,403,439,495])drawRect(0,y,1024,2,'#271a3036');
 for(const k of [-1,1]){
   const x=512+k*257-113;
   shelf(x,144,226,222);
   drawRect(x-4,133,234,7,sand);
 }
 gradient(395,133,234,231,metal,bg);rectFrame(g,400,148,224,188,fg);
 type(name,512,191,33,201,fg,'Microsoft YaHei');type(en,512,221,13,186,fg);
 for(let i=0;i<6;i++)drawRect(412+i*34,245,22,65,rand.pick([accent,fg,wall]));
 if(cafe){
   drawRect(391,174,239,145,'#203331');type('午 后 半',512,194,28,199,chalk,'Microsoft YaHei');
   ['BREW   18','AMERICANO    20','OAT LATTE    24','SEA SALT    26'].forEach((s,i)=>type(s,512,226+i*20,14,180,chalk));
 }
 if(key==='dive'){
   for(let j=0;j<3;j++){
     const x=441+68*j;
     oval(x,302,25,70,[fire,sun,'#62b8d2'][j]);drawRect(x-2,247,5,103,chalk);
   }
 }
 if(flower)for(let j=0;j<8;j++)plant(387+j*33,357,61+rand()*63);
 // Fixtures stand forward from the shelf grid and cast a warm gradient.
 for(const k of [-1,1]){
   const x=512+k*185;
   line(x,0,x,177,4,metal);
   poly(metal,x-11,168,x+11,168,x+36,192,x-36,192);
   oval(x,192,36,5,chalk);bloom(x,193,97,.498);
 }
 drawRect(292,326,444,70,timber);
 for(let i=0;i<28;i++)drawRect(299+15.41*i,332,5,58,'#40291e67');
 drawRect(277,318,475,13,sand);drawRect(299,336,423,4,fg);
 drawRect(298,387,429,14,metal);drawRect(419,344,185,38,bg);type(en,511,363,15,172,fg);
 if(cafe){
   box(402,277,103,42,steel);box(408,286,91,26,navy);for(let j=0;j<3;j++){box(419+j*25,298,15,13,chalk);oval(428+j*25,289,5,3,sun);}
 }else if(book){for(let j=0;j<5;j++)record(391+j*38,300,18,rand.pick(col));}
 else if(key==='port'){suit(451,317,58,fire);suit(503,317,44,sand);}
 else if(flower||clay)for(let j=0;j<3;j++)plant(407+j*48,319,40+rand()*33);
 if(!flower){drawRect(606,286,9,33,navy);box(573,273,75,37,navy);drawRect(580,279,61,25,steel);}
 for(let k=0;k<2;k++){
   const x=k?833:183;
   if(flower||book||cafe||clay)plant(x,407,129);
   else{
     drawRect(x-47,358,92,52,'#344258');drawRect(x-52,347,104,14,timber);
     suit(x,348,54,k?fire:accent);
   }
 }
 for(const s of [-1,1]){
   const x=512+s*410;
   gradient(x-27,75,56,357,wall,metal,false);drawRect(x-15,109,4,271,fg);
 }
 gradient(0,394,1024,118,'#00000000','#0811226c');
}
function rectFrame(g,x,y,w,h,c){g.strokeStyle=c;g.lineWidth=3;g.strokeRect(x,y,w,h);}
let depth;
function material(){
 if(depth)return depth;
 const c=document.createElement('canvas');c.width=2048;c.height=1024;
 const g=c.getContext('2d',{alpha:false});
 for(let i=0;i<ids.length;i++){
   g.save();g.translate((i%4)*512,(i>>2)*512);g.scale(.5,1);g.beginPath();g.rect(0,0,1024,512);g.clip();
   draw(g,ids[i],77321+55*i);g.restore();
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 map.name='洄湾里 / 店内远墙与陈列';
 depth=new T.MeshBasicMaterial({map});depth.name='街屋 / 纵深陈列';return depth;
}
export function showroom(p,key,w){
 const i=ids.indexOf(key);if(i<0)throw Error('Unknown tenant '+key);
 p.plane(0,2.114,-2.432,w-.057,4.091,new T.Color(i,.965,1),material());
}
