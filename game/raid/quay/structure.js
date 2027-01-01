import {vessel} from './vessel.js'
import {gantry} from './gantry.js'
import {PI,P,lampshade,grille,lamp,railing} from './finish.js'
import {plate} from './plates.js'
import {X0,Z0,FLOOR} from './plan.js'
export function facilities(b,lamps,list){
  for(const s of [-1,1]){
    const q=b.at(59,0,s*15.737,s===1?PI:0)
    q.box(0,3.538,0,40.74,7.075,.39,0x984349,'ribs')
    q.box(0,1.047,.014,40.74,2.094,.458,P.navy,'paint')
    q.box(0,2.112,.197,40.71,.288,.053,P.amber,'paint')
    for(let j=0;j<12;j++){
      const x=(j-5.5)*3.36
      q.box(x,4.922,.106,3.192,2.757,.211,P.iron,'metal')
      q.box(x,4.965,.21,2.966,2.428,.039,0x437da3,'glass')
      q.box(x,4.692,.239,2.982,.087,.051,P.grey,'metal')
      q.box(x,4.912,.249,.082,2.692,.042,P.grey,'metal')
      q.box(x,6.029,.256,2.704,.058,.018,P.white,'lit')
      if(j%3===0){
        plate(q,j%2?'rule':'gang',x,1.221,.267,2.334,1.134)
        lampshade(q,x,3.125,.457,2.12)
      }
    }
  }
  for(const s of [40,46.22,52.44,58.66,64.88,71.1,77.32]){
    for(const f of [-1,1]){
      b.box(s,4.16,f*15.49,.349,8.317,.279,P.red,'paint')
      b.line([s,7.14,f*15.572],[s,10.06,0],.183,P.iron,'metal',true)
      b.box(s,7.453,f*13.29,.438,.347,4.184,0x863840,'paint')
    }
    b.box(s,7.174,0,.223,.239,31.56,P.iron,'metal')
    for(const y of [-8.61,7.88])b.box(s,6.946,y,1.667,.132,.473,P.white,'lit')
  }
  roof(b)
  for(const s of [46.22,58.66,71.1])for(const r of [-7.09,7.09]){
    lamps.push(lamp(X0+s,FLOOR+5.481,Z0+r,49,14,r>0?0xffd49f:0xc8eeff))
  }
  for(const s of [48.31,61.32,72.88]){
    lamps.push(lamp(X0+s,FLOOR+4.372,Z0+.385,31,11,0xe0f7ff))
    b.box(s,6.65,0,2.168,.154,.653,P.slate,'metal')
    b.box(s,6.553,0,2.039,.058,.532,P.white,'lit')
    for(const n of [-1,1])b.rod(s+n*.863,8.382,0,.029,3.462,P.iron,'metal')
  }
  gantry(b,list,lamps)
  vessel(b,lamps)
}
function roof(b){
 const pitch=2.92/15.572,angle=Math.atan(pitch),ruby=0xbf332b
 // Ribbed overhangs, a long monitor with a slit on either side of its
 // floating crown, and two bands of clear roof lights keep sunlight inside.
 for(const side of [-1,1]){
   for(const [lo,hi]of [[0,2.04],[5.29,10.29],[12.56,16.773]]){
      const m=(lo+hi)*.5
      b.box(59,10.339-m*pitch,side*m,43.945,.179,(hi-lo)*Math.sqrt(1+pitch*pitch),0xa83829,'ribs',0,0,side*angle)
      b.box(59,10.236-m*pitch,side*m,43.851,.048,(hi-lo)*Math.sqrt(1+pitch*pitch),0x795050,'metal',0,0,side*angle)
      for(const n of [lo,hi])b.box(59,10.195-n*pitch,n*side,43.917,.249,.126,P.iron,'metal')
   }
   for(const n of [40,46.22,52.44,58.66,64.88,71.1,77.32]){
     for(let j=0;j<5;j++){
       const z=2.215*j,t=(j+1)*2.215
       b.line([n,7.174,z*side],[n,10.04-t*pitch,t*side],.072,P.slate,'metal',true)
       b.line([n,7.174,t*side],[n,10.04-t*pitch,t*side],.061,P.iron,'metal',true)
     }
     b.line([n,5.17,15.493*side],[n,7.142,12.413*side],.139,ruby,'paint',true)
     b.line([n,6.172,15.493*side],[n,7.141,12.415*side],.069,P.trim,'metal',true)
     b.box(n,6.917,side*8.539,2.018,.054,.084,P.iron,'metal')
     if(n<77)for(let j=1;j<3;j++){
       for(const [lo,hi]of [[2,5.331],[10.246,12.62]])b.line([n+2.073*j,10.31-lo*pitch,lo*side],[n+2.073*j,10.31-hi*pitch,hi*side],.049,P.grey,'metal',true)
     }
   }
   b.box(59,7.201,side*16.825,44.085,.391,.185,ruby,'paint')
   b.box(59,6.923,side*16.842,44.116,.21,.234,P.navy,'metal')
   b.box(59,6.528,side*13.38,40.217,.572,.381,ruby,'paint')
   b.box(59,6.727,side*13.38,40.264,.114,.721,P.amber,'paint')
   b.box(59,6.293,side*13.38,40.307,.081,.656,P.navy,'metal')
   b.rod(59,6.745,side*15.258,.089,41.212,P.trim,'metal',0,PI/2)
   b.rod(59,3.014,side*15.421,.059,40.437,P.amber,'paint',0,PI/2)
   const cap=b.at(side<0?37.54:80.45,0,0,side*PI/2)
   for(const s of [-1,1]){
      cap.line([0,10.286,0],[s*16.94,7.121,0],.286,side<0?ruby:P.blue,'paint',true)
      cap.line([0,10.038,.269],[s*16.945,6.88,.269],.074,P.white,'metal',true)
      for(let j=0;j<8;j++){
         const t=j*1.944,h=2.62-pitch*(t+.97)
         if(h>.388){
           cap.box(s*(t+.971),7.26+h*.5,0,1.947,h,.198,side<0?ruby:P.blue,'ribs')
           cap.box(s*t,7.25+h*.5,.14,.139,h+.147,.123,P.navy,'metal')
         }
      }
      cap.rod(12.631*s,8.473,0,.078,1.741,P.grey,'metal')
      cap.rod(12.631*s,9.343,0,.114,.259,P.coral,'neon')
   }
   cap.box(0,8.367,.159,7.542,1.893,.228,P.navy,'metal')
   for(const s of [-1,1])grille(cap,2.796*s,8.33,.304,1.653,1.554)
   plate(cap,'berth',0,8.374,.296,3.671,1.674)
 }
 // An overhead travelling hoist and maintenance walk split the long
 // interior and give a sightline from the entrance to the occupied zone.
 for(const side of [-1,1]){
   const s=57.783+side*1.229
   b.box(s,6.031,0,.439,.773,27.51,P.amber,'paint')
   b.box(s,5.675,0,.534,.155,27.554,P.iron,'metal')
   for(let i=0;i<15;i++)b.box(s+side*.236,6.068,(i-7)*1.827,.078,.637,.108,P.rust,'metal')
   for(const r of [-13.328,13.328]){
     b.box(s,6.006,r,1.165,.653,1.015,P.iron,'metal')
     b.box(s,5.653,r,.909,.092,.687,P.white,'lit')
   }
   const a=b.at(s+side*.298,6.047,0,side*PI/2)
   a.box(0,0,0,4.99,1.672,.183,P.navy,'metal')
   plate(a,'rule',0,0,.102,4.871,1.573)
 }
 const trolley=b.at(57.783,0,-8.18)
 trolley.box(0,5.611,0,3.079,.441,2.384,0xf47722,'paint')
 trolley.rod(0,5.331,0,.427,1.955,P.slate,'metal',0,PI/2)
 for(const n of [-1,1]){
  trolley.rod(.65*n,4.708,0,.029,1.697,P.black,'metal')
  trolley.rod(1.028*n,5.338,0,.496,.145,P.amber,'paint',0,PI/2)
 }
 trolley.box(0,3.9,0,1.592,.356,.963,P.amber,'paint')
 trolley.put('ring',0,3.432,0,.71,.701,2.908,P.grey,'metal')
 for(const s of [46.22,64.88]){
   const q=b.at(s,0,s<60?10.214:-9.81,-PI/2)
   for(const side of [-1,1])q.rod(side*1.378,5.952,0,.029,2.55,P.iron,'metal')
   q.box(0,4.992,0,3.07,1.626,.137,P.navy,'paint')
   for(const side of [-1,1])plate(q,side>0?'gang':'hall',0,4.992,side*.076,2.924,1.467,side>0?0:PI)
   q.box(0,4.192,0,3.04,.037,.154,P.coral,'lit')
 }
}
