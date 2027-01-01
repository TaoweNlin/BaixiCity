import {C,S,H,PI,T,rod,span,chain,barrier,ladder,pane,fenceBox,beacon,vent,badge,bandShape,cargoTones} from './common.js'
const box=(b,x,y,z,w,h,d,c)=>b.box(x,y,z,w,h,d,c,'paint')
export function turbine(b,n,phase){
 rod(b,0,.484,0,3.586,.968,C.concrete,n?10:22,'concrete')
 rod(b,0,1.147,0,3.313,.658,C.teal,n?10:22)
 rod(b,0,3.413,0,1.836,.519,C.sea,n?12:26)
 rod(b,0,48.916,0,1.024,1.342,C.red,n?12:26)
 box(b,0,52.729,-4.115,2.861,3.144,.427,C.sea)
 badge(b,14,0,8.031,1.791,2.39,1.055)
 for(const s of S){
  badge(b,14,s*1.539,52.816,-.511,4.563,1.577,s*H)
  box(b,1.523*s,51.537,-.103,.163,.395,7.772,C.teal)
 }
 if(n)return
 for(let i=0;i<3;i++){
  const a=i*T/3+phase
  b.rod(-1.962*Math.sin(a),52.721+1.962*Math.cos(a),4.245,.831,.32,C.iron,'metal',0,a,true)
 }
 rod(b,0,52.72,3.493,1.759,.29,C.iron,18,'metal',H)
 rod(b,0,52.72,5.681,.603,.174,C.red,16,'paint',H)
 box(b,0,54.539,-.281,3.184,.254,8.391,C.light)
 fenceBox(b,0,54.69,-.711,2.824,5.687)
 for(const s of S){
  rod(b,.831*s,55.368,-2.837,.077,1.553,C.iron)
  beacon(b,.831*s,56.136,-2.837)
 }
 vent(b,0,52.865,-4.394,2.326,1.166,4,PI)
 for(let j=0;j<4;j++){
  const y=6.682+j*12.341,r=1.882*(1-.514*y/52.702)
  rod(b,0,y,0,r+.033,.112,C.plate,26,'metal')
 }
 box(b,0,2.648,1.788,1.197,2.456,.296,C.navy)
 box(b,0,2.631,1.944,1.013,2.264,.069,C.steel)
 badge(b,11,0,3.138,1.986,.726,.39)
 box(b,.377,2.411,2.031,.083,.348,.096,C.dark)
 for(let j=0;j<7;j++)box(b,0,.116+.201*j,5.447-j*.347,1.747,.224,.39,C.plate)
 for(const s of S){
  span(b,[.861*s,1.02,5.526],[.861*s,2.397,3.301],.045,C.gold)
  for(let j=0;j<4;j++)box(b,s*.86,.684+.399*j,5.423-j*.702,.068,1.011,.068,C.iron)
 }
 b.solid(0,4.443,1.846,2.448,1.407,0,'turbine-stair')
 const gen=b.at(4.713,0,-1.777)
 box(gen,0,1.401,0,2.629,2.797,5.126,C.light)
 box(gen,0,2.833,0,2.822,.238,5.303,C.sea)
 vent(gen,0,1.596,2.572,2.149,1.196)
 badge(gen,14,1.321,1.41,0,3.331,1.398,H)
 gen.solid(0,0,2.652,5.284,3.126,0,'transformer')
}
function boat(b,x,y,z){
 rod(b,x,y,z,1.251,4.027,C.orange,12,'paint',H)
 for(const q of S){
  b.rod(x,y,z+2.118*q,1.342,.37,C.white,'paint',H)
  b.put('ball',x,y,z+2.133*q,2.469,2.331,2.336,C.orange,'paint')
 }
 box(b,x,y+.793,z,1.859,1.202,1.947,C.orange)
 box(b,x+.937*Math.sign(x),y+1.041,z,.074,.489,1.453,C.glass)
}
export function freighter(b,n,r){
 // Stacked bays use a continuous corrugated face at a distance. Near the
 // quay the individual boxes, fittings and deck lanes become visible.
 const heights=[3,2,3,3,2]
 for(let j=0;j<5;j++){
  const z=-23.896+j*12.625
  for(let k=0;k<heights[j];k++){
   const y=7.455+k*2.574
   if(n){
    for(const side of S)box(b,4.662*side,y,z,9.285,2.506,12.021,r.pick(cargoTones))
    continue
   }
   for(let i=0;i<7;i++){
    const x=(i-3)*2.574,c=r.pick(cargoTones)
    b.box(x,y,z,2.478,2.526,12.131,c,'ribs')
    if(i===0||i===6){
     const q=i===0?-1:1
     for(const d of S){
      box(b,x+1.235*q,y+1.18*d,z,.091,.136,12.136,C.iron)
      box(b,x+1.235*q,y,z+d*5.962,.087,2.421,.121,C.iron)
     }
     badge(b,[0,1,12,13][(k+j+(i===0?0:1))%4],x+1.289*q,y,z,4.022,1.314,q*H)
    }
    if(j===4||j===1&&k===1){
     box(b,x,y,z+6.086,.064,2.416,.049,C.navy)
     for(const f of S)box(b,x+f*.661,y,z+6.117,.041,2.182,.062,C.steel)
    }
   }
  }
 }
 for(const s of S){
  for(const z of [-15,12.46])badge(b,0,11.253*s,3.761,z,9.517,2.294,s*H)
  box(b,0,17.833,-36.199+s*5.467,21.312,.763,.084,C.navy)
  if(s===1)for(let j=0;j<3;j++)box(b,0,9.652+j*2.937,-36.687,18.168,.211,10.98,C.plate)
  if(s===1)box(b,0,21.991,-36.233,6.522,.191,.16,C.iron)
  if(n)continue
  pane(b,0,17.853,-36.195+s*5.529,21.037,.736,15,s===1?0:PI)
  pane(b,10.847*s,17.853,-36.128,10.471,.822,7,H*s)
  for(let j=0;j<3;j++){
   const h=8.222+j*2.944
   pane(b,8.416*s,h,-36.58,8.489,.928,7,H*s)
   pane(b,0,h,-36.687+5.117*s,15.718,1.033,12,s===1?0:PI)
   barrier(b,8.931*s,h+1.543,-36.651,10.34,8,.801,C.gold,H)
   barrier(b,0,h+1.543,-36.687+s*5.328,17.994,10,.814,C.gold)
  }
  boat(b,9.642*s,8.354,-35.338)
  for(const z of [-38.122,-32.55]){
   box(b,8.702*s,8.941,z,.247,6.119,.269,C.iron)
   span(b,[8.674*s,11.866,z],[10.086*s,10.401,z],.143,C.white)
   chain(b,[10.112*s,10.341,z],[9.662*s,8.151,z])
  }
  badge(b,0,-5.43+2.343*s,19.713,-45.386,3.222,1.115,H*s)
  for(let j=0;j<7;j++){
   const k=j/6
   const x=s*(11.177-9.341*k*k),z=35.331+18.612*k,y=6.285+1.897*k
   if(j){
    const h=(j-1)/6
    span(b,[s*(11.177-9.341*h*h),7.266+1.897*h,z-3.102],[x,y+.98,z],.066,C.steel)
   }
   box(b,x,y+.411,z,.098,1.158,.091,C.steel)
  }
  barrier(b,s*10.641,6.086,.241,68.521,22,1.017,C.white,H)
  box(b,11.361*s,5.798,-1.369,.086,.166,63.517,C.plate)
  for(const z of [-26.702,-12.65,11.331,28.577]){
   box(b,s*10.264,6.427,z,.648,.231,1.632,C.iron)
   for(const k of S)rod(b,s*10.251,6.782,z+.47*k,.228,.662,C.navy)
  }
  for(let i=0;i<8;i++){
   const x=i<1?10.619:10.718+i*.099
   box(b,x*s,1.154+.389*i,-28.717,.034,.081,i%2===0?.532:.321,C.white)
  }
  // Hawse pipes, stowed anchors and a row of steel storm ports.
  const hawse=b.at(s*9.918,4.876,44.473,s*1.246)
  hawse.put(bandShape(.071,14),0,0,0,1.336,1.418,.831,C.plate,'metal')
  hawse.rod(0,0,-.069,.568,.201,C.dark,'metal',H)
  box(hawse,0,-.792,.123,.219,1.986,.226,C.iron)
  for(const q of S)span(hawse,[0,-1.716,.147],[q*.894,-1.127,.137],.151,C.iron)
  for(let j=0;j<7;j++){
   const z=16.447+j*3.037
   box(b,s*11.319,5.383,z,.097,.196,1.707,C.dark)
   box(b,s*11.368,5.514,z,.071,.072,1.791,C.plate)
  }
  for(let k=0;k<4;k++){
   const z=-49.278+k*2.711
   box(b,s*8.613,6.317,z,.647,.558,.838,C.iron)
   rod(b,s*8.613,6.694,z,.334,.373,C.navy,8)
  }
  rod(b,s*5.244,7.031,39.744,.872,1.341,C.iron,12,'metal')
  rod(b,s*5.244,7.751,39.744,1.031,.211,C.red,12)
  span(b,[s*5.253,6.83,40.654],[s*3.764,7.952,49.113],.092,C.navy)
  span(b,[0,17.816,44.184],[s*7.24,6.641,39.039],.046,C.iron)
  span(b,[0,22.903,-36.216],[s*8.67,18.998,-36.411],.042,C.iron)
  beacon(b,10.493*s,19.012,-31.389,s<0?0x31ffe8:C.red)
 }
 if(n)return
 for(let j=-2;j<3;j++){
  box(b,0,6.135,-23.911+j*12.607+25.213,20.292,.237,12.367,C.iron)
 }
 for(const x of [-1.635,1.635]){
  rod(b,x,20.234,-36.174,.744,2.412,C.light,12)
  rod(b,x,21.475,-36.176,.906,.183,C.iron,12)
 }
 box(b,0,23.963,-36.193,4.787,.156,.392,C.light)
 box(b,0,15.376,44.237,4.167,.204,.267,C.plate)
 beacon(b,0,24.958,-36.247)
 ladder(b,-3.028,18.936,-45.358,4.119,H)
 badge(b,0,0,4.264,-53.983,6.661,1.445,PI)
 for(let j=0;j<4;j++){
  rod(b,-5.426,23.832,-46.723+j*.888,.436,.513,C.dark,9,'metal')
  rod(b,-5.426,24.126,-46.723+j*.888,.462,.128,C.iron,9,'metal')
 }
}
