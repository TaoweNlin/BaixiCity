import * as T from 'three';
import {PI,TAU,seeded,arch,lathe} from './forge.js';
import {D,coal,ink,paper,white,bone,wood,brass,amber,silver,moss,frame,plant,cafeChair,cafeTable,
 mug,toGo,pendant,rackLamp} from './fixtures.js';
import {cake,bun,berry,basket,baguette,croissant,tray} from './pastries.js';
const crust=0xc57a35,biscuit=0xffcd86,green=0x32685d,red=0xd85837,rose=0xe26d7a;
let sheet=null;
function coldGlass(){
 if(sheet)return sheet;
 const g=new T.BufferGeometry(),p=[],uv=[],ix=[];
 for(let j=0;j<=9;j++)for(let k=0;k<=1;k++){
   const t=j/9;
   const Y=1.-(1.-t)**2.176;
   const Z=.5-.092*t-.935*t**3.216;
   const a=p.length/3;
   p.push(k-.5,Y-.5,Z);uv.push(k,t);
   if(j&&k)ix.push(a-3,a-2,a,a-3,a,a-1);
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
 sheet=g;return g;
}
export function pastryCase(b,x,z,w=3.888,yaw=0){
 const p=b.at(x,0,z,yaw);
 p.soft(0,.294,0,w,.526,1.181,.036,green,'porcelain');
 p.box(0,.163,.592,w-.24,.194,.045,D,'grille');
 p.box(0,.563,.026,w+.006,.098,1.182,brass,'brass');
 p.box(0,.996,-.516,w-.016,.887,.116,0x73523b,'oak');
 p.box(0,1.472,-.344,w+.011,.054,.447,green,'enamel');
 p.box(0,1.417,-.211,w-.229,.028,.384,0xffdfb6,'lamp',0,0,0,.776);
 if(b.l===2)return;
 p.push(coldGlass(),0,1.018,.019,w-.009,.878,1.151,0xb3dfd7,[.119,.068,0,0],0,0,0,0,null,'glass');
 for(let j=0;j<3;j++){
   const y=.591+j*.277,z=.23-.147*j;
   p.box(0,y,z,w-.127,.038,.503,0xd5ac72,'oak');
   p.box(0,y+.018,z+.241,w-.089,.041,.056,brass,'brass');
   p.box(0,y-.03,z+.158,w-.249,.036,.039,paper,'lamp',0,0,0,.697);
   if(!b.l)for(let k=-1;k<=1;k++)tray(p,k*1.197,y+.022,z,1.058,.351,Math.abs(j+k+1)%3,13+j+k);
   else for(let k=-3;k<=3;k++)p.box(.489*k,y+.142,z,.361,.207,.309,[biscuit,rose,green][j],'icing');
 }
 for(const k of [-1,0,1]){
   const side=p.at(k*(w*.5-.043),0,0);
   if(k!==0){
     side.box(0,.888,-.411,.079,1.115,.103,brass,'brass');
     side.pane(0,.938,.012,.889,.738,.162,k*PI*.5);
   }
   const rail=[];
   for(let j=0;j<=9;j++){
     const t=j/9;
     rail.push([0,.579+.878*(1.-(1.-t)**2.176),.019+1.151*(.5-.092*t-.935*t**3.216)]);
   }
   side.bend(rail,k===0?.014:.027,brass,'brass',0,11,5);
 }
 if(!b.l){
   frame(p,'bakeryHead',0,.354,.619,1.187,.287,brass,.342,false,.016);
   p.shade(0,.024,.196,w+.721,1.779,.4,0,-PI*.5,.81);
   p.soft(1.274,1.52,-.366,.893,.071,.341,.022,wood,'oak');
   for(let j=0;j<3;j++){
     const X=.988+j*.269;
     p.box(X,1.667,-.334,.224,.232,.208,[red,green,biscuit][j],'canvas');
     p.print('sweet'+j,X,1.667,-.223,.18,.18,.052);
   }
 }
}
export function oven(b,x,z,yaw,t){
 const p=b.at(x,0,z,yaw);
 p.soft(0,.374,0,2.239,.681,.759,.046,0x6a685f,'steel');
 p.box(0,1.492,-.252,2.16,1.771,.142,0x492d1c,'enamel');
 p.box(0,2.426,.009,2.268,.283,.859,silver,'steel');
 p.box(0,2.418,.451,1.791,.198,.037,D,'grille');
 for(const side of [-1,1])p.box(side*1.014,1.49,.061,.214,1.741,.687,0xc3c2ad,'steel');
 for(let i=0;i<2;i++){
   const y=.763+i*.792;
   p.box(0,y,.098,1.99,.151,.688,0xbab7a5,'steel');
   p.box(0,y+.439,-.164,1.826,.719,.066,0x834121,'brick',0,0,0,.232);
   p.box(0,y+.665,.083,1.761,.062,.572,0xff863a,'lamp',0,0,0,1.53);
   p.box(0,y+.112,.054,1.643,.053,.331,0x653c22,'steel');
   p.pane(0,y+.409,.361,1.872,.594,.143);
   p.cylinder(0,y+.564,.436,.037,1.744,D,'enamel',11,0,PI*.5);
   if(b.l)continue;
   for(const k of [-1,1])p.box(.801*k,y+.569,.383,.091,.125,.113,silver,'chrome');
   for(let j=0;j<5;j++){
      const X=(j-2)*.292;
      if(i===0)bun(p,X,y+.138,.054,.243,j);
      else croissant(p,X,y+.142,.048,.249,.128,j*.088);
   }
   p.glow(0,y+.484,.377,1.71,.451,0xff943d,.081,0,0,.69);
 }
 if(b.l)return;
 for(let j=-1;j<=1;j++){
   const X=.669*j;
   p.box(X,.391,.401,.641,.461,.048,0x353936,'grille');
   if(j===0)p.print('pos2',X,.401,.431,.469,.389,.617,0,0,0,white,true);
   else{
     p.cylinder(X,.437,.446,.117,.079,D,'enamel',14,PI*.5);
     p.cylinder(X,.437,.492,.092,.038,silver,'chrome',14,PI*.5);
     p.box(X,.481,.516,.019,.083,.012,red,'paint',0,0,.236);
   }
 }
 p.box(0,2.691,-.099,1.411,.357,.731,0xc2c5b6,'steel');
 p.box(0,3.223,-.131,.713,.741,.633,0x95a099,'ripple');
}
function pastryIsland(b,t,seed){
 const p=b.at(3.119,0,-4.374);
 p.soft(0,.473,0,1.999,.881,.872,.063,t.accent,'ripple');
 p.soft(0,.942,0,2.131,.083,.968,.027,0xf0d1a2,'oak');
 p.box(0,.867,.442,1.936,.043,.043,brass,'brass');
 p.print('special',0,.488,.443,1.226,.307,.173);
 if(b.l){
   for(const s of [-1,1])p.box(.512*s,1.065,0,.868,.151,.647,s===1?biscuit:bone,'canvas');
   return;
 }
 tray(p,-.46,.987,.087,.903,.573,1,seed);
 tray(p,.508,.987,.083,.931,.561,2,seed+16);
 for(const s of [-1,1]){
   const X=s*.936;
   p.box(X,1.162,-.339,.046,.434,.053,brass,'brass');
   p.box(X,1.369,-.191,.043,.043,.411,brass,'brass',0,.201);
 }
 p.pane(0,1.331,-.151,1.918,.489,.092,0,-PI*.5+.182);
 p.shade(0,.026,0,2.808,1.682,.38,0,-PI*.5,.767);
}
function breadWindow(b,t,seed){
 const p=b.at(-3.539,0,-.878);
 p.soft(0,.574,0,3.841,1.079,.807,.039,t.wood,'oak');
 p.box(0,1.12,0,3.866,.071,.855,wood,'oak');
 for(const s of [-1,1]){
   p.box(0,.598,.408*s,3.653,.868,.078,t.accent,'ripple');
   p.at(0,.663,.451*s,s===1?0:PI).print('fresh',0,0,0,2.783,.336,.257);
 }
 if(b.l){
   for(let j=-1;j<=1;j++)p.box(1.077*j,1.264,.041,.846,.247,.573,crust,'crumb');
   return;
 }
 const r=seeded(seed+88);
 for(const j of [-1,0,1]){
   const X=1.186*j;
   if(j===1)tray(p,X,1.159,.023,1.083,.654,1,seed+51);
   else{
     basket(p,X,1.163,.016,.316);
     for(let i=-1;i<=1;i++)baguette(p,X+i*.147,1.288,.043-.088*r(),.143,.55+.143*r(),.792*i+.031,.173+.273*r());
     for(const side of [-1,1]){
       p.box(X+side*.398,1.31,.094,.168,.307,.161,0xd9bb86,'canvas');
       p.print('sweet'+(side===1?2:1),X+side*.398,1.325,.182,.142,.146,.044);
     }
   }
 }
 const q=b.at(-5.67,0,-3.986,PI*.5);
 frame(q,'wheat',-.17,2.516,.038,1.623,1.726,t.trim,.197);
 for(const k of [-1,1])q.box(k*1.17,2.437,.023,.171,1.898,.229,wood,'oak');
}
function rearKitchen(b,t,seed){
 const p=b.at(.018,0,-8.47);
 const x=-1.234;
 frame(p,'breadMenu',x,2.256,.127,2.239,2.089,t.base,.311,true);
 frame(p,'bakery',1.587,2.344,.156,1.841,1.889,wood,.189);
 for(const s of [-1,1]){
   const X=s*3.771,q=p.at(X,0,.044);
   q.shape(arch(b.l,.86),0,2.881,.062,2.17,.873,.239,t.wash,'plaster');
   for(const side of [-1,1])q.box(.997*side,1.739,.077,.193,1.483,.186,t.wash,'plaster');
   for(let j=0;j<3;j++){
     const y=1.221+.488*j;
     q.box(0,y,.172,1.78,.061,.466,wood,'oak');
     if(b.l)continue;
     rackLamp(q,0,y+.362,.138,1.574,t.beam);
     for(let i=0;i<5;i++){
       const Z=(i-2)*.315;
       if((i+2*j)%4===1)bun(q,Z,y+.032,.302,.182,seed+i);
       else{
         q.box(Z,y+.217,.212,.256,.366,.229,i%2?t.wash:t.accent,'canvas');
         q.print('sweet'+(i+j)%4,Z,y+.229,.331,.201,.198,.064);
       }
     }
   }
 }
 if(b.l)return;
 const rack=b.at(-5.362,0,-7.162,PI*.5);
 for(const x of [-.734,.734])for(const z of [-.28,.28])rack.cylinder(x,1.083,z,.031,2.142,silver,'steel',9);
 for(let j=0;j<5;j++){
   const y=.257+j*.398;
   rack.box(0,y,0,1.593,.049,.669,0x878886,'steel');
   for(let k=0;k<5;k++)bun(rack,(k-2)*.289,y+.028,.017,.213,j);
 }
 rack.box(0,2.12,0,1.614,.129,.679,t.accent,'enamel');
 for(let i=0;i<5;i++){
   const X=-.41+.551*i;
   p.box(X,1.108,.379,.437,.315,.226,i%2?t.accent:t.wash,'canvas');
   p.print('sweet'+i%4,X,1.134,.498,.239,.218,.076);
 }
}
function seating(b,t,seed){
 cafeChair(b,3.783,-2.297,0,t.accent,.468);
 cafeChair(b,4.709,-1.375,-PI*.5,t.base,.468);
 cafeTable(b,3.783,-1.381,.449,.747,t.wood);
 if(b.l)return;
 mug(b,3.604,.747,-1.343,.081,t.accent,0xebceac);
 b.cylinder(3.878,.759,-1.357,.157,.024,bone,'ceramic',19);
 cake(b,3.878,.772,-1.358,.104,2);
 plant(b,5.172,.022,-2.487,.889,t.base,seed);
 frame(b.at(5.674,0,-1.746,-PI*.5),'wheat',0,2.04,.118,1.276,1.843,brass,.163);
}
function cakeStand(b,x,y,z,t,id){
 const p=b.at(x,y,z);
 p.cylinder(0,.018,0,.154,.036,brass,'brass',14);
 p.cylinder(0,.051,0,.032,.098,t.trim,'brass',9);
 p.cylinder(0,.118,0,.223,.046,bone,'ceramic',23);
 cake(p,0,.141,0,.111,id);
 if(b.l)return;
 const glass=lathe('蛋糕罩',[[0,.987],[.068,.993],[.629,.956],[.756,.894],[.847,.711],[.93,.532],[.97,.276],[1,0]],19);
 p.push(glass,0,.295,0,.407,.304,.407,0xbae2ea,[.085,.076,0,0],0,0,0,0,null,'glass');
 p.cylinder(0,.475,0,.039,.067,brass,'brass',11);
 p.ring(0,.157,0,.201,.009,silver,'chrome',PI*.5);
}
export function bakery(b,plan,seed){
 const t=plan.theme;
 if(b.l===2){
   frame(b,'bakeryHead',0,2.336,-8.457,4.723,1.17,t.base,.647,true);
   return;
 }
 rearKitchen(b,t,seed);
 seating(b,t,seed);
 pastryCase(b,-4.768,-3.684,3.888,PI*.5);
 breadWindow(b,t,seed);
 oven(b,5.293,-4.39,-PI*.5,t);
 pastryIsland(b,t,seed);
 for(let j=0;j<3;j++)cakeStand(b,1.693+.621*j,1.024,-6.166,t,j);
 if(b.l)return;
 const x=-1.732,y=1.024;
 toGo(b,x,y,-5.977,t);
 b.cylinder(x-.36,1.042,-6.137,.171,.036,bone,'ceramic',16);
 croissant(b,x-.353,1.063,-6.161,.264,.125,.354);
 frame(b,'exit',-1.657,.591,-5.661,1.067,.428,t.trim,.342);
 plant(b,4.204,1.024,-6.126,.573,green,seed+17);
 for(let j=0;j<3;j++){
   const Y=1.084+j*.127;
   b.soft(3.637,Y,-6.171,.41,.119,.346,.012,j%2?t.base:t.wash,'canvas',j*.061);
   b.print('bakeryEtch',3.616,Y,-5.986,.206,.084,.086);
 }
}

