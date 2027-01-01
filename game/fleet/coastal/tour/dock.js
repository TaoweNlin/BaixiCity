import {K,pi,tau,hp,both,seq,mix,shift,arc,guard,lifeRing,canopyPole,bitt,ice,ink,cream,safety,coral,chalk,deep} from './kit.js'
import {tourSpec} from './points.js'
const {paint,accent,brass,metal,chrome,inlay,black,teak,deckGrip,graphite,rubber,marker,warm}=K
const dock=tourSpec.dock,top=dock.deck

export function boardingRamp(b){
 // Pivot at the edge of the landing. At rest it stands up just inside
 // the gate. At full extension the nose overlaps the deck by 10 cm.
 const span=dock.tip-dock.edge
 b.box(0,-.058,span*.5,1.841,.106,span,inlay)
 b.box(0,-.003,span*.49,1.69,.014,span*.98,deckGrip)
 b.box(0,-.048,span-.025,1.794,.088,.085,accent)
 const n=b.steps(15,8,3)
 for(let j=0;j<n;j++){
  const z=(j+.553)*span/n
  b.box(0,.006,z,1.592,.009,.023,metal)
 }
 for(const s of both){
  b.box(.867*s,.004,span*.5,.058,.011,span-.036,safety)
  b.box(.87*s,-.097,span*.5,.051,.056,span-.036,ink)
  b.rod([.799*s,-.021,0],[.988*s,-.021,0],.069,graphite,b.steps(15,7))
  if(!b.far){
   const profile=[[.881*s,.024,.153],[.881*s,.846,.153],[.881*s,.937,.207],[.881*s,.948,.251],
    [.881*s,.948,span-.243],[.881*s,.947,span-.201],[.881*s,.882,span-.138],[.881*s,.018,span-.138]]
   b.tube(profile,.031,brass,b.steps(10,6))
   b.tube([[.881*s,.536,.153],[.881*s,.536,span-.138]],.018,inlay,b.steps(8,5))
   for(const z of [.151,span-.133])b.post(.88*s,.034,z,.052,.136,paint,9)
  }
 }
 b.box(0,.013,span*.638,1.272,.009,.438,ink)
 b.sticker('boatRamp',[[.579,.019,.94],[-.579,.019,.94],[-.579,.019,1.331],[.579,.019,1.331]])
 b.box(0,-.129,span*.431,1.272,.037,.438,ink)
 b.sticker('boatRamp',[[.579,-.153,.54],[-.579,-.153,.54],[-.579,-.153,.931],[.579,-.153,.931]])
}
function finger(b,s){
 const x=3.425*s
 b.box(x,top-.272,7.798,2.742,.464,2.8,deep)
 b.box(x,top-.022,7.805,2.742,.044,2.771,teak)
 b.box(x,top-.134,9.206,2.741,.219,.083,paint)
 b.box(x,top-.061,9.261,2.749,.048,.038,accent)
 b.box(s*4.741,top-.146,7.797,.119,.296,2.773,paint)
 if(b.far)return
 guard(b,[[s*2.104,top,6.512],[s*3.301,top,6.512],[s*4.628,top,6.512],
  [s*4.628,top,7.832],[s*4.628,top,9.041]],1.031,{cables:3})
 guard(b,[[s*1.013,top,9.069],[s*2.046,top,9.069],[s*3.297,top,9.069],[s*4.669,top,9.069]],.983)
 for(const k of both){
  const X=x+k*.708
  b.post(X,-2.861,8.261,.232,3.384,ink,b.steps(16,9))
  b.post(X,.511,8.261,.246,.126,metal,b.steps(14,8))
  b.post(X,.633,8.261,.194,.217,black,12)
  b.post(X,.849,8.261,.237,.057,brass,12)
  b.rod([X,-.118,9.272],[X,.337,9.272],.139,rubber,12)
  if(b.rich){
   for(let j=0;j<4;j++)arc(b,'y',[X,.051+j*.053,9.279],.138,.012,metal,15,5)
  }
 }
 lifeRing(b,[s*3.476,top+.621,6.697],'z')
 b.box(s*3.477,top+.541,6.562,.099,.992,.103,paint)
 b.box(s*3.498,top+1.264,6.549,1.278,.479,.065,ink,.011)
 b.endSign('boatBay',s*3.498,top+1.261,6.593,1.207,.401,1,true)
 b.endSign('boatPier',s*3.498,top+1.261,6.506,1.207,.401,-1,true)
 if(!b.rich)return
 bitt(b,[s*2.19,top,7.332],.936,true)
 b.post(s*4.533,top,7.841,.061,2.81,ink,11)
 b.post(s*4.533,top+2.728,7.841,.159,.14,metal,18)
 b.post(s*4.533,top+2.858,7.841,.124,.321,warm,19)
 b.post(s*4.533,top+3.171,7.841,.171,.072,ink,18)
}
function shelter(b,g){
 // Shore-side shelter terminates before the landing. Passenger clearance
 // is kept at 3.44 m between the handrails.
 const p=(u,t,y=0)=>[u*2.179,3.306+.482*(1-u*u)+.134*t+y,1.12+t*4.952]
 const n=b.steps(27,12,5)
 b.grid(seq(b.steps(19,7,3),t=>seq(n,u=>p(u*2-1,t))),K.sailIce,true)
 for(const s of both)b.grid(seq(9,t=>[p(s*.836,t,.012),p(s,t,.012)]),K.sailAzure)
 for(const t of [0,.327,.682,1]){
  b.tube(seq(n,u=>p(u*2-1,t,-.026)),.052,ink,b.steps(9,6,4))
  if(t!==0&&t!==1)continue
  for(const s of both){
   const q=p(.912*s,t),base=[s*1.832,q[2]*.075,q[2]]
   canopyPole(b,base,q,ink)
  }
 }
 for(const s of both){
  b.tube(seq(11,t=>p(s,t)),.047,brass,b.steps(9,5,4))
  b.tube(seq(11,t=>p(.964*s,t,-.089)),.026,warm,b.steps(9,6,4))
 }
 b.box(0,3.094,1.262,3.566,.699,.168,deep)
 b.box(0,3.104,1.151,3.394,.589,.069,paint)
 b.endSign('boatPier',0,3.116,1.109,2.916,.511,-1,true)
 b.endSign('boatBay',0,3.116,1.352,2.916,.511,1,true)
 if(b.far)return
 for(const s of both){
  const X=1.845*s
  b.rod([s*1.324,3.288,1.267],[s*1.324,3.647,1.267],.016,inlay,8)
  b.box(X,1.921,5.872,.319,.792,.414,ink,.042)
  b.box(X,2.097,5.647,.237,.246,.046,inlay,.014)
  b.endSign('boat',X,2.097,5.619,.214,.087,-1,true)
  b.box(X,1.836,5.649,.184,.083,.061,marker,.006)
  b.box(X,.839,5.875,.224,.981,.239,paint,.023)
  for(const v of [.313,.594,.838]){
   const x=1.862*s,z=1.197+v*4.641
   b.post(x,z*.075,z,.029,2.914,inlay,8)
  }
  const screen=(u,v)=>[1.863*s,.379+.354*u+2.41*v,1.251+4.593*u]
  g.grid(seq(4,t=>seq(13,u=>screen(u,t))),K.windscreen,s>0)
  for(const v of [0,.361,1])b.rod(screen(0,v),screen(1,v),v===.361?.011:.029,metal,7)
  b.sideSign('boat',1.871*s,2.019,3.427,1.849,.529)
  b.sideSign('boat',1.856*s,2.019,3.427,-1.849,.529)
 }
}
export function quay(b,g){
 const slope=(x,z,y=0)=>[x,z*.075+y,z]
 const run=(x,c)=>b.grid(seq(4,t=>[slope(-x,t*6.4),slope(x,t*6.4)]),c,true)
 run(2.094,teak)
 for(const s of both){
  const q=(z,y)=>slope(2.086*s,z,y)
  b.grid([0,6.4].map(z=>[q(z,0),q(z,-.311),slope(1.926*s,z,-.353)]),paint)
  b.grid([0,6.4].map(z=>[slope(1.553*s,z,.007),slope(1.609*s,z,.007)]),accent)
  b.tube([q(0,-.073),q(6.4,-.073)],.036,inlay,6)
  guard(b,seq(5,t=>slope(s*1.742,t*6.391)),1.027)
  for(const z of [1.219,5.791,8.503]){
   const y=z<6.4?z*.075:top
   b.post(1.852*s,-3.169,z,.184,y+3.151,graphite,b.steps(15,7,4))
   b.post(1.852*s,-.604,z,.197,.147,safety,9)
   if(!b.far)b.post(1.852*s,-.753,z,.197,.091,ice,9)
  }
  if(!b.far)b.rod([1.852*s,-1.139,1.219],[1.852*s,.101,5.813],.072,metal,8)
  finger(b,s)
 }
 b.box(0,.286,7.798,4.227,.368,2.794,paint)
 b.box(0,.474,7.799,4.229,.012,2.798,teak)
 b.box(0,.495,8.924,2.161,.013,.159,ink)
 b.sticker('caution',[[1.036,.503,8.849],[-1.036,.503,8.849],[-1.036,.503,8.996],[1.036,.503,8.996]])
 for(const s of both){
  b.box(1.04*s,.934,9.132,.174,.951,.193,paint)
  b.box(1.04*s,1.437,9.132,.196,.096,.218,warm,.013)
  b.rod([s*.954,.473,9.197],[s*1.129,.473,9.197],.117,inlay,b.steps(16,7))
 }
 if(b.rich){
  for(let i=0;i<19;i++){
   const z=.127+.323*i
   for(const s of both)b.rod(slope(s*1.383,z,.006),slope(s*1.516,z,.006),.009,brass,6)
  }
 }
 shelter(b,g)
}
