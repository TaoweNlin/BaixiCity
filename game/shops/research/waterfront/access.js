import {PI,TAU,brace,smoke,silver,navy,black,pearl,ivory,gold,bronze,sea,warm,round,garden} from '../skyline/kit.js';
import {shopGlass} from '../../blocks/skin.js';
import {finish} from '../../../pipeline/finish.js';
import {sites,slopeHeight} from './site.js';
import {wedge} from './geometry.js';
import {cookUnderstory} from '../../../pipeline/understory.js';
import {leafSurface} from '../../../pipeline/sprigs.js';
import {terraceTree} from '../skyline/kit.js';

const white=0xf0eee2,wood=0xb16d3c,teal=0x277773,railColor=0x3d505b,drift=0x71868b;
export function solid(b,id,x,y,z,w,h,d,mask=7,c=0x959c9b,yaw=0){
 b.solid(x,z,w,d,h,y,id,yaw);
 const o=b.boxes.at(-1);
 o.albedo=c;o.mask=mask;
 return o;
}
function seat(b,l,where,industrial){
 const [x,y,z,heading]=where,p=b.at(x,y,z,heading);
 const tint=industrial?0xa5613e:wood,dark=industrial?smoke:teal;
 solid(p,'bench',0,0,0,2.132,.921,.652,5,tint);
 p.anchor('bench',0,0,.016,0,{seatHeight:.463,action:'sit',title:y>1?'在露台坐下':'坐下休息'});
 const n=l===0?5:1;
 for(let i=0;i<n;i++){
   p.box(0,.425,((i+.5)/n-.5)*.532,2.129,.075,l?.524:.093,tint,'wood');
 }
 for(const s of [-1,1]){
   p.box(.782*s,.195,.029,.119,.39,.519,dark,'metal');
   if(l===0){
     p.box(.779*s,.048,.021,.328,.096,.606,silver,'metal');
     for(const k of [-1,1])p.rod(.779*s,.103,.216*k,.025,.045,smoke,'metal');
     p.box(.944*s,.491,.041,.044,.406,.055,dark,'metal');
     p.box(.944*s,.703,-.076,.058,.051,.43,dark,'metal');
   }
   if(l<2)p.box(s*.778,.607,-.311,.061,.582,.069,dark,'metal',0,0,-.168);
 }
 p.box(0,.786,-.31,2.129,.238,.077,tint,'wood',0,0,-.148);
 if(l===0)p.box(0,.362,.113,1.398,.035,.047,warm,'lit');
}
function scope(b,l,where){
 const [x,y,z,heading]=where,p=b.at(x,y,z,heading);
 p.anchor('telescope',0,0,-.927,0,{title:'海湾观景镜'});
 solid(p,'waterfront.scope',0,0,0,.453,1.683,.423,5,smoke);
 p.rod(0,.052,0,.31,.104,railColor,'metal');
 p.rod(0,.632,0,.097,1.169,silver,'metal');
 p.box(0,1.191,0,.495,.182,.23,smoke,'metal');
 for(const s of [-1,1])p.box(s*.196,1.332,0,.096,.367,.231,smoke,'metal');
 const head=p.at(0,1.476,0,0,-.123);
 head.rod(0,0,.028,.153,.531,white,'paint',PI*.5,0,!l);
 head.rod(0,0,.309,.164,.124,smoke,'metal',PI*.5);
 if(l===0){
   head.rod(0,0,.378,.129,.015,sea,'glass',PI*.5,0,true);
   for(const s of [-1,1]){
     head.rod(s*.076,0,-.281,.063,.127,black,'rubber',PI*.5);
     head.rod(s*.076,0,-.343,.045,.021,sea,'glass',PI*.5);
     head.rod(.254*s,0,0,.096,.099,gold,'brass',0,PI*.5);
   }
   p.box(0,.861,-.094,.201,.357,.164,smoke,'metal');
   p.box(0,.938,-.189,.122,.031,.052,black,'rubber');
   p.box(0,.811,-.177,.111,.072,.043,gold,'brass');
 }
}
export function balustrade(b,l,x1,z1,x2,z2,y,industrial=false){
 const dx=x2-x1,dz=z2-z1,w=Math.hypot(dx,dz);
 const p=b.at(.5*(x1+x2),y,.5*(z1+z2),Math.atan2(-dz,dx));
 const tint=industrial?0x343840:railColor;
 solid(p,'waterfront.rail',0,0,0,w+.031,1.177,.133,5,tint);
 p.box(0,1.116,0,w+.039,.091,.118,industrial?0x9d542f:0xb67443,'wood');
 p.box(0,.081,0,w+.017,.163,.21,tint,'metal');
 if(l===2){
   p.box(0,.639,0,w,.863,.064,industrial?smoke:0x527c84,'glass');return;
 }
 const n=Math.max(1,Math.ceil(w/(l?3.071:1.587)));
 if(!industrial)for(const s of [-1,1])p.plane(0,.598,s*.019,w-.058,.931,0xffffff,shopGlass(),s===1?0:PI);
 for(let i=0;i<=n;i++){
   const X=(i/n-.5)*w;
   p.box(X,.603,0,.062,1.011,.097,tint,'metal');
   if(!l){
     p.box(X,.184,0,.121,.117,.153,silver,'metal');
     p.box(X,.988,0,.089,.168,.116,tint,'metal');
   }
 }
 if(industrial)for(let j=0;j<(l?2:4);j++)p.box(0,(j+1)/(l?3:5)+.046,0,w,.046,.063,tint,'metal');
 if(l===0)p.box(0,1.033,.021,w,.026,.039,pearl,'metal');
}
function wingRail(b,l,e,low,high,z1,z2,industrial){
 const tilt=Math.atan2(high-low,z1-z2),length=Math.hypot(high-low,z1-z2),mid=.5*(high+low),z=(z2+z1)*.5;
 const rail=industrial?0x4a4240:teal;
 for(const s of [-1,1]){
   const x=e.x+s*(e.w/2-.137);
   const n=Math.max(1,Math.ceil(length/(l===0?1.671:2.87)));
   b.box(x,mid+.197,z,.252,.318,length+.111,industrial?0x7f6d5d:ivory,'ceramic',0,0,tilt);
   b.box(x,mid+1.081,z,.097,.105,length+.073,rail,'metal',0,0,tilt);
   if(l<2){
     b.box(x,mid+.547,z,.057,.064,length+.042,rail,'metal',0,0,tilt);
     if(!l)b.box(x-s*.127,mid+.187,z,.023,.048,length,warm,'lit',0,0,tilt);
     for(let j=0;j<=n;j++)b.box(x,low+.643+(high-low)*j/n,z1+(z2-z1)*j/n,.073,.853,.083,rail,'metal');
   }
   // A few conservative side barriers keep the live ramp open in the
   // middle. They never occupy a landing and are identical for every LOD.
   const parts=Math.ceil((z1-z2)/2.74);
   for(let j=0;j<parts;j++){
     const t=(j+.5)/parts,Z=z1+(z2-z1)*t;
     const top=low+(high-low)*(j+1)/parts+1.139;
     solid(b,'waterfront.flightGuard',x,0,Z,.25,top,(z1-z2)/parts+.011,5,rail);
   }
   if(!l)b.put(wedge(s,Math.max(low,.017),high,z1-z2),e.x+s*(e.w*.5-.028),0,z,1,1,1,industrial?0xa17152:0xebe4d3,'stucco');
 }
}
function incline(b,e,y0,y1,z1,z2,c,mat,lip=.132){
 const angle=Math.atan2(y1-y0,z1-z2);
 b.plane(e.x,.5*(y0+y1)+.011,.5*(z1+z2),e.w-.071,Math.hypot(y1-y0,z1-z2),c,mat,0,angle-PI*.5);
}
function approach(b,l,e,h,industrial){
 const half=(e.start-e.end-e.rest)*.5;
 const material=industrial?finish('sandstone'):finish('granite');
 const spans=e.rest?
   [[0,h*.5,e.start,e.start-half],[h*.5,h*.5,e.start-half,e.end+half],[h*.5,h,e.end+half,e.end]]:
   [[0,h,e.start,e.end]];
 if(e.count===0||l===2){
   const surface=e.count>0?material:finish('quay');
   for(const [low,high,a,c] of spans){
     // The first 12 cm are deliberately feathered to a short leading lip.
     incline(b,e,low,high,a,c,industrial?0xd9c8b3:0xf7e4cd,surface,.062);
   }
   if(l<2){
     const count=Math.round((e.start-e.end)/1.153);
     for(let i=1;i<count;i++){
       const z=e.start-i*(e.start-e.end)/count;
       b.box(e.x,slopeHeight(e,h,z)+.009,z,e.w-.51,.026,.044,0x887f73,'metal',0,0,.287);
     }
   }
 }else{
   const rise=h/e.count,run=(e.start-e.end-e.rest)/e.count;
   for(let i=0;i<e.count;i++){
     const z=e.start-(i+.5)*run-(i>=e.count/2?e.rest:0),y=(i+.5)*rise;
     b.box(e.x,y*.5,z,e.w-.079,y,run+.002,0xffffff,material);
     if(l===0){
       b.box(e.x,y-.026,z+run*.5,e.w-.416,.041,.051,0x8f9190,'metal');
       if(i%3===0)for(const s of [-1,1])b.box(e.x+s*(e.w*.5-.656),y-.059,z+run*.5+.006,.544,.026,.043,warm,'lit');
     }
   }
   const mid=.5*(e.start+e.end);
   b.box(e.x,h*.25,mid,e.w-.083,h*.5,e.rest+.003,0xffffff,material);
   if(l===0)for(const k of [-1,1])b.box(e.x,h*.5+.007,mid+k*(e.rest*.5-.16),e.w-.457,.014,.269,0xf2ce8f,finish('alert'));
 }
 for(const [lo,hi,z1,z2] of spans){
   wingRail(b,l,e,lo,hi,z1,z2,industrial);
   const count=Math.max(1,Math.ceil((z1-z2)/2.86));
   for(let k=0;k<count;k++){
     const dy=Math.max(.098,lo+(hi-lo)*(k+.5)/count);
     solid(b,'waterfront.flight',e.x,0,z1+(z2-z1)*(k+.5)/count,e.w-.101,dy,(z1-z2)/count,6,0xb4a998);
   }
 }
 b.anchor('walkway',e.x,0,e.start+.601,PI,{title:e.count?'登上屋顶':'沿坡道上行'});
}
function deck(b,l,kind,site){
 const art=kind==='gallery',y=site.deck;
 for(const [j,[left,right,back,front]] of site.decks.entries()){
   const X=(left+right)*.5,Z=(back+front)*.5,w=right-left,d=front-back;
   const fascia=art?0x393c42:0xf3ebdd;
   b.box(X,y-.367,Z,w,.557,d,fascia,art?'metal':'ceramic');
   b.box(X,y-.049,Z,w-.002,.098,d-.002,0xffffff,finish(art?'sandstone':'quay'));
   b.box(X,y-.624,Z,w-.179,.154,d-.111,art?0x5c4942:0x995d37,art?'ribs':'wood');
   // Standing on the deck is governed by waterfrontFloor. The underside
   // is still a camera obstacle. Solid landing bases stop lateral entry.
   solid(b,'waterfront.deck',X,y-.691,Z,w,.691,d,6,fascia);
   if(j>0){
     b.box(X,(y-.649)*.5,Z,w-.023,y-.649,d,0xffffff,finish('fairface'));
     solid(b,'waterfront.podium',X,0,Z,w-.022,y-.657,d,7,0xb3b5ab);
   }
   if(!l&&j===0){
     for(const s of [-1,1]){
       b.box(X,y-.247,Z+s*d*.5,w,.053,.064,art?bronze:teal,'metal');
       b.box(X,y-.558,Z+s*d*.5,w-.047,.053,.051,warm,'lit');
     }
   }
 }
 for(const entry of site.entries)approach(b,l,entry,y,art);
 for(const [x1,z1,x2,z2] of site.guards)balustrade(b,l,x1,z1,x2,z2,y,art);
}
export function access(b,kind,l,seed){
 const site=sites[kind],spec=kind==='terminal';
 const w=spec?63.921:51.927,d=spec?36.937:35.947;
 b.box(0,.0051,0,w,.01,d,0xffffff,finish(spec?'granite':'sandstone'));
 deck(b,l,kind,site);
 for(const spot of site.seats)seat(b,l,spot,!spec);
 for(const spot of site.views)scope(b,l,spot);
 for(const [j,[x,y,z,w]] of site.beds.entries()){
   if(l===2)b.box(x,y+.491,z,w,.981,1.306,0x527852,'green');
   else if(l===1)garden(b,l,x,y+.011,z,w,seed+j*13,j%2!==1);
   else{
     const p=b.at(x,y,z),leaf=leafSurface(),count=Math.max(2,Math.round(w/1.167));
     p.box(0,.231,0,w,.451,1.362,0xe5dbcf,finish('fairface'));
     p.box(0,.469,0,w-.134,.038,1.314,0x4a3a28,'stone');
     for(const k of [-1,1]){
       p.box(0,.47,.618*k,w+.079,.092,.149,0xb69b7f,'stone');
       p.box((w*.5-.051)*k,.474,0,.149,.092,1.21,0xb69b7f,'stone');
     }
     for(let k=0;k<count;k++){
       const X=w*((k+.5)/count-.5),offset=.143*Math.sin(3.879*(k+seed));
       const bloom=(k===1&&j%2===0),Y=1.354+.321*Math.sin(seed+2.794*k);
       const g=cookUnderstory(bloom?'hydrangea':'hedge',1,bloom?1:2);
       p.put(g,X,.461,offset,1.432,Y,1.346,0xffffff,leaf,0,1.342*k+seed);
       p.put(cookUnderstory('sedge',0,2),X-.284,.472,.451,1.268,1.597,1.137,0xfff8eb,leaf,0,1.248*X);
     }
     if(j%2===0)terraceTree(p,l,-w*.271,.477,0,2.667,seed+422*j);
   }
   solid(b,'planter',x,y,z,w,1.139,1.362,5,0x61845b);
 }
}

