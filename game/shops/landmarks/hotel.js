import {PI,seeded} from '../../library/kit.js';
import {windowGlass} from '../../library/architecture.js';
import {roundedFootprint,arc,softShape,arcShape,glazing} from './shape.js';
import {badge,entrance,greenDeck,smallTree,glassRail,roofUnit,metal,ink,graphite,wall,sand,copper,fog,light} from './fixtures.js';
const plaster=0xfff6e1,limestone=0xe4d9bf,pool=0x6299ad;
export function hotel(b,seed=1){
 const r=seeded(seed);
 const podium=b.at(0,0,-13.528);
 glazing(podium,0,2.679,0,34.476,5.355,19.677,0x326073,softShape);
 for(let j=-4;j<=4;j++){
  const x=j*3.823;if(Math.abs(j)<=1)continue;
  podium.box(x,2.478,9.875,.679,4.932,.834,limestone,'ceramic');
  podium.box(x,2.469,10.313,.132,4.332,.098,copper,'metal');
  podium.box(x,.415,9.934,.889,.833,1.042,sand,'concrete')
 }
 roundedFootprint(b,'hotel-podium',0,-13.528,34.476,19.677,5.453,.077,2);
 for(const s of [-1,1])for(const j of [2,3,4])b.solid(s*3.823*j,-3.567,.87,1.104,4.978,0,'hotel-column')
 for(const s of [-1,1]){
   const x=11.728*s;
   greenDeck(b,x,0,-2.538,7.277,r,{depth:1.272});
   smallTree(b,x+s*.431,.387,-2.719,.949,r);
   b.solid(x,-2.538,7.339,1.324,.936,0,'hotel-garden');
   b.box(s*16.779,2.328,-3.863,.834,4.637,.857,limestone,'concrete')
 }
 entrance(b,'hotel',.164,-3.646,11.03,4.987,3.276);
 arc(b,0,5.237,-12.756,35.768,.601,21.64,plaster,'coat',softShape);
 arc(b,0,4.948,-12.795,35.54,.194,21.567,graphite,'coat',softShape);
 arc(b,0,5.526,-12.863,35.257,.177,21.656,copper,'coat',softShape);
 // A solid lift spine holds the staggered floor plates. The cedar screens
 // have true depth and cast shadows onto the recessed guest-room glazing.
 const top=5.594,storey=3.314,floors=seed===1?11:[9,11,10][Math.floor(Math.abs(seed)/5)%3];
 const drop=(11-floors)*storey;
 for(let f=0;f<floors;f++){
  const t=f<4?0:f<8?1:2;
  const y=top+f*storey,x=[0,-.946,-2.467][t],front=[-4.881,-6.727,-8.979][t];
  const width=[32.959,30.471,27.183][t],depth=22.957+front,z=front-depth*.5;
  const a=b.at(x,y,z);
  a.box(0,storey*.5,0,width,storey-.118,depth,0x497485,windowGlass());
  a.box(0,storey*.5,0,width-.381,storey-.247,depth-.447,graphite,'paint');
  const drift=.18*Math.sin(f*1.13);
  arc(a,0,.018,.694,width+.897,.317,depth+2.214+drift,wall,'coat',softShape);
  arc(a,0,-.173,.712,width+.717,.103,depth+2.017+drift,0x7c7770,'coat',softShape);
  if(f>0){
    b.box(x-.214,y-.161,front+1.659+drift*.5,width-4.262,.044,.065,0xd5ad72,'lit');
  }
  const railWidth=width-4.576,mid=x+1.057;
  const u=front+1.692+drift*.5;
  glassRail(b,mid,y+.144,u,railWidth,1.684,pool);
  for(let k=-3;k<=3;k++){
   const px=mid+(railWidth/7.756)*k;
   b.box(px,y+1.697,front+.221,.196,3.225,.578,plaster,'paint');
   if((f+k)%3!==0)continue;
   for(let j=0;j<3;j++)b.box(px+.263+j*.163,y+1.71,front+.784,.093,3.041,.357,0xb18657,'wood')
  }
  for(const s of [-1,1]){
   const sx=x+s*width*.5;
   b.box(sx,y+1.74,front-.873,.294,3.237,1.466,plaster,'paint');
   for(const k of [.37,.704])b.box(sx,y+1.741,front-depth*k,.326,3.26,.292,limestone,'paint');
   b.box(x+s*(width*.39),y+1.727,-22.947,.477,3.29,.326,plaster,'paint')
  }
  for(const u of [-.322,0,.322])a.box(width*u,1.691,-depth*.5,.274,3.311,.581,limestone,'paint');
  if(f%3===1){
    a.box(width*.262,1.558,-depth*.5-.22,width*.189,2.443,.35,0x936f44,'ribs');
    for(const s of [-1,1])a.box(width*.262+s*width*.089,1.562,-depth*.5-.43,.128,2.486,.06,plaster,'paint')
  }
  if(f===4||f===8||f===0){
   const deck=front+1.032;
   for(const s of [-1,1]){
    greenDeck(b,mid+s*railWidth*.269,y+.156,deck,railWidth*.33,r,{depth:.798});
    smallTree(b,mid+s*railWidth*.314,y+.488,deck,.642,r)
   }
  }
 }
 const roof=top+floors*storey;
 arc(b,-2.592,roof,-15.413,28.463,.568,15.798,plaster,'coat',softShape);
 arc(b,-2.579,roof-.328,-15.463,28.149,.152,15.41,copper,'coat',softShape);
 glassRail(b,-2.068,roof+.228,-7.727,22.334,1.934);
 greenDeck(b,-5.545,roof+.241,-8.596,11.866,r,{depth:1.099});
 for(const x of [-9.406,-6.872,-3.223,4.032])smallTree(b,x,roof+.271,-9.041,.791,r);
 roofUnit(b,-3.142,roof+.211,-17.962,9.169,4.992);
 // Floating slatted roof over the dining terrace.
 for(const x of [.523,8.616])for(const z of [-10.301,-15.53])b.box(x,roof+1.627,z,.206,3.012,.214,copper,'metal');
 for(let i=0;i<12;i++)b.box(4.554,roof+3.225,-9.731-i*.573,10.292,.251,.281,limestone,'paint');
 arc(b,-13.921,24.806-drop*.5,-10.158,5.348,39.416-drop,9.632,limestone,'coat',softShape);
 b.box(-13.959,24.713-drop*.5,-5.337,3.766,38.917-drop,.266,ink,'ribs');
 for(let j=0;j<7;j++)b.box(-15.561+j*.532,24.584-drop*.5,-5.066,.236,39.213-drop,.542,j===2?copper:plaster,'paint');
 b.box(-15.575,24.598-drop*.5,-4.787,.064,39.153-drop,.064,light,'lit');
 badge(b,'hotel',-5.726,43.319-drop,-7.326,10.026,1.722);
 for(const x of [-9.633,-1.81]){
   b.box(x,roof+1.089,-7.648,.139,1.761,.177,metal,'metal');
   b.line([x,roof+1.856,-7.73],[x,roof+.162,-9.138],.063,metal,'metal',true)
 }
 arc(b,-13.917,44.655-drop,-10.093,5.704,.457,10.077,plaster,'coat',softShape);
 b.solid(-.215,-13.455,34.429,20.391,39.551-drop,5.472,'hotel-tower');
 return b
}
