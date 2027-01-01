import {K,pi,hp,tau,seq,mix,both,shift,cubic,slide,arc,guard,lifeRing,canopyPole,chalk,ice,cream,safety,ink,turquoise,coral,deep} from './kit.js'
import {tourSpec} from './points.js'
import {cabinService} from './service.js'
const {lower,upper,stairs}=tourSpec
const {teak,paint,accent,inlay,brass,black,metal,rim,chrome,graphite,rubber,deckGrip,marker,warm}=K

export function entryGate(b,s){
 const z0=-.982,z1=.982,X=4.092
 const p=(y,z,d=0)=>[s*(X+d),lower+y,z]
 b.box(...p(.163,0),.102,.279,1.964,ice)
 b.box(...p(.162,0,.053),.009,.084,1.961,accent)
 b.box(...p(.62,0),.062,.327,1.961,paint)
 b.sideSign('boatRamp',s*4.126,lower+.618,0,.863,.244)
 b.sideSign('boatRamp',s*4.056,lower+.618,0,-.863,.244)
 for(const z of [z0,z1]){
  b.post(...p(.017,z),.046,1.052,graphite,b.steps(13,6))
  b.post(...p(.424,z),.051,.384,brass,b.steps(14,6))
  b.rod(p(.943,z),p(1.052,z),.044,inlay,9)
 }
 b.rod(p(1.074,z0),p(1.074,z1),.039,brass,13)
 b.rod(p(.889,z0),p(.889,z1),.019,inlay,9)
 b.rod(p(.386,z0),p(.386,z1),.021,metal,9)
 b.box(...p(.827,-.841,.049),.038,.099,.196,graphite)
 b.box(...p(.826,-.841,.071),.012,.039,.133,marker)
 if(b.rich){
  for(const t of both){
   b.box(...p(.208,t*.267,-.063),.031,.056,.379,ink)
   for(let j=0;j<4;j++)b.pin(p(.766,t*(.443+j*.143),.033),.009,rim,'x',s)
  }
 }
}

function stack(b){
 const y=upper-.205
 // Preserve a full 1.52 m well. The upper deck and ceiling do not pass
 // through the stair or the landing, even in the reduced detail modes.
 const shell=(x,z,w,d)=>{
  b.box(x,y+.101,z,w,.202,d,ice)
  b.box(x,upper-.007,z,w,.014,d,teak)
  if(!b.far)b.box(x,y-.014,z,w,.028,d,K.sailIce)
 }
 shell(0,-8.217,7.324,3.994)
 shell(0,3.076,7.324,8.152)
 for(const s of both)shell(s*2.217,-3.61,2.89,5.22)
 // Cantilevered stern radius and curved bridge brow.
 for(const s of both){
  const aft=s<0,z=aft?-10.214:7.152
  const pt=(u,v,d)=>{
   const width=(aft?3.662:3.665)-(.465+.243*(s>0))*Math.pow(v,2)
   return [width*u,y+d,z+s*v*(aft?1.027:1.516)*(1-.196*u*u)]
  }
  const n=b.steps(36,13,5),k=b.steps(11,5,2)
  b.grid(seq(k,v=>seq(n,t=>pt(t*2-1,v,.205))),teak,s>0)
  b.grid(seq(k,v=>seq(n,t=>pt(t*2-1,v,-.01))),ice,s<0)
  b.grid(seq(n,t=>{
   const u=t*2-1
   return [pt(u,1,-.01),shift(pt(u,1,.018),0,0,s*.036),shift(pt(u,1,.161),0,0,s*.036),pt(u,1,.205)]
  }),ice)
  b.tube(seq(n,t=>shift(pt(2*t-1,1,.114),0,0,s*.041)),.034,accent,b.steps(8,5,4))
  for(const q of both){
   b.grid(seq(k,v=>[pt(q,v,-.01),pt(q,v,.205)]),ice)
   const nodes=seq(3,t=>pt(q,t,.205))
   guard(b,nodes,1.044,{foot:false,cables:2})
  }
  guard(b,seq(6,t=>pt(t*2-1,1,.205)),1.044,{foot:false,cables:2})
 }
 for(const s of both){
  b.box(3.654*s,y+.088,-1.531,.089,.232,17.37,ice,b.rich?.023:0)
  b.box(3.701*s,y+.092,-1.533,.016,.094,17.214,paint)
  b.box(3.712*s,y+.133,-1.534,.012,.019,17.201,accent)
  b.box(3.702*s,y-.007,-1.535,.014,.042,17.224,K.deckLamp)
  guard(b,seq(14,t=>[s*3.615,upper,mix(-10.177,7.139,t)]),1.044,{foot:true,cables:3})
 }
 if(!b.far){
  const h=lower+.006
  b.box(0,h,0,8.219,.012,1.77,deckGrip)
  for(const s of both){
   b.box(0,h+.008,.811*s,8.158,.01,.024,safety)
   b.box(3.813*s,h+.008,0,.029,.009,1.678,ice)
   b.box(4.04*s,h+.003,0,.179,.016,1.881,inlay)
   b.box(4.109*s,h+.011,0,.04,.012,1.89,accent)
   b.box(3.239*s,y-.091,0,.123,.169,2.463,ink)
   b.box(3.278*s,y-.126,0,.07,.048,1.821,warm)
   b.box(3.687*s,y+.078,0,.106,.493,2.593,ink,.027)
   b.sideSign('boatBay',3.751*s,y+.084,0,2.477,.397,true)
  }
 }
}

