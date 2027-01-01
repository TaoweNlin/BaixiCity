import {Batch,K,pi,hp,tau} from '../surface.js'
import {driverAnchors} from '../anchors.js'
import {seq,mix} from '../detail.js'
import {faceAt,offset,plate,disk,plaque} from './trim.js'

const {carbon,black,dashboard,punched,accent,graphite,metal,chrome,slate,inlay}=K
const angle=Math.atan2(driverAnchors.wheel.axis[1],-driverAnchors.wheel.axis[2])
const P=faceAt(0,0,0,angle)
const sides=[-1,1]

export function gtWheel(detail){
 const b=new Batch(false,false,detail)
 const r=driverAnchors.wheel.radius,high=b.high
 // Cross sections pass through the existing palm anchors at +/-169 mm.
 // The lower rim is flattened; thickness builds up at the thumb rests.
 const hoop=(a,u,k=0)=>{
  const c=Math.cos(a),s=Math.sin(a),lift=Math.max(-s,0)**6
  const thumb=Math.exp(-(((Math.abs(c)-.903)/.077)**2))*(s>0?1:.33)
  const radius=.0158+.0018*c**6+.0031*thumb+k
  const x=c*(r+radius*Math.cos(u))
  const y=s*(r+radius*Math.cos(u))+.019*lift
  const d=(.017+.0015*c*c+k)*Math.sin(u)+.0028*thumb
  return P(x,y,d)
 }
 for(const [a,t,col] of [[-.613,.613,punched],[.613,pi-.613,carbon],[pi-.613,pi+.613,punched],[pi+.613,tau-.613,dashboard]]){
  b.grid(seq(high?36:13,q=>seq(high?17:9,u=>hoop(mix(a,t,q),u*tau))),col)
  if(high){
   const thread=q=>hoop(mix(a,t,q),pi*.733,.0009)
   b.wire(seq(33,thread),.00084,0xc76e43,5)
   for(let j=0;j<18;j++){
    const h=(j+.35)/18,s=mix(a,t,h)
    b.rod(hoop(s-.009,pi*.698,.0011),hoop(s+.009,pi*.766,.0011),.00055,0xe3a475,4)
   }
  }
 }
 for(const v of [-.613,.613,pi-.613,pi+.613,hp]){
  const t=v===hp?.046:.015
  b.grid(seq(4,q=>seq(high?21:9,u=>hoop(v+(q*2-1)*t,u*tau,.0013))),v===hp?accent:inlay)
 }
 for(const s of sides){
  // Three-dimensional swept spokes with thumb support, chassis return,
  // inlaid thumb wheels and separate shift blades behind the rim.
  const shape=(u,t,k)=>{
   const x=mix(.038,.157,u),y=mix(-.021-.013*Math.sin(pi*u),.028-.013*u,t)
   return P(s*x,y,.019-.013*u+.004*Math.sin(pi*t)+k)
  }
  const body=seq(high?17:8,u=>[[.026,-.031],[0,-.013],[.021,-.004],[.061,0],[.872,.001],[.976,0],[1,-.006],[1,-.03]].map(([t,k])=>shape(u,t,k)))
  b.grid(body,carbon)
  b.grid(seq(high?17:8,u=>[shape(u,0,-.018),shape(u,.022,-.001),shape(u,.114,.002),shape(u,.17,.001)]),inlay)
  b.grid(seq(high?18:7,u=>[shape(u,.877,.001),shape(u,.957,.001)]),graphite)
  const pod=offset(P,s*.095,.001,.013)
  plate(b,pod,.071,.043,.008,.011,black)
  plate(b,offset(pod,.013*s,.0,.008),.027,.028,.004,.006,graphite)
  b.rod(pod(s*-.012,-.008,.013),pod(s*-.012,.009,.013),.009,metal,high?15:8)
  if(high)for(let j=-3;j<=3;j++)b.rod(pod(s*-.012,.0023*j,.013),pod(s*-.012,.0023*j+.0009,.013),.0098,inlay,11)
  for(const d of sides)b.wire([pod(.009*s,d*.006,.0123),pod(.014*s,d*.01,.0123),pod(.018*s,d*.006,.0123)],.00097,chrome,5)
  const key=offset(P,s*.121,.022,-.034)
  plate(b,key,.025,.058,.008,.007,graphite)
  b.rod(key(-.007,.017,.009),key(.007,.017,.009),.0012,chrome,5)
  if(s<0)b.rod(key(0,.01,.009),key(0,.024,.009),.0012,chrome,5)
  b.rod(P(.044*s,.005,-.02),key(0,-.021,.001),.0075,graphite,7)
  const lower=(u,k,d)=>P(s*(mix(.038,.019,u)+k-.008*Math.sin(pi*u)),mix(-.036,-.141,u),.024-.021*u+d)
  b.grid(seq(high?19:7,t=>[[-.012,-.022],[-.012,-.003],[-.009,.001],[.008,.001],[.012,-.003],[.012,-.021]].map(([k,d])=>lower(t,k,d))),carbon)
  b.grid(seq(12,t=>[lower(t,-.006,.0018),lower(t,-.003,.0022)]),inlay)
 }
 const pad=(a,r,d)=>{
  const c=Math.cos(a),s=Math.sin(a)
  const round=x=>Math.sign(x)*Math.abs(x)**.779
  return P(.061*r*round(c)*(1+.146*s),-.002+.05*r*round(s),d)
 }
 b.grid(seq(high?56:24,t=>[[.82,-.024],[.978,-.017],[1,.011],[.984,.022],[.94,.034],[.86,.038],[.639,.042],[.382,.043],[0,.0436]].map(([r,d])=>pad(t*tau,r,d))),dashboard)
 b.grid(seq(high?49:18,t=>[pad(t*tau,.984,.024),pad(t*tau,.961,.031),pad(t*tau,.942,.0348)]),inlay)
 const badge=offset(P,0,.001,.042)
 plate(b,badge,.074,.027,.003,.005,black,.001)
 b.sticker('steerBadge',plaque(badge,.066,.019,.0036),true)
 for(const s of sides){
  b.rod(P(.015*s,-.024,.042),P(.034*s,-.024,.042),.0017,inlay,6)
 }
 disk(b,P,[[.032,-.026],[.032,-.047],[.023,-.051],[0,-.051]],black)
 return b
}
