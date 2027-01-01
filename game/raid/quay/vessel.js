import {Pad,rounded} from '../../estuary/east/skin.js'
import {P,PI,railing,lampshade,grille,soft,lamp} from './finish.js'
import {plate} from './plates.js'
import {X0,FLOOR,Z0} from './plan.js'

// Working coastal freighter, cargo-crane and enclosed aft bridge.
// Sections are measured from the quay deck, not the water datum.
const stations=[[-16.8,3.13],[-16.6,3.72],[-16.1,4.19],[-15.3,4.51],[-13.2,4.68],[-10.5,4.76],[6.5,4.76],[8.8,4.63],[10.7,4.35],[12.21,3.96],[13.64,3.42],[15.61,2.34],[16.78,1.43],[17.96,.15]]
const sheer=x=>Math.max(0,(x-8)*.091)
function shell(b){
 const pad=new Pad()
 for(const side of [-1,1]){
   function rail(y,breadth,rake=0){
     return stations.map(([x,w])=>[x-rake*Math.max(0,(x-11)/7),y+sheer(x),side*w*breadth])
   }
   for(const [y0,w0,y1,w1,t,r0=0,r1=0]of [
     [-2.9,.843,-.673,.977,0xba412c,2.42,.45],[-.673,.977,-.512,.986,P.white,.45,.341],
     [-.512,.986,.774,1,P.navy,.341],[.774,1,.976,1,P.teal],[.976,1,1.047,1,P.white],
     [1.047,1,1.49,1,P.navy],[1.49,1,1.58,1.01,P.iron]]){
       pad.strip(rail(y0,w0,r0),rail(y1,w1,r1),t,'paint',side<0)
   }
   const top=rail(1.57,1.01),rim=rail(.701,1),hand=rail(2.565,1)
   for(let i=1;i<top.length;i++){
     b.line(rim[i-1],rim[i],.137,P.soot,'rubber')
     if(i===6||i===5)continue
     b.line(top[i],hand[i],.044,P.trim)
     b.line(hand[i-1],hand[i],.036,P.white)
     b.line(hand[i-1].map((v,j)=>j===1?v-.41:v),hand[i].map((v,j)=>j===1?v-.41:v),.025,P.trim)
   }
   railing(b.at(-3.25,1.566,4.713*side),19.69,.995,P.light,1.924)
 }
 pad.cap([...stations,...stations.map(([x,w])=>[x,-w]).reverse()],x=>1.568+sheer(x),P.slate,'metal')
 pad.commit(b)
 b.box(-16.775,-.477,0,.07,4.084,6.34,P.navy,'paint')
 railing(b.at(-16.717,1.555,0,PI/2),6.3,.99,P.light)
 for(const x of [-13.21,-10.62,-4.53,3.1,8.02,10.39]){
   const z=x<7?4.807:x<9?4.706:4.503
   b.put('ring',x,.118+sheer(x),z,1.17,1.17,2.51,P.soot,'rubber')
   for(const s of [-1,1])b.line([x+s*.321,.464,z+.021],[x+s*.492,1.706+sheer(x),z-.107],.036,P.grey,'metal')
 }
 plate(b,'ship',-7.42,.151,4.746,4.263,.861)
}
function pilothouse(b){
 const skin=new Pad()
 for(const [x,w,d,y,h,r,col]of [[-9.2,9.6,7.3,1.55,2.51,.62,P.white],[-9.2,9.9,7.62,3.72,.34,.57,P.teal],
    [-8.83,10.32,7.98,4.06,.214,.61,P.light],[-8.36,7.53,5.79,4.22,1.08,.532,P.white],[-8.27,7.87,6.1,5.271,.26,.42,P.navy],
    [-8.19,8.87,6.98,6.87,.29,.57,P.light],[-8.19,8.79,6.86,7.14,.16,.47,P.teal]]){
   skin.slab(rounded(x,0,w,d,r,3),y,h,col)
 }
 const a=rounded(-8.27,0,7.79,6,.36,3),c=rounded(-8.19,0,8.49,6.62,.49,3)
 skin.strip([...a,a[0]].map(([x,z])=>[x,5.52,z]),[...c,c[0]].map(([x,z])=>[x,6.905,z]),0x176188,'glass')
 skin.commit(b)
 for(const s of [-1,1]){
   for(let i=0;i<6;i++)b.line([-11.947+i*1.463,5.51,s*3.009],[-12.11+i*1.56,6.911,s*3.321],.067,P.navy,'metal',true)
   for(let i=0;i<5;i++)b.line([-8.27+s*3.898,5.522,-2.66+i*1.331],[-8.19+s*4.251,6.9,-2.93+i*1.462],.066,P.navy,'metal',true)
   railing(b.at(-8.83,4.266,s*3.902),9.31,.925,P.light,1.731)
   railing(b.at(-8.813+s*5.005,4.259,0,PI/2),7.071,.918,P.light)
   for(let j=0;j<3;j++){
    b.rod(-12.961+j*.961,2.939,3.661*s,.326,.083,P.navy,'metal',PI/2)
    b.rod(-12.961+j*.961,2.939,3.708*s,.243,.042,0x1168a6,'glass',PI/2)
   }
   b.box(-9.68,2.584,3.679*s,1.007,2.121,.121,P.iron)
   b.box(-9.68,2.554,3.767*s,.831,1.973,.072,P.trim,'metal')
   b.box(-9.68,3.042,3.812*s,.57,.519,.024,P.navy,'glass')
   b.box(-9.424,2.49,3.841*s,.28,.045,.071,P.slate,'metal')
 }
 b.box(-6.86,2.497,4.799,4.327,1.553,.105,P.navy,'metal')
 plate(b,'ship',-6.86,2.497,4.866,4.207,1.449)
 lampshade(b,-6.86,3.651,3.813,2.671)
 b.box(-7.1,4.811,3.974,2.561,.95,.088,P.navy,'metal')
 plate(b,'rule',-7.1,4.811,4.029,2.517,.824)
 grille(b,-10.34,4.809,2.95,2.105,.71)
 for(const x of [-10.83,-6.02]){
   b.rod(x,8.001,0,.181,1.704,P.trim,'metal')
   b.rod(x,8.748,0,.564,.61,P.white,'coat',0,0,true)
   b.put('ball',x,9.062,0,1.11,.854,1.11,P.white,'paint')
   b.rod(x,8.523,0,.581,.181,P.teal,'paint')
 }
 b.rod(-8.26,9.62,0,.116,4.91,P.light,'metal')
 for(const s of [-1,1]){
    b.line([-8.26+s*1.027,7.241,0],[-8.26,10.344,0],.059,P.trim)
    b.line([-8.26,8.127,0],[-8.26+s*1.63,9.559,0],.048,P.grey)
    b.rod(-8.26+s*1.653,10.41,0,.046,1.692,P.iron,'metal')
    b.rod(-8.26+s*1.653,11.25,0,.093,.17,s>0?P.sea:P.coral,'neon')
 }
 b.box(-8.26,9.56,0,3.572,.142,.173,P.light,'metal')
 b.box(-8.26,10.486,0,2.307,.251,.512,P.white,'metal',.568)
 b.rod(-8.26,12.114,0,.115,.218,P.coral,'neon')
 b.box(-7.446,11.512,0,1.672,.611,.043,P.red,'paint',.182,-.082)
 for(const s of [-1,1]){
    b.rod(-13.6,5.701,s*2.099,.43,3.61,P.navy,'paint')
    b.rod(-13.6,7.474,s*2.099,.457,.545,P.amber,'paint')
    b.rod(-13.6,7.816,s*2.099,.459,.188,P.iron,'metal')
 }
}
function deckCrane(b){
 b.rod(5.67,2.801,0,.897,2.606,P.amber,'paint',0,0,true)
 b.rod(5.67,3.88,0,.973,.419,P.iron,'metal')
 soft(b,5.81,4.572,0,2.157,1.264,1.938,0xfe8c1d,'paint',.129)
 for(const side of [-1,1]){
   b.line([5.398,4.922,side*.542],[11.374,7.92,side*.542],.343,P.amber,'paint',true)
   b.line([6.221,4.317,side*.543],[9.383,6.73,side*.543],.135,P.iron,'metal')
   b.line([6.218,4.317,side*.544],[8.344,5.951,side*.544],.197,P.rust,'metal')
   b.line([11.374,7.88,side*.541],[15.665,4.944,side*.542],.238,P.amber,'paint',true)
   b.line([15.66,4.828,side*.544],[15.614,3.128,side*.074],.024,P.black)
 }
 b.rod(11.374,7.92,0,.51,1.85,P.iron,'metal',PI/2)
 b.rod(11.374,7.92,0,.261,1.93,P.gold,'paint',PI/2)
 b.box(15.611,3.126,0,.492,.468,.439,P.amber,'paint')
 for(const x of [-1.35,.84,2.972]){
   b.box(x,2.689,1.618,2.064,2.237,3.044,0xd75532,'ribs')
   for(const i of [-1,1])b.box(x+i*.944,2.689,3.17,.109,2.237,.125,P.rust,'paint')
 }
 b.box(.799,3.858,1.618,6.382,.158,3.236,P.iron,'metal')
 b.box(.799,2.95,-1.652,6.45,2.791,2.741,P.teal,'ribs')
 b.box(.802,2.986,3.241,2.964,1.472,.081,P.navy,'metal')
 plate(b,'shut',.802,2.986,3.291,2.861,1.342)
 for(const x of [8.34,9.45,10.51]){
   b.rod(x,2.31+sheer(x),2,.463,2.96,P.white,'paint',PI/2)
   b.rod(x,2.31+sheer(x),3.48,.344,.091,P.red,'paint',PI/2)
   b.box(x,1.744+sheer(x),2,1.039,.323,3.153,P.slate,'metal')
 }
}
export function vessel(base,lamps){
 const b=base.at(128.2,0,1.5,-PI/2)
 shell(b);pilothouse(b);deckCrane(b)
 for(const s of [-1,1])for(const a of [-.107,.107]){
   const x=10.351*s
   b.line([x,1.574,4.1+a],[x+2.982*s,.423,6.541+a],.049,P.grey,'coat')
 }
 lamps.push(lamp(X0+122.83,FLOOR+3.76,Z0-5.36,31,9.5,0xffedbe))
}

