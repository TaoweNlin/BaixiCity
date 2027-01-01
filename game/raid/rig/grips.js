import {Vector3,Matrix4,Quaternion} from 'three'
import {lerp,clamp,smoothstep} from '@arcforge2/core'
const V=(...a)=>new Vector3(...a)
const cache=new WeakMap()

// The support hand runs along the underside of the fore-end. Projecting
// toward the magazine centre cuts across a void in the side silhouette.
// Measure the solid in weapon space once, before any hand animation.
export function rail(prop){
 let guide=cache.get(prop)
 if(guide)return guide
 const max=prop.support.z
 const min=Math.min(max-.027,Math.max(.184,prop.mag.geometry.boundingBox.max.z+.028))
 const count=16,stations=[]
 const p=prop.body.geometry.attributes.position
 for(let i=0;i<=count;i++){
   const z=lerp(min,max,i/count)
   let h=Infinity,w=0
   for(let j=0;j<p.count;j++){
      if(Math.abs(p.getZ(j)-z)>.015)continue
      h=Math.min(h,p.getY(j))
      w=Math.max(w,Math.abs(p.getX(j)))
   }
   if(!Number.isFinite(h))h=prop.support.y
   stations.push({y:clamp(h,prop.support.y-.024,prop.support.y+.028),w:clamp(w,.018,.034)})
 }
 const smooth=stations.map((v,i)=>{
   const a=stations[Math.max(0,i-1)],b=stations[Math.min(count,i+1)]
   return {y:(a.y+2*v.y+b.y)*.25,w:(a.w+2*v.w+b.w)*.25}
 })
 // A palm bridges several stations. A narrow recess in the rail can
 // receive a fingertip, but cannot swallow the entire row of knuckles.
 // Fit the underside over the glove's span with a small compliant slope.
 const seat=smooth.map(({y,w},i)=>{
    for(let j=0;j<smooth.length;j++){
      const gap=Math.abs(j-i)*(max-min)/count
      if(gap<=.045)y=Math.min(y,smooth[j].y+.005+.31*gap)
    }
    return {y,w}
 })
 const base=prop.mag.geometry.boundingBox
 const mag=V(clamp(base.max.x,.017,.03)*.274,base.min.y-.002,(base.min.z+base.max.z)*.5)
 function point(dst,position,brace=0){
    const z=clamp(position,min,max),u=count*(z-min)/(max-min)
    const i=Math.min(count-1,Math.floor(u)),a=seat[i],b=seat[i+1]
    const width=lerp(a.w,b.w,u-i)
    dst.set(width*.274,lerp(a.y,b.y,u-i)-.002,z)
    if(brace>0){
       // Trace the front of the magazine before going underneath it.
       dst.y=lerp(dst.y,mag.y,smoothstep(0,.68,brace))
       dst.x=lerp(dst.x,mag.x,brace)
       dst.z=lerp(dst.z,mag.z,smoothstep(.447,1,brace))
    }
    return dst
 }
 guide={min,max,point}
 cache.set(prop,guide)
 return guide
}

export function foreEnd(prop,m,dst){
 const c=m.guard
 if(m.f.short){
    // The support palm cups the outside of the firing hand from the
    // front. Holding the same centre would interleave both finger sets.
    const turned=c?.w&&!c.lower?smoothstep(.08,.97,-c.side)*(1-c.out)*c.w:0
    dst.set(.028-.004*turned,-.036+.004*turned,.046-.007*turned)
    return null
 }
 const guide=rail(prop)
 const move=Math.max(m.insideHand||0,m.deepHold||0)
 if(!c?.w){guide.point(dst,guide.max);return guide}
 const pocket=smoothstep(.027,.308,c.out)*(1-smoothstep(.62,.988,c.out))
 // On the far shoulder the web between palm and thumb otherwise
 // runs out of reach and pulls the butt pad back through the sleeve.
 const crossed=c.lower&&!c.lateral?.985*smoothstep(.64,.91,c.aim):0
 m.brace=c.side<0?(1-m.load)*(1-smoothstep(.001,.287,c.blind))*Math.max(pocket,crossed)*c.w:0
 guide.point(dst,lerp(guide.max,guide.min,move),m.brace)
 return guide
}

function gripPose(transverse,arm){
 const x=transverse.normalize()
 const z=x.clone().cross(arm).normalize()
 return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,z.clone().cross(x),z))
}
export const trigger=gripPose(V(-.006,-1,-.183),V(-.218,.19,-.948))
const stack=gripPose(V(.073,.996,.098),V(.953,-.102,-.324))
export const cradle=gripPose(V(.127,.149,.985),V(.942,.114,-.243))

// The thumb/finger plane follows the weapon. The right hand wraps the
// handle and the other hand cups the rail. Retain a forearm contribution
// for wrist deviation and release it for reload or bracing the wall.
export function contactFrames(ctrl,m,prop,transfer){
 for(const t of ctrl){t.palmFrame=null;t.socketShiftX=0;t.palmLimit=0;t.plant=0}
 const c=m.guard
 // Drawing the weapon engages the same palm frame in the city and at a
 // post. Cover controls a release or a brace, never the grip calibration.
 const blend=smoothstep(.38,.823,m.draw)*(1-(m.shed||0))
 for(let j=0;j<2;j++){
    const t=ctrl[j]
    const active=blend*(j?1-Math.max(m.free||0,transfer,(m.regrip||0)):1)
    if(j&&m.plant>.001){
       const amount=blend*m.plant
       const target=new Quaternion().setFromAxisAngle(V(0,0,1),Math.PI-.217*c.direction)
       const hold=active*(m.f.short?.933:.865)*(1-m.plant)
       const total=amount+hold
       t.palmFrame=prop.root.quaternion.clone().multiply(m.f.short?stack:cradle).slerp(target,amount/Math.max(.001,total))
       t.plant=amount
       t.palmLimit=1.423
       t.palmLock=total
       continue
    }
    if(active<.003)continue
    const goal=prop.root.quaternion.clone().multiply(j?(m.f.short?stack:cradle):trigger)
    // Shelf below the trigger guard. Measure the point inside the
    // palm so a taller receiver doesn't drag the middle finger up.
    if(!j)t.socketShiftX=-active*(m.f.heavy?.009:m.f.short?.006:.002)
    t.palmFrame=goal
    t.palmLock=active*(j?(m.f.short?.933:.865):.939)
 }
}

import {fittedGlove,bracedGlove} from './pads.js'

export function fingerContact(p,m,prop){
 const c=m.guard
 if(m.draw<.65||c?.fall>.14)return
 const inv=prop.root.quaternion.clone().invert()
 const w=smoothstep(.71,.979,m.draw)
 for(const [i,hand] of p.contacts.entries()){
   if(i&&m.plant>.03){
      hand.pad=bracedGlove(m.plant)
      continue
   }
   const reach=clamp(1-hand.gap/.045,0,1)
   const pressure=w*(i?reach*(1-(m.free||0))*(1-m.load):1)
   if(pressure<.08)continue
   const pos=hand.wrist.clone().sub(prop.root.position).applyQuaternion(inv)
   const local=inv.clone().multiply(hand.palm)
   const seat=hand.centre.clone().sub(prop.root.position).applyQuaternion(inv)
   hand.pad=fittedGlove(pos,local,i,prop,i&&!m.f.short?rail(prop).point(V(),seat.z,m.brace):null,pressure,m.kick)
 }
}
