import * as T from 'three'
import {pattern,foundation} from './reference.js'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import {sides} from './core.js'
const clip=t=>Math.min(1,Math.max(0,t))
const J=3104,Q=3102
let sheet
const bake=()=>{
 if(sheet)return sheet
 const a=unzlibSync(Uint8Array.from(atob(pattern),l=>l.charCodeAt(0)))
 if(a.byteLength!==18*J+8*Q)throw Error('The common palm template is incomplete')
 return sheet={a,d:new DataView(a.buffer,a.byteOffset,a.byteLength)}
}
export function finger(id,s){
 if(id===8)return 'hand'+s
 if(id>=42)return ['thenar','thumb','thumbTip'][id-42]+s
 return ['meta','kn','ph','dip'][(id-26)%4]+s+'_'+((id-26)>>2)
}
// Coordinates are local to the right wrist. Reflection is shared by every
// joint and every surface, including the saddle at the base of the thumb.
export function placeHand(p,s,x,y,z){
 const t=clip(-y/90),k=p.F?.542:.533
 const [wx,wy,wz]=p.wrist
 const w=.43+.071*t,skew=Math.sqrt(1-w*w)
 const out=-y*(p.F?.241:.222),grip=z-.153*t*Math.max(0,-y-70)
 const span=y<0?1:1+Math.min(1,y/17)*.088
 // Profile the metacarpal arch and taper to the fingertips in wrist
 // coordinates. The joint markers use this very same differentiable warp.
 const v=clip((-y-4)/80),m=clip((-y-84)/72),curve=x=>x*x*(3-2*x)
 const fan=(p.F?10.37:7.01)*curve(v)-(p.F?7.82:9.59)*curve(m)
 const pad=clip((-y-16)/132)
 return [s*(wx+fan+k*(out+((.85-.16*t)*w*x-skew*grip*(1.-.294*t))*span)),wy-k*(y-.058*x+.027*grip)+(p.F?3.32:2.39)*curve(pad),wz+k*((-.923*skew*x-w*grip)*span+.082*y)]
}
export function handMarkers(p,s,add){
 const base=foundation().joints
 const inv=base[8].rest.clone().invert()
 for(let i=26;i<=44;i++){
   const prev=i===42||i<42&&(i-26)%4===0?8:i-1
   const v=new T.Vector3().setFromMatrixPosition(inv.clone().multiply(base[i].rest)).multiplyScalar(1000)
   add(finger(i,s),finger(prev,s),placeHand(p,s,v.x,v.y,v.z))
 }
}
// Vertex pigments follow the anatomy, independent of the glove's printed
// markings. Fingertip coordinates are in the same rest frame as the palm.
const tips=[[-32,-143,27,1],[-9,-160,21,1],[15,-153,10,.95],[35,-129,10,.85],[-51,-87,21,1.1]]
const patch=(x,y,z)=>Math.exp(-x*x-y*y-z*z)
function palmColour(x,y,z,F){
 const knuckles=patch(x/38,(y+84)/12,(z+8)/9)
 const wrist=clip((y+9)/24)
 const warm=clip((-y-73)/62)*.081+.089*knuckles+.031*wrist
 const edge=.046*clip((Math.abs(x)-25)/11)*clip((y+91)/30)
 const shade=.11*wrist+.034*clip((z-2)/15)+edge
 let nail=0
 for(const [a,b,c,k] of tips)nail=Math.max(nail,patch((x-a)/(5.41*k),(y-b)/(7.59*k),(z-c)/6.55))
 return [1.019-.19*shade+.031*nail,(F?.765:.73)-.9*warm-.64*shade+.122*nail,(F?.678:.626)-.86*warm-.62*shade+.158*nail]
}
export function hands(kit){
 const {a,d}=bake()
 for(const s of sides){
    const b=kit.part('Hand.'+(s<0?'R':'L'),'skin')
    for(let i=0;i<J;i++){
       const j=i*18,x=d.getInt16(j,true)/100,y=d.getInt16(j+2,true)/100,z=d.getInt16(j+4,true)/100
       let [X,Y,Z]=placeHand(kit.spec,s,x,y,z)
       const tint=palmColour(x,y,z,kit.F)
       const w={}
       for(let c=0;c<4;c++)if(a[j+14+c])w[finger(a[j+10+c],s)]=a[j+14+c]/255
       b.v(X,Y,Z,tint,w)
    }
    for(let i=0;i<Q;i++){
       const k=J*18+i*8,u=d.getUint16(k,true),v=d.getUint16(k+2,true),m=d.getUint16(k+4,true),n=d.getUint16(k+6,true)
       if(s<0)b.q(u,v,m,n)
       else b.q(u,n,m,v)
    }
 }
}
