import * as T from 'three';
import {propMaterial} from '../../../library/surfaces.js';
import {PI,TAU,seeded,pearl,ivory,gold,bronze,silver,smoke,navy,black,warm,brace} from '../skyline/kit.js';
import {bush} from '../skyline/green.js';
import {lantern} from '../skyline/forms.js';
import {enclosure,condenserFace} from '../../blocks/outsideUnit.js';
import {wear} from '../../blocks/weather.js';
import {shopGlass} from '../../blocks/skin.js';
import {print,plaque} from './art.js';
const wood=0x986335;

export function drain(b,l,x,y,z,h,tint=0x8a999d){
 b.rod(x,y+h*.5,z,.088,h,tint,'metal');
 if(l)return;
 for(let j=0;j<=Math.floor(h/2.5);j++){
   const y0=y+.272+j*2.473;if(y0>y+h-.184)break;
   b.rod(x,y0,z,.113,.127,smoke,'metal');
   b.box(x,y0,z-.119,.319,.097,.118,smoke,'metal');
 }
 b.line([x,y+.021,z],[x+.079,y-.181,z+.263],.086,tint,'metal');
 b.rod(x+.079,y-.184,z+.3,.096,.179,tint,'metal',PI*.5);
}
export function unit(b,l,x,y,z,variant=0){
 const q=b.at(x,y,z);
 const shell=variant?0xbdc7be:0xe5e0ca;
 if(l===0){
   enclosure(q,0,0,.082,1.271,.811,.663,shell);
   condenserFace(q,-.217,.711);
   q.box(.433,.041,.421,.331,.376,.036,smoke,'ribs');
   for(let j=0;j<5;j++)q.box(.433,.173-.067*j,.447,.306,.028,.052,shell,'metal');
   q.box(.443,-.291,.427,.245,.05,.047,0x347273,'paint');
   for(const s of [-1,1]){
     q.box(.459*s,-.469,.023,.073,.064,.872,smoke,'metal');
     brace(q,[s*.452,-.437,.326],[s*.452,-.751,-.139],.034,smoke);
   }
   q.line([.623,-.287,.22],[.793,-.341,.156],.037,bronze,'metal');
   q.line([.793,-.341,.156],[.882,-.691,-.181],.034,bronze,'metal');
 }else{
   q.box(0,0,.076,1.264,.806,.672,shell,'metal');
   q.box(-.176,.0,.427,.671,.657,.016,smoke,'grate');
 }
}
export function rail(b,l,x,y,z,w,c=smoke,solid=false){
 if(l>0){
   b.box(x,y+.596,z,w,.868,.097,solid?0x385b68:c,solid?'glass':'ribs');
   return;
 }
 if(solid)b.box(x,y+.536,z,w,.771,.079,0x315363,'glass');
 b.box(x,y+1.008,z,w+.081,.083,.134,c,'metal');
 b.box(x,y+.143,z,w,.091,.083,c,'metal');
 const n=Math.max(1,Math.ceil(w/(solid?1.376:.475)));
 for(let j=0;j<=n;j++)b.box(x+w*(j/n-.5),y+.544,z+.023,j===0||j===n?.079:.042,.942,.076,c,'metal');
}
export function pot(b,l,x,y,z,s=1,tint=0x935338,leaf=0x448541){
 if(l===2)return;
 b.put(lantern('陶盆',[[0,.764],[.841,.92],[.853,1],[1,1]],8),x,y+.234*s,z,.628*s,.468*s,.628*s,tint,'ceramic');
 b.rod(x,y+.463*s,z,.262*s,.042*s,0x473824,'stone');
 bush(b,l,x,y+.737*s,z,s*1.228,s*1.042,s*1.237,leaf,.987);
 if(!l)bush(b,1,x+.087*s,y+.656*s,z+.113*s,s*.753,s*.687,s*.743,0x97ac4c,-.476);
}
export function bench(b,l,x,y,z,w=1.9,tint=wood){
 for(const s of [-1,1]){
   b.box(x+s*w*.372,y+.212,z,.087,.422,.533,navy,'metal');
   b.box(x+s*w*.372,y+.574,z-.212,.067,.687,.086,navy,'metal',0,0,-.089);
 }
 for(let j=0;j<(l?1:4);j++)b.box(x,y+.479,z+(l?0:(j-1.5)*.152),w,.082,l?.541:.137,tint,'wood');
 for(let j=0;j<2;j++)b.box(x,y+.69+j*.137,z-.234,w,.133,.074,tint,'wood');
}
export function steps(b,x,z,w,count=3,h=.157,d=.327,c=0xb6b2a5){
 for(let j=0;j<count;j++)b.box(x,h*(j+1)*.5,z-j*d,w,h*(j+1),d+.011,c,'stone');
}
export function shade(b,l,x,y,z,w,d,cloth=0xcc6942,pale=0xf4d6ae){
 const n=l===0?Math.max(3,2*Math.round(w/.71)+1):1;
 const pitch=.271,drop=d*Math.sin(pitch),reach=d*Math.cos(pitch);
 for(let i=0;i<n;i++){
   const X=x+w*((i+.5)/n-.5),c=i%2===0?cloth:pale;
   b.box(X,y-drop*.5,z+reach*.5,w/n+.003,.066,d,c,'canvas',0,0,pitch);
   b.box(X,y-drop-.101,z+reach,w/n+.003,.211,.063,c,'canvas');
 }
 if(l)return;
 for(const s of [-1,1]){
   const X=x+s*(w*.5-.086);
   brace(b,[X,y-.671,z],[X,y-drop-.066,z+reach-.04],.031,smoke);
   b.box(X,y-drop*.5-.057,z+reach*.5,.061,.061,d,silver,'metal',0,0,pitch);
 }
 b.rod(x,y+.061,z+.041,.092,w+.082,smoke,'metal',0,PI*.5);
}
const fabrics=new Map();
function textile(type){
 if(fabrics.has(type))return fabrics.get(type);
 const p=[],uv=[],idx=[],n=9,rows=6;
 for(let j=0;j<=rows;j++)for(let k=0;k<=n;k++){
   const t=j/rows,u=k/n,v=u-.5;
   const width=type===0?1:1.-.331*Math.max(.0,Math.min(1,(t-.29)/.139));
   const x=v*width+.059*t*t,z=.082*Math.sin(14*u+.293*t)+.106*t*t+.049*Math.sin(27*u+2.1*t);
   const y=-t+.031*t*Math.cos(14*v+.061*type)-.039*(1.-v*v);
   const q=p.length/3;p.push(x,y,z);uv.push(u,1-t);
   if(j&&k)idx.push(q-n-2,q-1,q,q-n-2,q,q-n-1);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(idx);g.computeVertexNormals();g.name='垂挂织物 '+type;
 fabrics.set(type,g);return g;
}
let textileMat;
export function linen(b,x,y,z,w,seed){
 const r=seeded(seed+713),palette=[0xfaf0d8,0x98c4cf,0xf3b189,0x355474,0xaadacc,0xebd7d6];
 if(!textileMat){textileMat=propMaterial('canvas').clone();textileMat.side=T.DoubleSide;}
 b.rod(x,y,z,.024,w+.32,0x967559,'metal',0,PI*.5);
 const n=Math.max(2,Math.floor(w/.957));
 for(let j=0;j<n;j++){
   const X=x+w*((j+.5)/n-.5),size=w/n*(.721+.217*r());
   b.put(textile(j%2),X,y+.042,z,size,.772+.543*r(),.838,r.pick(palette),textileMat,0,.147*r()-.08);
   for(const s of [-1,1])b.box(X+s*size*.391,y+.022,z+.021,.038,.094,.056,0xffdf87,'wood');
 }
 for(const s of [-1,1])b.box(x+s*w*.5,y,z-.403,.048,.048,.867,navy,'metal');
}

export function mailbox(b,x,y,z,count=4){
 const w=.413*count;
 b.box(x,y,z,w+.084,1.276,.273,smoke,'metal');
 for(let j=0;j<5;j++)for(let k=0;k<count;k++){
   const X=x+.413*(k+.5-.5*count),Y=y+(j-2)*.243;
   b.box(X,Y,z+.147,.402,.233,.037,j%2?0xa19b82:0xb5b4aa,'metal');
   b.box(X,Y+.051,z+.171,.289,.027,.017,black,'metal');
   b.box(X-.064,Y-.053,z+.173,.151,.046,.021,ivory,'paint');
   b.rod(X+.125,Y-.056,z+.176,.028,.019,bronze,'brass',PI*.5);
 }
}
export function vending(b,x,z,l=0){
 b.box(x,1.047,z,1.486,2.088,.804,navy,'metal');
 b.box(x,1.08,z+.403,1.412,1.974,.123,ivory,'paint');
 print(b,'vending',x,1.473,z+.472,1.286,1.042);
 b.box(x,.583,z+.5,1.064,.324,.087,navy,'metal');
 if(l)return;
 b.box(x,.642,z+.552,.912,.146,.023,0x304050,'rubber');
 b.box(x+.436,.842,z+.51,.184,.097,.096,gold,'metal');
 b.box(x,2.018,z+.483,1.408,.046,.035,warm,'lit');
 b.plane(x,1.462,z+.497,1.292,1.091,0xffffff,shopGlass());
}
export function doorway(b,l,x,y,z,w=2.57,h=2.91,trim=bronze){
 b.box(x,y+h*.5,z,w+.31,h+.157,.226,black,'metal');
 for(const s of [-1,1]){
   const X=x+s*w*.252;
   b.box(X,y+h*.5,z+.139,w*.487,h-.097,.139,0x345368,'glass');
   b.box(x+s*w*.5,y+h*.5,z+.171,.138,h+.056,.267,trim,'metal');
   if(!l){
     b.box(x+s*.041,y+h*.5,z+.23,.069,h,.084,trim,'metal');
     b.box(X,y+.143,z+.24,w*.491,.216,.071,trim,'metal');
     b.rod(x+s*.179,y+1.263,z+.339,.027,.842,gold,'brass');
     for(const k of [-1,1])b.rod(x+s*.179,y+1.263+k*.353,z+.286,.027,.156,gold,'brass',PI*.5);
   }
 }
 b.box(x,y+h,z+.189,w+.163,.123,.234,trim,'metal');
 b.box(x,y+h+.121,z+.231,w-.216,.074,.127,warm,'lit');
}
export function cable(b,l,a,e,sag,r=.019,c=navy){
 let start=a;
 const count=l===0?9:4;
 for(let k=1;k<=count;k++){
   const t=k/count,to=a.map((v,i)=>v+(e[i]-v)*t-(i===1?4*t*(1.-t)*sag:0));
   brace(b,start,to,r,c);
   start=to;
 }
}
