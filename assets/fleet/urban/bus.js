// Bay route 17. The front and rear wall, windows and trim are evaluated
// on the same section. +Z points ahead, passenger doors are on -X.
import { Batch, K, pi, hp, tau, clamp } from '../surface.js'
import { seq, mix, shift, cubic, lightCassette, matrixLamp } from '../detail.js'
import { outfitBus } from './interior.js'

const {paint,black,graphite,slate,accent,chrome,metal,rubber,tread,rim,front,stop,marker}=K
const sides=[-1,1],edge=4.704,axle=2.569,radius=.437,tire=.252,arch=.515
const ice=0xf0f5ee,sky=0x62ddcd,indigo=0x123149,amber=0xff8928
const ports=[-.834,3.766],gap=.578
const minY=.188,belt=1.046,sill=.351,header=2.496
const sat=x=>clamp(x,0,1)
const ease=x=>(x=sat(x),x*x*(3-2*x))
const width=y=>1.225-.031*(1-sat((y-minY)/.148))**2+.008*Math.sin(pi*sat(y/header))-.014*ease((y-1.06)/1.638)
const side=(s,y,z,d=0)=>[s*(width(y)+d),y,z]
const wall=(s,u,y,d=0)=>{
 const v=Math.abs(u),corner=Math.max(0,1-v**8)**.491
 const rake=s>0?.157*ease((y-.846)/1.918):.051*ease((y-1.62)/.98)
 const crown=(s>0?5.046:5.023)-rake-.03*v*v
 const lower=.065*(1-sat((y-.19)/.211))**2
 const z=edge+corner*(crown-edge-lower)
 return [u*width(y)+d*u*v**12,y,s*(z+d*corner)]
}
const point=t=>Math.sin(hp*(2*t-1))

export function cityBus(b,g,variant){
 const far=b.far,ds=far?null:sides.map(()=>new Batch(false,false,b.detail))
 const dg=far?null:sides.map(()=>new Batch(false,true,b.detail))
 // The floor stops at the actual sill, well below the suspension humps.
 b.box(0,.276,0,1.106,.107,9.541,slate)
 b.box(0,.39,-3.434,1.099,.413,2.896,graphite)
 for(const s of sides){
  const spans=s>0?[[-edge,edge]]:[[-edge,ports[0]-gap],[ports[0]+gap,ports[1]-gap],[ports[1]+gap,edge]]
  for(const [lo,hi] of spans){
   skirt(b,s,lo,hi,variant)
   sideGlass(b,g,s,lo,hi)
  }
  apron(b,g,s)
  windshield(b,g,s)
  if(!far)mirror(b,s)
  else {
   b.box(1.451*s,1.941,4.693,.207,.424,.115,graphite)
   b.rod([s*1.182,2.386,4.349],[s*1.451,2.097,4.712],.032,black,6)
  }
 }
 for(const z of ports)doorway(b,ds,dg,z)
 roof(b,variant)
 if(!far)outfitBus(b,g,{axle,radius,ports,edge,variant})
 const axles=[{x:.766,z:-axle,r:radius,w:tire},{x:1.036,z:-axle,r:radius,w:tire},{x:.991,z:axle,r:radius,w:tire,front:true}]
 return {axles,doors:ds,doorGlass:dg}
}

