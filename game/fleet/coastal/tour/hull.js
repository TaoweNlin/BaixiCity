import {K,pi,tau,hp,both,seq,shift,mix,slide,cubic,arc,bitt,guard,lifeRing,ice,ink,safety,coral,turquoise,chalk,deep} from './kit.js'
import {tourSpec} from './points.js'

const {lower,upper}=tourSpec
const {paint,accent,inlay,black,graphite,chrome,metal,rim,rubber,brass,teak,marker,warm}=K
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>x*x*(3-2*x)
const stem=z=>clamp((z-4.45)/9.49)
const transom=z=>clamp((-z-8.62)/5.28)
export const breadth=z=>4.146-4.091*stem(z)**2.496-.969*transom(z)**2.516
const flare=(z,y)=>{
 const t=clamp((lower-y)/2.71)
 return (.044+.176*stem(z)+.021*transom(z))*t+.518*t**4.896
}
const hullAt=(s,z,y,d=0)=>{
 const h=clamp((lower-y)/2.71)
 const rake=-.926*h*stem(z)**5+.374*h*transom(z)**4
 return [s*(breadth(z)*(1-flare(z,y))+d),y,z+rake]
}
const wing=z=>.296+.716*smooth(clamp((z-7.268)/6.772))+.236*smooth(transom(z))
function shell(b){
 const n=b.steps(116,61,23)
 const profile=b.rich?[-1.34,-1.278,-1.197,-1.078,-.987,-.833,-.618,-.407,-.231,-.071,.013,.174,.314,.503,.796,1.039,1.166,1.274,lower]:
  b.mid?[-1.34,-1.21,-1.024,-.736,-.277,.1,.346,.925,lower]:[-1.09,-.201,.683,lower]
 const zset=seq(n,t=>mix(-13.9,13.94,Math.sin((t-.5)*pi)*.5+.5))
 for(const s of both){
  const end=(z,y,d=0)=>hullAt(s,z,y,d)
  b.grid(zset.map(z=>profile.map(y=>end(z,y))),paint,s<0)
  const line=(a,c,d,col)=>b.grid(zset.map(z=>[end(z,a,d),end(z,c,d)]),col)
  line(-.19,.112,.009,deep)
  line(.121,.193,.011,turquoise)
  line(.851,1.154,.007,ice)
  line(.827,.881,.009,accent)
  const bulwarks=[[...zset.filter(z=>z< -1.021),-1.021],[1.021,...zset.filter(z=>z>1.021)]]
  for(const range of bulwarks){
   b.grid(range.map(z=>[end(z,lower),end(z,lower+wing(z))]),ice,s<0)
   b.grid(range.map(z=>[end(z,lower+wing(z)),end(z,lower+wing(z),-.127)]),chalk,s<0)
   b.grid(range.map(z=>[end(z,lower+wing(z),-.127),end(z,lower,-.127)]),K.sailIce,s<0)
   b.grid(range.map(z=>[end(z,lower+.036,.006),end(z,lower+.105,.006)]),accent)
   if(!b.far)b.tube(range.map(z=>end(z,lower+wing(z),-.063)),.048,brass,7)
   for(const z of [-1.021,1.021])if(range.includes(z)){
    b.face([end(z,lower),end(z,lower+wing(z)),end(z,lower+wing(z),-.127),end(z,lower,-.127)],ice)
   }
  }
  b.tube(zset.map(z=>end(z,1.169)),.052,rubber,b.steps(10,6,4))
  if(!b.far){
   b.tube(zset.map(z=>end(z,1.182,.049)),.0097,rim,5)
   b.grid(zset.map(z=>[end(z,1.061,.014),end(z,1.094,.014)]),K.deckLamp)
   b.tube(zset.map(z=>end(z,.843,.014)),.008,brass,5)
   for(const z of [-11.021,-8.741,-6.757,-4.567,-2.439,2.361,4.644,6.675]){
    const h=.563
    const rim=(q,d,t)=>end(z+q*Math.cos(t),h+q*Math.sin(t),d)
    b.grid(seq(b.steps(23,9),t=>[[.152,0],[.143,.021],[.127,.026],[.109,.023],[.105,.013]].map(([r,d])=>rim(r,d,t*tau))),inlay)
    b.grid(seq(b.steps(19,8),t=>[[.111,.017],[.086,.014],[0,.013]].map(([r,d])=>rim(r,d,t*tau))),K.smoke)
    b.grid(seq(9,t=>[rim(.098,.018,mix(.22,pi-.22,t)),rim(.083,.019,mix(.22,pi-.22,t))]),K.deckLamp)
    if(b.rich)for(let j=0;j<6;j++)b.pin(rim(.131,.028,j*tau/6),.009,black,'x',s)
   }
   if(b.rich){
    for(let i=0;i<95;i++){
     const z=-13.456+i*.285
     b.pin(end(z,.923,.011),.012,inlay,'x',s)
     b.pin(end(z,1.217,.012),.008,metal,'x',s)
    }
    for(const z of [-12.64,-9.43,-6.31,-3.213,0,3.214,6.29,9.62,12.83]){
     b.grid(seq(9,t=>[end(z-.006,mix(.042,.821,t),.004),end(z+.006,mix(.042,.821,t),.004)]),deep)
    }
   }
  }
  // Side boarding sill replaces the bulwark at the gate. The outboard
  // rubbing rail remains a few centimetres beneath the level deck.
  const name=(y,z)=>hullAt(s,z,y,.074)
  const l=7.027,d=9.12
  const x=s>0?d:l,v=s>0?l:d
  b.sticker('boat',[name(.292,x),name(.292,v),name(.812,v),name(.812,x)])
 }
 b.grid(zset.map(z=>[hullAt(-1,z,-1.34),hullAt(1,z,-1.34)]),deep)
 b.grid(zset.map(z=>[hullAt(-1,z,lower),hullAt(1,z,lower)]),teak,true)
 for(const z of [-13.9,13.94]){
  b.grid(profile.map(y=>[hullAt(-1,z,y),hullAt(1,z,y)]),paint,z<0)
  b.grid([lower,lower+wing(z)].map(y=>[hullAt(-1,z,y),hullAt(1,z,y)]),ice)
 }
 for(const s of both){
  if(b.far)continue
  for(const [from,to] of [[-13.707,-1.041],[1.041,13.877]]){
   const n=Math.ceil((to-from)/1.379)
   const knots=seq(n,t=>{
    const z=mix(from,to,t)
    return [s*(breadth(z)-.102),lower+wing(z)-.007,z]
   })
   guard(b,knots,.803,{foot:false,cables:2})
  }
 }
 if(!b.far){
  const h=lower+wing(-13.9)
  guard(b,seq(5,t=>[(t-.5)*6.109,h,-13.829]),.692,{foot:false,cables:2})
  b.box(0,h+.287,-13.873,2.383,.557,.077,ink,.022)
  b.endSign('boat',0,h+.321,-13.919,2.041,.447,-1)
  b.box(0,.833,-13.873,5.914,.182,.113,rubber,.022)
  b.box(0,.823,-13.934,5.779,.026,.018,chrome)
  b.box(0,.966,-13.841,4.993,.044,.081,accent)
 }
}

