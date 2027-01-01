import * as T from 'three';
import {wear,skirt} from './weather.js';
import {marketView,produce} from './market.js';
import {PI,seeded} from '../../library/kit.js';
import {shopGlass,steel,silver,pale,light,bronze,dark} from './skin.js';
import {tag} from './signs.js';

const half=PI*.5;
const tumbler=new T.CylinderGeometry(.5,.374,1,7,1,false);
const paperRim=new T.CylinderGeometry(.5,.5,1,7,1,true);
const shade=new T.CylinderGeometry(.244,.5,1,8,1,true);
const hem=(()=>{
 const p=[0,.5,0],idx=[];
 for(let k=0;k<=8;k++){
   const a=k*PI/8;
   p.push(-Math.cos(a)*.5,.427-.8*Math.sin(a),0);
   if(k)idx.push(0,k,k+1)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.setIndex(idx);g.computeVertexNormals();return g
})();
function door(p,c,w){
 const {base,trim,lamp,lod}=c;
 p.box(0,1.473,-.396,w,2.929,.089,0x1a303d,'metal');
 if(c.id===2)marketView(p,5,0,1.512,-.336,w-.148,2.635);
 p.plane(0,1.531,-.317,w-.193,2.51,0xffffff,shopGlass());
 p.box(0,1.48,-.289,.054,2.876,.059,steel,'metal');
 for(const s of [-1,1]){
  p.box(s*w*.478,1.465,-.184,.117,2.929,.509,base,'metal');
  if(lod===0){
    p.box(s*.17,1.213,-.166,.036,.792,.051,silver,'metal');
    for(const y of [.861,1.561])p.box(s*.17,y,-.237,.041,.037,.189,steel,'metal');
    p.box(s*w*.231,.172,-.313,w*.443,.324,.041,base,'metal');
    p.box(s*w*.239,.976,-.279,w*.423,.047,.029,trim,'paint');
    tag(p,c.id+8,s*w*.243,1.731,-.232,.337,.337,.38)
  }
 }
 p.box(0,2.871,-.144,w+.131,.211,.593,base,'metal');
 p.box(0,2.729,-.061,w-.099,.043,.129,lamp,'lit');
 if(lod===0){
  p.box(0,2.841,.177,.343,.107,.089,dark,'metal');
  p.box(0,2.816,.232,.072,.018,.012,0x54ebbf,'lit');
  for(let j=0;j<3;j++)p.box(0,.029,-.081+j*.101,w,.021,.049,steel,'metal')
 }
}
function awning(p,c){
 const {width:w,lamp,id,trim,base,lod}=c;
 const q=id===4?1.423:1.333;
 p.box(0,3.781,q,w+.723,.131,.143,base,'metal');
 p.box(0,3.705,q,w+.652,.051,.037,lamp,'lit');
 p.box(0,3.123,.664,w+.21,.113,1.37,base,'metal');
 p.box(0,3.078,1.311,w+.207,.039,.071,lamp,'lit');
 if(lod!==0)return;
 for(let i=-3;i<=3;i++){
   const u=i*w*.139;
   p.box(u,3.008,.662,w*.091,.047,.092,light,'lit');
   p.line([u,3.812,.101],[u,3.223,1.227],.019,steel,'metal',true)
 }
 if(id===0||id===2){
  const n=id===0?18:14;
  for(let i=0;i<n;i++){
    const x=(i-(n-1)*.5)*w/n,tone=i%2?pale:base;
    p.box(x,2.871,.682,w/n-.007,.059,1.516,tone,'paint',0,0,.349);
    p.box(x,2.563,1.394,w/n-.002,.173,.04,tone,'paint');
    if(id===0)p.put(hem,x,2.426,1.404,w/n-.002,.174,1,tone,'paint')
  }
 }
}
function breakfast(p,x,r){
 const mug=r>.52?0xf5a650:0xa87850;
 p.put(tumbler,x,1.126,-.372,.199,.269,.201,mug,'paint');
 p.put(paperRim,x,1.247,-.372,.219,.067,.213,pale,'metal');
 tag(p,8,x,1.12,-.278,.119,.124,.179)
}
function shelf(p,x,w,i,c,r){
 const {id,base,trim}=c;
 if(id===2){
    produce(p,x,w-.036,i,c);
    if(i%3===1&&c.lod===0)tag(p,26,x,2.366,-.185,.691,.659,.248);
    return
 }
 const cupboard=id===6||id===4;
 const poster=id===3||id===5||id===1;
 const width=w-.189;
 const key=id===6?36:id===2?39:id===5?37:24+(id+i%2*(id===4?3:0));
 if(c.lod===1){
   tag(p,key,x,1.529,-.961,Math.min(w*.813,2.339),1.847,.322);return
 }
 p.box(x,2.778,-.089,width-.107,.067,.083,0xffd197,'lit');
 if(cupboard){
  const segments=Math.max(1,Math.round(width/1.655));
  for(let j=0;j<segments;j++){
   const u=x+((j+.5)/segments-.5)*width;
   p.box(u,.957,-.624,width/segments-.059,1.537,.528,trim,'paint');
   tag(p,key,u,1.079,-.349,width/segments-.126,1.237,.251);
   p.box(u,1.714,-.36,width/segments-.036,.049,.112,pale,'metal');
   if((i+j)%2===0)tag(p,id+24,u,2.222,-.513,.652,.829,.314)
  }
 }else if(poster){
    tag(p,key,x-.175,1.605,-.771,Math.min(width*.698,1.635),1.991,.301);
    p.box(x-.175,1.634,-.843,Math.min(width*.773,1.711),2.19,.129,base,'metal');
    for(const s of [-1,1])p.box(x+s*width*.391,1.531,-.651,.066,2.638,.192,s>0?trim:steel,'metal');
    p.box(x,.286,-.591,width,.267,.672,trim,'paint')
 }else{
   p.box(x,.587,-.467,width,.759,.703,0x8b542b,'paint');
   p.box(x,.946,-.478,width+.039,.081,.799,silver,'metal');
   p.box(x,1.917,-.938,width-.064,1.849,.116,0x825534,'paint');
   for(let k=-1;k<=1;k++)p.box(x,1.724+k*.496,-.817,width-.114,.052,.223,trim,'metal');
   tag(p,36,x-.824,1.746,-.855,.586,1.271,.129);
   tag(p,39,x+.839,1.746,-.855,.581,1.271,.121);
   p.box(x,.904,-.055,width-.061,.037,.023,light,'lit');
   if(i%2===0){
    for(let j=-1;j<=1;j++)breakfast(p,x+.33*j,r());
    tag(p,24,x,2.087,-.772,.823,1.053,.329)
   }else{
    p.box(x,1.361,-.507,.773,.779,.396,steel,'metal');
    tag(p,0,x,1.68,-.298,.699,.143,.496);
    p.box(x,1.389,-.315,.668,.515,.091,dark,'metal');
    for(const s of [-1,1]){
      p.put(tumbler,x+.19*s,1.845,-.517,.266,.231,.288,0x623d29,'metal');
      p.put(tumbler,x+.19*s,1.177,-.222,.147,.212,.142,pale,'paint')
    }
   }
 }
 if(!cupboard||i%2===1){
  p.box(x,2.606,-.336,.021,.701,.021,steel,'metal');
  p.put(shade,x,2.336,-.336,.271,.179,.269,trim,'metal');
  p.put(tumbler,x,2.223,-.336,.214,.062,.22,light,'lit')
 }
}
function pillarCount(w){return Math.max(2,Math.round(w/3.191))}
function projection(p,c,sign){
 const {width:w,id,trim,base,lod}=c;
 const u=sign*(w*.5-.236);
 p.box(u,2.918,.802,.185,1.191,1.01,base,'metal');
 for(const s of [-1,1])tag(p,8+id,u+s*.097,2.928,.809,.911,1.088,.689,s*half);
 if(lod===0){
  for(const y of [2.491,3.336])p.box(u,y,.224,.057,.077,.421,steel,'metal');
  p.box(u,2.951,1.331,.117,1.103,.079,trim,'lit')
 }
}
// The secondary fittings lay out against the exact same bays on all LODs.
export function flankSchedule(c,s){
 const {depth,id}=c,broad=id===0||id===4||id===5;
 const n=Math.round(depth/3.34),step=depth/n;
 return Array.from({length:n},(_,j)=>{
   const u=((j+.5)/n-.5)*depth;
   const post=u-step*.5;
   return {u,step,post:Math.abs(Math.abs(post)-depth*.301)>1.713?post:null,
     print:id!==0&&(j%3===2||broad&&j%2===0)&&Math.abs(Math.abs(u)-depth*.301)>2.312&&Math.abs(u+s*depth*.061)>1.243};
 });
}
function loopSide(b,c,s){
 const {width:w,id,base,trim,lamp,lod,depth,mid}=c;
 const t=b.at(s*(w*.5+.02),0,mid,s*half),broad=id===0||id===4||id===5;
 t.box(0,.221,.089,depth,.426,.176,lod===0?0xdccfc3:base,lod===0?skirt():'metal');
 t.box(0,3.629,.149,depth,.631,.274,base,'metal');
 tag(t,id,0,3.635,.291,Math.min(4.3,depth*.34),.587,.417);
 if(lod!==0)return;
 t.box(0,.443,.127,depth,.047,.181,steel,'metal');
 t.box(0,3.298,.246,depth,.063,.098,lamp,'lit');
 for(const {u,post,print,step} of flankSchedule(c,s)){
  if(post!==null)t.box(post,1.722,.104,.161,3.238,.269,trim,'metal');
  if(print){
   t.box(u,1.671,.187,1.118,1.754,.181,dark,'metal');
   tag(t,24+id,u,1.669,.284,1.028,1.656,.39)
  }
  if(broad)t.box(u,3.135,.374,step-.034,.166,.877,base,'metal')
 }
 if(id===0){
   const u=s*-.066*depth,a=t.at(u,0,.027),w=Math.min(4.18,depth*.179);
   a.box(0,1.615,.046,w+.12,2.726,.137,0x54382a,'paint');
   a.box(0,1.377,.364,w,.087,.663,trim,'paint');
   a.box(0,.734,.464,w,.613,.408,base,'paint');
   a.box(0,1.046,.43,w+.047,.071,.562,bronze,'metal');
   a.box(0,2.804,.402,w,.096,.632,trim,'metal');
   a.box(0,2.722,.592,w-.121,.069,.081,light,'lit');
   a.plane(0,1.646,.781,w-.041,2.394,0xffffff,shopGlass());
   for(const sign of [-1,1]){
     a.box(sign*w*.5,1.618,.414,.117,2.589,.803,trim,'paint');
     tag(a,24,sign*w*.241,2.165,.142,Math.min(.897,w*.38),.811,.368);
   }
   for(let i=-2;i<=2;i++){
     a.put(tumbler,i*.373,1.561,.447,.21,.282,.208,i%2?pale:trim,'paint');
     tag(a,8,i*.373,1.552,.553,.124,.127,.19)
   }
   a.box(0,1.677,.776,.057,2.356,.084,steel,'metal');
 }
 if(broad){
  for(let i=0;i<4;i++){
   const u=(i-1.5)*depth*.204;
   t.box(u,2.985,.726,1.927,.073,.164,lamp,'lit')
  }
 }
}
export function retail(b,c){
 const {id,width:w,base,trim,seed,lod}=c,p=b.at(0,0,c.front),r=seeded(seed);
 const dw=id===5?4.521:id===6||id===3?3.478:2.451,cap=id===4?7.172:6.49;
 p.box(0,3.518,.484,w+.251,.893,.875,base,'metal');
 tag(p,id,0,3.511,.928,cap,.866,.627);
 if(lod===2)return;
 p.box(0,1.56,-1.017,w,3.091,.11,dark,'metal');
 p.box(0,3.029,-.504,w,.139,1.222,base,'metal');
 door(p,c,dw);awning(p,c);
 for(const s of [-1,1]){
  const span=(w-dw)*.5,x=s*(dw+span)*.5,n=pillarCount(span);
  p.box(x,.162,-.224,span,.305,.331,lod===0?0xc9b69e:base,lod===0?skirt():'metal');
  p.plane(x,1.607,-.031,span-.149,2.648,0xffffff,shopGlass());
  p.box(x,.958,.008,span-.177,.039,.024,trim,'paint');
  for(let j=0;j<n;j++){
   const u=s*(dw*.5+span*(j+.5)/n);
   p.box(u+s*span*.5/n,1.567,-.031,.083,2.969,.176,steel,'metal');
   shelf(p,u,span/n,j+(s===1?n:0),c,r)
  }
  p.box(s*(w*.5+.059),1.692,-.37,.608,3.337,1.297,base,'paint');
  if(lod===0){
   wear(p,x,.014,.224,span+.491,.942,0,.536,true);
   p.box(x,.292,-.058,span,.047,.227,silver,'metal');
   p.box(x,2.812,-.017,span,.044,.106,steel,'metal');
   p.box(s*(w*.5+.052),1.531,.296,.057,2.419,.064,c.lamp,'lit');
   tag(p,8+id,s*(cap*.5+.699),3.531,.928,.761,.79,.49)
  }
  loopSide(b,c,s)
 }
 if((id===1||id===5)&&lod===0)projection(p,c,seed%2?1:-1)
}