function skirt(b,s,lo,hi,variant){
 const n=b.far?8:b.high?39:17
 const humps=sides.map(k=>k*axle).filter(z=>z>lo&&z<hi)
 const limits=[lo,hi]
 for(const x of humps){
  limits.push(...seq(n,t=>x+arch*Math.cos(t*pi)),x-arch-.006,x+arch+.006)
 }
 const zs=[...limits,...seq(Math.max(2,Math.ceil((hi-lo)/(b.far?.79:b.high?.18:.415))),t=>mix(lo,hi,t))]
  .sort((a,c)=>a-c).filter((z,j,a)=>z>=lo&&z<=hi&&(j===0||z-a[j-1]>.00001))
 const bottom=z=>{
  const x=Math.abs(z)-axle
  return Math.abs(x)<=arch+.0001?radius+Math.sqrt(Math.max(0,arch*arch-x*x)):minY
 }
 const p=(z,y,d=0)=>side(s,y,z,d)
 const steps=b.far?[0,.367,1]:b.high?[0,.016,.041,.075,.126,.18,.237,.353,.426,.604,.724,.872,.937,.991,1]:[0,.083,.181,.377,.674,.874,1]
 b.grid(zs.map(z=>steps.map(t=>p(z,mix(bottom(z),belt,t)))),paint,s<0)
 b.grid(zs.map(z=>[p(z,bottom(z)),p(z,bottom(z),-.239)]),black,s>0)
 b.grid(zs.map(z=>[p(z,belt),p(z,belt,-.076)]),graphite,s>0)
 // Wheel wells have an inner wall. The arch lip is rolled over its edge.
 for(const z of humps){
  const q=(a,d,f)=>p(z+(arch+f)*Math.cos(a),radius+(arch+f)*Math.sin(a),d)
  const lip=b.far?[[.004,.043],[.022,.033],[.021,.002],[-.023,-.003]]:
   [[.002,.053],[.008,.051],[.014,.048],[.021,.036],[.023,.018],[.02,.004],[.012,-.004],[-.037,-.009]]
  const archRows=seq(n,t=>lip.map(([d,k])=>q(t*pi,d,k)))
  for(const sign of sides){
   const row=y=>lip.map(([d,k])=>p(z+sign*(arch+k),y,d))
   if(sign>0)archRows.unshift(row(minY),row(radius-.019))
   else archRows.push(row(radius-.019),row(minY))
  }
  b.grid(archRows,graphite,s<0)
  if(!b.far){
   b.wire(archRows.map(r=>r[2]),.0048,metal,b.high?7:4)
   const shield=seq(n,u=>[q(u*pi,-.249,.054),q(u*pi,-.607,.073)])
   b.grid(shield,rubber,s<0)
   b.box(1.036*s,.228,z-arch-.01,.302,.254,.016,rubber)
   b.box(1.036*s,.117,z-arch-.021,.271,.021,.023,tread)
  }
 }
 const marks=[lo,...humps.flatMap(z=>[z-arch-.049,z+arch+.049]),hi]
 const ribbon=(a,d,fn,tone,offset,count=7)=>{
  if(a>=d)return
  b.grid(seq(count,t=>{
   const z=mix(a,d,t)
   return fn(t,z).map(y=>p(z,y,offset))
  }),tone,s<0)
 }
 const curve=z=>.26+.12*Math.sin(1.051*z-.72)+.044*Math.cos(2.016*z-.441)
 const wave=z=>.227+.174*(1-ease((z+2.029)/5.073))
 for(let j=0;j<marks.length;j+=2){
  const a=marks[j],d=marks[j+1],length=d-a
  if(length<.02)continue
  const k=b.far?5:b.high?24:11
  ribbon(a,d,()=>[minY+.005,minY+.059],graphite,.004,k)
  ribbon(a,d,(t,z)=>[.244,wave(z)+.146+.047*Math.cos(2.33*z)],indigo,.006,k)
  ribbon(a,d,(t,z)=>[wave(z)+.075,wave(z)+.149+.172*curve(z)],variant?sky:amber,.008,k)
  ribbon(a,d,(t,z)=>[wave(z)+.106,wave(z)+.118],ice,.009,k)
  if(length>.425){
   const at=a+.207
   b.box(...p(at,.292,.014),.022,.048,.128,black)
   b.box(...p(at,.293,.026),.011,.026,.094,K.warm)
  }
  if(!b.far){
   const k=Math.ceil(length/1.673)
   for(let j=0;j<k;j++){
    const left=a+length*(j+.029)/k,right=a+length*(j+.968)/k
    const knots=[[.246,left+.06],[.249,left],[.869,left],[.92,left+.053],[.92,right-.055],[.875,right],[.259,right],[.241,right-.061],[.246,left+.06]]
    b.wire(knots.map(([y,z])=>p(z,y,.009)),.0047,graphite,b.high?6:4)
    for(const z of [left+.109,right-.109]){
     b.box(...p(z,.864,.013),.02,.059,.104,graphite,.009)
     b.box(...p(z,.861,.024),.006,.021,.078,metal)
    }
   }
  }
 }
 // A fine white belt line remains uninterrupted above each wheel.
 ribbon(lo,hi,()=>[.976,belt],ice,.003)
 ribbon(lo,hi,()=>[.966,.98],variant?accent:sky,.004)
 if(lo<-.51&&hi>1.71){
  b.sideSign('city',s*1.244,.704,.124,1.213,.326)
  for(let j=0;j<3;j++){
   const z=.914+j*.126
   b.face([p(z,.596,.011),p(z+.073,.596,.011),p(z+.191,.822,.011),p(z+.126,.822,.011)],j===1?accent:sky)
  }
 }else if(lo<.371&&hi>2){
  b.sideSign('city',s*1.244,.687,.809,1.091,.296)
  b.sideSign('access',s*1.245,.731,1.681,.462,.147)
 }
 if(lo< -4.6){
  b.sideSign('busCode',s*1.244,.699,-4.167,.757,.239)
  b.box(...p(-3.526,.614,.009),.023,.383,.469,indigo)
  for(let row=0;row<(b.far?3:9);row++)b.box(...p(-3.526,.469+row*(b.far?.103:.033),.025),.026,.014,.414,metal)
 }
}

