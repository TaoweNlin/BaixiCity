import {makePlume} from './plume.js'
import {Color} from 'three'
import {seed,tau,V} from '../fleet/zhuxi/rays.js'

const C=(r,g,b)=>new Color(r,g,b)
const hot=C(1,.35,.06),white=C(1,.793,.422),arc=C(.13,.82,1),blue=C(.2,.63,.93)
const stone=C(.432,.443,.456),wood=C(.42,.203,.064),core=C(.022,.026,.045)
const froth=C(.89,.98,1),water=C(.186,.618,.83),char=C(.024,.032,.042)
const up=V(0,1,0),right=V(1,0,0)
const sat=t=>Math.max(0,Math.min(t,1))
const profiles={
 '02':[1,1.2], '08':[.79,1.03], '09':[1.21,1.55],
 '36':[1.55,2.61], '41':[.62,.63]
}
const shot=()=>({age:99,point:V(),start:V(),axis:V(),forward:V(),n:V(),u:V(),v:V()})
function material(info){
 if(info.hit)return 'drone'
 if(!info.wall)return 'none'
 const id=info.material
 if(id==='fabric')return 'none'
 if(id==='sea')return 'sea'
 if(/tree|wood|timber|seat|deck|bench|planter|bark|plant/i.test(id))return 'wood'
 if(/glass|window|crystal/i.test(id))return 'glass'
 if(/tram|veh|tower\.rail|car|train|workboat|traffic|post|leg|gate|metal|wheel|fence|bollard|rail|lamp|light|scooter|coupe|ship|signal|bike|steel|bin|door|crane/i.test(id))return 'metal'
 return 'stone'
}