function stair(b){
 const h=upper-lower,Z=stairs.z0-stairs.z1
 const t=b.far?3:stairs.steps
 const at=(f,x=0,y=0)=>[x,lower+f*h+y,stairs.z0-Z*f]
 if(b.far){
  b.grid([[-.759,.759].map(x=>at(0,x)),[-.759,.759].map(x=>at(1,x))],ice)
  return
 }
 // The analytic walk plane passes through the mid-point of every tread,
 // limiting foot-height error to half a riser at both ends.
 for(let i=0;i<t;i++){
  const u=(i+.5)/t,d=Z/t,r=h/t
  const y=lower+u*h
  const z=stairs.z0-u*Z
  b.box(0,y-r*.5-.018,z,1.493,r+.031,d+.002,ink)
  b.box(0,y-.013,z,1.49,.026,d-.009,teak)
  b.box(0,y-.008,z+d*.5-.021,1.486,.019,.042,brass)
  if(b.rich){
   b.box(0,y+.001,z+d*.5-.079,1.324,.006,.037,deckGrip)
   for(const s of both)b.box(.654*s,y-.097,z+d*.5+.005,.079,.022,.011,warm)
  }
 }
 for(const s of both){
  const x=.812*s,A=(t,y=0)=>at(t,x,y)
  b.rod(A(0,-.117),A(1,-.116),.089,paint,b.steps(9,6))
  b.grid(seq(11,t=>[A(t,-.119),shift(A(t,.019),.033*s),A(t,.073)]),graphite)
  const rails=[shift(A(.003,1.011),0,0,.263),A(.003,1.011),A(.978,1.056),A(1,1.066),shift(A(1,1.066),0,0,-.25)]
  b.tube(rails,.038,brass,b.steps(12,7))
  b.tube([A(.02,.621),A(.99,.621)],.021,inlay,7)
  for(let j=0;j<=6;j++)b.post(...A(j/6),.027,1.009,metal,8)
  b.box(.804*s,upper-.035,-3.562,.06,.201,5.272,ink)
  guard(b,seq(6,t=>[x,upper,mix(-6.234,-.928,t)]),1.041,{foot:true,cables:3})
 }
 guard(b,seq(2,t=>[(t-.5)*1.618,upper,-.928]),1.045)
 b.box(0,upper-.423,-.941,1.492,.287,.076,ink,.016)
 b.endSign('boatExit',0,upper-.423,-.891,1.381,.252,1,true)
 b.endSign('boatRamp',0,upper-.423,-.988,1.381,.252,-1)
 b.box(0,upper+.004,-6.375,1.653,.009,.039,accent)
}