function sideGlass(b,g,s,lo,hi){
 const length=hi-lo,mid=(hi+lo)*.5
 const stations=Math.max(1,Math.ceil(length/1.658))
 const pp=(y,z,d=0)=>side(s,y,z,d)
 const panel=(a,d,low,high,depth,tone)=>{
  const h=high-low
  b.grid(seq(b.far?2:6,t=>[pp(low+h*t,a,depth),pp(low+h*t,d,depth)]),tone,s>0)
 }
 panel(lo,hi,belt,1.118,.003,black)
 panel(lo,hi,2.391,header,.001,graphite)
 b.box(...pp(2.445,mid,-.048),.096,.119,length,black)
 for(let i=0;i<stations;i++){
  const start=lo+length*i/stations,end=lo+length*(i+1)/stations
  const p=(u,t,d=0)=>pp(1.095+1.325*t,mix(start,end,u),d+.009*Math.sin(t*pi)*Math.sin(u*pi))
  const n=b.far?2:b.high?18:7
  ;(b.far?b:g).grid(seq(n,v=>seq(n,u=>p(u,v))),b.far?K.smoke:indigo,s>0)
  b.box(...pp(1.756,start+.023,-.028),.071,1.433,.078,graphite)
  panel(start,start+.082,belt,header,.006,black)
  panel(end-.047,end,belt,header,.006,black)
  if(b.far)continue
  b.grid(seq(n,t=>[p(.011,t,.009),p(.065,t,.01)]),graphite)
  b.grid(seq(n,t=>[p(t,.797,.003),p(t,.816,.004)]),black)
  b.grid(seq(n,t=>[p(t,.816,.004),p(t,.82,.005)]),metal)
  const R=Math.min(.107,.16*(end-start))
  const groove=[]
  for(let j=0;j<4;j++)for(let k=0;k<=(b.high?6:3);k++){
   const a=hp*(j+k/(b.high?6:3))
   const y=(j<2?2.375-R:1.155+R)+R*Math.sin(a)
   const z=(j===0||j===3?end-.066-R:start+.091+R)+R*Math.cos(a)
   groove.push(pp(y,z,.006))
  }
  groove.push(groove[0])
  b.wire(groove,.013,black,b.high?8:5)
  if(b.high){
   b.wire(groove.map(x=>shift(x,-.053*s)),.016,rubber,6)
   for(const h of [1.301,2.216])b.rod(pp(h,start+.047,.008),pp(h,start+.047,.011),.008,metal,8)
  }
 }
 if(lo<0&&hi>2){
  const z=s>0?.01:1.039
  b.box(...pp(2.267,z,.001),.064,.36,1.327,black,.018)
  b.sideSign('bay17',s*1.252,2.271,z,1.271,.307,true)
  if(!b.far)b.sideSign('portal',s*1.174,2.268,z,-1.212,.291,true)
 }
}

