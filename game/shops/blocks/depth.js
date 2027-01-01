import {bush} from '../research/skyline/green.js';
import {seeded,drawOnce} from '../../library/kit.js';
import {grid,faceMeta,blockWall,shopGlass,steel,dark,silver} from './skin.js';
import {tag} from './signs.js';
import {flankSchedule} from './retail.js';
import {floorPitch} from './body.js';

const woodBand=0x825942,metalLine=0x7b8995,shadowPanel=0x303f4e;
const Q=Math.PI/2,pi=Math.PI,ink=0x263849,sand=0xd6b990,frame=0x61737b;
const slot=(n,r)=>r.pick(n);
export function room(theme){
 const books=theme===true,type=typeof theme==='string'?theme:books?'bindery':'studio';
 return drawOnce('backstreet / '+type,512,384,g=>{
   const r=seeded(books?682:447);
   const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
   const shape=(c,...v)=>{g.fillStyle=c;g.beginPath();for(let j=0;j<v.length;j+=2)g.lineTo(v[j],v[j+1]);g.closePath();g.fill();};
   const base=books?'#815741':'#526575',trim=books?'#d7ae71':'#b2ccda';
   const colours=books?['#29645e','#954339','#d5ad6e','#ca6e42','#314655','#dda648']:
     ['#5c7980','#8ea0a4','#495867','#5b9399','#d0a875','#3d627a'];
   box(0,0,512,384,books?'#38292c':'#263646');
   shape(base,0,0,512,0,446,61,52,61);
   shape('#172535',0,0,52,61,52,322,0,384);
   shape('#2d343d',512,0,446,61,446,322,512,384);
   shape('#847262',0,384,52,322,446,322,512,384);
   box(58,64,384,262,'#212a31');
   for(let k=0;k<3;k++){
     const top=136+k*87;
     for(let j=0;j<21;j++){
       const x=67+j*17.6,h=33+r()*37;
       box(x,top-h,16,h,slot(colours,r));box(x+2,top-h+4,11,4,'#ede0b5');
       if(j%7===4)box(x+3,top-36,9,12,'#e0dcbd');
     }
     box(58,top,385,11,base);box(58,top,385,2,trim);
   }
   for(const x of [53,249,439])box(x,57,10,268,base);
   box(96,33,297,10,'#f7ecd1');box(126,48,226,4,'#f1dca2');
   if(type==='foundry'){
     box(57,55,391,268,'#263942');
     for(let j=0;j<10;j++)box(76+j*39,58,2,256,'#6d7c80');
     for(let i=0;i<3;i++){
       const x=103+i*112;
       box(x,132,74,156,i===1?'#7a584b':'#506976');
       box(x-3,143,81,11,'#a9aea7');box(x-3,273,82,9,'#92a6a6');
       box(x+9,177,55,32,i===0?'#c28a39':'#acbdb2');box(x+14,182,46,8,'#733f33');
       box(x+31,94,13,40,'#8399a4');box(x+32,94,83,11,'#899ba3');
       box(x+104,94,12,193,'#68808b');
     }
     box(72,292,367,12,'#ad6f3e');
   }else if(type==='lobby'){
     box(55,53,391,263,'#716862');
     box(105,69,295,192,'#d4a566');box(119,81,266,168,'#385a65');
     shape('#619995',119,221,202,137,251,184,318,123,385,202,385,249,119,249);
     shape('#1c5553',119,205,262,157,385,209,385,249,119,249);
     for(let k=0;k<6;k++)box(119,219+k*5,266,1,'#98b89b');
     box(85,252,322,42,'#975b45');box(68,291,346,19,'#512e2e');
     for(const k of [87,411]){
       box(k,174,7,102,'#292d31');
       shape('#ffe6b3',k-31,189,k-14,138,k+21,138,k+35,189);
     }
   }else if(type==='wash'){
     box(67,60,372,251,'#4c6370');
     for(let j=0;j<3;j++)for(let i=0;i<2;i++){
       const x=73+j*121,y=64+i*121;
       box(x,y,115,117,'#b6d5d0');box(x+7,y+6,102,14,'#407579');
       box(x+17,y+9,36,6,'#1a3547');
       for(const [r,col] of [[43,'#59707a'],[33,'#1b3044'],[24,'#3c5c72']]){
          g.fillStyle=col;g.beginPath();g.arc(x+57,y+69,r,0,2*pi);g.fill();
       }
     }
   }else if(!books){
     box(240,213,121,75,'#192736');box(246,219,109,64,'#347889');
     for(let j=0;j<4;j++)box(254,228+j*12,67+r()*25,5,'#9baeb8');
     box(290,287,14,19,'#2b3b44');box(248,303,101,5,'#445363');
   }
   box(23,307,451,15,trim);box(23,322,451,54,base);
   const glow=g.createLinearGradient(0,0,0,242);glow.addColorStop(0,'#ffefc56e');glow.addColorStop(1,'#eedac500');
   box(0,0,512,242,glow);shape('#d8f4ff12',0,32,423,120,310,391,0,372);
 },{unlit:false});
}
// Narrow bays are offset to avoid the electrical panels, the existing
// loading door and the ground-level fixtures. No new navigation obstacles.
export function archiveBay(p,x,y,w,h,c,books=false,lod=0){
 p.box(x,y,.022,w+.145,h+.199,.057,c,'metal');
 p.plane(x,y,.061,w-.041,h-.049,0xfff7ef,room(books));
 if(lod)return;
 // A recess, real shelf nosings and a foreground item cast parallax
 // across the painted rear wall. The glazing is a separate thin sheet.
 if(books==='wash'){
   for(const s of [-1,1])p.box(x+s*w*.119,y,.1,.035,h*.69,.063,steel,'metal');
   for(const j of [-1,0,1])p.box(x,y+.318*j*h,.108,w*.833,.038,.113,frame,'metal');
   p.box(x-w*.346,y-.327*h,.147,w*.218,.144,.161,woodBand,'wood');
   for(let j=0;j<3;j++)p.box(x-w*(.392-.047*j),y-h*.211,.151,w*.037,.178,.087,[0xa2b7b1,0xca7144,0x387579][j],'paint');
 }else if(books==='foundry'){
   for(const j of [-1,1]){
      p.box(x+j*w*.357,y-.046,.113,.069,h*.804,.087,metalLine,'metal');
      p.box(x,y+j*h*.286,.116,w*.72,.057,.082,j>0?0x967553:steel,'metal');
   }
   p.box(x-w*.312,y-.131,.138,w*.17,h*.439,.105,shadowPanel,'ribs');
   tag(p,38,x-w*.31,y-.126,.197,.239,.246,.019);
 }else if(books==='lobby'){
   p.box(x,y-.267*h,.101,w*.461,h*.161,.121,0x844c3e,'paint');
   p.box(x,y-.181*h,.125,w*.548,.059,.114,woodBand,'wood');
   for(const s of [-1,1]){
     p.box(x+s*w*.312,y-.104*h,.142,.023,h*.296,.053,frame,'metal');
     p.box(x+s*w*.312,y+.062*h,.133,.199,.139,.092,0x986943,'lit');
   }
 }else{
   for(const k of [-1,0,1])p.box(x,y+h*(.223*k-.102),.114,w*.775,.048,.093,woodBand,'wood');
   for(const k of [-1,1])p.box(x+w*.38*k,y,.095,.06,h*.776,.078,woodBand,'wood');
   for(let j=0;j<6;j++){
     const h1=h*(.084+.049*Math.abs(Math.sin(j*1.732)));
     p.box(x+w*(-.313+j*.038),y-h*.301+.5*h1,.138,w*.031,h1,.089,[0x805641,0xb69a74,0x4e775f][j%3],'paint',0,j===5?-.117:0);
   }
 }
 p.plane(x,y,.214,w-.034,h-.026,0xffffff,shopGlass());
 for(const k of [-1,1]){
   p.box(x+k*(w*.5+.017),y,.162,.077,h+.124,.114,c,'metal');
   p.box(x,y+k*h*.5,.157,w+.139,.081,.111,c,'metal');
 }
 p.box(x,y-.021,.225,.043,h,.053,c,'metal');
 p.box(x,y+.302*h,.228,w,.048,.061,c,'metal');
 p.box(x,y-.543*h,.195,w+.254,.108,.266,steel,'metal');
 p.box(x,y+.569*h,.17,w+.323,.124,.336,c,'metal');
 p.box(x,y+.525*h,.214,w-.112,.04,.054,0x927155,'lit');
}
function galleryWing(b,c){
 const {id,depth:d,width:w,H,mid,lod,levels,base,trim,seed}=c;
 const book=id===6;if(!book&&id!==3)return;
 // The office lift and library archive were previously single opaque
 // extrusions. Recess glazed bays within them and retain a solid end wall.
 const e=b.at(w*.501,0,mid-(book?.389:.331),Q);
 const count=levels-1,height=count*floorPitch-.059,cy=4.534+.5*height;
 const wide=book?.567:.688,shift=book?-.087:.051;
 const x=shift*d,length=d*wide,mat=book?trim:base;
 e.box(x,cy,.046,length,height,.132,faceMeta(id,count,seed+319),blockWall());
 if(lod===2)return;
 for(const k of [-1,1])e.box(x+k*(length*.5+.089),cy,.14,.184,height+.291,.327,mat,'metal');
 const ax=d*(book?.351:-.382),span=d*(book?.167:.124);
 e.box(ax,cy,.077,span,height,.21,book?base:ink,'ribs');
 for(const k of [-1,1])e.box(ax+k*span*.41,cy,.237,.065,height,.151,book?sand:steel,'metal');
 for(let j=1;j<count;j+=lod?2:1){
   const y=4.488+floorPitch*j;
   e.box(x,y,.199,length+.364,.126,.468,book?sand:zincTone,'metal');
   if(!lod&&j%3===1)e.box(ax,y,.261,span+.126,.177,.164,frame,'metal');
 }
 const vertical=book?22:19,signY=4.52+Math.min(height*.43,5.16);
 const sw=Math.min(1.441,span*.669),sh=Math.min(height*.708,6.109);
 // Outside the longest shading blade and its return. A plate inside the
 // blade plane would cut through the characters from street height.
 e.box(ax,signY,.497,sw+.151,sh+.152,.294,ink,'metal');
 tag(e,vertical,ax,signY,.657,sw,sh,.167);
 if(!lod)for(const k of [-1,1]){
   e.box(ax+k*(sw*.5+.029),signY,.641,.053,sh+.109,.08,book?sand:steel,'metal');
   e.box(ax,signY+k*(sh*.5+.031),.593,sw+.171,.045,.218,book?sand:steel,'metal');
   e.box(ax,signY+k*sh*.371,.283,sw*.661,.113,.208,frame,'metal');
 }
 if(lod)return;
 for(let j=0;j<(book?5:3);j++){
   const u=ax+span*(.28-.56*j/(book?4:2));
   e.box(u,cy,.202,.088,height+.09,.161,book?0xac7849:steel,'metal',.409);
 }
 if(book){
   const n=Math.max(4,Math.round(length/2.82));
   for(let j=0;j<=n;j++)e.box(x+length*(j/n-.5),cy,.208,.086,height,.492,c.base,'metal',.381);
 }else{
   for(let j=0;j<Math.min(count,5);j++){
     const y=4.5+(j+.802)*floorPitch;
     e.box(x,y,.135,length,.072,.321,steel,'metal',0,0,-.314);
   }
 }
}
const zincTone=0x879ba3;
function hood(p,x,y,w,c,lod){
 p.box(x,y,.219,w,.142,.358,c,'metal',0,0,.112);
 if(lod)return;
 p.box(x,y-.119,.383,w+.043,.132,.036,ink,'metal');
 for(const k of [-1,1])p.line([x+k*w*.401,y-.431,.078],[x+k*w*.401,y-.114,.314],.029,steel,'metal',true);
 p.box(x,y-.091,.234,w*.611,.048,.066,0xa68058,'lit');
}
function rearStrip(b,c){
 const {seed,id,width:w,d,lod,trim,base}=c;
 const p=b.at(0,0,-d+.399,pi),r=seeded(seed*1173+id*61);
 const s=(Math.abs(seed)+1)%2?-1:1;
 const chosen=c.serviceMount?-1:s;
 const x=chosen*w*.169;
 if(c.serviceMount==='exit')return;
 if(id===0||id===1||id===4||id===6){
   const width=Math.min(w*.113,2.384);
   archiveBay(p,x,1.939,width,1.624,base,id===1?'foundry':id===0?'lobby':id===6,lod);
 }else{
   hood(p,-.318*w,3.045,2.688,base,lod);
   if(!lod){
     p.box(x,1.64,.093,1.371,2.163,.158,frame,'metal');
     tag(p,id===5?37:16+id,x,1.687,.181,1.209,1.873,.104);
     p.box(x,.573,.163,1.434,.151,.164,silver,'metal');
   }
 }
 if(!lod&&!c.serviceMount){
   const t=-chosen*w*.183;
   p.box(t,2.097,.121,.714,.763,.179,dark,'metal');
   tag(p,8+id,t,2.111,.219,.632,.647,.118);
   const y=3.547+r()*.16;
   p.box(t,y,.113,Math.min(w*.186,2.366),.071,.112,trim,'metal');
   p.box(t+.276,(y+2.477)*.5,.114,.051,y-2.477,.055,steel,'metal');
 }
}
function openInterval(c,s){
 const d=c.depth,blocked=[
  [-s*.301*d,1.792],[s*.301*d,1.498],
  [-s*(c.id===0?.066:.062)*d,c.id===0?Math.min(2.16,d*.0895+.14):.471]
 ];
 for(const o of flankSchedule(c,s)){
   if(o.post!==null)blocked.push([o.post,.124]);
   if(o.print)blocked.push([o.u,.683]);
 }
 const spans=blocked.map(([x,w])=>[x-w,x+w]).sort((a,b)=>a[0]-b[0]);
 const edge=d*.381;
 let x=-edge,winner=null,score=-1;
 for(const [u,v] of [...spans,[edge,edge]]){
   const width=Math.min(u,edge)-x;
   if(width>1.279){
     const px=x+width*.5;
     const rank=Math.min(width,2.74)-Math.abs(px/d-s*.099)*2.64;
     if(rank>score){score=rank;winner={x:px,w:Math.min(width-.338,2.582)};}
   }
   x=Math.max(x,v);
 }
 return winner;
}
// Framed side bays are deliberately not repeated per floor. Map the one
// service or balcony stack to the physical upper wall's procedural grid.
function upperStack(b,c,s){
 const {id,seed,base,trim,lod}=c;
 if(lod===2||s===1&&(id===3||id===6))return;
 const part=c.parts[0];if(!part)return;
 const partAtSide=id===2?(s===1?c.parts[1]:c.parts[0]):part;
 const {x,width,front,back,count}=partAtSide;
 const span=front-back,n=grid(id,span).n,cell=span/n;
 const sw=grid(id,span).ww*cell,cellH=grid(id,span).hh*floorPitch;
 const k=Math.abs(seed*23+id*17+s);
 const select=k%2===0?Math.floor(n*.54):Math.floor(n*.42);
 const px=((select+.5)/n-.5)*span;
 const p=b.at(x+s*(width*.5+.011),0,(front+back)*.5,s*Q);
 const rows=id===2?[0,2,3]:id===4?[1,3]:[k%2,2+k%2];
 const noSideView=s===1&&id===2&&c.levels>11;
 for(const j of rows){
   if(j>=count||noSideView)continue;
   const y=4.5+floorPitch*(j+.502),bottom=y-cellH*.5,top=y+cellH*.5;
   if(id===2||id===0){
     const home=id===2,w=Math.min(sw+.293,3.061);
     p.box(px,bottom-.128,.296,w+.19,.237,.766,home?c.wall:trim,'metal');
     p.box(px,bottom+.328,.629,w,.47,.162,base,'ribs');
     p.box(px,bottom+.636,.636,w+.106,.079,.193,c.wall,'ceramic');
     if(!lod){
       for(const sign of [-1,1]){
         p.box(px+sign*w*.478,bottom+.312,.356,.064,.647,.688,steel,'metal');
         p.box(px+sign*w*.449,top-.261,.389,.049,.511,.415,frame,'metal');
       }
       if(!home||j%2===0){
         p.box(px,bottom+.554,.439,w*.973,.188,.293,0x9e5a3a,'paint');
         for(let m=0;m<5;m++)bush(p,1,px+w*(m/5-.41),bottom+.794+.083*Math.sin(k*m),.47,
            w*.331,.687,.582,m%2?0x637c39:0x3d7047,m*1.832);
       }else{
         p.box(px,top-.143,.514,w,.038,.043,steel,'metal');
         for(let j=0;j<3;j++){
           const light=j===1?0x7ba2ab:j===0?0xc5c2ac:0xbe6c57;
           p.box(px+(j-1)*w*.287,top-.471,.511,w*.232,.627,.044,light,'paint',.136*(j-1));
         }
       }
     }
   }else if(id===1||id===4){
     const tint=id===4?0x95423c:0x315147;
     p.box(px,top+.218,.328,sw+.272,.093,.776,tint,'paint',0,0,.254);
     p.box(px,top+.067,.688,sw+.274,.18,.061,tint,'metal');
     if(!lod)for(const k of [-1,1])p.line([px+k*sw*.374,top-.202,.069],
       [px+k*sw*.374,top+.104,.614],.024,steel,'metal',true);
   }else if(id===5){
     // Keep the blue transit canopy clean. Glazed panels are now broken
     // by piers at the existing mullions, independent of the shop fascia.
     for(const k of [-1,1])p.box(px+k*cell*.479,y,.174,.169,cellH+.624,.361,steel,'metal');
   }else if(!lod){
     for(const k of [-1,1])p.box(px+k*cell*.408,y,.117,.087,cellH+.216,.284,trim,'metal',-.281);
   }
 }
}
function rearCore(b,c){
 const {id,H,lod,levels,seed,width:w,back,base,trim}=c;
 const library=id===6,office=id===3,home=id===2;
 if(!library&&!office&&!home)return;
 const x=(office?.398:library?.409:0)*w,reach=office?.187:library?.271:.046;
 const p=b.at(x,0,back-reach,pi);
 const h=(levels-1)*floorPitch,span=(home?.119:.112)*w;
 // The service shaft continues round the back instead of ending in an
 // unbroken dark slab. Keep a narrower strip behind the escape stair.
 p.box(0,4.503+h*.5,.042,span,h,.084,faceMeta(home?2:3,levels-1,seed+164),blockWall());
 if(lod===2)return;
 for(const k of [-1,1])p.box(k*(span*.5+.061),4.511+h*.5,.091,.121,h+.166,.221,trim,'metal');
 const count=Math.min(12,levels-1);
 for(let j=0;j<count;j+=lod?3:1){
   const y=4.5+floorPitch*j;
   p.box(0,y+.073,.179,span+.386,.135,.419,base,'metal');
   if(!lod&&!home&&j%3===1){
     const u=(seed+j)%2?-.284:.274;
     p.box(span*u,y+1.648,.154,span*.329,2.379,.164,trim,'ribs');
     p.box(span*u,y+1.628,.238,span*.237,2.313,.069,frame,'metal');
   }
 }
}
export function sideDepth(b,c){
 const {id,seed,depth:d,width:w,mid,lod,base,trim}=c;
 galleryWing(b,c);
 rearCore(b,c);
 if(lod===2)return;
 rearStrip(b,c);
 for(const s of [-1,1]){
   const side=b.at(s*(w*.5+.019),0,mid,s*Q);
   const key=Math.abs(seed+id*7+s);
   const primary=s===((id+seed)%2===0?1:-1);
   upperStack(b,c,s);
   const gap=openInterval(c,s);
   if(primary)hood(side,s*.299*d,2.663,2.468,key%2?base:trim,lod);
   if(!gap)continue;
   const {x,w:width}=gap;
   if(primary){
     if(id===5){
       const a=Math.min(width,1.698);
       side.box(x,1.864,.138,a,2.329,.18,base,'metal');
       tag(side,37,x,1.899,.238,a-.121,2.145,.211);
     }else if(id===2||id===0||id===6){
       archiveBay(side,x,1.797,width,1.879,base,id===2?'wash':id===0?'lobby':true,lod);
     }else{
       const a=Math.min(width,1.589);
       side.box(x,1.901,.123,a,2.239,.167,ink,'metal');
       tag(side,24+id,x,1.939,.216,a-.13,2.087,.19);
     }
   }else if(!lod){
     const a=Math.min(width,1.451);
     side.box(x,1.912,.086,a,1.857,.149,base,'metal');
     tag(side,33,x,1.891,.169,a-.134,1.689,.017);
     side.box(x,2.884,.141,a+.146,.098,.21,trim,'metal');
     if(key%3)hood(side,x,3.111,a+.164,base,0);
     for(let j=0;j<4;j++)side.box(x,1.241+j*.373,.211,a-.067,.033,.116,steel,'metal');
   }
 }
}

