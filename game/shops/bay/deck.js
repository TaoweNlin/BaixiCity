import * as T from 'three';
import {kit} from '../batch.js';
import {PI,half,dark,metal,steel,cream,teal,deep,amber,orange,gold,light,wood,jade,surf} from './art.js';

// Where each plank meets the next, preserve a shallow bevel, salt scuffs,
// end-grain darkening and countersunk double fasteners, in metre space.
function deckFinish(){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.024});
 mat.name='耐候木 · 沿海风化';
 return mat
}
export function deck(rnd){
 const mat=deckFinish(),planks=kit({mat:{map:{opaque:mat}}});
 const rows=61,step=14.476/rows;
 const hues=[0xad825b,0xba8962,0xb78c66,0xba916f,0xc49873,0xb48b6c,0xb8936f,0xad8b69,0xc1936a];
 for(let j=0;j<rows;j++){
  let x=-11.915,n=0,z=.119+(j+.5)*step;
  while(x<11.911){
   let w=n===0?[2.64,3.78,1.46,4.15,1.97][j%5]:3.87+rnd()*.69;
   if(11.915-x-w<1.173)w=11.915-x;
   planks.pack('opaque','box',x+w*.5,-.032,z,w-.005,.082,step-.005,hues[Math.floor(rnd()*hues.length)],[w,step,rnd(),1]);
   x+=w;n++
  }
 }
 const obj=planks.bake('防腐木铺面',false);obj.userData.isDeck=true;
 obj.traverse(o=>{if(o.isMesh){delete o.userData.shopChannel;o.receiveShadow=true}});
 return {obj,mat}
}
export function curb(m){
 const {b,card}=m;
 b(0,-.101,7.5,24,.197,15,0x534234,'stone');
 for(const s of [-1,1])b(s*11.951,-.046,7.499,.094,.108,14.992,0x72452a,'wood');
 for(const z of [.056,14.778])b(0,-.042,z,23.991,.096,z<2?.11:.414,metal,'steel');
 for(const x of [-10.32,-6.436,-2.776,2.776,6.436,10.32]){
  b(x,.004,14.726,2.166,.009,.176,dark,'rubber');
  for(let i=0;i<13;i++)b(x+(i-6)*.149,.008,14.726,.081,.004,.159,metal,'steel')
 }
 card('way',0,.012,1.64,2.49,.798,.055,PI,-half);
 for(const s of [-1,1]){
  b(s*1.508,.008,1.61,.014,.004,1.258,cream,'paint',.172);
  b(s*1.528,.009,1.61,.012,.004,1.264,amber,'paint',.164)
 }
}
function buoy(m,x,z){
 const {b,solid,cyl,rod,ao}=m;
 cyl(x,.072,z,.399,.141,.399,metal,'steel');
 solid('tube10',x,.327,z,.236,.442,.236,dark,'steel');
 solid('tube12',x,.526,z,.419,.112,.412,orange,'vinyl');
 solid('bead12',x,.375,z,.242,.089,.242,cream,'paint',.177);
 b(x,.142,z,.419,.023,.277,metal,'steel');
 ao(x,.016,z,.714,.615,.642)
}
export function seaRail(m,solidBox){
 const {b,rod,solid,cyl,card,halo}=m;
 const z=14.472;
 b(0,.121,z,23.915,.229,.281,0x646e71,'stone');
 b(0,.247,z,23.978,.039,.332,metal,'steel');
 b(0,1.133,z,23.988,.099,.134,wood,'wood');
 b(0,1.083,z,23.929,.048,.068,deep,'satin');
 for(const y of [.459,.722,.933])b(0,y,z,23.967,.028,.028,steel,'steel');
 for(let i=0;i<=16;i++){
  const x=(i-8)*1.482;
  b(x,.678,z,.089,.949,.096,deep,'satin');
  b(x,.284,z,.151,.066,.163,metal,'steel');
  b(x,.905,z-.053,.049,.235,.023,amber,'paint',.423);
  if(i%4===0){
    b(x,1.189,z,.181,.136,.193,cream,'paint',1.672);
    b(x,1.291,z,.232,.069,.225,deep,'satin');
    halo(x,1.197,z-.141,.273,.432,light,.309,false)
  }
 }
 solidBox('harbor-edge',0,z,24,.354,1.261);
 for(const x of [-7.888,7.888]){
  b(x,.744,14.405,1.006,.285,.066,deep,'satin');
  card('warning',x,.743,14.367,.961,.229,.17,PI);
 }
 for(const x of [-11.37,11.37]){
  buoy(m,x,13.824);
  solidBox('bollard'+x,x,13.824,.499,.477,.568)
 }
 for(const x of [-5.849,5.849]){
  solid('loop.081',x,.891,14.208,.764,.764,.764,0xf15926,'rubber',.212);
  for(let k=0;k<4;k++){
    const u=Math.cos(k*half)*.382,v=Math.sin(k*half)*.382;
    b(x+u,.895+v,14.207,.153,.097,.143,cream,'vinyl',.182,0,0,half*k)
  }
  b(x,.817,14.337,.116,.719,.103,metal,'steel');
  solidBox('lifering'+x,x,14.234,.942,.212,.896,.37)
 }
}