function doorway(b,doors,pane,z){
 const far=b.far
 const s=-1,gapX=1.222
 b.box(-.937,.317,z,.508,.068,gap*2,metal)
 b.box(-1.161,.351,z,.106,.009,gap*2-.073,accent)
 b.box(-1.157,2.437,z,.167,.164,2*gap,graphite)
 b.box(-1.237,2.461,z,.03,.04,.623,K.guide)
 if(!far){
  b.box(-1.211,.278,z,.061,.097,gap*2-.074,graphite)
  b.box(-1.242,.294,z,.014,.018,1.029,sky)
  b.sideSign('door',-1.232,2.396,z,.47,.091,true)
  for(let j=0;j<16;j++)b.box(-1.081,.354,z-.512+j*.068,.104,.009,.031,tread)
 }
 for(const q of sides){
  const i=q>0?1:0,dr=far?b:doors[i]
  const leaf=z+q*.289
  const p=(x,y,d=0)=>[-x,y,leaf+d]
  b.box(-1.192,1.351,z+q*gap,.096,2.24,.084,graphite)
  b.box(-1.237,1.368,z+q*(gap+.017),.018,2.168,.014,sky)
  if(far){
   dr.box(-gapX,1.289,leaf,.051,2.122,.565,black)
   dr.box(-1.253,1.439,leaf,.016,1.696,.449,K.smoke)
   dr.box(-1.252,.32,leaf,.013,.123,.559,paint)
   continue
  }
  // The visible seal, window and grab rail belong to each sliding leaf.
  // The lower opening is unobstructed once both leaves move out of the way.
  dr.box(...p(gapX,.352),.045,.292,.57,black,.012)
  dr.box(...p(gapX,2.292),.044,.156,.57,black,.011)
  dr.box(...p(1.246,.322),.01,.124,.568,paint)
  dr.box(...p(1.252,.387),.012,.021,.558,accent)
  for(const sign of sides){
   dr.box(...p(gapX,1.358,sign*.261),.045,1.941,.059,black,.014)
   dr.box(...p(1.203,1.357,sign*.237),.011,1.877,.019,metal)
   dr.box(...p(1.243,1.361,sign*.23),.014,1.879,.022,graphite)
   dr.box(...p(1.217,1.349,sign*.285),.04,2.078,.017,rubber)
  }
  const window=(u,v)=>p(1.232+.006*Math.sin(u*pi)*Math.sin(v*pi),.493+v*1.746,(u-.5)*.468)
  pane[i].grid(seq(b.high?23:7,v=>seq(b.high?11:4,u=>window(u,v))),indigo,false)
  for(const k of [0,1])dr.wire(seq(5,t=>window(t,k)),.011,graphite,b.high?8:4)
  dr.box(...p(1.229,1.078),.045,.079,.541,black,.009)
  dr.box(...p(1.254,1.072),.014,.023,.554,accent)
  dr.box(...p(1.241,.952),.012,.177,.289,metal)
  dr.sideSign('noHands',-1.251,.952,leaf,.275,.112)
  dr.wire([p(1.202,.681,.169*q),p(1.161,.716,.169*q),p(1.161,1.372,.169*q),p(1.201,1.412,.169*q)],.019,accent,b.high?11:6)
  if(b.high){
   for(const y of [.422,2.302]){
    dr.box(...p(1.204,y),.038,.059,.356,slate,.008)
    for(const d of [-.167,.167])dr.rod(p(1.187,y,d),p(1.174,y,d),.01,metal,8)
   }
   for(let j=0;j<6;j++){
    const e=-.274*q,Y=.413+j*.295
    dr.sticker('caution',[p(1.249,Y,e-.009),p(1.249,Y,e+.009),p(1.249,Y+.292,e+.009),p(1.249,Y+.292,e-.009)])
   }
  }
 }
}

