import {Front,PI,TAU,pale,chalk,bronze,brass,cream,red,smoke,dark,frame,silver,ice,green} from './geometry.js';
import {shopWindow} from './products.js';
import {signature} from './identity.js';

const styles={
 atelier:{
   main:0x6d2939,trim:0x452534,edge:0xc1986d,plinth:0x332d37,wall:0xe3d2b6,accent:0xd2814b,
   dark:0x221f2a,lamp:0xffda96,post:[10.361,13.651],entry:[-3.962,.961],
   rooms:[[-13.652,-8.716,2],[-8.716,-3.962,0],[.961,5.989,1],[5.989,10.361,3]]
 },
 grocer:{
   main:0x185945,trim:0x187857,edge:0xd7c394,plinth:0x194d40,wall:0xf1e8cb,accent:0xf19624,
   dark:0x10362e,lamp:0xffd38d,post:[-13.652,-10.13],entry:[-.416,4.172],
   rooms:[[-10.13,-5.665,2],[-5.665,-.416,0],[4.172,9.274,1],[9.274,13.652,3]]
 },
 lounge:{
   main:0x23375f,trim:0x143f7b,edge:0x7cbfc7,plinth:0x1a2a46,wall:0x99b2c5,accent:0xeb603c,
   dark:0x101e34,lamp:0x93ece0,post:[9.893,13.652],entry:[-5.367,-.756],
   rooms:[[-13.652,-9.612,3],[-9.612,-5.367,1],[-.756,4.584,0],[4.584,9.893,2]]
 }
};
function threshold(b,w,c){
 const l=b.lod,key=b.kind+'/';
 b.art(key+'left',0,1.962,.142,w-.087,3.281,0xbeb4a2);
 if(l===2){
   b.face(0,1.913,.676,.063,3.299,c.edge,'metal');return;
 }
 b.box(0,.031,.59,w-.036,.059,.899,c.plinth,'stone');
 const half=1.321,ret=w*.5-half,d=.433,angle=Math.atan2(d,ret);
 for(const k of [-1,1]){
   const x=k*half*.494;
   b.glass(x,1.819,.534,half-.068,3.404);
   b.box(k*(half-.024),1.842,.561,.115,3.659,.153,c.edge,'brass');
   b.box(k*.043,1.839,.558,.068,3.666,.123,c.trim,'metal');
   b.box(x,.169,.574,half,.172,.127,c.plinth,'metal');
   b.glass(k*(half+ret*.5),1.933,.748,Math.hypot(ret,d)-.076,3.487,-k*angle);
   b.box(k*(half+ret*.5),.181,.753,Math.hypot(ret,d),.219,.134,c.plinth,'stone',-k*angle);
   if(!l){
     b.rod(k*.193,1.361,.789,.036,1.082,c.edge,'brass');
     for(const sign of [-1,1])b.rod(k*.193,1.369+sign*.441,.68,.028,.261,c.edge,'brass',PI/2);
     b.box(x,1.117,.577,half-.179,.044,.019,c.wall,'paint');
     b.box(x,1.208,.577,half-.179,.019,.021,c.accent,'paint');
     b.box(x,3.201,.589,half-.169,.091,.131,c.trim,'metal');
     b.box(x,3.287,.603,.331,.164,.111,c.edge,'metal');
   }
 }
 b.box(0,3.621,.651,w+.17,.189,.772,c.trim,'ribs');
 b.box(0,3.521,.889,w-.273,.071,.144,c.lamp,'lit');
 if(!l){
   b.box(0,3.479,.743,.378,.19,.197,c.dark,'rubber');
   b.box(0,.071,.826,2.588,.024,.461,c.dark,'rubber');
   for(let j=0;j<4;j++)b.face(0,.087,.654+.104*j,2.476,.022,c.edge,'brass',0,-PI*.5);
   for(const k of [-1,1]){
     b.box(1.399*k,1.048,.714,.063,1.672,.077,c.dark,'rubber');
     b.face(1.398*k,1.729,.755,.043,.082,c.lamp,'lit');
     b.box(k*1.323,2.522,.591,.167,.377,.111,c.edge,'brass');
     b.disc(k*1.323,2.63,.659,.031,.034,silver,'metal',8);
   }
   b.disc(0,3.48,.856,.041,.041,c.lamp,'lit',8);
   b.art(key+'menu',.946,1.564,.591,.431,.343);
   b.art(key+'sign',0,2.703,.162,w*.716,.466,0xf4e1d8);
   b.box(-1.42,1.247,.718,.138,.541,.117,c.plinth,'metal');
   b.face(-1.42,1.359,.783,.113,.051,c.lamp,'lit');
 }
}
function campaign(b,c){
 const l=b.lod,name=b.kind+'/';
 const w=c.post[1]-c.post[0],x=(c.post[1]+c.post[0])*.5;
 const p=b.at(x,0,0);
 b.feature(x,7.686,board=>{
   board.art(name+'poster',0,-2.831,.956,2.862,3.578);
   board.art(name+'logo',0,.602,l===2?.819:.848,1.773,1.773);
 },false);
 if(l===2){
   p.box(0,4.699,.457,w,9.139,.694,c.main,'ribs');
   p.art(name+'menu',0,1.654,.819,1.992,1.262);return;
 }
 p.box(0,4.733,.461,w,9.416,.739,c.main,b.kind==='grocer'?'ceramic':'ribs');
 p.box(0,.331,.756,w,.644,.507,c.plinth,'stone');
 p.box(0,4.853,.836,w-.271,4.478,.224,c.trim,'metal');
 p.art(name+'menu',0,1.662,.848,w*.58,1.141);
 for(const k of [-1,1]){
   p.box((w*.5-.112)*k,4.701,.884,.134,9.192,.207,c.edge,'brass');
   p.box(0,4.842+k*2.229,.954,w-.218,.099,.17,c.edge,'metal');
   if(!l){
     p.box(k*(w*.5-.33),1.683,.864,.053,1.288,.073,c.lamp,'lit');
     p.box(k*(w*.5-.219),8.153,.881,.088,1.719,.112,c.edge,'metal');
     for(const j of [-1,1])p.disc(k*(w*.5-.113),4.892+j*1.933,1.027,.031,.059,cream,'metal',6);
   }
 }
 p.box(0,7.211,1.129,w-.117,.167,.804,c.trim,'metal');
 p.box(0,7.102,1.407,w-.331,.067,.097,c.lamp,'lit');
}
function upper(p,w,c,left,count){
 const l=p.lod,kind=p.kind;
 const top=9.211,low=4.671,h=top-low,y=(top+low)*.5;
 const width=w/count;
 if(l===2){
   p.art(kind+'/bar',0,y,.698,w,h,0xb6b7bc);
   p.face(0,8.708,.713,w,.091,c.lamp,'lit');
   p.face(0,8.413,.719,w,.134,c.edge,'metal');
   for(let j=1;j<count;j++)p.face(w*(j/count-.5),y,.722,.218,h,c.wall,'stone');
   return;
 }
 p.box(0,low+.21,.699,w,.473,.646,c.main,'metal');
 p.box(0,top-.236,.754,w,.435,.54,c.trim,'ribs');
 p.face(0,y,.132,w,h,c.dark,'metal');
 for(let j=0;j<count;j++){
   const X=w*((j+.5)/count-.5);
   const accent=(j+(left?0:1))%3===1;
   p.art(kind+'/bay'+((j+(left?1:3))%4),X,6.942,.151,width-.086,3.949,accent?0xbbb4ab:0xa9b6c5);
   if(l){
     p.face(X,7.962,.565,width-.136,.106,c.trim,'metal');
     p.face(X,8.714,.453,width-.348,.146,c.lamp,'lit');
   }else{
     p.box(X,7.962,.438,width-.136,.119,.351,c.trim,'metal');
     p.box(X,8.714,.298,width-.348,.157,.274,c.lamp,'lit');
   }
   if(l===0){
     p.box(X,5.784,.344,width-.207,.153,.366,c.edge,'metal');
     p.box(X-width*.142,6.972,.523,.061,3.996,.078,c.trim,'metal');
     if(accent||kind==='grocer'){
       for(let k=0;k<5;k++)p.box(X,8.559-k*.218,.526,width-.19,.096,.371,kind==='lounge'?c.edge:c.wall,'metal',0,0,-.218);
     }else{
       p.box(X+.679,7.847,.47,.053,1.777,.057,c.dark,'metal');
       p.box(X+.679,7.082,.478,.607,.273,.246,c.trim,'brass');
       p.box(X+.679,6.923,.496,.553,.062,.257,c.lamp,'lit');
       p.box(X-.174,5.655,.469,2.131,.216,.314,c.edge,'wood');
     }
   }
 }
 p.glass(0,6.943,.667,w-.134,4.316);
 for(let j=0;j<=count;j++){
   const x=w*(j/count-.5);
   p.box(x,6.997,.689,.137,4.314,.397,c.wall,'ceramic');
   if(!l)p.box(x,6.993,.922,.053,4.164,.074,c.edge,'brass');
 }
 p.box(0,8.142,.714,w,.087,.169,c.trim,'metal');
 if(!l)p.box(0,8.232,.732,w,.041,.136,c.edge,'brass');
}
function windowFrame(b,c,x){
 const l=b.lod;
 if(l===2){
   b.face(x,2.08,.812,.247,4.118,c.wall,'ceramic');return;
 }
 b.box(x,1.976,.924,.278,3.942,.309,c.wall,'quartz');
 b.box(x,.366,.941,.324,.713,.316,c.plinth,'slate');
 if(!l){
   b.box(x,2.249,1.081,.088,2.947,.031,c.edge,'brass');
   b.box(x,.755,.968,.297,.066,.264,c.edge,'brass');
   b.box(x,3.671,.904,.31,.166,.344,c.trim,'metal');
 }
}
export function drawFront(kind,lod){
 const c=styles[kind],b=new Front(kind,lod);
 const [e0,e1]=c.entry,portal=(e1+e0)*.5;
 // Twelve-centimetre back wall, up to eighty centimetres of optically
 // useful recess, and a separate skin over the original tower's plinth.
 b.box(0,4.777,.091,27.974,9.531,.058,c.dark,'ribs');
 b.box(0,9.357,.517,27.979,.379,.884,c.wall,'stone');
 b.box(0,9.113,.734,27.959,.128,.662,c.edge,'metal');
 b.box(0,4.33,.517,27.916,1.087,.806,c.main,kind==='grocer'?'ceramic':'ribs');
 for(const k of [-1,1]){
   b.box(k*13.776,4.724,.568,.391,9.401,1.013,c.wall,'stone');
   if(lod<2)b.box(k*13.776,4.914,1.066,.133,8.832,.051,c.edge,'brass');
   if(!lod){
     const p=b.at(13.96*k,0,.564,k*PI*.5);
     p.face(0,4.681,.019,.79,9.218,c.plinth,'slate');
     p.face(0,4.617,.024,.334,8.694,c.edge,'brass');
     for(const sign of [-1,1])p.face(sign*.289,4.722,.029,.063,8.633,c.wall,'paint');
     for(const y of [.389,3.679,4.927,8.978])p.face(0,y,.036,.842,.054,c.lamp,'lit');
   }
 }
 const seams=new Set([e0,e1]);
 for(const [a,z,i] of c.rooms){
   const w=z-a,p=b.at((a+z)*.5,0,0);
   shopWindow(p,w,c,i);
   seams.add(a);seams.add(z);
 }
 threshold(b.at(portal,0,0),e1-e0,c);
 for(const x of seams)if(Math.abs(x)<13.5)windowFrame(b,c,x);
 const from=c.post[0]<0?c.post[1]:-13.624,to=c.post[0]<0?13.624:c.post[0];
 const mid=(from+to)*.5;
 for(const [j,[a,z]] of [[from,mid],[mid,to]].entries())upper(b.at((a+z)*.5,0,0),z-a,c,j===0,3);
 campaign(b,c);
 signature(b,c,from,to,portal);
 return b.finish();
}
