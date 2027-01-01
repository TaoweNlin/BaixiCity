import {Color,Vector3} from 'three'
import {seed,tau} from '../../fleet/zhuxi/rays.js'
export {cloud} from './cloud.js'

const sat=x=>Math.max(0,Math.min(1,x))
const vec=()=>new Vector3()
const amber=new Color(1,.301,.018),flare=new Color(1,.557,.094)
const white=new Color(1,.877,.517),plasma=new Color(1,.048,.019)
const oxide=new Color(.409,.047,.019),coal=new Color(.086,.058,.06)
const vertical=new Vector3(0,1,0)
// Leave room for three 99-stroke mortar reticles and concurrent hit sparks.
const burstCap=237

// Share the existing transparent pass and its depth test with the weapon.
// The two events have separate timing, shape, inertia and secondary debris.
// World coordinates keep the plume planted during a shoulder swap.
export function makeBurst({explosions,glow,flakes,emit,cam}){
 const p=vec(),q=vec(),d=vec(),e=vec(),f=vec()
 const deck=.32
 function pressure(at,age,scale,shock,ticket){
   const ttl=shock?.237:.286
   if(age>=ttl)return
   const h=age/ttl,front=1-(1-h)**2.31
   const r=(.583+front*(shock?2.44:2.76))*scale
   const opacity=(shock?.52:.42)*(1-h)**1.36
   p.set(at.x,deck+.128+.065*front,at.z)
   explosions.write(p,vertical,r,r,.23+.374*h,(shock?7:3)+seed(ticket+61)*.87,h,opacity)
   // Broken contact wave. Short streaks skim the concrete, well inside
   // the actual damage radius. Leave the outer warning circles legible.
   const n=shock?14:17
   for(let i=0;i<n&&glow.used<burstCap-45;i++){
     const a=tau*i/n+ticket*.069
     const b=a+(.548+.412*seed(i+ticket))*tau/n
     const radius=r*(.66+.127*seed(ticket+15*i))
     const y=deck+.056+.08*seed(ticket+20+i)
     p.set(at.x+Math.cos(a)*radius,y,at.z+Math.sin(a)*radius)
     q.set(at.x+Math.cos(b)*radius,y+.057*seed(ticket+i+5),at.z+Math.sin(b)*radius)
     glow.prism(p,q,(.039+.035*seed(i+11))*(1-h),.0019,shock?plasma:amber,1.74*(1-h),.126,.373,.02,vertical)
   }
 }
 function sparks(at,age,scale,shock,ticket,small){
   // White, fast metal at the front. Orange flecks decelerate in the
   // pressure wave and follow independent arcs back toward the floor.
   const n=small?26:shock?39:53
   for(let i=0;i<n&&glow.used<burstCap;i++){
     const k=ticket+79*i
     const hot=i%3===0
     const u=age-(i%4===0?.066*seed(k+1):.003)
     if(u<0)continue
     const duration=hot?.172+.179*seed(k+673):.414+.508*seed(k+2)
     const h=u/duration
     if(h>=1)continue
     const speed=(hot?14.9+seed(k+8)*8.87:4.99+8.17*seed(k+3))*scale
     const dt=u+.012,fall=5.41*dt*dt
     const angle=2.399*i+seed(k+9)*.53+ticket*.117
     const lift=(i%5===0?.054:.17)+seed(k+6)*(shock?.83:1.56)
     d.set(Math.cos(angle),lift,Math.sin(angle)).normalize()
     const drag=hot?3.39:2.09
     const remains=Math.exp(-drag*dt)
     p.copy(at).addScaledVector(d,speed*((1-remains)/drag+.011))
     p.y+=.096-fall
     if(p.y<deck+.026)continue
     e.copy(d).multiplyScalar(speed*remains);e.y-=10.82*dt
     const f=1-h
     q.copy(p).addScaledVector(e,-(hot?.059:.038)*(.41+.59*f))
     q.y=Math.max(deck+.027,q.y)
     const radius=(hot?.033:.021)+seed(k+22)*.021
     const tint=hot?white:i%4===1||shock?plasma:flare
     glow.prism(p,q,radius*(.16+.84*f),hot?.004:.0003,tint,(hot?4.14:3.75)*f,.069,.69,.79*i)
     if(i%6===0&&glow.used<burstCap-45){
        const speedNow=Math.max(.38,e.length())
        d.copy(q).addScaledVector(e,-Math.min(.059,.278/speedNow))
        d.y-=.046
        glow.prism(q,d,.013*f,.0001,amber,2.827*f,.129,.67,.79*i)
     }
     if(!hot&&i%3===1&&flakes.used<143){
        flakes.prism(q,p,radius*.662,radius*.491,i%2?oxide:coal,.39,.52,.42,age*13+i)
     }
   }
 }
 function spokes(at,age,scale,shock,ticket){
   const h=age/(shock?.198:.24)
   if(h>=1)return
   const n=shock?9:11,ramp=1-Math.exp(-h*7.8)
   for(let j=0;j<n&&glow.used<burstCap-31;j++){
     const k=ticket+51*j
     const a=(j+seed(k+4)*.657)*tau/n+.16*ticket
     d.set(Math.cos(a),.219+seed(k+41)*1.03,Math.sin(a)).normalize()
     const len=(1.12+1.91*seed(k+33))*scale*(.34+.66*ramp)
     const width=(.142+.158*seed(k+67))*(1-h)**1.51*scale*(shock?1:.48)
     p.copy(at).addScaledVector(d,.08+.494*h)
     q.copy(at).addScaledVector(d,len)
     p.y+=.069;q.y+=.131
     // Fragment the radial front into a cast-off piece and a tapering
     // burning wake. Fuel tongues remain volumes instead of solid spikes.
     f.lerpVectors(p,q,.53+.241*seed(k+23))
     if(flakes.used<134)flakes.prism(f,q,width*.63,.0022,shock?plasma:oxide,1.18,.664,.61,a+h)
     glow.prism(p,f,width*.74,.0015,shock?plasma:amber,1.68*(1-h),.56,.81,a)
     if(!shock){
       e.lerpVectors(f,q,.793);e.y+=.024+.118*h
       glow.prism(e,q,width*.28,.0015,j%2?white:flare,2.19*(1-h),.37,.58,a)
     }
   }
 }
 function cloudlets(at,age,scale,shock,key,small,frontPass){
   if(age<.024)return
   const n=small?2:shock?4:5
   for(let j=0;j<n;j++){
     if(Boolean(j%2)!==frontPass)continue
     const k=key+87*j
     const launch=shock?.027+j*.024:.006+j*.017
     const span=shock?.838:.991+.431*seed(k+32)
     const u=(age-launch)/span
     if(u<=0||u>=1)continue
     const front=1-Math.exp(-u*8.21)
     const angle=key*.124+j*2.399+u*.632
     const r=(.198+.98*front)*(.822+.571*seed(k+11))*scale
     const width=(.237+.707*front+.51*u)*(.872+.59*seed(k+17))*scale*(frontPass?.887:1.106)
     d.set(Math.cos(angle)*.287,1,Math.sin(angle)*.287).normalize()
     p.copy(at)
     p.x+=Math.cos(angle)*r+.66*u*u
     p.z+=Math.sin(angle)*r-.12*u
     p.y+=scale*(.21+front*(frontPass?.43:.921)+u*(1.55+seed(k+7)*1.13)+u*u*.507)
     const op=(shock?.932:1.164)*sat(u*15.1)*(1-u**1.027)**1.376*(frontPass?.786:1)
     explosions.write(p,d,width,width*.87,width*(1.08+.16*front),(shock?6:2)+seed(k+16)*.93,u,op)
   }
 }
 function vents(at,age,scale,shock,key,small){
   const n=small?3:shock?5:8
   for(let j=0;j<n;j++){
     const k=key+131*j
     const start=shock?.01+.041*seed(k+11):.002+.024*seed(k+11)
     const span=(shock?.236:.386)+seed(k+8)*(shock?.116:.256)
     const h=(age-start)/span
     if(h<0||h>1)continue
     const horizon=1-Math.exp(-h*10.66)
     const curl=h*h
     const a=2.399*j+seed(k+44)*.619+key*.077+.32*curl
     const lift=j===0?3.62:j%3===1?.161+seed(k)*.4:.517+seed(k+36)*1.38
     d.set(Math.cos(a),lift+(shock?.55:1.04)*curl,Math.sin(a)).normalize()
     const length=(j===0?3.14:1.483+1.521*seed(k+671))*scale*(.514+.486*horizon)*(1-.328*curl)
     const size=(.413+.51*seed(k+87))*scale*(.443+.557*horizon)*(1-.598*curl)
     const offset=.123+.34*horizon+.494*h
     p.copy(at).addScaledVector(d,length*.467+offset)
     p.y+=.119+.172*h+.387*curl
     p.x+=.284*curl
     const fade=sat(h*18.38)*(1-h**2.91)**1.784
     explosions.write(p,d,size,size*.811,length*.546,(shock?5:1)+seed(k+17)*.933,h,fade*1.152)
   }
 }
 return function burst(o){
   const {age,pos:at,key}=o,shock=o.kind==='mortar'
   const range=cam.position.distanceTo(at)
   // Reserve the centre of every detonation and the boss telegraphs when
   // a chain reaction starts on the same tick. Keep the chosen LOD stable.
   if(o.compact===undefined)o.compact=range>31||glow.used>=137
   const small=o.compact
   const scale=(shock?.931:1.061)*(.71+.29*sat((range-.38)*.61))
   const h=age/(shock?.367:.596)
   if(h<1){
      p.copy(at);p.y+=.283+.47*h
      const ignition=1-sat(age/.103)
      const strength=(shock?63:78)*(1-h)**2+41*ignition
      emit(p,shock?plasma:amber,strength,shock?5.61:7.49)
   }
   pressure(at,age,scale,shock,key)
   cloudlets(at,age,scale,shock,key,small,false)
   if(h<1.32){
     spokes(at,age,scale,shock,key)
     vents(at,age,scale,shock,key,small)
   }
   if(h<1){
      const rise=1-Math.exp(-h*12.87)
      const radius=(.37+1.031*rise+.191*h)*scale
      const axial=(.445+1.164*rise+.747*h)*scale
      p.copy(at);p.y+=.037+.16*rise+1.32*h**1.423
      p.x+=.246*h*h
      d.set(.087+.136*h,1,.056).normalize()
      const coverage=1.079*(1-h**2.32)
      explosions.write(p,d,radius,radius*.971,axial,(shock?4:0)+.91*seed(key+11),h,coverage)
   }
   cloudlets(at,age,scale,shock,key,small,true)
   if(age<.996)sparks(at,age,scale,shock,key,small)
 }
}

