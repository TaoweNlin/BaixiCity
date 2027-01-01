import * as T from 'three'
import {orientRig,joint} from '@arcforge2/animation'
import {rail,soft,lerp} from './forge.js'
// Hand and foot stations are authored in the chassis frame, in metres.
// A complete weight transfer is reversible; the same swing clears the raised
// stabilisers on the way down. Only the inboard knee has a crossing pole.
const P=(...p)=>new T.Vector3(...p)
function knot(q,k){
  const j=k.findIndex(p=>p[0]>=q)
  if(j<1)return (j===0?k[0]:k.at(-1)).slice(1)
  const t=(q-k[j-1][0])/(k[j][0]-k[j-1][0])
  return rail(k.map(a=>a.slice(1)),(j-1+t)/(k.length-1),.468)
}
export function boardState(hero,opts,s){
 const t=opts.mount,sign=opts.mountSide??1
 const swing=sign>0?0:1,support=1-swing
 const mirror=v=>sign>0?v:[-v[0],v[1],v[2],-v[3],v[4],-v[5]]
 const [tx,tz]=[opts.mountX??.71,opts.mountZ??-.223]
 const seated=s.transfer,base=s.anchors.pelvis
 const [x,y,z,lean,twist,bank,body]=knot(t,[
   [0,tx-.021*sign,.99,tz-.018,1.1,0,0,0],
   [.126,.59,.958,-.176,16,-2,3,-8],
   [.244,.495,.954,-.173,32,-7,6,-16],
   [.352,.394,.991,-.19,49,-11,9,-21],
   [.493,.304,1.021,-.232,57,-15,11,-16],
   [.572,.203,1.028,-.272,58,-11,10,-12],
   [.67,.097,1.007,-.308,54,-3,7,-7],
   [.771,.042,.965,-.329,51,1,4,-2],
   [.899,.008,.925,-.329,49.5,0,0,0],
   [1,base.x,base.y,base.z,seated.lean,0,0,0]
 ])
 const l=knot(t,[
   [0,tx+(sign>0?.078:.08),0,tz-(sign>0?.158:.017),sign>0?3:2.4,0,-.4],
   [.119,.729,0,-.307,5,0,6],
   [.201,.598,.041,-.19,9,3,14],
   [.283,.519,.012,-.113,14,.8,28],
   [.37,.464,.012,-.132,15,1.3,29],
   [.54,.433,.016,-.153,14,4.2,34],
   [.739,.416,.014,-.158,14,2,42],
   [.876,.389,.012,-.149,14,1,53],
   [1,...mirror(seated.feet[support])]
 ])
 const r=knot(t,[
   [0,tx-(sign>0?.08:.078),0,tz-(sign>0?.017:.158),sign>0?-2.4:-3,0,.4],
   [.102,.432,.036,-.161,4,6,-6],
   [.174,.364,.006,-.145,9,1,-13],
   [.242,.353,.012,-.175,4,6,-11],
   [.316,.386,.138,-.48,8,24,-9],
   [.384,.471,.478,-.767,11,47,-4],
   [.451,.486,.949,-1.037,-17,41,-13],
   [.51,.359,1.153,-1.112,-19,24,-28],
   [.576,.015,1.153,-1.077,-18,12,-51],
   [.632,-.298,1.096,-1.009,-18,21,-71],
   [.71,-.487,.834,-.786,-14,38,-82],
   [.795,-.452,.446,-.491,-10,37,-53],
   [.884,-.351,.352,-.385,-6,24,-24],
   [1,...mirror(seated.feet[swing])]
 ])
 const pts=[];pts[swing]=mirror(r);pts[support]=mirror(l)
 s.anchors.pelvis=P(sign*x,y,z);Object.assign(s.anchors.feet,{right:pts[0],left:pts[1]})
 const grasp=[];grasp[swing]=soft(.297,.568,t);grasp[support]=soft(.034,.246,t)
 Object.assign(seated,{side:sign,t:1,offset:[sign*x,0,z],lean,pelvis:y,twist:twist*sign,bank:bank*sign,body:body*sign,gaze:-.422*lean+lerp(1,6,t)+10*Math.sin(t*Math.PI),look:-6.3*sign*Math.sin(t*Math.PI),feet:pts})
 seated.hands.forEach((v,i)=>v.contact=grasp[i])
 const doSpine=s.beforeGrip
 s.beforeGrip=(p,tg,dt)=>{
   const axes=tg.map(v=>v.axis.clone()),poles=tg.map(v=>v.pole.clone())
   doSpine(p,tg,dt)
   const w=soft(.25,.46,t)*(1-soft(.767,.945,t))
   if(w>0){
     const pole=knot(t,[
       [.245,.334,.552,.021],[.351,.35,.574,-.25],[.453,.251,.732,-.452],
       [.51,.11,.908,-.481],[.58,-.084,1.096,-.558],[.651,-.306,1.098,-.397],
       [.73,-.477,1.003,-.187],[.818,-.422,.855,-.039],[.94,-.322,.739,.001]
     ])
     pole[0]*=sign
     const leg=swing?p.left:p.right
     const ankle=leg.ankle.clone(),hip=leg.hip
     const old=leg.knee.clone()
     const mid=joint(hip,ankle,P(...pole).sub(hip),hero.profile.thigh,hero.profile.shin,-1,null,dt)
     const guide=old.lerp(mid,w).sub(hip)
     leg.knee=joint(hip,ankle,guide,hero.profile.thigh,hero.profile.shin,-1,null,dt)
     leg.ankle=ankle
     const frames=orientRig(p,hero.grip.frames,dt)
     for(const id of swing?['thighL','shinL']:['thighR','shinR'])p.frames[id]=frames[id]
     // Transport the shoe with the shin while the leg swings behind the
     // seat. Keeping its sole parallel to the pavement would fold the toes
     // into the calf. The last part of the arc follows the footpeg instead.
     const lift=soft(.253,.348,t)*(1-soft(.728,.872,t))
     const flex=lerp(-.095,.21,soft(.36,.601,t))
     const frame=frames[swing?'shinL':'shinR'].clone().multiply(new T.Quaternion().setFromAxisAngle(P(1,0,0),flex))
     leg.q.slerp(frame,lift)
   }
   for(let i=0;i<2;i++){
     const v=tg[i],q=grasp[i]
     if(i===swing&&q<1){
       const point=p.chest.clone().add(P(sign*(-.224-.05*soft(0,.19,t)),-.564+.433*soft(.012,.325,t),.043+.215*soft(.05,.35,t)))
       v.point.copy(point.lerp(i?s.grips.left:s.grips.right,q));v.pole.lerp(P(-.76*sign,-1,-.14),1-q)
     }
     if(q<1){v.pole.lerp(poles[i],1-q);v.axis.lerp(axes[i],1-q).normalize()}
   }
 }
 return s
}

