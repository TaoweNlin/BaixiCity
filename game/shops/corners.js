// Two wraps for the ends of a terrace. Positive local z points towards
// the pavement. Side components use the very same metre-scale coordinates.
import * as T from 'three';
import {canopyTurn,stitchWindow,coffeeDetails,shoeLivery,shoeDisplays,latte} from './details.js';
import {text3} from './letters.js';
import {palette,casework} from './pieces.js';
import {pottedTree,fixture} from './retail.js';
import {cafe} from './interiors.js';
import {foldedCloth,awning} from './facades.js';
const {nickel,silver,pearl,cream,lit,ice,dark,ink,orange}=palette;
const hi=Math.PI/2,pi=Math.PI;
const brass=0xd89a52,espresso=0x402c23,walnut=0x815538,jade=0x1e4840,blue=0x25417a,volt=0xcafa2d,sky=0x4ecbfc;

export function localShop(m,x,y,z,a){
 const cs=Math.cos(a),sn=Math.sin(a);
 const p=(u,h,v)=>[x+u*cs+v*sn,y+h,z-u*sn+v*cs];
 return {
   b:(u,h,v,w,b,d,c,k,l,r=0,rx,rz)=>m.b(...p(u,h,v),w,b,d,c,k,l,a+r,rx,rz),
   solid:(id,u,h,v,w,b,d,c,k,l,r=0,rx,rz)=>m.solid(id,...p(u,h,v),w,b,d,c,k,l,a+r,rx,rz),
   cyl:(u,h,v,w,b,d,c,k,l,r=0,rx,rz)=>m.cyl(...p(u,h,v),w,b,d,c,k,l,a+r,rx,rz),
   orb:(u,h,v,w,b,d,c,k,l,r=0,rx,rz)=>m.orb(...p(u,h,v),w,b,d,c,k,l,a+r,rx,rz),
   card:(id,u,h,v,w,b,l,r=0,rx,rz,c)=>m.card(id,...p(u,h,v),w,b,l,a+r,rx,rz,c),
   halo:(u,h,v,w,d,c,k,f=true,sq=0,r=0)=>m.halo(...p(u,h,v),w,d,c,k,f,sq,a+r),
   ao:(u,h,v,w,d,k=.48)=>m.halo(...p(u,h,v),w,d,0,k,true,1,a),
   pane:(u,h,v,w,b,k,r=0,c)=>m.pane(...p(u,h,v),w,b,k,r+a,c),
   rod:(u,v,...rest)=>m.rod(p(...u),p(...v),...rest)
 }
}
function shell(m,cof){
 const s=cof?-1:1;
 m.b(0,-.057,-4.5,11.98,.13,8.992,cof?0xa88258:0x929cb5,cof?'wood':'tile');
 m.b(0,4.374,-4.5,11.985,.248,8.995,cof?jade:ink,'satin');
 m.b(0,3.381,-4.5,11.92,.202,8.964,cof?0x82583b:0x293955,'satin');
 m.b(0,1.924,-8.908,11.94,3.846,.166,cof?0xad7752:0x24496a,cof?'wood':'paint');
 m.b(-s*5.922,2.16,-4.524,.151,4.32,8.952,cof?walnut:0x24496a,cof?'wood':'paint');
}
function plateGlass(m,w,cof,entry){
 const {b,pane,card}=m;
 const frame=cof?espresso:ink,trim=cof?brass:silver;
 b(0,.162,-.168,w,.316,.309,frame,'stone');
 b(0,.327,-.127,w,.066,.262,trim,'satin');
 b(0,3.215,-.154,w,.228,.321,frame,'satin');
 b(0,1.254,-.101,w,.052,.021,trim,'steel');
 const n=entry?6:4,span=(w-.238)/n;
 for(let i=0;i<=n;i++){
   const x=(i-n*.5)*span;
   b(x,1.699,-.138,.108,2.949,.232,frame,'satin');
   b(x,1.672,-.018,.028,2.905,.026,trim,'steel');
   b(x,.366,-.095,.154,.598,.211,trim,'satin');
   if(i>=n)continue;
   const center=x+span*.5;
   pane(center,1.723,-.111,span-.064,2.753,.141,0,cof?0xd49960:0x79bbe9);
   if(cof){
     b(center,2.641,-.072,span-.063,.064,.085,brass,'steel');
     b(center,2.89,-.078,.034,.476,.063,brass,'steel')
   }else b(center,.376,-.066,span-.077,.031,.11,sky,'paint',1.484)
 }
 stitchWindow(m,w,cof,entry);
 // A flush closed pair of framed glass doors, separate pull handles.
 if(entry){
  for(const s of [-1,1]){
   b(s*.967,1.468,-.069,.067,2.915,.146,frame,'satin');
   b(s*.116,1.209,.05,.042,.876,.052,trim,'steel');
   for(const yy of [.827,1.562])b(s*.116,yy,-.007,.043,.046,.131,trim,'steel');
   b(s*.486,.18,-.051,.91,.283,.061,trim,'satin')
  }
  b(0,2.734,-.091,1.947,.087,.132,trim,'satin');
  b(0,.799,-.062,1.866,.151,.039,frame,'satin');
  card(cof?'brand5':'brand6',0,.804,-.043,1.63,.146,.232);
  card('word10',-.578,1.584,-.054,.61,.107,.586)
 }
}
function coffeeSign(m,w,secondary){
 const {b,card,rod,cyl,halo}=m;
 b(0,3.83,.036,w,1.274,.286,jade,'satin');
 b(0,3.168,.209,w+.071,.153,.568,espresso,'wood');
 for(const q of [3.274,3.343,4.311,4.398])b(0,q,.208,w-.083,.032,.056,brass,'steel',.262);
 if(!secondary){
   text3(m,'候光咖啡',-.577,3.837,.279,.766,.137,0xffcb81,.801,{material:'satin',space:1.167});
   card('brand5',3.922,3.821,.207,2.993,.772,.473);
   card('cafe-badge',-4.122,3.791,.219,.936,.907,.513);
 }else{
   card('brand5',.281,3.832,.198,3.482,.887,.566);
   for(const s of [-1,1])card('cafe-badge',s*3.114,3.829,.205,.785,.785,.493)
 }
 for(const s of [-1,1]){
  const x=s*(w*.5-.179);
  cyl(x,1.567,.021,.307,3.112,.301,jade,'satin');
  for(const y of [.19,.32,2.899])cyl(x,y,.021,.317,.058,.315,brass,'steel')
 }
 // Lightweight woven canopy. Brass curved rails form the lower hem.
 foldedCloth(m,0,2.836,.512,w-.531,1.016,.398,0x244e45,0xd5cba5,secondary?21:27);
 rod([-w*.5+.21,2.647,1.068],[w*.5-.21,2.647,1.068],.051,brass,'satin');
 for(let j=0;j<5;j++){
  const x=(j-2)*w*.174;
  b(x,2.983,.19,1.139,.082,.191,lit,'ceramic',1.374)
 }
 halo(0,.03,.334,w,1.895,lit,.115,true,1)
}
function sportSign(m,w,secondary){
 const {b,card}=m;
 b(0,3.861,.051,w,1.236,.297,0x121d34,'satin');
 const count=secondary?28:40;
 for(let i=0;i<count;i++)b((i-(count-1)*.5)*(w-.564)/count,3.829,.239,.127,1.191,.081,0x233359,'satin',0,0,0,-.197);
 if(secondary){
   card('brand6',0,3.819,.289,3.86,.912,.566);
   for(const s of [-1,1])card('sneaker-badge',s*3.181,3.794,.305,.923,.884,.531)
 }else{
  text3(m,'跃线运动',-.617,3.879,.393,.838,.148,0xfbfbff,.986,{space:1.218});
  card('sneaker-badge',-4.378,3.875,.305,1.021,.999,.759);
  card('brand6',3.858,3.851,.299,2.911,.707,.427)
 }
 b(0,4.412,.302,w,.047,.093,sky,'vinyl',1.417);
 for(const s of [-1,1]){
  const x=s*(w*.5-.321);
  b(x,1.67,.046,.287,3.106,.169,blue,'satin',0,0,0,s*.113);
  b(x,1.67,.138,.054,3.089,.033,volt,'vinyl',2.216,0,0,s*.113);
 }
 awning(m,0,3.206,.375,w,.873,blue,volt,ice,secondary?5:7)
}
function coffeeTable(m,x,z,a){
 const t=localShop(m,x,0,z,a);
 t.solid('tube12',0,.783,0,.886,.068,.886,walnut,'wood');
 t.solid('tube8',0,.409,0,.061,.691,.061,brass,'steel');
 t.solid('tube8',0,.047,0,.446,.067,.446,ink,'satin');
 for(const s of [-1,1]){
  const u=s*.738;
  for(const j of [-1,1])t.b(u+j*.134,.242,0,.052,.438,.252,walnut,'wood');
  t.b(u,.472,0,.423,.111,.436,0x875039,'wood');
  t.b(u+s*.187,.704,0,.064,.538,.437,jade,'fabric',0,0,0,-s*.093);
  latte(t,s*.194,.817,0,.966);
 }
 t.ao(0,.027,0,2.61,1.294,.591)
}
function hangingLight(m,x,z,y){
 const {rod,solid,halo}=m;
 rod([x,3.343,z],[x,y+.115,z],.016,ink);
 solid('cap',x,y,z,.457,.263,.457,0xe0ae62,'satin',.19);
 solid('tube12',x,y-.118,z,.429,.062,.429,lit,'paint',2.099);
 halo(x,y-.131,z+.285,.931,.617,lit,.27,false)
}
export function cafeFloor(m,rnd){
 const {b,card,cyl,solid,ao}=m;
 casework(m,.32,-5.216,6.102,1.035,1.114,walnut);
 b(.32,.576,-4.627,5.872,.826,.067,jade,'satin');
 coffeeDetails(m);
 b(.32,.967,-4.596,5.879,.021,.031,lit,'paint',1.314);
 for(let i=0;i<3;i++)hangingLight(m,-1.606+i*1.939,-5.211,2.235);
 cafe(m,1.412,1.066,-5.301);
 b(-.688,1.128,-5.186,2.353,.11,.683,brass,'steel');
 for(let j=0;j<5;j++){
  const x=-1.546+j*.395;
  solid('egg',x,1.264,-5.1,.304,.179,.226,0xce7b3c,'paint',.144);
  b(x,1.275,-5.121,.038,.168,.226,0xffc477,'paint',.08,0,0,.17)
 }
 m.pane(-.663,1.436,-4.82,2.161,.606,.141);
 b(-.69,1.754,-5.143,2.226,.058,.692,brass,'satin');
 card('coffeeMenu',.123,2.14,-8.717,5.363,2.113,.364);
 for(const a of [-1,1])card(a<0?'roast':'pastry',4.12*a,2.102,-8.724,1.763,1.819,.278);
 card('beanWall',5.789,2.126,-5.211,5.201,1.342,.186,-hi);
 ao(.361,.022,-5.131,7.205,1.87,.687);
 for(const x of [-3.313,3.217]){
   coffeeTable(m,x,-1.373,0);
   hangingLight(m,x,-1.365,2.264)
 }
 coffeeTable(m,-4.771,-4.784,hi);
 coffeeTable(m,-4.771,-7.064,hi);
 hangingLight(m,-4.742,-4.786,2.159);
 hangingLight(m,-4.749,-7.084,2.286);
 pottedTree(m,-4.782,-2.489,5,1.26)
}
// Unit shoe length is 1. X is travel, Y up and Z across the outsole.
const shoeShapes={};
function profile(id,rows,n){
 if(shoeShapes[id])return shoeShapes[id];
 const pos=[],uv=[],ids=[];
 for(const [x,bottom,top,r] of rows){
   for(let j=0;j<n;j++){
    const a=pi*2*j/n;
    const y=(top+bottom)*.5+Math.sin(a)*(top-bottom)*.5;
    pos.push(x,y,r*Math.cos(a));uv.push(x+.5,j/n)
   }
 }
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<n;j++){
   const a=i*n+j,b=i*n+(j+1)%n;
   ids.push(a,a+n,b,b,a+n,b+n)
 }
 for(let j=1;j<n-1;j++){
   const end=n*(rows.length-1);
   ids.push(0,j,j+1,end,end+j+1,end+j)
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ids);geo.computeVertexNormals();
 shoeShapes[id]=geo;return geo
}
export function sneaker(m,x,y,z,d,shade=0x345692,trim=volt,detailed=false,yaw=0){
 const upper=profile('upper',[[-.476,.081,.364,.073],[-.408,.086,.427,.147],[-.22,.085,.363,.166],[-.09,.079,.344,.137],[.117,.079,.26,.149],[.32,.074,.211,.176],[.462,.111,.179,.109],[.496,.132,.161,.049]],8);
 const bottom=profile('sole',[[-.498,.04,.13,.094],[-.406,.002,.137,.175],[-.25,.003,.129,.178],[0,.04,.102,.142],[.227,.002,.108,.178],[.364,.019,.131,.185],[.497,.098,.146,.114]],8);
 const t=localShop(m,x,y,z,yaw);
 t.solid(upper,0,0,0,d,d,d,shade,'knit');
 t.solid(bottom,0,0,0,d,d,d,0xdadfe2,'rubber');
 shoeLivery(t,d,0x163267,trim);
 if(!detailed)return;
 t.solid('round',-.308*d,.369*d,0,.229*d,.066*d,.204*d,0x242738,'rubber');
 t.solid('bead12',-.312*d,.382*d,0,.257*d,.021*d,.216*d,0x203460,'knit');
 t.halo(0,.002*d,0,1.089*d,.455*d,0,.612,true,1);
 t.b(-.464*d,.374*d,0,.043*d,.169*d,.089*d,trim,'fabric',0,0,0,.181);
 for(let j=0;j<4;j++){
   const a=(-.047+j*.079)*d,h=(.338-j*.031)*d;
   t.rod([a-.044*d,h+.013*d,-.077*d],[a+.044*d,h-.015*d,.077*d],.021*d,0xfff4d4,'fabric',.136,6);
   t.rod([a-.044*d,h+.014*d,.077*d],[a+.044*d,h-.013*d,-.077*d],.021*d,0xfff4d4,'fabric',.136,6);
   for(const s of [-1,1])t.solid('tube6',a-.046*d,h-.004*d,.083*d*s,.046*d,.019*d,.043*d,nickel,'steel',0,0,.405*s)
 }
 for(let j=0;j<7;j++){
  const u=(-.398+j*.13)*d,v=(j===3?.044:j===6?.041:.009)*d;
  t.b(u,v,0,d*.102,d*.028,d*.206,ink,'rubber')
 }
}
export function sneakerFloor(m,rnd){
 const {b,card,cyl,rod,ao,halo}=m;
 shoeDisplays(m);
 card('soleWall',-1.14,2.64,-8.767,7.91,1.277,.633);
 card('runPoster',-5.81,1.776,-4.917,5.818,2.341,.37,hi);
 for(const s of [-1,1]){
   b(1.01+s*4.419,2.603,-4.652,.067,.082,7.927,sky,'paint',1.477);
   b(0,2.911,-4.854+s*2.864,10.824,.09,.146,ice,'paint',1.19)
 }
 for(const [x,z,a] of [[-3.009,-1.44,0],[4.378,-4.929,-hi]]){
   const t=localShop(m,x,0,z,a);
   t.b(0,.446,0,2.833,.879,.89,blue,'satin');
   t.b(0,.848,0,2.94,.039,.994,volt,'paint',1.58);
   t.card('brand6',0,.403,.457,1.491,.382,.459);
   sneaker(t,0,.901,0,2.155,0x3264cd,volt,true,.137);
   t.ao(0,.018,0,4.028,1.65,.641)
 }
 for(const s of [-1,1]){
  const x=3.768+s*.749;
  casework(m,x,-1.461,1.324,1.112+s*.199,.919,ink);
  sneaker(m,x,1.148+s*.199,-1.471,.987,s===1?0xce4e2c:0xc4d3d7,s===1?cream:blue,true,-.251)
 }
 for(let i=0;i<3;i++){
   const y=.526+i*.562;
   b(-.638,y,-8.179,7.961,.088,.969,silver,'satin');
   b(-.638,y+.033,-7.686,7.86,.04,.045,ice,'paint',1.065);
   for(let j=0;j<6;j++)b(-3.858+j*1.291,y+.204,-8.103,.892,.274,.607,((i+j)%3?blue:volt),'paint')
 }
 for(const z of [-6.459,-2.797]){
  b(3.966,1.365,z,.069,2.684,.487,sky,'paint',1.606,0,0,-.216);
  halo(3.916,1.239,z,1.041,2.393,sky,.272,false)
 }
}
export function cornerStore(exterior,inside,kind,add,rnd){
 const cof=kind==='cafe',s=cof?-1:1;
 shell(exterior,cof);
 const side=localShop(exterior,s*5.999,0,-4.5,s*hi);
 plateGlass(exterior,12,cof,true);plateGlass(side,9,cof,false);
 const sign=cof?coffeeSign:sportSign;sign(exterior,12,false);sign(side,9,true);
 canopyTurn(exterior,cof);
 add('side-canopy',s*(cof?6.498:6.372),-4.5,cof?1.174:.932,8.996,.643,cof?2.619:3.02);
 if(cof){
  cafeFloor(inside,rnd);fixture(exterior,4.353,.981,.315,'pastry',espresso,lit);
  add('menu',4.353,.32,.809,.441,1.482)
 }else sneakerFloor(inside,rnd);
}