function apron(b,g,s){
 const ahead=s>0
 const n=b.far?16:b.high?68:32,p=(u,y,d=0)=>wall(s,u,y,d)
 const band=(start,end,low,high,d,tone,count=n)=>{
  const at=(q,t)=>typeof q==='number'?q:q(t)
  b.grid(seq(count,t=>{
   const u=mix(start,end,t)
   return [p(u,at(low,t),d),p(u,at(high,t),d)]
  }),tone,s*(end-start)>0)
 }
 const levels=b.far?[minY,.306,.693,belt]:[minY,.191,.214,.244,.286,.37,.433,.49,.569,.643,.698,.778,.836,.944,.997,belt]
 b.grid(levels.map(y=>seq(n,t=>p(point(t),y))),paint,s<0)
 b.grid(seq(n,t=>[p(point(t),minY),p(point(t),minY,-.177)]),black)
 // The waist returns around both corner panels and into a low bumper.
 band(-.998,.998,.95,1.029,.004,ice)
 band(-.996,.996,.933,.951,.006,accent)
 band(-.995,.995,.195,.262,.007,graphite)
 band(-.98,.98,t=>.249+.054*(2*t-1)**4,t=>.329+.038*(2*t-1)**4,.015,indigo)
 if(ahead){
  band(-.977,.977,t=>.536-.211*(2*t-1)**4,t=>.793+.113*(2*t-1)**8,.009,black)
  band(-.965,.965,t=>.729+.053*(2*t-1)**8,t=>.749+.059*(2*t-1)**8,.019,sky)
  band(-.527,.527,t=>.332+.041*(2*t-1)**2,t=>.469-.037*(2*t-1)**4,.014,graphite)
  b.endSign('city',0,.86,5.072,.543,.14,1)
  b.endSign('deck',0,.624,5.073,.183,.079,1,true)
  for(const q of sides){
   const f=(u,v,d)=>p(q*mix(.546,.951,u),.456-.079*u+.287*v+.103*u*v+.029*(2*u-1)**4,d+.017)
   if(!b.far){
    matrixLamp(b,g,f,q,{count:3,radius:.09,vertical:.148,stagger:.009})
    const chin=t=>p(q*(.564+.337*t),.414-.087*t+.018*t*t,.009)
    b.wire(seq(b.high?31:11,chin),.0114,sky,b.high?10:5)
    for(const side of [0,1])b.grid(seq(9,t=>[f(side,t,-.018),f(side,t,.014)]),black)
    for(const side of [0,1])b.grid(seq(23,t=>[f(t,side,-.018),f(t,side,.014)]),graphite)
    for(const j of [0,1,2]){
     const v=.354+.035*j
     b.wire(seq(b.high?16:7,t=>p(q*mix(.211,.481,t),v,.021)),.0065,metal,b.high?8:5)
    }
    if(b.high){
     const curve=t=>p(q*(.537+.367*t),.81+.048*t*t,.006)
     b.wire(seq(22,curve),.0038,graphite,6)
    }
   }else{
    band(.558*q,.917*q,.619,.671,.021,front,6)
    band(.657*q,.923*q,.496,.547,.023,front,6)
   }
  }
 }else{
  band(-.937,.937,.662,.889,.011,indigo)
  band(-.903,.903,.836,.873,.017,stop)
  for(const q of sides){
   if(b.far)band(q*.766,q*.919,.467,.947,.019,stop,5)
   else lightCassette(b,g,(u,v,d)=>p(q*(.745+.183*u),.414+.513*v,d+.012),{side:q,rows:8})
  }
  b.endSign('busCode',0,.734,-5.057,.408,.116,-1)
  b.endSign('city',0,.539,-5.051,.62,.187,-1)
  if(!b.far){
   for(const q of sides){
    for(let v=0;v<6;v++){
     const y=.401+.039*v
     band(.356*q,.646*q,y,y+.019,.012,black,10)
     if(b.high)band(.356*q,.646*q,y+.019,y+.024,.012,metal,10)
    }
    b.wire(seq(11,t=>p(q*.694,.309+.592*t,.006)),.0047,graphite,5)
   }
  }
 }
 const mark=p(0,.358,.026)
 b.box(...mark,.515,.16,.027,black,.011)
 b.endSign('plateB',0,mark[1],mark[2]+s*.016,.44,.123,s)
}

