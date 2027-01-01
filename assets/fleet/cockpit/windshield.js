import {K,pi,hp} from '../surface.js'
import {seq,mix,shift,cubic,slide} from '../detail.js'
import {faceAt,offset,plate,rolled,disk} from './trim.js'

const {carbon,dashboard,graphite,black,chrome,inlay,metal,rim,rubber,slate,marker}=K
const sides=[-1,1]
export const rearViewMount=[.046,1.164,.312]
export function mirrorHead(b){
 const [x,y,z]=rearViewMount
 const mount=[.015,1.267,.258],foot=[.035,1.226,.309]
 const q=faceAt(x,y,z,-.087,.268)
 b.rod(mount,foot,.0123,black,b.high?14:8)
 b.rod(foot,[x,y+.018,z+.019],.0095,metal,b.high?13:7)
 b.box(...mount,.083,.041,.062,graphite,.013,[.716,0,0])
 plate(b,offset(q,0,0,-.018),.237,.077,.012,.014,dashboard,.004)
 rolled(b,q,.236,.075,.016,[[0,-.015],[.004,-.006],[.003,-.001],[0,.002],[-.004,.004],[-.008,.003],[-.01,-.003]],black)
 // The glass is slightly convex to keep a plausible parallax response
 // while using the same scene reflection pipeline as the door mirrors.
 b.grid(seq(b.high?15:6,t=>seq(b.high?35:11,u=>{
  const a=2*u-1,c=t*2-1
  return q(.109*a*(1-.027*c**8),.029*c*(1-.087*a**8),.001-.003*a*a-.001*c*c)
 })),K.mirror,true)
 if(!b.high)return
 b.wire(seq(16,t=>q(mix(-.091,.091,t),-.036,.001)),.0018,graphite,5)
 plate(b,offset(q,0,-.04,-.009),.032,.011,.007,.003,graphite,.001)
 b.rod(q(.034,-.034,.002),q(.039,-.034,.002),.001,marker,6)
 for(const s of sides){
  b.rod(q(s*.087,-.034,.002),q(s*.099,-.034,.002),.0012,inlay,6)
 }
}

export function windscreenDress(b,screen,roofPoint){
 const high=b.high
 const joint=u=>{
  const belt=screen(1,u,0)
  return [[u*.779,.807-.043*u**4,.631],[u*.783,.824-.027*u**4,.698],
   [belt[0]-.023*u,belt[1]-.026,belt[2]-.029],shift(belt,0,-.004,-.011)]
 }
 b.grid(seq(high?47:18,t=>joint(t*2-1)),dashboard)
 b.wire(seq(high?47:18,t=>joint(t*2-1)[2]),.009,graphite,high?7:5)
 for(const s of sides){
  // Sweep the A-pillar trim along the actual bowed glass boundary. Visible
  // width stays constant in side view and its foot meets the dashboard.
  const pad=(t,dx,dy,dz)=>shift(screen(1,s,t),dx*s,dy,dz)
  const strip=seq(high?31:13,t=>[pad(t,-.006,.003,0),pad(t,-.019,.002,-.003),
    pad(t,-.031,-.003,-.008),pad(t,-.041,-.012,-.018),pad(t,-.038,-.025,-.032),
    pad(t,-.021,-.034,-.039),pad(t,.001,-.028,-.041)])
  b.grid(strip,dashboard, s<0)
  b.face(strip[0],graphite)
  b.wire(strip.map(a=>a[4]),.0041,black,high?7:4)
  const c=joint(s)
  b.grid([[pad(0,-.005,.001,-.008),pad(0,-.019,-.024,-.04),[s*.771,.742,.607]],
   [c[2],c[1],c[0]]],carbon)
  const shade=(u,v)=>{
   const x=(.138+.727*u)*s,z=mix(-.116,.038,v)
   return shift(roofPoint(z,x,-.047),0,-.007*Math.sin(u*pi))
  }
  b.grid(seq(high?14:6,u=>[shade(u,0),shade(u,1)]),graphite)
  for(const v of [0,1])b.wire(seq(12,t=>shade(t,v)),.008,dashboard,5)
  if(high){
   b.wire(strip.map(a=>shift(a[5],0,-.001,-.001)),.0013,metal,5)
   b.wire(seq(11,t=>shift(shade(.06+.861*t,.866),0,-.002)),.0027,metal,4)
   for(const edge of [.071,.904]){
    const p=shade(edge,.905)
    b.box(...p,.038,.013,.028,metal,.005)
   }
  }
 }
 // Opaque rain sensor pad covers the windscreen mount. Its upper edge
 // terminates on the roof seal, so there is no floating mirror support.
 b.grid(seq(high?12:6,t=>seq(12,u=>{
  const v=(u*2-1)*(.083+.068*t*t)
  return shift(screen(1,v,.809+.191*t),0,-.003,-.003)
 })),black)
 b.rod([.015,1.265,.257],shift(screen(1,.015,.866),0,-.004,-.004),.021,black,15)
 mirrorHead(b)
}
export function parkedWiper(b,screen,s){
 const high=b.high
 const lower=t=>mix(s>0?.046:-.854,s>0?.808:-.065,t)
 const blade=(t,k=0,h=0)=>{
  const u=lower(t),v=.039+.034*t+.011*(1-(t*2-1)**2)+k
  return shift(screen(1,u,v),0,h*.91,h*.46)
 }
 // The rubber squeegee rests on the glass, with a separate spring blade
 // lifting towards the drive hinge. Only that hinge touches the scuttle.
 b.grid(seq(high?25:9,t=>{
  const lift=.004+.005*Math.sin(t*pi)
  return [blade(t,-.009,.001),blade(t,-.008,lift),blade(t,.006,lift+.001),blade(t,.011,.001)]
 }),black)
 b.wire(seq(high?26:10,t=>blade(t,-.009,.001)),.0023,rubber,high?7:4)
 const foot=screen(1,s*.178,.005)
 const anchor=shift(foot,0,.006,.007),catchPoint=blade(.536,0,.011)
 const arm=t=>cubic(anchor,shift(anchor,.076*s,.006,.004),shift(catchPoint,-.047*s,-.004,.004),catchPoint,t)
 b.wire(seq(high?17:6,arm),.0046,graphite,high?8:5)
 b.rod(shift(foot,0,-.008),shift(anchor,0,.006),.014,black,high?14:8)
 b.box(...catchPoint,.045,.009,.014,dashboard,.004,[.199,0,.01])
 if(high)b.wire(seq(14,t=>shift(arm(.156+.726*t),0,.003,-.001)),.0013,metal,4)
}
