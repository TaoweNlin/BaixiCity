import {C,S,H,PI,rod,span,chain,barrier,ladder,pane,fenceBox,beacon,vent,badge,container,mix} from './common.js'
const box=(b,...p)=>b.box(...p,'paint')
const pt=(x,y,z)=>[x,y,z]

export function gantry(b,lod,r){
 if(!lod){
  const a=b.at(0,12.33,13.473,H)
  container(a,12.152,C.red,0,1)
 }
 for(const s of S){
  // The travelling bridge sits on a pair of driven bogies per rail.
  const x=s*11.19
  box(b,x,.073,-7.888,1.055,.144,40.24,C.iron)
  box(b,5.789*s,27.612,-7.799,2.487,2.273,17.042,C.red)
  box(b,s*4.797,28.093,-.001,1.514,.27,63.519,C.red)
  box(b,s*4.797,30.429,-.084,1.604,.219,63.377,C.red)
  for(const d of S){
   if(s===1)box(b,0,27.769,-8+d*6.577,14.012,2.195,1.813,C.red)
   box(b,x,1.121,-8+11*d,3.281,2.221,6.663,C.iron)
   span(b,pt(6.14*s,27.775,-8+6.136*d),pt(3.01*s,50.423,-8),.412,C.red)
   span(b,pt(3.04*s,50.191,-8),pt(4.828*s,30.597,-7.953+20.031*d),.113,C.navy)
   if(lod)continue
   const p=b.at(x,0,-8+11*d)
   box(p,0,2.436,0,3.363,.613,6.914,C.red)
   box(p,1.665*s,1.413,0,.113,.631,5.761,C.gold)
   badge(p,15,1.734*s,1.437,0,5.731,.612,s*H)
   for(let j=0;j<4;j++){
    const z=-2.364+j*1.58
    rod(p,1.318*s,.628,z,.591,.837,C.dark,12,'rubber',0,H)
    rod(p,1.711*s,.628,z,.391,.146,C.plate,10,'metal',0,H)
    rod(p,1.778*s,.628,z,.176,.134,C.iron,9,'metal',0,H)
   }
   for(const k of S){
    box(p,.93*k,2.926,2.713*d,.159,.528,.153,C.gold)
    beacon(p,.93*k,3.201,2.713*d)
   }
   // Alternating ties and an outboard inspection platform on the legs.
   span(b,[s*11.19,2.71,-8+10.55*d],[s*7.751,17.892,-8-7.99*d],.217,C.orange)
   span(b,[s*11.175,3.645,-8+d*11.176],[s*9.091,12.22,-8+1.199*d],.178,C.white)
   span(b,[s*8.491,13.119,-8+d*9.198],[s*6.338,26.852,-8-d*6.238],.159,C.white)
   if(s===1)box(b,0,9.283,-8+9.533*d,21.04,1.042,1.334,C.red)
   box(b,s*8.501,14.34,-8+8.712*d,3.736,.353,3.495,C.plate)
   fenceBox(b,s*8.502,14.515,-8+8.712*d,3.527,3.327)
   for(let j=0;j<5;j++){
    const f=j/5
    const a=pt(s*(10.981-4.71*f),3.184+22.826*f,-8+d*(10.779-4.46*f))
    const end=pt(a[0]+s*1.152,a[1]+.39,a[2]+d*.294)
    span(b,a,end,.196,C.white)
    box(b,end[0],end[1]+.118,end[2],.354,.316,.43,C.iron)
   }
  }
  // Open diagonal bracing beneath the two parallel boom girders.
  span(b,[6.119*s,27.713,-1.41],[8.511*s,15.42,-16.615],.34,C.red)
  box(b,0,29.344,s*30.94,10.72,2.024,.913,C.red)
  for(const z of [-30.2,-15.23,.02,15.22,30.2]){
   box(b,s*5.76,27.746,z,.741,.213,1.759,C.iron)
   b.box(s*5.827,27.584,z,.547,.094,1.344,C.warm,'lit')
   if(Math.abs(z)>25||Math.abs(z)<1)b.anchor('navLamp',s*5.827,27.453,z,0,{color:0xffd392,energy:.527,scale:.537})
  }
  beacon(b,s*3.347,51.949,-7.97)
  if(lod)continue
  for(let j=0;j<25;j++){
   const z=-30.88+j*2.485
   box(b,s*5.437,29.287,z,.123,2.273,.168,C.steel)
   span(b,[s*5.494,28.236,z],[s*5.494,30.258,z+2.437],.055,C.plate)
   if(j%2===0){
    box(b,0,28.003,z,9.997,.467,.366,C.iron)
    span(b,[-4.39,28.24,z],[4.39,28.24,Math.min(30.712,z+3.96)],.099,C.plate)
   }
  }
  box(b,s*5.944,30.553,-.41,.974,.106,62.862,C.iron)
  barrier(b,6.412*s,30.604,-.432,62.74,25,1.067,C.gold,H)
  // Machine room ventilators, transformer bracing and railings.
  for(const z of [-26.13,-23.12,-20.11])vent(b,6.803*s,33.141,z,2.453,2.812,7,H*s)
  box(b,s*5.757,35.948,-23.134,1.419,.711,7.019,C.iron)
  for(const z of [-24.73,-21.624])rod(b,s*3.495,35.902,z,1.069,.477,C.steel,15,'grate')
  span(b,[3.847*s,43.081,-7.95],[3.69*-s,49.887,-7.95],.203,C.white)
  span(b,[4.873*s,34.076,-7.95],[3.941*-s,43.081,-7.95],.203,C.white)
  // Trolley, lift ropes and spreader.
  for(const d of S){
   const y=13.473+1.023*d
   chain(b,[s*5.462,14.972,y],[s*2.164,27.14,y],.036)
   chain(b,[s*5.561,14.973,y],[s*5.252,27.14,y],.032)
   rod(b,4.47*s,27.392,y,.527,1.268,C.iron,12,'metal',0,H)
   box(b,5.546*s,15.491,y,.432,1.265,.511,C.navy)
  }
 }
 box(b,0,15.116,13.473,12.534,.565,2.527,C.gold)
 box(b,0,26.415,14.672,3.981,2.041,3.367,C.white)
 box(b,0,26.438,16.394,3.533,1.318,.178,C.glass)
 box(b,0,30.776,-23.418,15.392,.582,12.204,C.navy)
 box(b,0,44.127,-7.951,10.781,.481,3.114,C.red)
 badge(b,0,0,29.279,31.449,8.012,1.826)
 badge(b,0,0,32.986,-28.218,10.487,3.675,PI)
 if(lod)return
 badge(b,15,0,15.117,14.749,12.319,.412)
 badge(b,3,-5.471,27.494,-.302,2.182,1.419)
 badge(b,3,5.471,27.494,-.302,2.182,1.419)
 pane(b,0,26.362,16.537,3.453,1.489,3)
 for(const s of S)pane(b,s*1.99,26.341,14.818,2.85,1.401,3,H*s)
 ladder(b,6.989,30.751,-26.629,5.855,H)
 fenceBox(b,0,35.697,-23.196,13.216,9.732)
 fenceBox(b,0,44.371,-7.951,10.498,2.865)
 rod(b,0,52.403,-7.98,.043,.917,C.plate)
 beacon(b,0,52.603,-7.93)
}

