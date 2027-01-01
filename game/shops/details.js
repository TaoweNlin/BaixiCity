import * as T from 'three';
import {palette} from './pieces.js';
const {silver,nickel,cream,pearl,lit,ice,ink,green}=palette;
const jade=0x214840,walnut=0x724b34,brass=0xdda660,coffee=0x66391d;
const half=Math.PI*.5;

// Tensioned fabric over a quarter-round frame. Rib and hem positions
// are shared, so the two storefront awnings meet without a square gap.
const panels=new Map();
function panel(key,pts,ids){
 if(panels.has(key))return panels.get(key);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));
 g.setAttribute('uv',new T.Float32BufferAttribute(pts.flatMap(([x,y,z])=>[x+z,y]),2));
 g.setIndex(ids);g.computeVertexNormals();
 panels.set(key,g);return g
}
export function canopyTurn(m,cafe){
 const s=cafe?-1:1,count=cafe?7:5;
 const x=s*(cafe?5.734:5.96),z=cafe?-.266:-.04;
 const top=cafe?3.234:3.259,y=cafe?2.836:3.152,r=cafe?1.286:.869;
 const at=(i,d,h)=>[s*Math.sin(half*i/count)*d,h,Math.cos(half*i/count)*d];
 for(let i=0;i<count;i++){
  const close=at(i,0,top),p=at(i,r,y),q=at(i+1,r,y);
  const t=cafe?(i%2?jade:0xd5cba5):0x233465;
  const edge=cafe?.173:.099;
  const points=[close,p,q,at(i,r,y-edge),at(i+1,r,y-edge)];
  const inds=s<0?[0,2,1,1,2,3,3,2,4]:[0,1,2,1,3,2,3,4,2];
  const id=panel('canopy'+s+'-'+i,[...points,...points],[...inds,...inds.slice().reverse().map(q=>q+points.length)]);
  m.solid(id,x,0,z,1,1,1,t,cafe?'fabric':'satin');
  const a=[x+p[0],y-edge,z+p[2]],b=[x+q[0],y-edge,z+q[2]];
  m.rod(a,b,.05,cafe?brass:ice,cafe?'satin':'paint',cafe?.196:1.341,6)
 }
 m.b(s*5.978,3.813,.014,.292,1.269,.276,cafe?jade:ink,'satin');
 for(const yy of [3.311,4.395])m.b(s*6.013,yy,.038,.276,.038,.206,cafe?brass:ice,'paint',cafe?.367:1.332)
}
export function stitchWindow(m,w,cof,entry){
 const {b,card}=m;
 const slots=entry?6:4,width=(w-.238)/slots,tint=cof?brass:0xd2ff3f;
 for(let i=0;i<slots;i++){
   if(entry&&(i===2||i===3))continue;
   const x=(i-(slots-1)*.5)*width;
   if(cof){
    card('cafe-seal',x,1.376,-.084,.321,.376,.382);
    for(const s of [-1,1])b(x+s*width*.281,1.294,-.089,width*.326,.018,.012,tint,'paint',.457)
   }else{
    card('sneaker-seal',x,.688,-.083,.289,.336,.263);
    for(const s of [-1,1])b(x+s*width*.27,.696,-.091,width*.327,.015,.012,s<0?tint:ice,'paint',.734)
   }
 }
}
// A cup and saucer share a ceramic rim. Card uses the same atlas as the menus.
export function latte(m,x,y,z,scale=1){
 const s=scale,{solid,card}=m;
 solid('tube9',x,y+.009*s,z,.234*s,.018*s,.234*s,cream,'ceramic');
 solid('pot',x,y+.076*s,z,.154*s,.117*s,.154*s,pearl,'ceramic');
 solid('bead9',x,y+.131*s,z,.163*s,.019*s,.163*s,brass,'satin');
 solid('tube9',x,y+.14*s,z,.152*s,.003*s,.152*s,coffee,'vinyl');
 card('latte-art',x,y+.142*s,z,.151*s,.158*s,.176,0,-half);
 m.rod([x+.061*s,y+.107*s,z],[x+.101*s,y+.106*s,z],.013*s,pearl,'ceramic',0,5);
 m.rod([x+.101*s,y+.106*s,z],[x+.104*s,y+.067*s,z],.014*s,pearl,'ceramic',0,5);
 m.rod([x+.104*s,y+.067*s,z],[x+.06*s,y+.061*s,z],.013*s,pearl,'ceramic',0,5)
}
export function coffeeDetails(m){
 const {b,card,solid,rod,halo}=m;
 // Brass mounting rails, hanging bag shelf and an open grinder bay.
 for(let i=0;i<11;i++){
   const x=-2.012+i*.428;
   b(x,.596,-4.573,.034,.748,.045,brass,'steel');
 }
 b(.301,.554,-4.51,2.481,.61,.077,jade,'satin');
 card('brand5',.301,.554,-4.467,2.419,.554,.337);
 b(-.674,1.712,-4.808,2.187,.029,.043,lit,'paint',1.386);
 for(const s of [-1,1]){
   b(-.675+s*1.069,1.448,-4.81,.039,.522,.037,brass,'satin');
   b(-.675+s*.682,1.153,-4.794,.586,.106,.115,espressoLabel,'wood');
   card('pastry',-.675+s*.682,1.157,-4.733,.252,.087,.217)
 }
 for(const z of [-2.56,-1.412]){
   b(5.626,1.046,z,.399,2.086,.99,walnut,'wood');
   for(let i=0;i<3;i++)b(5.443,.623+i*.485,z,.479,.054,.939,0xe0af7b,'wood')
 }
 for(let i=0;i<8;i++){
  const x=1.888+(i%4)*.23,h=Math.floor(i/4)*.397;
  b(x,1.211+h,-5.094,.213,.307,.15,i%2?coffee:jade,'fabric');
  b(x,1.371+h,-5.096,.191,.047,.068,brass,'foil');
  card(i%2?'roast':'cafe-badge',x,1.244+h,-5.015,.179,.191,.157)
 }
 b(2.191,1.442,-5.161,1.11,.041,.471,walnut,'wood');
 for(const s of [-1,1])b(2.227+s*.536,1.273,-5.18,.033,.424,.413,brass,'satin');
 card('roast',-2.184,1.327,-4.742,.54,.537,.266);
 b(-2.184,1.325,-4.777,.589,.578,.067,jade,'satin');
 // Bowls, water glasses and a chalked table card.
 for(const x of [-3.47,3.37]){
  solid('tube7',x,.918,-1.6,.077,.19,.077,0xa2c8b8,'ceramic');
  solid('bead7',x,1.018,-1.6,.084,.012,.084,brass,'steel');
  b(x+.162,.976,-1.65,.163,.27,.028,brass,'satin');
  card('cafe-badge',x+.162,.974,-1.631,.15,.247,.213);
  halo(x,.827,-1.358,.874,.641,lit,.114)
 }
 for(const s of [-1,1]){
  b(s*4.689,2.322,-2.305,1.098,.041,.031,brass,'satin');
  for(const q of [-1,1])rod([s*4.689+q*.384,3.364,-2.304],[s*4.689+q*.384,2.322,-2.304],.014,nickel,'steel',0,5);
  card(s<0?'roast':'pastry',s*4.689,1.944,-2.305,.791,.742,.282)
 }
}
const espressoLabel=0x492a1e;

