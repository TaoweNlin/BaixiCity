import {PI,TAU,annulus,brace,display,chart,shopGlass,porticoLight,glowTube,spot,
 milk,chalk,alloy,grey,steel,blue,ink,marine,brass,honey,warm,cyan,orange} from './kit.js';

function modelScope(p){
 const mount=p.at(0,1.078,-.68,-.847);
 for(let i=0;i<3;i++){
   const a=i*TAU/3;
   brace(mount,[.414*Math.sin(a),0,.414*Math.cos(a)],[0,.724,0],.039,brass,'brass');
 }
 mount.rod(0,.747,0,.113,.267,grey,'metal');
 mount.rod(0,.866,0,.157,.33,marine,'metal',0,PI/2);
 const angle=.468;
 for(const [d,r,h,c] of [[.016,.122,1.093,chalk],[.449,.153,.247,ink],[-.548,.097,.169,brass],[-.683,.063,.113,steel]]){
   mount.rod(0,.881+d*Math.sin(angle),d*Math.cos(angle),r,h,c,'metal',PI/2-angle);
 }
 mount.rod(0,.878+.586*Math.sin(angle),.586*Math.cos(angle),.121,.026,0x35678a,'glass',PI/2-angle);
}
function spheres(p){
 const q=p.at(0,1.799,-.732);
 q.rod(0,-.426,0,.042,.661,brass,'brass');
 q.put('ball',0,0,0,.782,.782,.782,0x275b78,'paint');
 for(const [size,rx,rz,c] of [[1.233,.468,.737,honey],[1.377,.409,-.571,cyan],[1.511,1.531,-.029,alloy]])
   q.put(annulus(1,.941),0,0,0,size,.041,size,c,c===cyan?'lit':'metal',rx,0,rz);
 q.put('ball',.541,.493,0,.129,.129,.129,orange,glowTube());
}
function satellite(p){
 const q=p.at(0,1.871,-.711,.462);
 q.rod(0,-.566,0,.037,.522,steel,'metal');
 q.rod(0,.013,0,.267,.613,brass,'brass');
 q.rod(0,.317,0,.238,.036,ink,'metal');
 q.rod(0,.435,0,.054,.239,alloy,'metal');
 q.rod(0,.547,0,.166,.046,milk,'paint');
 q.rod(0,0,0,.046,1.482,grey,'metal',0,PI*.5);
 for(const k of [-1,1]){
   q.box(k*.652,.014,0,.642,.531,.089,0x25447c,'glass');
   for(let j=-2;j<=2;j++)q.box(k*.652+j*.137,.018,.052,.016,.525,.026,brass,'brass');
   for(const y of [-.23,-.052,.164,.266])q.box(k*.652,y,.054,.629,.013,.026,grey,'metal');
 }
}
function minerals(p){
 for(let i=0;i<3;i++){
   const x=(i-1)*.488,h=[.14,.461,.296][i];
   p.rod(x,1.091+h*.5,-.526,.213,h,h===.14?grey:blue,'ribs');
   p.rod(x,1.071+h,-.526,.239,.057,brass,'brass');
   p.put('frond',x,1.304+h,-.529,.441,.393,.384,[0x73685a,0xbba288,0x676674][i],'stone',.297*i,.577*i,.327);
 }
}
export function exhibit(p,l,w,id){
 // Each cabinet has its own back, tangible model and a separate glass
 // front. Projecting the cases as a polygon preserves view parallax.
 const n=((id%6)+6)%6;
 p.plane(0,1.916,.087,w-.014,2.797,0xffffff,shopGlass());
 p.box(0,1.983,-1.218,w-.147,2.988,.132,ink,'ribs');
 p.box(0,3.246,-.553,w-.072,.162,1.321,blue,'metal');
 p.box(0,3.112,-.477,w-.261,.072,.134,warm,'lit');
 for(const k of [-1,1])p.box(k*(w*.5-.139),1.959,-.522,.138,2.857,1.299,0x314662,'metal',-k*.118);
 p.box(0,.812,-.518,w-.246,.432,.938,marine,'ribs');
 p.box(0,1.054,-.539,w-.223,.069,.997,alloy,'metal');
 p.box(0,.978,-.033,w-.366,.042,.036,brass,'brass');
 if(n===1||n===4)display(p,1,n===4?'stars':'optics',0,2.049,-.988,1.443,n===4?1.515:1.198);
 else if(l===0){
   [modelScope,null,satellite,spheres,null,minerals][n](p);
   if(n===5)chart(p,'stars',0,2.288,-1.137,1.348,1.328);
 }else chart(p,n%2?'moon':'saturn',0,2.038,-1.114,1.052,1.759);
 if(!l){
   for(const k of [-1,1]){
     p.rod(.609*k,3.022,-.461,.108,.119,brass,'brass');
     p.rod(.609*k,2.946,-.472,.077,.048,warm,'lit');
   }
   p.box(0,.839,-.022,.697,.178,.056,ink,'metal');
   for(let k=0;k<3;k++)p.box((k-1)*.186,.845,.01,.146,.032,.013,honey,'lit');
   if(n%2===0)p.anchor('light',0,2.659,-.202,0,{power:2.732,reach:3.162,color:n===0?0xffd692:0x8bc7ed});
 }
}
