import {Deck,K,pi,tau,hp,both,seq,mix,shift,cubic,slide,arc,guard,lifeRing,canopyPole,ice,ink,cream,safety,coral,turquoise,chalk,deep} from './kit.js'
import {tourSpec} from './points.js'
import {bench} from './saloon.js'

const {upper}=tourSpec
const {paint,accent,black,chrome,metal,inlay,graphite,rubber,brass,teak,sailIce,sailAzure,hawser,warm,marker}=K
// Three overlapping tensioned, asymmetric shade sails. Between the high
// and low corners the membrane and stitched perimeter use the same chart.
function flyingShade(b){
 const n=b.steps(23,11,6),m=b.steps(19,9,5)
 const corners=[-9.942,-5.864,-1.724,2.894]
 const height=(s,i)=>7.162+.478*s*(i%2?-1:1)+.332*i/3
 const point=(s,i)=>[s*3.449,height(s,i),corners[i]]
 for(let i=0;i<3;i++){
  const wind=i%2?-1:1
  const chart=(u,v,h=0)=>{
   const a=2*u-1,c=2*v-1
   const y=mix(mix(height(-1,i),height(1,i),u),mix(height(-1,i+1),height(1,i+1),u),v)
   const lift=(1-a*a)*(1-c*c)
   return [a*(3.449-.401*(1-c*c)),y-.24*lift+.147*(a*a-c*c)-.147*(a*a-c*c)**3+
    .055*wind*Math.sin(pi*u)*Math.sin(v*tau)+h,mix(corners[i],corners[i+1],v)-c*.411*(1-a*a)]
  }
  const skin=(x0,x1,tone)=>b.grid(seq(m,t=>seq(n,u=>chart(mix(x0,x1,u),t))),tone,true)
  skin(0,.126,sailAzure);skin(.126,.871,sailIce);skin(.871,1,sailAzure)
  if(b.far)continue
  for(const x of [0,1]){
   b.tube(seq(n,t=>chart(t,x)),.035,ink,b.steps(7,5))
   b.tube(seq(m,t=>chart(x,t)),.033,ink,b.steps(7,5))
   const festoon=t=>shift(chart(x,t),0,-.036-.137*Math.sin(t*pi))
   b.tube(seq(15,festoon),.008,deep,4)
   for(let j=1;j<11;j++){
    const p=festoon(j/11)
    b.post(...shift(p,0,-.054),.019,.057,graphite,b.steps(7,5))
    b.post(...shift(p,0,-.119),.037,.073,K.deckLamp,b.steps(8,5))
   }
  }
  for(const x of [.127,.867]){
   b.grid(seq(m,t=>[chart(x,t,.01),chart(x+.008,t,.01)]),accent)
   b.tube(seq(m,t=>chart(x,t,-.013)),.024,brass,6)
  }
  if(!b.rich)continue
  for(const v of [.263,.511,.763])b.tube(seq(18,t=>chart(t,v,.007)),.0088,0xb8ced0,5)
  const mouth=t=>chart(.5,t,.013)
  const c=mouth(.5)
  const lamp=shift(c,0,-.283)
  b.rod(c,lamp,.021,chrome,8)
  b.post(...lamp,.2,.089,ink,18)
  b.post(...shift(lamp,0,-.026),.17,.033,K.deckLamp,17)
  arc(b,'y',lamp,.171,.014,brass)
  if(i===1){
   const mark=(a,r,d)=>chart(.5+.181*r*Math.cos(a),.516+.287*r*Math.sin(a),d)
   b.grid(seq(48,t=>[mark(t*tau,.974,.013),mark(t*tau,1,.013)]),coral)
   for(let j=0;j<14;j++){
    const a=j*tau/14
    b.grid(seq(6,t=>[mark(a+.241*t,.238,.014),mark(a+.241*t,.833,.014)]),safety)
   }
  }
 }
 for(let i=0;i<corners.length;i++){
  const z=corners[i]
  for(const s of both){
   const top=point(s,i),base=[3.312*s,upper,z]
   canopyPole(b,base,shift(top,.019*s,.197))
   if(!b.far){
    b.rod(shift(base,-s*.037,1.923),shift(top,-.153*s,-.118),.028,inlay,7)
    b.rod(top,shift(top,0,.229),.072,brass,11)
    b.rod(shift(top,0,.226),shift(top,0,.304),.054,warm,10)
    b.tube([shift(top,0,.211),shift(top,-.011*s,.161,-.127),shift(base,-.057*s,.227,-.628)],.011,hawser,5)
    b.tube([shift(top,0,.194),shift(base,-.017*s,.244,.579)],.01,hawser,5)
   }
  }
 }
}

