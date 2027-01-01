import * as T from 'three';
import {PI,TAU,seeded,lathe} from './forge.js';

export const D=0x14202a,coal=0x2d3138,silver=0xc1d3d4,brass=0xbd8848,paper=0xfff6db,white=0xf8f8eb,
 bone=0xf0ddbc,wood=0x945734,sole=0x402e22,amber=0xf9b360,mist=0x97b8ad,moss=0x2d6a54,ink=0x183544;
export function frame(b,slot,x,y,z,w,h,tint=D,e=.176,lit=false,edge=.046){
 const p=b.at(x,y,z);
 p.box(0,0,0,w+edge*2,h+edge*2,.059,tint,'enamel');
 p.print(slot,0,0,.034,w,h,e,0,0,0,0xffffff,lit);
 if(b.l)return;
 for(const k of [-1,1]){
   p.box(0,k*(h+edge)*.5,.036,w+edge*2,edge,.061,tint,'brass');
   p.box(k*(w+edge)*.5,0,.037,edge,h,.059,tint,'brass');
 }
}
export function easel(b,x,z,slot,color,yaw=0){
 const p=b.at(x,0,z,yaw);
 p.shade(0,.015,.011,1.063,.857,.371,0,-PI*.5,1);
 p.box(0,.689,-.072,.778,1.179,.052,color,'oak',0,.181);
 p.box(0,.687,.103,.781,1.194,.056,color,'oak',0,-.216);
 p.print(slot,0,.724,.153,.666,.948,.156,0,-.216);
 p.cylinder(0,1.268,.011,.043,.854,brass,'brass',9,0,PI*.5);
 if(b.l)return;
 for(const s of [-1,1]){
   p.box(s*.374,.677,.127,.087,1.305,.089,wood,'oak',0,-.21);
   p.box(s*.374,.677,-.127,.087,1.305,.089,wood,'oak',0,.21);
   p.box(s*.379,.339,0,.037,.046,.451,brass,'brass');
 }
}
let leaf;
function blade(){
 if(leaf)return leaf;
 const g=new T.BufferGeometry(),v=[],t=[],a=[];
 for(let j=0;j<6;j++)for(let k=-1;k<=1;k++){
   const u=j/5;
   const r=(.05+.95*Math.pow(Math.sin(PI*u),.73))*(.41+.109*u);
   v.push(k*r,u,.463*Math.pow(u,1.81)+.097*Math.abs(k)*r);
   t.push(k*.5+.5,u);
   const i=v.length/3-1;
   if(j&&k>-1){
     a.push(i-4,i-3,i,i-4,i,i-1);
     a.push(i,i-3,i-4,i-1,i,i-4);
   }
 }
 // A leaf is a thin folded surface with opposite sides. A separate back
 // stream prevents opposite faces cancelling the normal at the central rib.
 const p=v.slice(),uv=t.slice(),ix=[];
 for(let i=0;i<a.length;i+=12)ix.push(...a.slice(i,i+6));
 const n=p.length/3;v.push(...p);t.push(...uv);
 for(let i=0;i<a.length;i+=12)for(let j=6;j<12;j++)ix.push(n+a[i+j]);
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(t,2));g.setIndex(ix);g.computeVertexNormals();leaf=g;return g;
}
export function plant(b,x,y,z,s=1,c=0xcc7448,seed=7){
 const p=b.at(x,y,z),r=seeded(seed);
 const pot=lathe('植钵',[[0,0],[0,.692],[.12,.753],[.875,.921],[.893,1],[1,1],[1,.864],[.838,.831]],b.l?8:15);
 p.shape(pot,0,.173*s,0,.447*s,.346*s,.447*s,c,'ceramic');
 p.cylinder(0,.331*s,0,.193*s,.033*s,0x3d3329,'felt',13);
 if(!b.l)p.shade(0,.003,0,.74*s,.739*s,.452);
 const count=b.l===0?13:5;
 for(let i=0;i<count;i++){
   const q=p.at(0,.342*s,0,i*2.399+r()*.228);
   const h=(.411+.32*r()+.14*(i%2))*s;
   const angle=i<3?.688:i<6?.379:.124;
   const col=r.pick([0x659045,0x426d39,0x417349,0x639044,0x92b951]);
   q.shape(blade(),0,0,.024*s,(.129+.096*r())*s,h,h*.747,col,'canvas',0,angle);
   if(b.l===0&&i<5)q.wire([0,0,.035*s],[0,h*.58,h*(.17+angle*.56)],.007*s,0x5f8342,'paint',0,5);
 }
}
export function pendant(b,x,y,z,r,c,lit=0xffd28d,stem=3.811,style=0){
 const p=b.at(x,y,z);
 const h=r*(style?1.491:.923);
 p.cylinder(0,(stem-y+h)*.5,0,.012,Math.max(.013,stem-y-h),coal,'rubber',6);
 p.cylinder(0,stem-y-.071,0,.075,.138,D,'enamel',9);
 p.cylinder(0,h+.074,0,.058,.153,brass,'brass',9);
 const dome=style?lathe('柱灯',[[0,.881],[.062,1],[.936,1],[1,.764],[1,0]],b.l?9:17):
   lathe('钟灯',[[0,1],[.054,.977],[.316,.756],[.61,.562],[.813,.338],[.94,.272],[1,.269],[1,0]],b.l?11:22);
 p.shape(dome,0,h*.5,0,2*r,h,2*r,c,style?'lamp':'enamel',0,0,0,style?.631:0);
 p.cylinder(0,.003,0,r*.912,.021,lit,'lamp',17,0,0,2.074);
 if(!b.l){
   p.ring(0,.024,0,r*.985,.011,brass,'brass',PI*.5);
   p.glow(0,-.036,0,r*4.637,r*3.711,lit,.188);
 }
}
export function rackLamp(b,x,y,z,w,tint=amber){
 b.box(x,y,z,w,.057,.113,D,'enamel');
 b.box(x,y-.027,z+.041,w-.047,.027,.038,tint,'lamp',0,0,0,1.424);
 if(!b.l)b.glow(x,y-.166,z+.113,w,.327,tint,.073,0,0,1);
}
export function cafeChair(b,x,z,yaw=0,c=moss,seating=.458){
 const p=b.at(x,.021,z,yaw),y=seating-.021;
 p.soft(0,y-.053,0,.506,.106,.477,.049,c,'leather');
 p.soft(0,y+.283,-.214,.503,.245,.079,.035,c,'leather',0,-.142);
 p.box(0,y-.121,0,.452,.063,.369,wood,'oak');
 const stain=0x683c27;
 for(const k of [-1,1]){
   for(const j of [-1,1])p.wire([k*.216,0,j*.22],[k*.173,y-.079,j*.139],.026,stain,'oak',0,8);
   p.wire([k*.181,y-.132,-.139],[k*.203,y+.361,-.253],.022,wood,'oak');
 }
 if(b.l)return;
 p.shade(0,.004,0,.916,.846,.374);
 for(const k of [-1,1])p.wire([-.201,.163,k*.183],[.201,.163,k*.183],.012,brass,'brass');
 p.wire([-.184,y+.388,-.251],[.172,y+.388,-.251],.011,brass,'brass');
}
export function barStool(b,x,z,tint,seat=.801){
 const p=b.at(x,.021,z);
 p.cylinder(0,.033,0,.237,.066,D,'steel',18);
 p.cylinder(0,seat*.452,0,.039,seat*.838,brass,'brass',10);
 p.cylinder(0,seat-.102,0,.234,.087,wood,'oak',18);
 p.cylinder(0,seat-.055,0,.231,.087,tint,'leather',20);
 if(b.l)return;
 p.ring(0,.259,0,.162,.013,silver,'chrome',PI*.5);
 p.shade(0,.002,0,.708,.708,.366);
 for(const k of [-1,1])p.wire([0,.259,0],[0,.259,k*.164],.013,silver,'chrome');
}
export function cafeTable(b,x,z,r=.431,h=.762,c=0xb67948){
 const p=b.at(x,.021,z);
 p.cylinder(0,.027,0,r*.546,.054,D,'steel',18);
 p.cylinder(0,h*.48,0,.051,h-.112,D,'steel',9);
 p.cylinder(0,h-.093,0,r*.977,.058,brass,'brass',23);
 p.cylinder(0,h-.05,0,r,.058,c,'oak',28);
 if(b.l)return;
 p.cylinder(0,.163,0,.06,.181,brass,'brass',12);
 p.shade(0,.004,0,r*2.233,r*2.233,.356);
}
export function sofa(b,x,z,w,tint,yaw=0,h=.459){
 const p=b.at(x,.021,z,yaw),r=seeded(211);
 const n=w<2.3?3:4;
 p.soft(0,h*.515,0,w-.117,h-.158,.728,.074,0x49372d,'oak');
 p.soft(0,h+.076,-.335,w,.693,.192,.091,tint,'leather',0,-.127);
 for(const sign of [-1,1])p.soft((w*.5-.078)*sign,h-.042,0,.156,.436,.821,.051,tint,'leather');
 for(let i=0;i<n;i++){
   const X=(w-.321)*((i+.5)/n-.5),span=(w-.331)/n;
   p.soft(X,h-.106,.074,span-.015,.173,.663,.061,tint,'leather');
   if(!b.l){
     p.soft(X,h+.187,-.226,span-.013,.445,.194,.065,tint,'leather',0,-.168);
     p.cylinder(X,h+.206,-.119,.016,.021,brass,'brass',7,PI*.5);
   }
 }
 if(b.l)return;
 for(const s of [-1,1]){
   for(const k of [-1,1])p.cylinder(s*(w*.486-.107),.068,.301*k,.035,.141,brass,'steel',8);
   p.soft(s*(w*.5-.331),h+.173,.036,.344,.344,.139,.067,s===1?0xecab5d:0xebe5d2,'canvas',r()*.363,-.237,s*.146);
 }
 p.shade(0,.003,0,w+.884,1.485,.479,0,-PI*.5,.85);
}
export function register(b,x,y,z,t){
 const p=b.at(x,y,z,-.252);
 p.soft(0,.029,0,.461,.058,.322,.021,coal,'enamel');
 p.box(0,.159,-.022,.114,.248,.107,t.trim,'brass',0,-.273);
 const display=p.at(.006,.339,.057,0,-.187);
 display.soft(0,0,0,.532,.396,.062,.028,D,'enamel');
 display.print('pos0',0,.009,.035,.478,.329,.816,0,0,0,white,true);
 display.box(0,-.173,.042,.091,.009,.015,t.mark,'lamp',0,0,0,.713);
 if(b.l)return;
 display.print('pos1',0,.009,-.037,.286,.235,.041,PI);
 p.shade(0,.003,0,.818,.562,.433);
 p.soft(.438,.086,0,.228,.168,.234,.038,coal,'paint');
 p.box(.435,.167,.016,.181,.017,.047,blackTrim,'enamel');
 p.print('pos1',.438,.236,-.01,.12,.137,.113,0,-.289);
 p.soft(-.437,.047,.121,.203,.095,.278,.026,D,'enamel',.101,-.124);
 p.print('pos0',-.433,.101,.078,.156,.126,.443,.101,-PI*.5-.124);
 for(let j=0;j<2;j++)for(let k=0;k<4;k++)p.box(-.495+.04*k,.088-.005*j,.171+.036*j,.023,.017,.031,k===3?t.accent:silver,'rubber',.101);
}
const blackTrim=0x15222c;
export function cupboards(b,x,z,w,h,d,n,front=wood,cap=bone){
 const p=b.at(x,0,z);
 p.box(0,h*.486,0,w-.059,h*.919,d-.152,sole,'oak');
 p.soft(0,h-.038,0,w,.076,d,.018,cap,'terrazzo');
 for(let i=0;i<n;i++){
   const X=w*((i+.5)/n-.5);
   p.box(X,h*.501,d*.5-.042,w/n-.021,h-.177,.054,front,'oak');
   if(b.l)continue;
   p.box(X,h*.715,d*.5+.014,w/n*.487,.027,.027,brass,'brass');
   for(const s of [-1,1])p.box(X+s*w/n*.192,h*.715,d*.5-.002,.019,.027,.048,brass,'brass');
 }
 p.box(0,.086,d*.5-.094,w-.098,.107,.067,D,'rubber');
}
export function mug(b,x,y,z,r=.071,tint=paper,fill=0x7c4829,art=false){
 const p=b.at(x,y,z);
 const profile=lathe('咖啡碗',[[0,0],[0,.603],[.086,.664],[.214,.771],[.713,.981],[.957,1],[1,.943],[.959,.88],[.821,.866],[.612,.766]],14);
 p.shape(profile,0,.543*r,0,2*r,1.086*r,2*r,tint,'ceramic');
 p.cylinder(0,.909*r,0,.871*r,.036*r,fill,'tea',16);
 if(b.l)return;
 p.ring(.937*r,.595*r,0,.337*r,.087*r,tint,'ceramic',0,0,0,0,15);
 p.cylinder(0,.031*r,0,1.472*r,.074*r,tint,'ceramic',20);
 p.shade(0,.001,0,r*4.229,r*4.167,.554);
 if(art){
   for(let j=0;j<3;j++){
     const s=1.-.17*j;
     p.cylinder(0,(.95+.013*j)*r,(-.07+j*.105)*r,.593*s*r,.014*r,j===1?0x9b5939:paper,'icing',18);
   }
   p.wire([-.081*r,.99*r,-.692*r],[.114*r,.99*r,.662*r],r*.032,paper,'icing',0,6);
 }
}
export function toGo(b,x,y,z,t,open=false){
 const p=b.at(x,y,z),cup=lathe('外带杯',[[0,0],[0,.744],[.94,.983],[1,1],[1,.859]],12);
 p.shape(cup,0,.075,0,.106,.15,.106,paper,'canvas');
 p.cylinder(0,.081,0,.049,.074,t.base,'canvas',12);
 p.cylinder(0,.154,0,.055,.014,open?0x68391e:t.base,open?'tea':'rubber',12);
 if(b.l)return;
 p.sticker(t.id+'Stamp',0,.08,.051,.049,.049,.081);
 p.shade(0,.001,0,.188,.184,.584);
 if(!open)p.cylinder(0,.166,0,.05,.017,t.base,'rubber',13);
}

