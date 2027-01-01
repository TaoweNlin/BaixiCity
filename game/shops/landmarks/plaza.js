import {PI,seeded} from '../../library/kit.js';
import {roundedFootprint,arc,ovalShape,softShape,glazing,curtain} from './shape.js';
import {badge,entrance,greenDeck,smallTree,roofUnit,metal,ink,graphite,wall,sand,copper,fog,light} from './fixtures.js';
const pale=0xebe8d7,green=0x38605c,ochre=0xca8a4a;
function balcony(b,x,y,z,w,d,r,index){
 // Repeated ellipsoidal cornices have genuinely projecting soffits. Dark
 // reveals, gold edge and a translucent blue belt track the whole perimeter.
 arc(b,x,y-.371,z,w-.346,.242,d-.22,0x21383e);
 arc(b,x,y-.217,z,w-.153,.092,d-.092,copper);
 arc(b,x,y-.049,z,w,.328,d,pale);
 arc(b,x,y+.197,z,w-.046,.253,d-.031,0xe4decc);
 arc(b,x,y+.361,z,w-.11,.059,d-.073,light,'lit');
 arc(b,x,y+.823,z,w-.631,.911,d-.584,0x548787,curtain());
 arc(b,x,y+1.281,z,w-.492,.091,d-.485,green);
 if(index!==0){
   const cz=z+d*.5;
   for(const s of [-1,1])greenDeck(b,x+s*w*.15,y+.643,cz-1.269,w*.235,r,{color:0x95805b});
   for(const t of [-.192,.161])smallTree(b,x+w*t,y+.957,cz-1.249,index%2?.977:.785,r)
 }
}
export function plaza(b,seed=1){
 const r=seeded(seed);
 // A recessed colonnade follows the curved retail podium at ground level.
 glazing(b,0,2.544,-14.609,38.53,5.082,21.713,0x29576a);
 for(const s of [-1,1]){
  for(const x of [7.65,11.28,14.81,18.37]){
   const z=x>17?-9.118:x>14?-5.733:-3.043;
   b.rod(x*s,2.47,z,.311,4.945,0xd9bf94,'metal');
   b.rod(x*s,.267,z,.429,.521,green,'metal');
   b.rod(x*s,4.534,z,.517,.782,copper,'metal');
   b.solid(x*s,z,.838,.814,4.978,0,'plaza-column')
  }
  greenDeck(b,s*12.154,0,-2.233,6.801,r,{depth:1.232,color:0xcfc0a3});
  smallTree(b,s*11.932,.412,-2.232,.999,r);
  b.solid(s*12.154,-2.233,6.876,1.292,.781,0,'plaza-planting')
 }
 entrance(b,'plaza',0,-3.642,11.463,4.925,3.414);
 roundedFootprint(b,'plaza-lobby',0,-14.609,38.53,21.713,5.153,.228,4);
 const courses=[[0,5.322,-14.113,43.759,27.389],[-.708,9.423,-14.409,42.419,26.648],[-1.827,13.512,-15.439,39.838,24.164],[-3.129,17.621,-16.075,36.971,21.489]];
 for(let k=0;k<courses.length;k++){
   const [x,y,z,w,d]=courses[k];
   balcony(b,x,y,z,w,d,r,k);
   if(k===courses.length-1)continue;
   glazing(b,x-.27,y+2.088,z-.622,w-4.438,4.201,d-4.277,0x385f79);
   for(const s of [-1,1]){
     // Southern sweep is framed by tilted anodised sun fins, tangential to the arc.
     for(let j=0;j<9;j++){
       const a=(j+.5)*PI/18,hw=w-4.438,hd=d-4.277;
       const xf=x-.27+s*hw*(.272+.228*Math.sin(a)),zf=z-.622+hd*(.272+.228*Math.cos(a));
       b.box(xf,y+2.48,zf,.123,3.374,.538,j%3===2?copper:green,'metal',s*a,-.128*s)
     }
   }
 }
 b.solid(-.123,-14.149,43.704,27.309,13.326,4.819,'plaza-eaves');
 // Oval sky garden and rooftop cafe offset from the lower podium.
 const opposite=Math.abs(seed)%4>=2;
 const rooftop=b.at(opposite?7.218:0,0,0);
 const terrace=b.at(opposite?-15.839:0,0,0);
 glazing(rooftop,-7.11,21.397,-17.843,23.626,7.199,15.198,0x357377,ovalShape);
 for(const y of [21.344,24.919]){
   arc(rooftop,-7.113,y,-17.831,25.132,.465,16.759,pale,'coat',ovalShape);
   arc(rooftop,-7.112,y-.263,-17.814,24.879,.11,16.594,0xcf9049,'coat',ovalShape)
 }
 arc(rooftop,-6.849,25.342,-18.066,23.481,.584,15.276,green,'coat',ovalShape);
 arc(rooftop,-6.806,25.744,-18.171,23.774,.196,15.611,light,'lit',ovalShape);
 // The warm fascia stops at the edge of a real opaque roof.
 arc(rooftop,-6.806,25.862,-18.171,23.64,.173,15.495,0x44525c,'coat',ovalShape);
 arc(rooftop,-6.806,25.979,-18.171,23.12,.098,15.184,0x68757b,'coat',ovalShape);
 roofUnit(rooftop,-7.63,26.017,-18.431,10.642,5.811);
 for(const s of [-1,1]){
    const u=-6.806+7.167*s
    rooftop.box(u,26.159,-18.406,2.124,.268,6.254,graphite,'metal')
    for(const a of [-1,1]){
       const v=-18.406+a*1.486
       rooftop.box(u,26.708,v,1.935,.934,2.667,0x9ba5a5,'coat')
       rooftop.rod(u,27.186,v,.77,.137,ink,'metal')
       rooftop.rod(u,27.297,v,.241,.139,metal,'metal')
    }
 }
 // A gold trellis spirals across the planted terrace, visible above the street.
 for(let j=0;j<16;j++){
  const t=j/15,x=1.141+t*10.487,h=4.721-1.181*t+1.606*Math.sin(t*PI),v=-13.191-t*3.302;
  terrace.box(x,17.813+h*.5,v-.02,.225,h,.238,copper,'metal',0,.119);
  terrace.box(x-.293,17.868+h,v+1.393,.27,.31,7.21,0xe6bc79,'metal',-.109,.08)
 }
 for(const u of [4.08,8.573])smallTree(terrace,u,18.195,-11.982,1.077,r);
 // Framed double-height crest at the focus of the terraced facade.
 b.box(-.848,10.019,-.881,11.113,3.068,.566,green,'ribs');
 badge(b,'plaza',-.847,10.061,-.549,10.709,2.631);
 const side=b.at(-20.464,0,-12.271,-PI*.5);
 badge(side,'plaza',0,7.259,.829,6.711,1.295);
 // The rear service elevation also faces the road on a through block.
 for(const u of [-9.62,-7.23,7.23,9.62]){
   b.box(u,2.513,-25.412,.676,4.997,.481,0x675142,'ribs');
   b.box(u,2.549,-25.714,.136,4.462,.171,copper,'metal')
 }
 for(const x of [-14.231,13.266]){
   b.box(x,2.496,-23.721,.719,4.986,.746,pale,'paint')
 }
 const back=b.at(0,0,-25.454,PI);
 back.box(0,1.628,0,6.73,3.298,.311,graphite,'ribs');
 badge(back,'plaza',0,3.961,.16,5.716,1.007);
 
 return b
}
