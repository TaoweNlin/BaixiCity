import {Quaternion,Euler,Vector3} from 'three'
import {smoothstep,lerp} from '@arcforge2/core'

// Back, outside upper arm, receive. Each knot is a shoulder-relative
// translation and a local pitch / yaw / roll. Interpolate across the
// post while either weapon is still in the player's hand.
export const sling={
 lowR:[-0.0499,-0.0264,-0.0901,0.1696,-0.0057,0.333,0.0512,0.0109,-0.0476,-0.0247,0.0064,-0.5122,0.0524,0.0082,0.0467,0.0459,-0.072,-0.3829],
 lowL:[-0.0342,-0.0256,-0.0489,0.1455,0.2895,-0.641,-0.0221,-0.1366,-0.0343,-0.3918,-0.395,0.4415,0.0993,0.0441,0.0911,0.0616,-0.5847,0.3254],
 highR:[-0.0717,-0.0066,-0.0352,0.1234,0.1705,-0.1521,0.0055,0.0602,0.0342,0.3612,-0.0907,-0.3032,0.0056,0.0615,0.0412,0.1257,-0.2343,0.1384],
 highL:[-0.0118,-0.0375,0.0262,0.2811,-0.0832,-0.0568,0.0107,-0.1475,-0.0225,0.0873,0.2487,-0.0253,0.0246,0.0056,-0.0172,-0.0909,0.1545,-0.392]
}
export function shoulderPath(c,heading,a,b,d,rotation,next,front){
 const left=c.lower?sling.lowL:sling.highL,right=c.lower?sling.lowR:sling.highR
 const u=smoothstep(-.97,.97,c.side)
 const k=n=>lerp(left[n],right[n],u)
 function knot(i,v,q){
   v.add(new Vector3(k(i),k(i+1),k(i+2)).applyQuaternion(heading))
   q.multiply(new Quaternion().setFromEuler(new Euler(k(i+3),k(i+4),k(i+5),'YXZ')))
 }
 knot(0,a,rotation);knot(6,b,next);knot(12,d,front)
}
