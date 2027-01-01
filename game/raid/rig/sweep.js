import {Vector3,Quaternion,Euler} from 'three'
import {smoothstep} from '@arcforge2/core'

// Two intermediate stations on each stock arc, in weapon space. Metres
// along the three local axes, then pitch and yaw in radians. They are
// fitted on the skinned character, not on rigid cylinders around the gun.
export const arcs={
 kneelL:[0.0919,0.0257,-0.0299,-0.2296,-0.1208,0.0074,0.1613,-0.1093,0.0213,0.1801],
 kneelR:[0.0011,-0.0264,0.0097,-0.0593,0.0054,0.0072,-0.1072,0.0256,-0.1167,-0.025],
 blindL:[-0.0298,-0.1463,-0.0791,-0.1397,0.0917,0.0409,0.0975,-0.0409,0.0659,0.1372],
 blindR:[0.0487,-0.1544,0.0668,-0.0046,0.1194,-0.1024,-0.0344,0.0318,0.0149,0.0873],
 postL:[0.0164,-0.0038,-0.1283,-0.2498,0.254,0.0078,0.225,-0.0713,-0.2408,-0.3694],
 postR:[-0.0496,0.0705,-0.0183,0,0,0.0086,0.0315,-0.0187,0.01,-0.0039],
 edgeL:[-0.1484,-0.0463,-0.0112,-0.0672,0.2672,0.2045,0.0228,-0.1192,-0.0923,-0.29],
 edgeR:[0.0369,-0.0122,-0.0323,-0.0399,-0.0906,0,-0.0916,-0.008,-0.0286,-0.1345]
}
export function sweep(m,c,guard,tangent,free,out){
 if(m.f.short||out<=0||out>=.928)return
 let lift,blind,mid
 const l=c.side<0
 if(c.lower){
   if(c.lateral)lift=l?arcs.edgeL:arcs.edgeR
   else lift=l?arcs.kneelL:arcs.kneelR
   if(!c.lateral)blind=l?arcs.blindL:arcs.blindR
   mid=.314
 }else{
   lift=l?arcs.postL:arcs.postR
   mid=.389
 }
 const cross=smoothstep(.04,.824,Math.abs(c.side))
 const weight=cross*(1-m.load)
 const a=smoothstep(0,mid,out)*(1-smoothstep(mid,.683,out))*weight
 const b=smoothstep(.284,.644,out)*(1-smoothstep(.644,.928,out))*weight
 const u=blind?free:0
 const key=n=>(a*lift[n]+b*lift[n+5])*(1-free)+(u?(a*blind[n]+b*blind[n+5])*u:0)
 guard.add(new Vector3(key(0),key(1),key(2)).applyQuaternion(tangent))
 tangent.multiply(new Quaternion().setFromEuler(new Euler(key(3),key(4),0,'YXZ')))
}