function anchorGear(b){
 if(b.far)return
 // The stock passes through a real hawse. Links alternate in plane and
 // continue along the deck from the capstan to the bow roller.
 for(const s of both){
  const rim=(u,v,d=0)=>hullAt(s,11.545+u,1.413+v,d)
  const edge=(t,q=1,d=0)=>rim(.242*Math.cos(t)*q,.163*Math.sin(t)*q,d)
  b.grid(seq(b.steps(25,12),t=>[edge(t*tau,1.224,.003),edge(t*tau,1.114,.032),edge(t*tau,1.051,.051),edge(t*tau,.918,.049)]),inlay)
  b.grid(seq(21,t=>[edge(t*tau,.916,.031),edge(t*tau,0,.022)]),black)
  if(b.mid)continue
  const h=rim(0,0,.096),toe=shift(h,s*.042,-.612,-.144)
  b.rod(h,toe,.061,metal,11)
  b.rod(shift(toe,0,0,-.283),shift(toe,0,0,.307),.064,graphite,11)
  for(const k of both){
   const fin=shift(toe,.063*s,.041,k*.258)
   b.rod(fin,shift(fin,.13*s,.212,.016*k),.084,inlay,8,.018)
   b.rod(fin,shift(fin,-.163*s,.112,.067*k),.071,metal,7,.036)
  }
  b.rod(shift(h,0,.011,0),shift(h,.031*s,.058,-.122),.039,inlay,9)
 }
 if(!b.rich)return
 b.box(0,1.433,11.473,1.154,.184,1.316,deep,.021)
 b.post(0,1.489,11.304,.331,.447,inlay,24)
 b.post(0,1.913,11.304,.416,.132,ink,25)
 b.post(0,2.032,11.304,.284,.073,brass,20)
 for(let k=0;k<5;k++)arc(b,'y',[0,1.588+.062*k,11.304],.355,.029,K.hawser,23,6)
 for(const s of both)b.box(.226*s,1.509,12.59,.043,.169,1.654,metal)
 for(let j=0;j<14;j++){
  const z=11.556+j*.149
  const pts=seq(12,t=>{
   const a=t*tau,x=.065*Math.cos(a),dz=.115*Math.sin(a)
   return j%2?[x,1.554,z+dz]:[0,1.554+x,z+dz]
  })
  b.tube(pts,.0167,j%3?inlay:graphite,6)
 }
 b.box(0,1.458,13.176,.518,.23,.413,deep,.026)
 b.rod([-.267,1.61,13.193],[.267,1.61,13.193],.094,metal,17)
}
export function hull(b){
 shell(b)
 anchorGear(b)
 if(b.far)return
 for(const s of both){
  for(const z of [-12.584,-10.311,8.393,10.251]){
   bitt(b,[s*(breadth(z)-.431),lower,z],1.056,z* s<0)
  }
  lifeRing(b,[s*3.933,lower+.676,-11.189])
  b.box(s*3.84,lower+.711,-10.907,.058,.954,.071,metal)
  if(b.rich){
   // Stern quarter service hatch and stanchion lamps at the bow.
   b.box(1.31*s,1.36,-11.557,1.452,.044,1.012,K.graphite,.018)
   b.box(1.31*s,1.384,-11.557,1.369,.013,.94,K.deckGrip)
   b.box(1.31*s,1.391,-11.719,.241,.028,.061,inlay)
   const x=s*(breadth(8.655)-.149)
   b.post(x,2.427,8.655,.074,.113,ink,10)
   b.post(x,2.54,8.655,.068,.109,s>0?K.stop:marker,12)
   b.post(x,2.649,8.655,.077,.023,metal,10)
  }
 }
}