export function shoeLivery(m,d,shade,trim){
 // Shaped heel overlay, curved midsole insert and a double chevron.
 const band=[
 [-.448,.254,.132],[-.307,.238,.174],[-.179,.293,.128],[-.216,.133,.146],[-.395,.147,.153],
 [.004,.228,.149],[.189,.182,.174],[.337,.169,.174],[.165,.122,.178],[.011,.139,.146],
 [-.419,.073,.188],[-.32,.045,.183],[-.064,.061,.148],[-.212,.087,.18]
 ];
 const front=[0,3,1,0,4,3,1,3,2,5,9,6,6,9,8,6,8,7],mid=[10,11,12,10,12,13];
 for(const s of [-1,1]){
   const pts=band.map(([x,y,z])=>[x,y,z*s]);
   const a=panel('run-facet'+s,pts,s>0?front:front.slice().reverse()),b=panel('run-midsole'+s,pts,s>0?mid:mid.slice().reverse());
   m.solid(a,0,0,0,d,d,d,shade,'vinyl');
   m.solid(b,0,0,0,d,d,d,trim,'rubber',.13);
   for(const j of [-1,1]){
    const p=(-.019+j*.038)*d,r=.156*d*s;
    m.b(p,.208*d,r,.039*d,.168*d,.011*d,trim,'vinyl',.209,0,0,-.489)
   }
 }
 m.b(-.094*d,.357*d,0,.116*d,.048*d,.146*d,shade,'fabric',0,0,0,-.318);
 m.card('run-swatch',-.107*d,.386*d,0,.087*d,.103*d,.204,0,-half,-.26);
 for(let j=0;j<5;j++){
  const u=(.231+j*.033)*d;
  m.b(u,.139*d,.174*d,.011*d,.021*d,.006*d,ink,'fabric',0,0,0,.51)
 }
}
export function shoeDisplays(m){
 const {b,card,rod}=m;
 for(const s of [-1,1]){
  const st=s<0?-3.004:3.718;
  b(st,.161,-1.424,s<0?2.937:2.856,.127,1.041,0x0f223f,'satin');
  b(st,.206,-.906,s<0?2.872:2.788,.039,.017,s<0?0xccee39:0x57d4fe,'paint',1.131);
  for(const q of [-1,1])b(st+q*1.212,.465,-.975,.027,.511,.053,silver,'steel');
 }
 for(let j=0;j<3;j++)for(let k=0;k<6;k++){
  const x=-3.858+1.291*k,y=.526+j*.562;
  b(x,y+.346,-8.097,.94,.052,.668,k%2?0xd5ecf7:0x2b4190,'satin');
  card('sneaker-badge',x+.214,y+.191,-7.797,.218,.171,.153);
  card('run-swatch',x-.221,y+.203,-7.795,.091,.138,.051);
 }
 b(4.458,.802,-5.285,.682,.078,2.355,0x2e60a9,'satin');
 // A hanging race number and vertical track lane graphics on the steel return.
 for(const s of [-1,1]){
  b(1.108+s*.276,2.495,-2.071,.439,1.343,.063,s>0?0x21345f:0x404f7d,'satin');
  card(s>0?'sneaker-badge':'run-swatch',1.108+s*.276,2.361,-2.034,.383,.493,.537);
  rod([1.108+s*.276,3.308,-2.071],[1.108+s*.276,3.068,-2.071],.018,nickel)
 }
}