function windshield(b,g,s){
 const ahead=s>0,p=(u,y,d=0)=>wall(s,u,y,d)
 const q=(x,t,d=0)=>p(x*.956,mix(1.067,header-.047,t),d)
 const n=b.far?11:b.high?48:23,m=b.far?4:b.high?27:11
 const glass=b.far?b:g
 glass.grid(seq(m,t=>seq(n,u=>q(point(u),t))),b.far?K.smoke:indigo,s<0)
 for(const sign of sides){
  const seam=(u,y,d)=>p(sign*mix(.951,1,Math.sin(hp*u)),y,d)
  b.grid(seq(m,t=>seq(b.far?4:b.high?18:8,u=>seam(u,mix(1.043,header,t),.004))),black,s*sign<0)
  b.grid(seq(m,t=>seq(b.far?2:b.high?9:5,u=>seam(.581+.417*u-.139*Math.sin(pi*t),mix(1.047,header,t),.011))),ice)
  if(!b.far){
   b.wire(seq(m,t=>q(sign,t,.003)),.014,rubber,b.high?8:4)
   b.wire(seq(m,t=>seam(.922,t*(header-belt)+belt,.016)),.009,sky,b.high?9:5)
  }
 }
 b.grid(seq(n,u=>[p(point(u),1.028,.012),p(point(u),1.112,.012)]),black)
 b.grid(seq(n,u=>[p(point(u),header-.074,.003),p(point(u),header+.031,.003)]),graphite)
 const faceZ=s*(b.far?(ahead?5.012:5.051):(ahead?4.839:4.911))
 b.box(0,2.296,faceZ-s*.052,1.724,.408,.093,black,.044)
 b.endSign('bay17',0,2.297,faceZ,1.477,.294,s,true)
 // Black bus visor protects the route indicator at the top of the window.
 if(!b.far){
  b.grid(seq(n,t=>[p(point(t)*.954,2.095,-.142),p(point(t)*.954,2.462,-.142)]),graphite)
  if(ahead){
   for(const sign of sides){
    const wiper=t=>q(.43*sign-.291+.616*t,.043+.478*t,.046)
    const a=q(.42*sign-.311,.017,.033),c=wiper(.534)
    b.wire(seq(b.high?21:9,wiper),.014,rubber,b.high?11:6)
    b.wire([a,shift(c,-.097,-.109,.014),c],.013,metal,b.high?10:6)
    b.wire([shift(a,.044),shift(c,-.031,-.123,.013),shift(c,.023,-.011,.004)],.0098,black,6)
    b.rod(shift(a,0,0,-.034),shift(a,0,0,.008),.027,black,b.high?17:7)
    if(b.high){
     b.wire(seq(19,t=>shift(wiper(.037+t*.927),.005,-.003,.011)),.0041,metal,6)
     b.box(...c,.071,.029,.034,graphite,.012,[0,0,.71])
    }
   }
   b.box(0,1.061,4.896,2.113,.081,.161,slate,.018)
  }else{
   b.box(0,1.069,-4.932,2.201,.071,.13,black)
   b.box(0,1.917,-4.964,2.251,.064,.083,indigo)
   b.box(0,1.919,-5.012,.723,.023,.033,K.redGuide,.006)
   b.box(0,1.529,-4.822,2.324,.922,.163,graphite,.016)
   for(let i=0;i<9;i++){
    const y=1.19+i*.083
    b.box(0,y,-4.921,1.955,.039,.061,i%3?slate:metal,.007)
   }
   b.endSign('portal',0,1.42,-4.962,.781,.223,-1)
  }
 }
}

function mirror(b,sign){
 const hook=[sign*1.212,2.416,4.409],end=[sign*1.496,2.163,4.754]
 const arc=t=>cubic(hook,shift(hook,.148*sign,.062,.317),shift(end,.009*sign,.214,.044),end,t)
 b.wire(seq(b.high?24:9,arc),.033,black,b.high?14:8)
 b.wire(seq(8,t=>shift(arc(.072+.42*t),0,.011,.019)),.019,ice,8)
 b.box(...hook,.079,.187,.171,graphite,.024)
 for(const [y,w,h] of [[1.968,.219,.341],[1.727,.213,.133]]){
  const x=sign*1.486,z=4.728,turn=.246*sign
  const curve=(u,v,d)=>[x+u*w*.5*Math.cos(turn)+d*Math.sin(turn),y+v*h*.5,z-u*w*.5*Math.sin(turn)+d*Math.cos(turn)]
  const outline=(radius,d,a)=>{
   const q=t=>Math.sign(t)*Math.abs(t)**.51
   return curve(radius*q(Math.cos(a)),radius*q(Math.sin(a)),d)
  }
  const ring=(rows,tone)=>b.grid(seq(b.high?38:16,t=>rows.map(([r,z])=>outline(r,z,t*tau))),tone)
  ring([[0,.083],[.441,.082],[.782,.066],[.966,.042],[1,.013],[.999,-.025],[.96,-.04],[.822,-.038]],graphite)
  ring([[.84,-.026],[.869,-.044],[.926,-.041],[.957,-.039]],black)
  ring([[.844,-.029],[.71,-.033],[.384,-.037],[0,-.039]],K.mirror)
  if(h>.3){
   ring([[1,.008],[.998,.033],[.936,.059],[.744,.077],[.431,.088],[.026,.092],[0,.092]],paint)
   b.wire(seq(11,t=>outline(.819,.076,pi+.922+t*1.32)),.0079,sign>0?K.turnL:K.turnR,7)
  }
 }
}