function raft(b,s,z){
 // Twin hard-shell inflatable liferaft pods, in cradles above the scuppers.
 const x=2.924*s,h=upper+.491,r=.318
 const chart=(u,d,q=0)=>[x+(r+q)*Math.cos(u*tau),h+(r+q)*Math.sin(u*tau),z+d]
 for(const k of both){
  b.box(x,upper+.143,z+.429*k,.668,.151,.147,ink,b.rich?.021:0)
  b.box(x,upper+.046,z+.429*k,.722,.076,.237,inlay)
 }
 const p=[[-.736,-.248],[-.727,-.166],[-.696,-.057],[-.634,-.009],[-.565,0],[.565,0],[.634,-.009],[.696,-.057],[.727,-.166],[.736,-.248]]
 b.grid(seq(b.steps(23,11,7),t=>p.map(([d,k])=>chart(t,d,k))),chalk)
 for(const k of both){
  b.rod([x,h,z+k*.72],[x,h,z+k*.756],.073,metal,9)
  arc(b,'z',[x,h,z+k*.432],.319,.016,deep,b.steps(23,11,7),5)
  if(!b.far)arc(b,'z',[x,h,z+k*.579],.318,.011,safety,b.steps(23,11),5)
  if(b.rich){
   const mount=[x+.322*s,h+.046,z+.43*k]
   b.box(...mount,.031,.091,.073,brass)
   b.tube([shift(mount,0,-.02),shift(mount,.026*s,-.167),shift(mount,.01*s,-.353)],.011,hawser,6)
  }
 }
 if(b.far)return
 for(const j of both)b.sideSign('raft',x+j*.323,h,z,j*s<0?-.678:.678,.186)
}
function flybridge(b,g){
 const X=1.832
 const front=(u,t)=>{
  const x=2*u-1,h=upper+.934+t*1.359
  return [x*(X-.115*t),h,7.079-.333*t+.283*(1-x*x)+.06*Math.sin(pi*t)]
 }
 const wing=(s,u,t)=>{
  const x=(X-.115*t)+.038*Math.sin(t*pi)
  return [s*x,upper+.934+t*1.359,mix(3.289,7.079-.333*t+.06*Math.sin(pi*t),u)]
 }
 const cap=(u,t)=>{
  const p=front(u,0)
  return [p[0],upper+.934*t,p[2]+.06*Math.sin(t*pi)]
 }
 const n=b.steps(37,13,6),m=b.steps(14,6,3)
 // The pilot desk is open at the back. Curved quarter-lights and front
 // windbreak have continuous watertight lower edges and deep returns.
 b.grid(seq(m,t=>seq(n,u=>cap(u,t))),ice)
 b.grid(seq(n,u=>[cap(u,.617),cap(u,.713)].map(p=>shift(p,0,0,.009))),paint)
 b.grid(seq(n,u=>[cap(u,.727),cap(u,.748)].map(p=>shift(p,0,0,.011))),accent)
 const glass=b.far?b:g
 for(let i=0;i<3;i++){
  const lo=i/3,hi=(i+1)/3
  glass.grid(seq(m,t=>seq(b.steps(18,7,3),u=>front(mix(lo,hi,u),t))),b.far?K.smoke:K.windscreen)
  for(const u of [lo,hi])b.tube(seq(b.steps(8,4,2),t=>front(u,t)),.044,deep,b.steps(9,6,4))
  if(!b.far){
   const blade=seq(9,t=>shift(front(lo+.063+.17*t,.082+.463*t),0,.01,.018))
   b.tube(blade,.013,black,7)
   b.rod(front(lo+.084,.014),blade[4],.012,metal,5)
  }
 }
 for(const t of [0,1])b.tube(seq(n,u=>front(u,t)),.06,ink,b.steps(9,6,4))
 for(const s of both){
  b.box(s*1.747,upper+.466,5.179,.178,.932,3.81,ice)
  b.box(s*1.841,upper+.645,5.18,.015,.091,3.817,paint)
  b.box(s*1.842,upper+.688,5.18,.016,.024,3.817,accent)
  glass.grid(seq(m,t=>seq(n,u=>wing(s,u,t))),b.far?K.smoke:K.windscreen,s>0)
  for(const t of [0,1])b.tube(seq(11,u=>wing(s,u,t)),.061,ink,6)
  for(const u of [0,.494,1])b.tube(seq(9,v=>wing(s,u,v)),.043,graphite,b.steps(9,6,4))
  if(b.far)continue
  b.box(1.356*s,upper+.461,3.358,.916,.922,.143,paint)
  b.post(.894*s,upper,3.347,.072,2.342,ink)
  b.box(1.341*s,upper+2.134,3.383,.94,.349,.089,ice)
  b.box(1.337*s,upper+.951,3.343,.91,.062,.116,inlay)
  b.rod([s*1.091,upper+.97,3.347],[s*1.091,upper+2.207,3.347],.022,brass,7)
  b.post(1.761*s,upper+2.204,4.112,.067,.181,warm)
  b.sideSign('boat',1.844*s,upper+.343,4.781,1.473,.408)
 }
 const roof=[
  [2.964,1.626,6.52,6.628,.046],[3.174,1.979,6.469,6.774,.116],[3.437,2.037,6.454,6.846,.141],
  [6.488,2.019,6.492,6.889,.147],[6.964,1.881,6.512,6.772,.104],[7.25,1.439,6.536,6.653,.05]
 ]
 b.loft(roof,ice,b.steps(4,2,1))
 for(const s of both)b.box(2.016*s,6.622,4.963,.063,.089,3.432,paint)
 if(b.far)return
 b.box(0,6.449,3.377,1.858,.252,.184,ink,.024)
 b.endSign('boatPier',0,6.465,3.278,1.624,.249,-1,true)
 b.box(0,6.596,7.203,1.48,.064,.108,warm,.016)
 b.box(0,upper+.392,6.274,2.72,.784,.886,ink,.028)
 b.box(0,upper+.828,6.274,2.989,.217,1.012,teak,.054)
 b.box(0,upper+.928,6.342,2.866,.071,.857,graphite,.016)
 for(const s of both){
  const x=s*.802
  b.box(x,upper+1.111,6.361,.722,.364,.115,black,.022,[-.178,0,0])
  const pos=(u,v)=>[x-u*.316,upper+1.116+v*.131,6.288-v*.019]
  b.sticker(s>0?'boatRadio':'boatPier',[pos(-1,-1),pos(1,-1),pos(1,1),pos(-1,1)],true)
  b.box(1.276*s,upper+1.011,6.144,.116,.089,.271,inlay,.014)
  b.tube([[1.273*s,upper+1.043,6.175],[1.264*s,upper+1.226,6.052]],.015,inlay,7)
  b.rod([1.223*s,upper+1.226,6.052],[1.321*s,upper+1.226,6.052],.037,s>0?coral:ink,12)
  if(b.rich)for(let j=0;j<8;j++){
   const tone=j===1?coral:j===5?marker:metal
   b.box((.552+.078*j)*s,upper+.979,6.028,.043,.024,.071,tone,.004)
  }
 }
 b.rod([0,upper+.966,6.195],tourSpec.anchors.wheel,.077,inlay,17)
 b.box(0,upper+1.089,6.497,.736,.281,.216,ink,.017)
 b.box(0,upper+1.257,6.499,.493,.091,.102,inlay,.009)
 b.box(0,upper+1.403,6.456,.757,.241,.147,graphite,.017,[-.108,0,0])
 b.endSign('speed',0,upper+1.402,6.364,.649,.187,-1,true)
 b.box(0,upper+1.524,6.416,.781,.027,.241,deep,.009)
 b.box(0,upper+1.503,6.372,.648,.012,.094,brass)
 b.box(0,6.432,5.674,3.282,.041,.102,K.deckLamp)
}
export function helm(level){
 const b=new Deck(level)
 const p=(a,r,d=0)=>[Math.cos(a)*r,.956*Math.sin(a)*r+d*.296,.296*Math.sin(a)*r-.956*d]
 for(const radius of [.303,.262]){
  b.tube(seq(b.steps(61,23),t=>p(t*tau,radius)),radius>.29?.023:.009,radius>.29?teak:brass,b.steps(11,6))
 }
 for(let j=0;j<8;j++){
  const a=tau*j/8
  b.rod(p(a,.061),p(a,.352),.014,brass,8)
  b.rod(p(a,.317),p(a,.421),.026,teak,11,.017)
  if(b.rich)b.rod(p(a,.332),p(a,.346),.027,brass,8)
 }
 b.rod(p(0,0,-.04),p(0,0,.051),.089,brass,18)
 b.rod(p(0,0,.049),p(0,0,.061),.067,ink,17)
 b.rod(p(0,0,.06),p(0,0,.069),.033,brass,14)
 return b
}
function mast(b){
 const top=[0,8.78,4.796]
 for(const s of both){
  b.rod([s*.901,6.812,4.949],top,.093,ice,b.steps(12,7,5),.071)
  b.rod([s*.631,7.337,4.914],[s*1.503,7.42,4.858],.044,inlay,7)
  b.post(s*1.412,7.437,4.865,.09,.155,s>0?K.stop:marker,9)
  b.post(s*1.412,7.595,4.865,.096,.042,black,9)
  if(b.far)continue
  b.tube([[s*.411,7.95,4.87],[s*1.531,6.821,6.229]],.013,chrome,5)
  b.post(s*1.543,6.794,5.721,.078,.284,graphite)
  b.post(s*1.543,6.971,5.721,.016,s<0?1.146:1.416,metal,7)
 }
 b.box(0,7.709,4.833,1.178,.136,.731,ink)
 b.post(0,7.778,4.833,.353,.384,ice,b.steps(19,11,6))
 b.post(0,8.044,4.833,.369,.049,paint,b.steps(19,11,6))
 b.post(0,8.706,4.806,.049,1.009,chrome)
 b.post(0,9.676,4.806,.081,.164,K.warm,9)
 b.box(0,8.691,4.806,1.332,.077,.141,inlay)
 if(b.far)return
 b.box(0,6.903,5.431,1.94,.113,.774,ink,.026)
 for(let j=0;j<9;j++)b.box((j-4)*.207,6.974,5.431,.141,.031,.733,metal)
 b.box(0,8.216,5.302,.406,.095,1.439,ice,.021)
 b.rod([0,8.257,5.811],[0,8.409,5.811],.136,metal,11)
 for(const s of both)b.rod([.62*s,7.437,4.836],[.133*s,8.181,5.812],.023,chrome,8)
}
export function radar(level){
 const b=new Deck(level)
 b.box(0,0,0,1.594,.09,.188,ice,.027)
 b.box(0,.005,.094,1.227,.049,.019,paint)
 b.post(0,-.067,0,.131,.134,graphite,14)
 return b
}
export function sunDeck(b,g){
 flyingShade(b)
 flybridge(b,g)
 mast(b)
 if(b.far)return
 for(const s of both){
  raft(b,s,-8.596)
  lifeRing(b,[3.492*s,upper+.63,-6.796])
  lifeRing(b,[3.492*s,upper+.63,5.398])
  b.box(3.593*s,upper+.621,5.398,.041,.822,.106,inlay)
  for(const z of [-5.463,-4.147,-2.884,-1.579,1.489]){
   bench(b,2.166*s,z,upper,true,z===1.489)
   if(z<-.2)bench(b,2.771*s,z,upper,true)
  }
  if(!b.rich)continue
  for(const z of [-4.174,1.43]){
   b.post(1.858*s,upper,z,.039,.663,inlay)
   b.box(1.858*s,upper+.67,z,.109,.039,.43,teak,.013)
  }
 }
}