// Tapered streaks are shortened to the actual resolved depth. For the first
// instant the tracer and the contact are visible on the same frame, even
// when a display renders only every second or third simulation step.
export function makeImpact(glow,solid,lights,scene,city,cam){
 const volume=makePlume(scene)
 const wakes=new Float32Array(12)
 for(const water of city?.waters||[])if(water?.material?.name==='water/coast'){
    water.material.userData.tpsWaves=wakes
 }
 const shots=Array.from({length:26},shot)
 const tip=V(),tail=V(),d=V(),r=V(),p=V(),q=V()
 let next=0,idx=0,live=0
 function streak(s,t){
   if(t>.058||s.distance<1.12)return
   const life=t/.058
   const front=Math.min(s.distance,Math.max(1.32,s.distance*(.51+.77*life)))
   const back=Math.max(.51,front-Math.min(s.distance*.38,1.84+.05*front)*(1-.48*life))
   const size=(.0029+.00046*Math.min(32,front))*s.width
   tip.copy(s.start).addScaledVector(s.axis,front)
   tail.copy(s.start).addScaledVector(s.axis,back)
   const e=(1-life)*(1-life)
   glow.prism(tip,tail,size,.0001,white,2.17*e,.04,.76,.58)
   if(life<.51){
    tail.lerp(tip,.77)
    glow.prism(tip,tail,size*1.39,.001,hot,.93*e,.024,.78,.34)
   }
 }
 function ripple(s,t,drawingDrops=false){
  if(t>.594)return
  const base=s.point,scale=Math.min(1.34,.34+s.width*.74)
  // Three broken columns rise through the spray. Wide drops separate into
  // smaller glints, then fall back onto the water shader's active wavefront.
  for(let j=0;j<28;j++){
    const i=s.key+41*j,theta=(j+.71*seed(i+2))*2.399963
    const rise=(3.45+2.72*seed(i+14))*Math.sqrt(scale)
    const width=(.37+1.14*seed(i+6))*scale
    const dx=Math.cos(theta)*width,dz=Math.sin(theta)*width
    const T=(t+.014)*(1.1+.25*seed(i+33))
    const y=rise*T-9.81*T*T
    if(y<0)continue
    const k=sat(1-t/(.39+.31*seed(i+41)))
    const R=(.012+.023*seed(i+89))*scale*Math.sqrt(k)
    const a=.026+T
    p.set(base.x+a*dx,base.y+.037+y,base.z+a*dz)
    const dt=.004+.015*k
    q.set(p.x+dx*dt,p.y+dt*(rise-19.62*T),p.z+dz*dt)
    // The rendering pass integrates these drops later, after the
    // complete simulation tick (including a possible new shot).
    if(drawingDrops){
      r.subVectors(q,p)
      const len=r.length()
      volume.drop(p,r.normalize(),R*1.39,R+.83*len,1-k,.96*Math.sqrt(k))
      continue
    }
    if(j%3!==0)glow.prism(q,p,R*.71,.0008,froth,.86*k,.14,.78)
    if(t<.28&&j%3===0){
      const l=1-t/.28
      const w=(.062+.049*seed(i+17))*l*scale
      tail.copy(base).addScaledVector(up,.021);tail.x+=dx*.05;tail.z+=dz*.05
      r.lerpVectors(tail,p,.56);r.y+=.064*l;r.x-=dx*.047;r.z-=dz*.047
      solid.prism(tail,r,w,w*.62,water,.092,1.17,.44,j,null,.64*l)
      solid.prism(r,p,w*.57,R*.43,froth,.34,1.45,.57,j,null,.69*l)
    }
  }
 }
 function metal(s,t){
  const at=s.point,hit=s.kind==='drone',count=s.broken?39:hit?18:14
  const energy=s.power*(s.broken?1.71:1)
  if(t<.115){
    p.copy(at).addScaledVector(s.n,.16)
    lights.emit(p,hit&&!s.critical?blue:hot,energy*5.4*(1-t/.115)**2,1.83*s.width)
  }
  for(let j=0;j<count;j++){
    const i=s.key+53*j,life=(.104+.184*seed(i+8))*(s.broken?1.56:1)
    if(t>=life)continue
    const h=t/life,theta=j*2.399963+.826*seed(i)
    const length=(1.64+4.81*seed(i+41))*(s.broken?1.58:1)*s.width
    const normal=.14+seed(i+2)*.93
    r.copy(s.u).multiplyScalar(Math.cos(theta)).addScaledVector(s.v,Math.sin(theta))
    d.copy(r).addScaledVector(s.n,normal).normalize().multiplyScalar(length)
    // A few bright flakes skip across the contacted surface. Use the ray's
    // tangent, not a fixed radial pattern, for the secondary glancing fan.
    if(j%4===0&&s.glancing>.13)d.addScaledVector(s.forward,2.47*seed(i+9))
    const T=t+.013,dt=(.021+.064*seed(i+18))*(1-.77*h)
    const a=(1-Math.exp(-3.5*T))*.2857
    const b=(1-Math.exp(-3.5*(T+dt)))*.2857
    tail.copy(at).addScaledVector(d,a);tail.y-=3.08*T*T
    tip.copy(at).addScaledVector(d,b);tip.y-=3.08*(T+dt)**2
    const lift=Math.max(0,.009-p.subVectors(tip,at).dot(s.n))
    if(lift>0){tip.addScaledVector(s.n,lift);tail.addScaledVector(s.n,lift)}
    const width=Math.min(s.pixel*1.84,(.006+.012*seed(i+71))*s.width*Math.max(.96,Math.min(1.74,s.distance*.107)))*(1-h*.76)
    const value=3.7*(1-h)**1.52
    const tint=hit&&(j%4===0||!s.critical&&j%3!==0)?arc:hot
    glow.prism(tip,tail,width,.0001,tint,value,.048,.57,j+h*3)
    if(j%3===0||h<.28){
      r.lerpVectors(tip,tail,.31)
      glow.prism(tip,r,width*.68,.0003,white,value*1.63,.036,.73,i)
    }
  }
 }
 function spall(s,t){
  const timber=s.kind==='wood',glass=s.kind==='glass',count=glass?16:timber?9:14
  const at=s.point
  for(let j=0;j<count;j++){
    const i=s.key+31*j,life=.228+.267*seed(i+1)
    if(t>life)continue
    const k=1-t/life,theta=j*2.399+.9*seed(i+2)
    const along=1.31+1.4*seed(i+7)
    d.copy(s.u).multiplyScalar(Math.cos(theta)).addScaledVector(s.v,Math.sin(theta))
       .addScaledVector(s.n,.46+seed(i+27)).normalize()
    const dist=(1-Math.exp(-4.35*t))*.24*along
    p.copy(at).addScaledVector(d,dist+.024)
    p.y-=t*t*3.4
    if(q.subVectors(p,at).dot(s.n)<.002)continue
    const w=(.008+.019*seed(i+19))*Math.sqrt(k)*s.width
    q.copy(p).addScaledVector(s.u,w*(timber?3.81:1.18)*Math.cos(t*19+j))
       .addScaledVector(s.v,w*(timber?3.81:1.18)*Math.sin(t*19+j))
       .addScaledVector(s.n,w*.74)
    solid.prism(p,q,w,w*.61,glass?water:timber?wood:stone,.38+.29*seed(i),.79,glass?.12:timber?.37:.75,j+17*t,s.n,k)
    if(glass||j===0)glow.prism(p,q,w*.28,.0001,glass?arc:hot,k*1.045,.1)
  }
  if(t<.17&&!glass){
   p.copy(at).addScaledVector(s.n,.08)
   lights.emit(p,hot,1.7*s.power*(1-t/.17)**2,1.21)
  }
 }
 function imprint(s,t){
   const k=sat((s.life-t)*2.04)
   const w=(s.kind==='metal'?.025:.047)*s.width
   p.copy(s.point).addScaledVector(s.n,.006)
   for(let j=0;j<7;j++){
    const h=j*tau/7
    d.copy(s.u).multiplyScalar(Math.cos(h)).addScaledVector(s.v,Math.sin(h))
    q.copy(p).addScaledVector(d,w*(.76+seed(s.key+j)*.43))
    solid.prism(p,q,w*.61,w*.21,j%3?core:char,0,.85,.068,0,s.n,k*.8)
   }
   if(t<.27&&s.kind==='metal'){
    p.addScaledVector(s.n,.002)
    q.copy(p).addScaledVector(s.n,.004)
    glow.prism(p,q,w*.73,w*.23,hot,1.6*(1-t/.27)**2,.73)
   }
 }
 function draw(s,t){
  if(t<.065)streak(s,t)
  if(t<.086&&!s.scoped){
    const k=(1-t/.086)
    p.copy(s.start).addScaledVector(s.axis,.089)
    lights.emit(p,hot,s.flash*(6.62*k*k+1.31*k),Math.min(2.8,s.width*2.4))
    r.crossVectors(s.axis,up).normalize()
    q.copy(s.start).addScaledVector(r,.205).addScaledVector(up,.156).addScaledVector(s.axis,-.108)
    lights.emit(q,hot,1.37*s.flash*k*k,.94)
  }
  if(s.kind==='none')return
  if(s.kind==='sea'){ripple(s,t);return}
  if(s.kind==='metal'||s.kind==='drone'){
    if(t<.49)metal(s,t)
  }else if(t<.51)spall(s,t)
  if(s.kind!=='drone'&&!s.mobile)imprint(s,t)
 }
 function spawn(info,cleared,state){
  const s=shots[next++%shots.length]
  s.key=++idx*229;s.age=0;s.kind=material(info);s.broken=cleared;s.scoped=state.scope
  s.critical=!!info.hit?.critical;s.mobile=!!(info.material==='steel'||info.body&&['gate','crate','barrel'].includes(info.body.kind))||/traffic|coupe|scooter|tram|bus|door/.test(info.material)
  s.life=s.kind==='sea'?1.22:s.kind==='drone'?.48:s.kind==='none'?.087:s.mobile?.43:1.92
  s.point.copy(info.point);s.start.copy(info.muzzle)
  s.axis.copy(info.dir);s.distance=s.start.distanceTo(s.point)
  s.n.copy(info.normal||s.axis)
  if(!info.normal||s.n.lengthSq()<.0001)s.n.copy(s.axis).negate()
  s.n.normalize()
  s.u.crossVectors(Math.abs(s.n.y)>.978?right:up,s.n).normalize()
  s.v.crossVectors(s.n,s.u)
  s.forward.copy(s.axis).addScaledVector(s.n,-s.n.dot(s.axis))
  s.glancing=s.forward.length();s.forward.normalize()
  const [w,energy]=profiles[info.id];s.width=w;s.power=energy
  s.flash=(info.impulse?.flash??1)*Math.sqrt(energy)*(1-.19*(state.aim||0))
  s.pixel=cam?Math.max(.0009,cam.position.distanceTo(s.point)*Math.tan(cam.fov*Math.PI/360)/405):.02
  live++
  draw(s,0)
  return s.kind
 }
 function advance(dt){
   live=0
   for(const s of shots)if(s.age<s.life){
     s.age+=dt
     if(s.age<s.life){draw(s,s.age);live++}
   }
 }
 function clear(){for(const s of shots)s.age=99;live=0}
 function finish(){
   wakes.fill(0)
   let channel=0
   for(let n=1;n<=shots.length;n++){
     const s=shots[(next+shots.length-n)%shots.length]
     if(s.age>=s.life||!s.life)continue
     if(s.age<.69)volume.emit(s)
     if(s.kind==='sea'&&s.age<.594)ripple(s,s.age,true)
     if(s.kind!=='sea'||channel===12)continue
     wakes[channel++]=s.point.x;wakes[channel++]=s.point.z
     wakes[channel++]=s.age;wakes[channel++]=s.width
   }
   volume.flush()
 }
 return {spawn,advance,finish,clear,get live(){return live}}
}