function windowSide(b,g,s,z0,z1){
 const n=Math.ceil((z1-z0)/1.696),w=(z1-z0)/n
 const at=(u,v,d=0)=>[s*(3.403-.086*v+d),2.013+1.818*v,mix(z0,z1,u)]
 b.grid(seq(n,t=>[[s*3.41,lower,z0+(z1-z0)*t],[s*3.452,1.728,z0+(z1-z0)*t],at(t,0)]),ice)
 b.grid(seq(n,t=>[at(t,.953),[s*3.421,3.967,mix(z0,z1,t)],[s*3.472,4.073,mix(z0,z1,t)]]),ink)
 b.box(3.412*s,1.883,(z0+z1)*.5,.071,.204,z1-z0,paint)
 b.box(3.448*s,1.823,(z0+z1)*.5,.023,.041,z1-z0,accent)
 if(b.far){
  b.grid(seq(3,t=>[at(t,0),at(t,1)]),K.smoke)
  for(let j=0;j<=n;j++){
   const u=j/n
   b.grid([0,1].map(t=>[at(u-.008,t,.011),at(u+.008,t,.011)]),ice)
  }
  b.grid([0,1].map(t=>[at(t,.817,.013),at(t,.849,.013)]),inlay)
  return
 }
 b.box(3.352*s,1.69,(z0+z1)*.5,.087,.688,z1-z0,K.sailIce)
 b.rod([s*3.33,2.01,z0],[s*3.33,2.01,z1],.041,brass,10)
 for(let i=0;i<n;i++){
  const P=(a,t,d=0)=>at((i+a)/n,t,d+.021*Math.sin(a*pi)*Math.sin(t*pi))
  g.grid(seq(b.steps(9,3),v=>seq(b.steps(11,4),u=>P(u,v))),K.windscreen,s>0)
  b.tube(seq(6,t=>P(t,.014,.002)),.035,black,7)
  b.tube(seq(6,t=>P(t,.943,.002)),.041,black,7)
  b.tube(seq(7,t=>P(t,.806,.004)),.017,metal,6)
  if(b.rich){
   b.tube(seq(6,t=>P(t,.024,.012)),.011,chrome,6)
   b.tube(seq(6,t=>P(t,.031,-.023)),.018,inlay,6)
  }
 }
 for(let j=0;j<=n;j++){
  const u=j/n,first=j===0||j===n
  const a=at(u,0),c=at(u,1)
  b.rod(a,c,first?.089:.056,ink,8)
  b.rod(shift(a,.052*s),shift(c,.052*s),.023,inlay,7)
  if(first)b.rod([3.429*s,lower,mix(z0,z1,u)],[3.421*s,4.063,mix(z0,z1,u)],.067,ice,8)
  if(b.rich)for(const y of [.037,.481,.906])b.pin(at(u,y,.087),.012,chrome,'x',s)
 }
}

function ends(b,g,s){
 const X=s>0?6.694:-8.969
 for(const j of both){
  const point=(u,t)=>[j*mix(.92,3.414-.111*t,u),lower+2.706*t,X+s*.317*(1-u*u)*t]
  const outline=(u,t)=>point(u,t)
  b.grid(seq(8,u=>[outline(u,0),outline(u,.221)]),ice)
  b.grid(seq(8,u=>[outline(u,.894),outline(u,1)]),paint)
  const pane=b.far?b:g
  pane.grid(seq(b.steps(9,3),v=>seq(b.steps(13,4),u=>point(u,.221+.68*v))),b.far?K.smoke:K.windscreen,s*j<0)
  if(b.far)continue
  for(const u of [0,.483,1])b.rod(point(u,.146),point(u,.982),u?.044:.067,graphite,9)
  for(const t of [.226,.897])b.tube(seq(13,u=>point(u,t)),.048,ink,7)
  b.post(.92*j,lower,X,.051,2.47,metal,8)
  b.box(.925*j,lower+.422,X,.142,.844,.161,inlay)
  b.box(.925*j,lower+1.068,X+s*.12,.117,.061,.152,marker)
 }
 b.box(0,3.841,X+s*.218,1.939,.334,.257,ink)
 b.endSign('boat',0,3.847,X+s*.353,1.283,.259,s,true)
 if(!b.far)b.endSign('boatBay',0,3.845,X+s*.076,1.253,.253,-s,true)
}

