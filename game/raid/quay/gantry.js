import {P,PI,lampshade,grille,lamp,railing,soft,bolts,stripe} from './finish.js'
import {plate} from './plates.js'
import {X0,Z0,FLOOR} from './plan.js'

// Rubber-tyred yard gantry, with the remaining suspended spreader above
// the combat envelope. All four bogies have the collision plan's footprint.
const blue=0x09689c,sky=0x108bcc,orange=0xff7a23
function bogie(b,w,d,no){
 soft(b,0,.965,0,w,1.012,d,P.navy,'paint',.113)
 soft(b,0,2.433,0,w-.124,2.142,d-.152,blue,'paint',.134)
 b.box(0,3.411,0,w,.257,d,P.iron,'metal')
 b.box(0,1.357,0,w+.014,.346,d+.013,P.amber,'paint')
 for(const s of [-1,1]){
   const c=b.at(0,0,0,s<0?PI:0)
   for(const p of [-1,1]){
     c.rod(p*.547,.419,.736,.436,.514,P.soot,'rubber',PI/2,0,true)
     c.rod(p*.547,.419,.987,.28,.049,P.grey,'metal',PI/2,0,true)
     c.rod(p*.547,.419,1.014,.154,.049,P.navy,'metal',PI/2)
     c.box(p*.898,2.446,.961,.104,1.813,.162,P.trim,'metal')
   }
   stripe(c,0,1.361,1.037,1.91,.244,P.black,P.amber)
   grille(c,0,2.731,.957,1.421,.697)
   c.box(0,2.004,.966,1.358,.06,.026,P.white,'lit')
   const q=b.at(0,0,0,s*PI/2)
   q.box(0,1.993,1.054,1.594,.554,.058,P.iron,'metal')
   grille(q,0,1.998,1.096,1.396,.361)
   plate(q,s<0?'warning':no<2?'dock':'isolate',0,2.77,1.063,1.367,.716)
   bolts(q,0,2.77,1.078,1.454,.816)
   lampshade(q,0,.912,1.163,1.166,P.mint)
 }
}
function liftingBeam(b){
 for(const s of [-1,1]){
   b.box(4.14*s,12.355,3.77,1.487,1.651,37.72,blue,'paint')
   b.box(4.14*s,11.578,3.77,1.692,.279,37.816,P.navy,'metal')
   b.box(4.14*s,13.102,3.77,1.681,.246,37.816,sky,'paint')
   b.box(4.14*s,13.257,3.77,.169,.11,37.856,P.grey,'metal')
   b.box(5.221*s,11.591,3.77,.783,.151,37.663,P.slate,'grate')
   railing(b.at(5.55*s,11.633,3.77,PI/2),37.635,.903,P.light,2.507)
   for(let j=0;j<21;j++){
     const z=j*1.857-14.712
     b.box(4.14*s,12.36,z,1.559,1.341,.096,P.navy,'metal')
   }
   const g=b.at(s*5.662,12.471,0,s*PI/2)
   g.box(0,0,0,5.431,1.945,.113,P.navy,'metal')
   plate(g,'berth',0,0,.066,5.302,1.802)
   for(const n of [-1,1]){
     g.box(n*3.63,.005,0,1.79,.984,.111,P.white,'paint')
     stripe(g,n*3.63,.01,.061,1.761,.943,P.light,P.teal,4)
   }
   for(const z of [-13.6,21.283]){
       b.box(4.143*s,13.517,z,.51,.513,.487,P.iron,'metal')
       b.rod(4.143*s,13.981,z,.135,.43,P.coral,'neon')
   }
   for(const z of [-11.43,-3.643,3.65,11.43,19.126]){
     b.box(4.153*s,11.356,z,.712,.231,1.691,P.iron,'metal')
     b.box(4.153*s,11.232,z,.548,.031,1.563,P.white,'lit')
   }
 }
 for(const z of [-14.241,-10.62,10.62,22.453]){
   b.box(0,12.452,z,7.482,1.566,.53,sky,'paint')
   b.box(0,11.669,z,7.314,.173,.59,P.iron,'metal')
 }
 for(let j=0;j<7;j++){
   const z=-14.6+j*5.241
   b.line([j%2?3.477:-3.477,12.654,z],[j%2?-3.477:3.477,12.654,z+5.241],.113,P.grey,'metal',true)
 }
}
function spreader(b){
 b.box(0,13.67,0,9.17,.542,4.197,orange,'paint')
 b.box(0,14.102,0,5.183,.564,3.988,P.slate,'metal')
 b.box(0,8.149,0,3.342,.705,1.677,P.iron,'metal')
 b.box(0,7.733,0,6.992,.367,1.967,P.amber,'paint')
 for(const s of [-1,1]){
   const g=b.at(s*3.484,7.687,0,s*PI/2)
   g.box(0,0,0,2.463,.456,.309,P.amber,'paint')
   stripe(g,0,.024,.161,2.393,.342,P.black,P.gold,6)
   for(const n of [-1,1]){
     b.rod(2.343*s,13.758,n*1.543,.462,1.305,P.amber,'paint',0,PI/2)
     b.rod(1.219*s,8.461,n*.666,.379,.523,P.rust,'metal',PI/2)
     b.rod(1.219*s,8.461,n*.927,.243,.052,P.gold,'metal',PI/2)
     for(const u of [-1,1])b.line([2.61*s+u*.307,13.683,n*1.407],[1.219*s+u*.271,8.574,n*.665],.032,P.black,'metal')
     b.box(s*3.407,7.462,n*1.012,.251,.597,.28,P.iron,'metal')
     b.box(s*3.407,7.413,n*1.159,.184,.171,.032,P.signal,'neon')
   }
 }
}
function cabin(b){
 soft(b,0,0,0,2.292,2.34,2.253,orange,'paint',.115)
 b.box(0,.121,0,2.316,1.684,2.264,P.navy,'metal')
 b.box(0,.121,0,2.339,1.457,2.291,0x1586af,'glass')
 b.box(0,1.227,0,2.487,.165,2.514,P.light,'metal')
 for(const s of [-1,1]){
   b.box(s*1.16,.121,0,.067,1.684,.094,P.iron,'metal')
   for(const p of [-1,1])b.box(s*1.14,.121,p*1.123,.124,1.684,.129,P.iron,'metal')
 }
 lampshade(b.at(0,0,0,-PI/2),0,-.897,1.172,1.327,P.white)
}
export function gantry(base,list,lamps){
 let no=0
 for(const q of list)if(q.style==='gantry')bogie(base.at(q.s,0,q.r),q.w,q.d,no++)
 const b=base.at(105.08)
 for(const s of [-1,1]){
   for(const n of [-1,1]){
     const z=n*10.62,x=s*4.14
     b.box(x,7.501,z,1.287,8.023,1.297,blue,'paint')
     b.box(x,4.132,z,1.391,.812,1.383,sky,'paint')
     b.box(x,4.148,z,1.408,.27,1.408,P.white,'paint')
     b.box(x,10.925,z,1.472,1.084,1.479,sky,'paint')
     b.line([x,7.79,z],[x,11.465,n*6.738],.299,blue,'paint',true)
     b.line([x,8.125,z],[x,11.5,n*13.945],.228,blue,'paint',true)
     b.line([x,6.461,z],[0,11.133,z],.271,sky,'paint',true)
     b.line([x,10.245,z],[0,6.573,z],.145,P.iron,'metal',true)
     for(const a of [-1,1])b.box(x+.638*s,7.51,z+.603*a,.144,7.274,.133,P.trim,'metal')
     const g=b.at(x+.683*s,0,z,s*PI/2)
     g.box(0,6.99,0,.915,4.32,.082,P.navy,'paint')
     for(let j=0;j<13;j++)g.box(0,5.013+j*.314,.123,.662,.061,.113,P.grey,'metal')
     for(const a of [-1,1])g.box(.333*a,6.924,.138,.047,4.012,.073,P.trim,'metal')
   }
   b.box(0,6.544,10.62*s,8.601,.71,.78,P.blue,'paint')
   b.box(0,6.181,10.62*s,8.701,.124,.842,P.iron,'metal')
   b.box(0,11.087,10.62*s,8.66,.95,.838,P.blue,'paint')
   lamps.push(lamp(X0+105.08,FLOOR+6.11,Z0+9.94*s,46,13,0xd4f3ff))
 }
 liftingBeam(b);spreader(b.at(0,0,-1.1));cabin(b.at(-4.14,10.137,5.25))
}

