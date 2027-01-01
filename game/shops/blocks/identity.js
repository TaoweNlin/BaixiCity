import {PI,seeded} from '../../library/kit.js';
import {tag} from './signs.js';
import {floorPitch as rise,corner} from './body.js';
import {steel,silver,bronze,dark,pale,light} from './skin.js';
const half=PI*.5;
function terrace(p,x,y,w,d,c){
 const {wall,trim,base,lod}=c;
 p.box(x,y,d*.5,w,.177,d,wall,'paint');
 p.box(x,y+.464,d-.043,w,.627,.089,base,'paint');
 if(lod!==0||y>14.61&&c.levels>7)return;
 p.box(x,y+.939,d-.045,w+.047,.073,.117,silver,'metal');
 p.box(x,y+.045,d+.038,w,.081,.067,trim,'metal');
 for(const s of [-1,1])p.box(x+s*w*.491,y+.473,d*.5,.119,.953,d,wall,'paint');
 for(let j=0;j<6;j++)p.box(x+(j-2.5)*w*.177,y+.79,d-.033,.045,.353,.053,steel,'metal')
}
function cafe(b,c){
 const {width:w,front:f,depth:d,H,levels,lod,wall,trim,base}=c;
 const n=levels>4?levels-2:levels-1;
 const p=b.at(0,0,f),side=b.at(-w*.5,0,f,-half);
 const depth=.891;
 for(let j=0;j<n;j++){
  if(lod===2&&(j!==n-1&&j!==0)||lod===1&&j%2===1)continue;
  const y=4.681+rise*j;
  p.box(-w*.218,y,.464,w*.562,.211,.936,wall,'paint');
  side.box(-d*.253,y,.461,d*.503,.203,.932,wall,'paint');
  if(lod!==2)p.put(corner(),-w*.5,y,0,.929,.201,.932,wall,'paint');
  if(lod!==0)continue;
  p.box(-w*.218,y+.491,.865,w*.561,.599,.085,base,'paint');
  side.box(-d*.251,y+.491,.865,d*.497,.589,.085,base,'paint');
  p.put(corner(),-w*.5,y+.494,0,.882,.614,.882,base,'paint');
  p.box(-w*.218,y+.863,.863,w*.568,.044,.087,bronze,'metal');
  side.box(-d*.251,y+.866,.867,d*.493,.044,.087,bronze,'metal');
  if(j%2===0&&(j<4||levels<=7)){
    for(let k=0;k<6;k++)p.box(-w*.343+k*.257,y+1.567,.758,.093,2.797,.221,trim,'metal',.344);
    for(let k=0;k<4;k++)side.box(-d*.231+k*.221,y+1.623,.729,.086,2.813,.196,trim,'metal',.272)
  }
  terrace(p,w*.284,y,w*.306,1.088,c)
 }
 if(lod===2)return;
 p.box(.096*w,4.381+n*rise*.5,.177,.462,n*rise,.491,base,'paint');
 if(lod===0){
   const t=4.499+n*rise;
   p.box(.383*w,t-.215,.231,w*.213,.426,.516,trim,'metal');
   for(let j=0;j<8;j++)p.box(-.084*w+j*.421,H+.599,-d*.331,.121,.227,d*.497,bronze,'metal');
   for(const s of [-1,1]){
    p.box(.244*w,H+.382,-d*(s>0?.453:.118),w*.379,.073,.087,dark,'metal')
   }
 }
}
function brick(b,c){
 const {width:w,d,front:f,depth:D,levels,H,lod,wall,trim,base}=c;
 const p=b.at(0,0,f),n=Math.max(3,Math.round(w/3.57));
 const m=lod===2?2:n;
 for(let j=0;j<=m;j++){
   const x=w*(j/m-.5);
   p.box(x,H*.5,.049,.376,H,.438,base,'paint');
   if(lod===0){
    p.box(x,.691,.198,.632,1.354,.592,steel,'metal');
    p.box(x,H-.399,.184,.601,.832,.476,trim,'paint');
    p.box(x,H*.483,.286,.187,H*.866,.083,wall,'paint')
   }
 }
 if(lod===2)return;
 p.box(0,H-.047,.118,w+.737,.458,.647,trim,'metal');
 for(let k=1;k<levels-1;k++){
  const y=4.5+k*rise;
  p.box(0,y,.133,w,.169,.339,trim,'metal');
  if(lod===0)p.box(0,y-.148,.141,w,.057,.311,base,'paint')
 }
 if(lod!==0)return;
 const cuts=c.w<26?3:4,span=w/cuts;
 for(let k=0;k<cuts;k++){
  const x=span*(k-(cuts-1)*.5);
  p.box(x,H+1.031,-D*.5,Math.hypot(span,2.18),.173,D+.168,0x51626c,'metal',0,Math.atan2(2.18,span));
  p.box(x+span*.5-.027,H+1.191,-D*.5,.043,1.511,D-.781,0x568599,'paint');
  for(let j=1;j<6;j++)p.box(x+span*.5,H+1.196,-j*D/6,.089,1.74,.105,base,'metal')
 }
 for(let i=0;i<5;i++){
   p.box(w*.34,H+1.391+i*.429,-D+2.192,1.344,.079,1.417,steel,'metal')
 }
 for(const s of [-1,1]){
  const t=b.at(s*w*.5,0,c.mid,s*half);
  for(let j=-2;j<=2;j++)t.box(j*D*.213,H*.5,.148,.327,H,.315,base,'metal');
  t.box(0,H-.09,.077,D,.513,.364,trim,'paint')
 }
}
function home(b,c){
 const {width:w,front:f,depth:D,levels,H,lod,wall,base,trim,lamp}=c;
 const r=seeded(c.seed+787);
 const colors=[0xc8d1dd,0x506789,0xff935d,0x7bad90,0x9b7e81,0xf1e3b6];
 for(let j=0;j<levels-1;j++){
   const y=4.709+j*rise;
   if(lod===2&&j!==0&&j!==levels-2||lod===1&&j%2===1)continue;
   for(const s of [-1,1]){
    const x=s*w*.302,p=b.at(0,0,f-(s===1?.641:0)),width=w*.357;
    if(lod===2)p.box(x,y+.333,.576,width,.662,1.111,wall,'paint');
    else terrace(p,x,y,width,1.258,c);
    if(lod!==0||j>=4&&levels>7)continue;
    for(const v of [-1,1])p.box(x+v*width*.445,y+1.297,.864,.057,2.034,.052,steel,'metal');
    p.box(x,y+2.302,.873,width*.912,.039,.046,silver,'metal');
    if((j+(s===1?1:0)+c.seed)%3!==0){
     for(let k=0;k<4;k++){
      const u=x-width*.293+k*Math.min(.798,width*.199),len=.681+r()*.487;
      const col=r.pick(colors),a=(r()-.5)*.171;
      p.box(u,y+2.252-len*.5,.898,.516,len,.047,col,'paint',a,.034,-.094);
      if(k%2===1)p.box(u,y+2.112,.924,.698,.298,.052,col,'paint',a,-.027,-.027);
      p.box(u-.162,y+2.25,.919,.038,.127,.054,trim,'metal')
     }
    }
   }
   if(lod===0){
     const z=f+.649;
     b.box(0,y+1.493,z,w*.119,1.858,.119,0x244052,'metal');
     for(const s of [-1,1])b.box(0,y+1.484+s*.44,z+.072,w*.108,.774,.056,0x658698,'paint');
     b.box(0,y+.484,z+.136,w*.138,.099,.313,silver,'metal')
   }
 }
 if(lod!==0)return;
 const x=-w*.269,z=c.back+D*.383;
 b.rod(x,H+2.574,z,1.069,1.563,steel,'metal',0,0,true);
 for(let k=0;k<4;k++)b.rod(x,H+1.926+k*.459,z,1.106,.074,silver,'metal',0,0,true);
 for(const s of [-1,1])b.box(x+s*.571,H+1.321,z+.845,.137,1.756,.116,dark,'metal')
}
function office(b,c){
 const {width:w,front:f,depth:D,mid:mid,levels,H,lod,trim,base}=c;
 const p=b.at(0,0,f);
 for(const s of [-1,1]){
  p.box(s<0?-w*.486:w*.282,H*.5,.18,.467,H,.711,base,'metal');
  p.box(s<0?-w*.486:w*.282,H*.503,.547,.076,H-.883,.068,trim,'lit')
 }
 if(lod===2)return;
 for(let j=0;j<levels-1;j++){
  const y=4.631+rise*j;
  if(lod===1&&j%2)continue;
  for(let k=0;k<(lod===0&&(j<6||levels<=8)?4:1);k++){
    p.box(-w*.097,y+k*.247,.369,w*.797,.119,.669,k===0?trim:steel,'metal',0,0,-.216)
  }
  if(lod===0&&(j<5||j%3===0))for(const s of [-1,1]){
   const q=b.at(s<0?-w*.5:w*.5+.017,0,mid,s*half);
   for(let k=0;k<3;k++)q.box(0,y+k*.203,.194,D-.213,.105,.403,k===0?trim:steel,'metal',0,0,-.287)
  }
 }
 if(lod!==0)return;
 for(let i=0;i<9;i++){
   p.box(w*.333+i*w*.0154,H*.524,.071,.097,H*.941,.632,i%3===1?trim:steel,'metal',-.497);
   p.box(w*.333+i*w*.0154,H+.611,.107,.117,1.162,.646,steel,'metal',-.497)
 }
 b.box(w*.488,H*.5,mid,.176,H,.821,trim,'metal')
}
function arcade(b,c){
 const {width:w,front:f,depth:D,mid,levels,H,lod,base,trim}=c;
 const p=b.at(0,0,f);
 tag(p,4,-w*.33,H+1.998,-.735,w*.334,3.102,.581);
 tag(p,20,-w*.431,H*.5+2.274,.999,1.113,Math.min(7.694,H-4.68),.477);
 if(lod===2){
   p.box(w*.391,H*.5+1.43,.723,1.12,H-3.631,.739,0x205b80,'paint');return
 }
 const colors=[0xefa23c,0x236480,0xaa3041,0x105049,0x8b3c49,0x25414c];
 for(let j=0;j<levels-1;j++){
   const y=4.552+rise*j;
   if(lod===1&&j%2===1)continue;
   p.box(0,y,.228,w,.566,.366,base,'metal');
   if(lod===1)tag(p,[4,7,1,0][j%4],-.149*w,y,.419,w*.36,.489,.686);
   const x=w*.392;
   p.box(x,y+1.133,.714,1.19,2.931,.756,colors[j%6],'metal');
   tag(p,16+[4,7,1,0][j%4],x,y+1.139,1.096,1.07,2.714,.563);
   if(lod===0){
    for(let k=0;k<3;k++){
     const u=(-.281+k*.241)*w;
     tag(p,[4,7,1,0][(k+j)%4],u,y,.424,.225*w,.496,.658)
    }
    const t=b.at(-w*.5,0,mid,-half);
    t.box(0,y,.306,D*.907,.727,.562,base,'metal');
    for(let k=0;k<3;k++)tag(t,[7,0,4,1][(j+k)%4],(k-1)*D*.296,y,.597,D*.278,.598,.755);
    for(const s of [-1,1]){
     t.box(s*D*.312,y+1.674,.533,.141,2.349,.876,colors[(j+3)%6],'metal');
     tag(t,16+[4,7,1,0][j%4],s*D*.312+.078,y+1.674,.527,.796,2.268,.79,half);
     tag(t,16+[4,7,1,0][j%4],s*D*.312-.078,y+1.674,.527,.796,2.268,.79,-half)
    }
   }
 }
 if(lod===0){
  for(let j=0;j<4;j++){
    const x=w*(-.473+j*.098);
    p.box(x,H+1.713,-1.273,.129,3.367,.137,steel,'metal');
    p.line([x,H+3.294,-1.279],[x,H+.059,-3.807],.071,steel,'metal',true)
  }
 }
}
function metro(b,c){
 const {width:w,front:f,depth:D,H,lod,levels,base,lamp}=c,p=b.at(0,0,f);
 const y=4.5+Math.min(2,levels-1)*rise;
 p.box(0,y-.313,.972,w+1.459,.393,.924,base,'metal');
 p.box(0,4.461,1.469,w+1.678,.119,.057,lamp,'lit');
 if(lod===2)return;
 const n=lod===1?6:14;
 for(let j=0;j<n;j++){
  const ax=(j/n-.5)*w,bx=((j+1)/n-.5)*w;
  p.line([ax,y-(j%2?.497:1.824),.279],[bx,y-(j%2?1.824:.497),.279],.106,steel,'metal',true)
 }
 p.box(0,y-1.841,.294,w,.154,.257,silver,'metal');
 tag(p,13,0,y-1.095,.624,1.397,1.416,.816);
 if(lod!==0)return;
 for(const s of [-1,1]){
  const x=s*w*.421;
  p.line([x,.061,.261],[x-.876*s,4.428,.287],.249,base,'metal',true);
  p.line([x,2.676,.307],[x+s*1.116,4.471,.177],.118,steel,'metal',true);
  p.box(x,y*.5,.174,.231,y,.451,silver,'metal');
  p.box(x,1.631,.488,.952,1.617,.167,dark,'metal');
  tag(p,37,x,1.631,.579,.826,1.497,.889);
  p.box(x,2.993,.336,1.343,.186,.854,base,'metal')
 }
 for(let j=0;j<6;j++)p.box(w*.233+j*.367,y+1.578,-D*.498,.149,1.234,D*.811,steel,'metal')
}
function library(b,c){
 const {width:w,front:f,depth:D,H,levels,lod,base,wall,trim}=c,p=b.at(0,0,f);
 const y=4.5+Math.min(levels-1,Math.max(1,Math.floor((levels-1)*.45)))*rise;
 for(const s of [-1,1]){
  const x=s*w*.412;
  p.box(x,y*.5,.61,.653,y,.544,wall,'paint');
  if(lod!==2){
   p.box(x,y*.5,.912,.073,y-.237,.092,trim,'metal');
   tag(p,22,x,y*.566,.971,.56,Math.min(4.819,y*.531),.366)
  }
 }
 if(lod===2)return;
 const n=lod===1?6:18;
 for(let j=0;j<n;j++){
   const x=w*((j+.5)/n-.5)*.783;
   p.box(x,(y+4.473)*.5,-.289,.122,y-4.435,.459,trim,'metal',.411)
 }
 if(lod!==0)return;
 for(let j=0;j<5;j++)p.box(0,.052+j*.095,.802-j*.187,w*.572,.097,.306,wall,'paint');
 for(const s of [-1,1]){
  const x=s*w*.277;
  p.box(x,y-.718,.833,1.573,3.653,.124,base,'metal');
  tag(p,s===1?22:30,x,y-.748,.903,1.482,3.541,.517);
  for(const k of [-1,1])p.box(x,y-.718+k*1.86,.936,1.694,.099,.123,trim,'metal')
 }
 for(let j=0;j<9;j++){
  const x=w*(.343+j*.015);
  p.box(x,H*.531,-.147,.091,H*.941,.544,trim,'metal',.47)
 }
 const side=b.at(-w*.5,0,c.mid,-half);
 for(let j=0;j<14;j++)side.box((j-6.5)*D*.062,H*.5,.111,.104,H-.216,.39,j%4?trim:wall,'metal',.296)
}
const elevations=[cafe,brick,home,office,arcade,metro,library];
export function identity(b,c){elevations[c.id](b,c)}