export function crane(b,n){
 box(b,0,12.115,-13.478,8.944,.713,8.131,C.white)
 box(b,3.392,12.04,-3.693,3.617,1.724,.139,C.glass)
 box(b,0,22.891,-11.121,2.573,1.017,1.746,C.gold)
 for(const s of S){
  const m=[s*1.577,10.069,-7.707],tip=[s*.652,33.676,14.673]
  span(b,m,tip,.287,C.white)
  span(b,[s*3.518,12.054,-16.045],[s*.72,22.763,-11.538],.171,C.navy)
  span(b,[s*.831,22.784,-11.036],[s*1.29,25.061,8.571],.088,C.navy)
  for(let j=0;j<(n?5:11);j++){
   const pos=(t,rear)=>rear?m.map((x,k)=>mix(x,tip[k],t)):
    [s*mix(1.697,.663,t),mix(9.125,32.265,t),mix(-6.083,15.728,t)]
   const a=n?5:11
   span(b,pos(j/a,j%2===0),pos((j+1)/a,j%2===1),n?.146:.106,j%4<2?C.white:C.red)
   if(!n){
    const p=pos(j/a,true)
    span(b,p,[-p[0],p[1],p[2]],.063,C.steel)
    span(b,p,pos(j/a,false),.076,C.red)
   }
  }
 }
 badge(b,0,0,10.414,-17.371,6.519,2.207,PI)
 badge(b,15,0,10.931,16.47,1.636,.587)
 for(const s of S){
    box(b,s*.787,32.962,15.752,.27,1.393,.297,C.orange)
    beacon(b,s*.787,33.651,15.753)
 }
 if(n)return
 for(const s of S){
  ladder(b,s*2.936,1.612,-9.838,5.821,H*s)
  for(const d of S){
   const x=s*5.658,z=-9.91+d*5.518
   box(b,x,.392,z,2.087,.762,2.382,C.concrete)
   rod(b,x,1.277,z,.443,1.569,C.plate,12,'metal')
   rod(b,x,1.921,z,.552,.55,C.gold,12)
   box(b,x*.793,2.119,-9.91+d*4.539,2.661,.742,3.053,C.orange)
   b.solid(x,z,2.098,2.392,2.308,0,'crane-foot')
   badge(b,15,x*.793,2.134,-9.91+d*6.079,2.541,.571,d>0?0:PI)
  }
  pane(b,3.393+s*1.983,12.025,-5.929,3.795,1.845,4,H*s)
  vent(b,s*4.216,10.394,-13.296,4.988,1.718,6,H*s)
  box(b,s*5.49,8.713,-10.114,1.125,.276,13.043,C.iron)
  barrier(b,s*6.015,8.877,-10.114,13.008,8,.962,C.gold,H)
  for(const j of [-1,0,1]){
   const z=-9.923+j*1.264
   box(b,s*1.081,32.483,15.759,.256,2.247,1.693,C.orange)
   chain(b,[s*.495,32.761,15.735+j*.316],[s*.495,11.656,15.741+j*.316])
   if(j===0)rod(b,s*.823,23.036,-11.179,.628,.342,C.iron,12,'metal',0,H)
   if(j)rod(b,s*2.311,13.012,z-3.811,.82,.62,C.steel,12,'grate')
  }
  rod(b,5.977*s,1.733,-9.958,.796,2.41,C.dark,12,'rubber',H)
 }
 pane(b,3.395,12.042,-3.588,3.617,1.844,4)
 for(let j=0;j<3;j++)rod(b,0,3.091+1.821*j,-9.926,3.084,.239,C.iron,18,'metal')
 rod(b,0,6.943,-9.926,3.812,.731,C.dark,22,'metal')
 rod(b,0,7.317,-9.926,3.936,.241,C.steel,22,'metal')
 badge(b,3,4.216,10.961,-16.231,1.022,1.009,H)
 // Central service plinth and hydraulic access panels.
 const platform=b.at(0,0,-9.927)
 for(const s of S){
  const q=platform.at(0,0,0,s===1?0:PI)
  box(q,0,3.418,2.862,1.436,2.736,.213,C.navy)
  box(q,0,3.442,2.988,1.213,2.46,.122,C.teal)
  box(q,.436,3.078,3.058,.071,.316,.087,C.steel)
  badge(q,11,0,4.123,3.061,.714,.38)
  box(q,0,2.106,3.457,1.867,.164,1.287,C.iron)
  barrier(q,0,2.174,4.072,1.841,2,.921)
  for(let j=0;j<4;j++){
   const u=q.at(0,0,0,.708+j*.436)
   box(u,3.741,1.971,.108,2.193,.117,.328,C.iron)
   box(u,3.735,2.033,.114,2.051,.036,.119,C.gold)
  }
 }
 // Forged hook and swivel below the headache ball.
 rod(b,0,10.151,15.712,.273,.733,C.iron)
 let a=[0,9.864,15.712]
 for(let i=1;i<=9;i++){
  const t=i/9*PI*1.53
  const v=[-.489*Math.sin(t),9.327+.536*Math.cos(t),15.712]
  span(b,a,v,.081,C.navy,'metal',false);a=v
 }
 rod(b,-2.147,14.135,-13.814,.119,2.977,C.plate)
 beacon(b,-2.147,15.623,-13.814)
}