export function bench(b,x,z,base,outside=false,port=false){
 const n=b.steps(13,5),color=port?0xe87949:outside?0x416b88:K.fabricSea
 const p=(u,y,d)=>[x+u,y+base,z+d]
 const seat=outside?.445:.442
 if(b.mid){
  b.box(x,base+seat-.055,z,.521,.105,.524,color)
  b.box(x,base+.743,z-.21,.519,.617,.089,color,0,[-.116,0,0])
  b.box(x,base+.206,z,.092,.399,.222,graphite)
  return
 }
 const rows=[[.318,.186,.24],[.339,.299,.253],[.397,.322,.27],[seat,.289,.269],
  [seat,.151,.273],[seat,-.041,.273],[seat,-.127,.268],[.475,-.164,.268],
  [.622,-.184,.268],[.895,-.217,.267],[1.017,-.24,.256],[1.058,-.261,.237]]
 const face=(i,t,d=0)=>{
  const [h,z,w]=rows[i],r=2*t-1,lift=(1-Math.cos(r*hp))*.077
  return p(w*Math.sin(r*hp),h+(i<7?lift*.377:-d*.081),z+(i>6?lift:0)+d)
 }
 const cover=rows.map((row,i)=>seq(n,t=>face(i,t)))
 const back=rows.map((row,i)=>seq(n,t=>shift(face(i,t),0,i<7?-.063:0,i<7?0:-.066)))
 b.grid(cover,color)
 b.grid(back,ink,true)
 for(const q of [0,n]){
  b.grid(cover.map((v,i)=>[v[q],back[i][q]]),ice)
  b.tube(cover.map(p=>p[q]),.008,port?cream:turquoise,5)
 }
 b.grid([cover.at(-1),back.at(-1)],ice)
 const rail=[p(-.193,.931,-.253),p(-.172,1.104,-.278),p(-.131,1.129,-.274),p(.131,1.129,-.274),p(.172,1.104,-.278),p(.193,.931,-.253)]
 b.tube(rail,.018,outside?brass:chrome,6)
 b.box(x,base+.3,z,.447,.077,.416,ink)
 b.box(x,base+.156,z,.086,.301,.163,metal)
 b.box(x,base+.026,z,.251,.044,.322,inlay)
 b.box(x,base+.644,z-.253,.373,.187,.047,deckGrip)
 b.box(x,base+.735,z-.281,.387,.024,.013,chrome)
 for(const u of both)b.box(x+.188*u,base+.649,z-.277,.013,.159,.018,graphite)
 b.endSign('boat',x,base+.89,z-.299,.307,.097,-1)
 for(const s of both)b.tube(seq(9,t=>slide(face(8,s>0?.849:.151),face(10,s>0?.849:.151),t)),.004,port?cream:turquoise,4)
}

export function saloon(b,g){
 stack(b)
 stair(b)
 cabinService(b,g)
 for(const s of both){
  windowSide(b,g,s,-8.969,-1.287)
  windowSide(b,g,s,1.287,6.694)
  ends(b,g,s)
  if(b.far)continue
  for(const z of [-7.765,-6.272,-4.765,-3.282,-1.97,1.892,3.225,4.619]){
   const side=s*2.261
   const priority=z===1.892||z===3.225
   bench(b,side,z,lower,false,priority)
   if(!b.mid||priority)bench(b,s*1.667,z,lower,false,priority)
  }
  b.box(2.377*s,3.951,-1.342,.717,.064,14.88,ink)
  b.box(2.381*s,3.912,-1.342,.119,.027,14.381,K.deckLamp)
  b.box(1.184*s,3.982,-1.37,.126,.052,14.786,ink)
  b.box(1.184*s,3.951,-1.37,.047,.021,14.739,K.deckLamp)
  b.box(2.277*s,3.912,-1.342,.017,.024,14.541,chrome)
  for(const z of [-10.111,7.38]){
   const base=[s*3.141,lower,z]
   canopyPole(b,base,shift(base,-s*.031,upper-lower),ice)
  }
  if(b.rich){
   for(const z of [-8.121,-5.122,-2.099,1.722,4.603]){
    b.post(1.601*s,3.948,z,.192,.067,inlay,14)
    b.post(1.601*s,3.934,z,.167,.022,warm,14)
    b.box(2.645*s,3.913,z,.102,.024,1.038,deckGrip)
    for(let j=0;j<8;j++)b.box(2.645*s,3.896,z-.413+.116*j,.069,.011,.059,inlay)
   }
   for(const z of [-8.254]){
    b.box(2.281*s,2.077,z,.069,1.193,.071,inlay)
    b.post(2.281*s,2.598,z,.029,1.421,brass,9)
   }
   b.box(1.177*s,1.352,3.699,.016,.019,5.288,inlay)
  }
 }
}
