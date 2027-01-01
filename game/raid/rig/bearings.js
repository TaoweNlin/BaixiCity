import {lerp as mix,smoothstep as ease,clamp} from '@arcforge2/core'

// One anatomical frame for the belt, the two knee hinges and the boots.
// Both concealed turns pass through the open side of the post. The
// approaching hand, patella and boot use the same unwrapped angle.
const pi=Math.PI
export function bearings(c,m){
 const {side,lower,tall,sideAim,blind,wide,flank,walk,edge,pivot}=c
 const moving=walk*c.moving
 // Blend around the turn apex, independent of the controller's binary
 // ready flag. The hips must not snap to the edge pose on its first tick.
 const load=1-ease(.13,.998,Math.abs(side))
 let yaw,body,head,pitch,rise,sling=0,seat=0
 if(lower){
   const idle=pi+side*(pi-2.204+.103*flank+.356*moving)
   const zero=side>=0?pi*2:0
   const overhead=blind/(c.out||1)
   const release=ease(.016,.983,c.out)
   const raised=zero-side*mix(.913,.866,tall)+.342*m.yaw
   yaw=mix(idle,mix(raised,zero-.684*side,overhead),release)
   const forward=zero-.431*side-.065*tall+.61*m.yaw
   body=mix(idle+.108*side,mix(forward,zero-(c.lateral?.051:.184)*side,overhead),release)
   head=mix(idle+.466*side+.137*m.yaw,mix(zero+m.yaw,zero+(c.lateral?.038:-.164)*side,overhead),release)
   seat=release
   sling=body+.038*side
   pitch=.474-.353*tall-.082*sideAim+.023*moving
   rise=.41+.098*walk+.067*moving+.053*load
 }else{
   const lead=pivot*(1-ease(.175,.694,edge))*(1-load)
   const front=clamp(wide+.097*lead*(1-wide),0,1)
   const idle=pi+side*(pi-2.096+.238*moving+.074*lead)
   const active=(side>=0?2*pi:0)-.877*side+.187*m.yaw
   yaw=mix(idle,active,front)
   body=mix(idle-.184*side+.151*blind*side,(side>=0?2*pi:0)-.396*side+.563*m.yaw,wide)
   head=mix(idle+.497*side+.145*m.yaw,(side>=0?2*pi:0)+m.yaw,wide)
   pitch=.112+.043*wide+.042*walk
   rise=.87-.082*walk-.014*load
 }
 return {yaw,body,head,pitch,rise,moving,sling,seat}
}