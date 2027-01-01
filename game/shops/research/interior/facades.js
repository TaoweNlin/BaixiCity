import {PI,TAU,arch,lathe} from './forge.js';
import {brass,D,ink,paper,bone,white,amber,silver,wood,frame,easel} from './fixtures.js';
import {croissant} from './pastries.js';

function canopy(b,x,y,w,d,brand,cream,ribs=13,petals=false){
 const p=b.at(x,y,.116),n=b.l===2?1:b.l===1?7:ribs;
 const pitch=.235,rise=d*Math.sin(pitch),depth=d*Math.cos(pitch);
 const step=w/n;
 for(let i=0;i<n;i++){
   const tint=i%2?cream:brand,X=(i+.5-.5*n)*step;
   p.box(X,-.493*rise,.495*depth,step,.055,d,tint,'canvas',0,pitch);
   p.box(X,-rise-.069,depth,step,.167,.069,tint,'canvas');
   if(petals&&b.l===0)p.cylinder(X,-rise-.136,depth,.485*step,.049,tint,'canvas',14,PI*.5);
 }
 if(b.l===2)return;
 p.cylinder(0,.059,.057,.074,w+.156,D,'steel',12,0,PI*.5);
 for(const side of [-1,1]){
   const X=side*(w*.5-.014);
   p.wire([X,.017,.03],[X,-rise-.03,depth],.031,brass,'brass');
   p.wire([X,-rise-.31,.041],[X,-rise-.074,depth*.893],.024,D);
   if(!b.l){
     p.box(X,-rise-.277,.038,.116,.214,.101,brass,'brass');
     p.cylinder(X,-rise-.293,.092,.03,.049,silver,'chrome',7,PI*.5);
   }
 }
 p.box(0,-rise-.114,depth-.075,w-.149,.045,.054,0xffce93,'lamp',0,0,0,.993);
}
function blade(b,x,y,t){
 const p=b.at(x,y,.772);
 p.cylinder(0,0,0,.536,.149,t.base,'enamel',27,0,PI*.5);
 for(const k of [-1,1]){
   p.sticker(t.id+'Stamp',k*.083,0,0,1.004,1.004,.607,k*PI*.5);
   if(!b.l){
     p.ring(k*.089,0,0,.509,.019,t.trim,'brass',0,PI*.5);
     p.box(0,k*.331,-.435,.083,.071,.637,t.trim,'brass');
     p.box(0,k*.328,-.751,.158,.174,.137,D,'steel');
   }
 }
 if(!b.l)p.ring(0,0,0,.544,.024,t.mark,'lamp',0,PI*.5,0,1.672);
}
function header(b,t,x,y,z,w,h,letters,cap){
 const q=b.at(x,y,z);
 q.soft(0,0,0,w,h,.329,.067,t.base,'enamel');
 if(b.l){
   q.print(t.id+'Head',0,0,.179,w*.686,h*.889,.712);
   return;
 }
 const step=t.id==='vinyl'?.057:.04;
 for(const s of [-1,1]){
   q.box(0,(h*.5-.031)*s,.186,w-.106,step,.127,t.trim,'brass');
   q.box(0,(h*.5-.115)*s,.18,w-.261,.021,.038,t.mark,'lamp',0,0,0,.597);
 }
 q.glyph(letters,0,.092,.287,w*.576,h*.521,.166,t.wash,'lamp',.88);
 q.glyph(cap,.021,-.284,.256,w*.536,h*.106,.047,t.mark,'lamp',.78,{font:'Arial',weight:800});
}
function accent(b,t,side,c){
 const p=b.at(side*5.7,0,.168);
 p.box(0,2.21,0,.548,4.412,.336,c,'enamel');
 p.box(0,.312,.048,.566,.624,.412,t.trim,'brass');
 if(b.l===2)return;
 for(const k of [-1,1]){
   p.box(k*.191,2.396,.201,.047,3.373,.099,t.trim,'brass');
   p.box(k*.191,2.387,.253,.027,3.287,.022,t.beam,'lamp',0,0,0,.813);
 }
 p.box(0,2.034,.208,.231,1.138,.139,D,'enamel');
 p.box(0,2.051,.304,.163,.947,.082,t.beam,'lamp',0,0,0,1.189);
 if(!b.l){
   for(let j=0;j<4;j++)p.box(0,1.633+.263*j,.351,.224,.027,.037,t.trim,'brass');
   p.glow(0,2.123,.397,.579,1.594,t.beam,.124);
 }
}
function cupSign(b,x,y,z,t){
 const q=b.at(x,y,z,-.223,0,.012);
 // A wall-mounted real cup rather than a printed silhouette.
 const bowl=lathe('立体咖啡杯',[[0,.571],[.137,.692],[.381,.843],[.781,.984],[.971,1],[1,.946],[.968,.871],[.793,.834]],24);
 q.cylinder(0,-.285,0,.548,.058,t.trim,'brass',27);
 q.shape(bowl,0,-.049,0,.912,.516,.912,t.wash,'ceramic');
 q.cylinder(0,.154,0,.395,.035,0x6f3822,'tea',21);
 q.ring(.415,-.057,0,.206,.049,t.wash,'ceramic');
 q.sticker('coffeeStamp',0,-.078,.438,.34,.34,.328,0,-.147);
 if(b.l)return;
 for(const j of [-1,0,1]){
   const X=.133*j;
   q.bend([[X,.201,0],[X-.049,.301,.013],[X+.047,.388,.026],[X,.573-(j? .079:0),0]],
     .021,t.mark,'lamp',1.173,13);
 }
 q.glow(0,.319,.181,.951,.792,t.mark,.126);
}
function roast(b,t){
 const p=b.at(0,0,.16);
 p.box(0,3.784,.035,11.428,1.028,.286,0x664229,'oak');
 if(!b.l)for(let i=0;i<61;i++)p.box((i-30)*.184,3.789,.238,.091,1.127,.201,t.wood,'oak');
 header(p,t,-.547,3.772,.383,6.247,1.161,'潮汐焙所','T I D A L    C O F F E E');
 p.box(0,3.192,.483,11.377,.129,.972,t.base,'enamel');
 p.box(0,3.134,.953,11.296,.061,.086,t.trim,'brass');
 for(const side of [-1,1]){
   accent(b,t,side,t.base);
   canopy(b,3.443*side,3.292,3.839,1.171,t.base,t.wash,13);
 }
 if(b.l<2){
   cupSign(b,3.917,3.748,.751,t);
   blade(b,-5.017,3.676,t);
   easel(b,-4.689,.679,'coffeeMenu',t.base,.194);
 }
 if(!b.l){
   for(let j=0;j<3;j++)p.box(-4.348+j*.133,3.761,.363,.062,.419,.067,t.mark,'lamp',0,0,-.304,.471);
   for(const s of [-1,1])for(let i=0;i<3;i++){
     const X=3.436*s+(i-1)*1.473;
     b.box(X,.257,.096,1.396,.257,.082,0x524131,'oak');
     b.box(X,.252,.137,1.226,.174,.066,t.base,'enamel');
   }
 }
}
function record(b,t){
 b.box(.029,3.696,.276,11.622,1.283,.501,D,'grille');
 header(b,t,.061,3.653,.535,5.664,1.147,'针跳唱片','N E E D L E    C L U B');
 b.box(0,3.001,.433,11.97,.227,.974,t.base,'enamel');
 b.box(0,2.929,.911,11.875,.063,.117,t.accent,'lamp',0,0,0,1.318);
 for(const side of [-1,1]){
   accent(b,t,side,t.base);
   b.box(3.451*side,2.778,-.041,4.287,.216,.331,0x8a5799,'enamel');
   b.box(3.455*side,2.709,.099,4.292,.062,.044,t.mark,'lamp',0,0,0,.811);
 }
 const v=b.at(-3.747,3.657,.641,0,0,-.137);
 v.cylinder(0,0,0,.734,.218,0x191c2b,'groove',35,PI*.5);
 v.sticker('audio2',0,0,.119,.743,.743,.621);
 if(b.l<2){
   blade(b,5.026,3.674,t);
   easel(b,4.826,.607,'music',t.trim,-.216);
 }
 if(b.l)return;
 for(let j=0;j<4;j++)v.ring(0,0,.117,.454+.084*j,j%2?.011:.019,j===3?t.mark:t.trim,j===3?'lamp':'steel',0,0,0,j===3?1.384:.113,34);
 v.wire([.679,.443,.151],[.446,.036,.165],.041,silver,'chrome');
 v.wire([.446,.036,.165],[.177,-.132,.171],.037,silver,'chrome');
 v.box(.177,-.152,.167,.172,.092,.079,t.accent,'lamp',0,0,.314,.625);
 for(let k=0;k<15;k++){
   const x=3.126+k*.116,h=.216+.577*Math.abs(Math.cos(k*.629));
   b.soft(x,3.677,.594,.072,h,.071,.021,k%4===0?t.mark:t.accent,'lamp',0,0,0,1.199);
 }
 for(const s of [-1,1]){
   const p=b.at(s*1.311,1.552,.093);
   p.box(0,0,0,.149,2.607,.147,D,'enamel');
   p.box(0,0,.109,.049,2.441,.085,t.trim,'lamp',0,0,0,1.267);
   b.box(s*3.447,.251,.143,4.123,.344,.163,0x202636,'grille');
   for(let i=0;i<7;i++)b.box(s*(2.27+.341*i),.26,.222,.134,.199,.059,i%2===0?t.accent:t.trim,'paint',0,0,.367);
 }
}
function pastry(b,t){
 b.box(0,3.742,.086,11.661,1.361,.274,0xebc58c,'brick');
 header(b,t,0,3.8,.423,4.558,1.134,'灯塔面包','P H A R E    B A K E R Y');
 for(const s of [-1,1]){
   accent(b,t,s,t.accent);
   const p=b.at(s*3.528,0,.11);
   p.shape(arch(b.l,.859),0,2.426,.044,4.212,1.224,.257,t.wash,'plaster');
   p.box(0,.282,.029,4.391,.458,.142,t.accent,'porcelain');
   for(const side of [-1,1])p.box(side*1.961,1.002,.117,.276,1.996,.246,t.wash,'plaster');
   canopy(b,s*3.514,3.547,3.892,1.144,t.base,t.wash,13,true);
 }
 if(b.l===2)return;
 const croissantHolder=b.at(3.579,3.641,.551,0,.616,.066);
 croissant(croissantHolder,0,0,0,1.338,.553);
 blade(b,-4.964,3.755,t);
 easel(b,4.787,.641,'breadMenu',t.accent,-.213);
 if(b.l)return;
 const badge=b.at(-3.044,3.895,.443);
 badge.sticker('bakeryStamp',0,0,.066,.948,.948,.546);
 badge.ring(0,0,.071,.471,.025,t.trim,'brass');
 b.box(0,3.203,.456,3.626,.135,.881,t.accent,'enamel');
 b.box(0,3.149,.847,3.533,.047,.163,t.beam,'lamp',0,0,0,.962);
}
export function facade(b,plan){
 ({coffee:roast,vinyl:record,bakery:pastry})[plan.theme.id](b,plan.theme);
}