function roof(b,variant){
 const far=b.far
 // The rounded painted edge returns down over the dark glazing strip.
 b.loft([[-5.005,.892,2.474,2.573,.043],[-4.965,1.032,2.461,2.736,.087],
  [-4.856,1.178,2.457,2.797,.11],[-4.682,1.221,2.454,2.835,.136],
  [-4.151,1.225,2.454,2.846,.144],[4.244,1.225,2.454,2.846,.144],
  [4.686,1.221,2.454,2.814,.138],[4.809,1.181,2.458,2.761,.109],
  [4.881,1.094,2.478,2.677,.083],[4.927,.87,2.497,2.578,.037]],ice,far?1:3)
 b.loft([[-4.198,.916,2.793,2.964,.079],[-4.046,1.026,2.795,3.044,.114],
  [-3.545,1.066,2.793,3.147,.101],[-2.834,1.066,2.799,3.182,.126],
  [2.726,1.066,2.799,3.156,.144],[3.57,1.001,2.801,3.06,.092],
  [4.065,.933,2.794,2.956,.073]],ice,far?1:3)
 b.box(0,3.131,-1.912,1.757,.147,2.177,graphite,far?0:.066)
 b.box(0,3.162,.413,1.81,.073,2.032,metal,.028)
 b.box(0,3.127,2.084,1.713,.139,1.037,rim,.029)
 for(const s of sides){
  b.box(s*1.223,2.594,0,.017,.102,9.359,paint)
  b.box(s*1.231,2.651,0,.008,.018,9.319,sky)
  b.box(s*.831,2.648,s===1?4.866:-4.938,.203,.054,.049,s===1?K.warm:stop,.016)
  b.box(s*.905,2.641,s===1?-4.94:4.869,.218,.044,.037,s===1?stop:K.warm,.012)
  if(far)continue
  b.box(s*.995,3.066,-.51,.168,.079,6.093,paint,.033)
  b.box(s*1.059,2.946,-.177,.029,.082,7.161,indigo,.016)
  b.box(s*1.076,2.931,-.221,.015,.012,6.713,sky)
  for(const y of [2.977,3.015]){
   for(const center of [-2.829,-1.345,.218,1.69,2.647]){
    const w=center===2.647?.524:1.166
    b.box(s*1.068,y,center,.022,.014,w,graphite)
   }
  }
  b.box(s*1.104,2.796,4.091,.103,.069,.47,graphite,.016)
  b.box(s*.931,2.832,-4.411,.028,.107,.381,metal)
 }
 if(far)return
 for(let j=0;j<19;j++){
  const z=-.497+j*.104
  b.box(0,3.201,z,1.651,.023,.065,slate)
  if(b.high)b.box(0,3.212,z+.029,1.625,.009,.008,chrome)
 }
 for(const [x,z] of [[-.424,-2.416],[.424,-2.416],[-.424,-1.413],[.424,-1.413]]){
  const d=(y,r,col,n)=>b.rod([x,y-.012,z],[x,y,z],r,col,n)
  d(3.205,.383,slate,b.high?40:16)
  d(3.206,.349,black,b.high?40:16)
  d(3.217,.087,rim,b.high?20:9)
  const blade=(u,a,y=3.208)=>[x+Math.cos(a)*u,y,z+Math.sin(a)*u]
  for(let i=0;i<7;i++){
   const a=tau*i/7
   b.grid(seq(b.high?8:3,t=>[blade(.079+.247*t,a+.417*t),blade(.079+.247*t,a+.593*t+.164)]),metal)
  }
  if(b.high){
   for(const r of [.123,.208,.263,.327,.373])b.ring(x,3.214,z,r,.004,graphite,[hp,0,0],36,5)
   for(let i=0;i<6;i++)b.rod(blade(.093,tau*i/6,3.214),blade(.37,tau*i/6,3.214),.005,graphite,5)
  }
 }
 b.box(0,3.201,2.071,1.104,.022,.812,indigo,.008)
 b.box(0,3.213,2.071,1.043,.013,.769,ice,.004)
 for(const z of [1.818,2.336])b.box(.456,3.216,z,.075,.008,.153,metal)
 if(b.high){
  for(const s of sides){
   b.wire([[s*.887,3.171,-3],[s*.841,3.173,-3.164],[s*.697,3.161,-3.23],[s*.167,3.156,-3.257]],.017,variant?amber:sky,9)
   for(let j=0;j<10;j++)b.rod([s*.982,3.086,-2.459+j*.51],[s*.982,3.115,-2.459+j*.51],.016,metal,8)
  }
 }
}
