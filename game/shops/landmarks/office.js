import {PI,seeded} from '../../library/kit.js';
import {roundedFootprint,arc,softShape,bevelShape,crownShape,curtain,glazing} from './shape.js';
import {badge,entrance,greenDeck,smallTree,roofUnit,metal,ink,graphite,wall,sand,copper,fog,light,cyan} from './fixtures.js';
const bright=0xb7c9d1,alloy=0x365466,steel=0x476275,blue=0x2e536d;
// Standing seams, a transverse inspection lane and paired solar strings.
// Local u follows the exact slope of crownShape, in horizontal metres.
function slopingRoof(t,w,d,cap,topHeight){
 const slope=.643*cap/w,q=Math.hypot(1,slope),alpha=-Math.atan(slope)
 const panel=(x,z,W,D,lift,H,hex,m='solid')=>{
   t.box(x+lift*slope/q,topHeight(x)+lift/q,z,W*q,H,D,hex,m,0,alpha)
 }
 const border=0x6f8592,rail=0xb5c1c0,batten=0x293b4a
 const field=w*.838,depth=d*.788,pairs=Math.max(2,Math.floor((field-.94)/3.3))
 const bay=(field-.92)/(pairs*2),n=Math.max(4,Math.round(depth/2.43))
 const tz=depth/n
 panel(0,0,field+.252,depth+.348,.068,.183,batten)
 panel(0,0,.872,depth+.345,.194,.162,0x77808a)
 for(let j=-5;j<=5;j++)panel(0,j*depth/11,.817,.082,.307,.079,0x303f50)
 for(const side of [-1,1]){
    panel(0,side*(.5*depth+.124),field+.292,.126,.257,.316,border)
    panel(side*(field*.5+.101),0,.107,depth+.355,.25,.297,border)
    panel(side*.431,0,.052,depth+.053,.284,.161,rail)
    for(let i=0;i<pairs;i++){
       const x=side*(.46+(i+.5)*bay)
       panel(x,0,bay-.039,depth,.194,.102,0x96a3a8)
       for(let j=0;j<n;j++){
          const z=tz*(j+.5)-depth*.5
          // A small rack of roof lights alternates with the solar sheets.
          const glass=i===pairs-1&&j>=2&&j<n-2
          panel(x,z,bay-.097,tz-.084,.269,.078,glass?0x436374:(i+j)%3?0x1d334b:0x192a44,glass?'coat':'solid')
          if(glass)panel(x,z,.055,tz-.077,.312,.066,border)
       }
    }
    for(const off of [-.35,.35])panel(side*.413,off*depth,.123,.132,.621,.809,rail)
    panel(side*.413,0,.091,.714*depth,1.048,.087,rail)
 }
}
function spire(b,{x,z,w,d,y,height,mirror}){
 const t=b.at(x,y,z,mirror?PI:0);
 glazing(t,0,height*.5,0,w,height,d,mirror?0x265271:0x296394,bevelShape);
 const cap=height*.183;
 // Sloping mechanical crown. Its shoulders follow the same cut as the glazing.
 arc(t,0,height+cap*.5,0,w-.12,cap,d-.12,alloy,'coat',crownShape);
 arc(t,0,height+cap*.5,0,w,cap,d,0x4182aa,curtain(),crownShape);
 const topHeight=u=>height+cap*(1-.643*(u/w+.5));
 slopingRoof(t,w,d,cap,topHeight);
 for(const s of [-1,1]){
  const dz=s*d*.5;
  for(let j=0;j<=7;j++){
   const px=(j/7-.5)*w*.739,h=topHeight(px);
   t.box(px,h*.5,dz,.146,h,.293,j%3===0?bright:steel,'metal');
   if(j===0||j===7)t.box(px,h*.5,dz+.147*s,.078,h-.19,.049,cyan,'lit');
   if(j===3)t.box(px+.129,h*.5,dz,.058,h,.239,copper,'metal')
  }
  // The two bevel edges read as broad metal tracks against the glass.
  for(const a of [-1,1]){
    const u=w*.438*a,h=topHeight(u);
    t.box(u,h*.5,d*.439*s,.637,h+.326,.354,bright,'metal',s*a*.776);
    t.box(u+.09*a,h*.5,d*.447*s,.237,h-.096,.184,blue,'metal',s*a*.776)
  }
  const h=topHeight(s*.5*w);
  for(let k=0;k<8;k++){
   const u=(k/7-.5)*d*.722;
   t.box(w*.5*s,h*.5,u,.269,h,.138,k%5?steel:bright,'metal')
  }
  for(let j=0;j<6;j++){
   const z=(j-2.5)*.117*d;
   t.box(w*.5*s,h-.656,z,.197,1.127,.998,alloy,'ribs')
  }
  const dz1=dz*.978;
  t.line([-.379*w,topHeight(-.379*w),dz1],[.38*w,topHeight(.38*w),dz1],.149,bright,'metal',true);
  t.line([-.379*w,topHeight(-.379*w)-.329,dz1+s*.062],[.38*w,topHeight(.38*w)-.329,dz1+s*.062],.039,cyan,'neon',true)
 }
 for(let k=1;k<=Math.floor(height/3.817);k++){
  const h=k*3.817;
  arc(t,0,h,0,w+.162,k%5===0?.604:.119,d+.158,k%5===0?alloy:ink,'coat',bevelShape);
  if(k%5===0)arc(t,0,h+.328,0,w+.227,.062,d+.22,bright,'coat',bevelShape)
 }
 arc(t,0,height+.239,0,w+.188,.377,d+.157,bright,'coat',bevelShape);
 for(const s of [-1,1]){
  const a=-.391*w;
  t.box(a,topHeight(a)-1.679,s*d*.45,.318,5.326,.322,bright,'metal');
  t.box(a,topHeight(a)+1.099,s*d*.45,.246,.174,.246,0xff6053,'neon')
 }
}
export function office(b,seed=1){
 const r=seeded(seed);
 const variant=seed===1?0:Math.abs(seed)%10===9?1:[1,0,2,3][Math.floor(Math.abs(seed)/10)%4];
 const cut=variant*3.817,fall=[0,7.634,3.817,0][variant];
 glazing(b,0,4.286,-14.412,30.936,8.569,21.142,0x274e70,bevelShape);
 roundedFootprint(b,'office-lobby',0,-14.412,30.936,21.142,8.591,.131,1);
 for(const s of [-1,1])b.solid(s*8.616,-3.572,6.78,.616,4.98,0,'office-lobby-fin');
 for(const y of [5.256,8.681]){
  arc(b,0,y,-14.014,31.641,.551,21.854,graphite,'coat',bevelShape);
  arc(b,0,y+.315,-14.014,31.687,.116,21.914,copper,'coat',bevelShape)
 }
 entrance(b,'office',.15,-3.716,8.652,4.917,3.431);
 for(const s of [-1,1]){
   greenDeck(b,s*10.092,0,-2.226,6.115,r,{color:metal,depth:1.312});
   smallTree(b,s*9.251,.393,-2.299,1.108,r);
   b.solid(s*10.092,-2.226,6.188,1.346,.962,0,'office-planting');
   for(let j=0;j<6;j++){
     const x=s*(5.552+j*1.277);
     b.box(x,4.294,-3.678,.266,8.528,.683,j%3===0?copper:bright,'metal',s*.374);
     b.box(x,4.466,-3.317,.041,7.719,.049,0xe2cbaf,'lit')
   }
 }
 // Two asymmetric fingers flank a recessed stack of elevated gardens.
 spire(b,{x:-6.33,z:-14.814,w:17.598,d:19.478,y:8.832,height:61.071-cut,mirror:false});
 spire(b,{x:9.781,z:-12.759,w:10.918,d:17.736,y:8.832,height:45.808-fall,mirror:true});
 glazing(b,3.172,31.112-fall*.5,-18.325,4.363,44.383-fall,10.517,0x214559,bevelShape);
 for(const y of [8.991,27.917-fall*.461,46.997-fall]){
   b.box(3.389,y+.908,-9.678,6.97,1.775,5.987,graphite,'ribs');
   b.box(3.389,y+1.826,-9.539,7.243,.161,6.481,bright,'metal');
   greenDeck(b,3.372,y+1.943,-6.972,6.567,r,{color:alloy});
   for(const x of [1.326,4.538])smallTree(b,x,y+2.251,-7.388,.874,r)
 }
 badge(b,'office',-6.214,66.568-cut,-4.583,10.613,2.328);
 for(let j=0;j<7;j++){
  const u=7.16+j*.825;
  b.box(u,8.907,-3.092,.332,3.219,.211,j%2?bright:metal,'metal',0,.164)
 }
 b.solid(-6.33,-14.814,17.846,19.598,72.696-cut*1.183,8.83,'office-high');
 b.solid(9.781,-12.759,11.056,17.963,55.113-fall*1.183,8.83,'office-low');
 return b
}
