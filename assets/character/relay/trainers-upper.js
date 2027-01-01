import {smoothstep as ramp,lerp,TAU,clamp} from '@arcforge2/core'
import {curves} from '@arcforge2/animation'
import {pt,tint,mix,bell,collarWeight} from './trainers-mesh.js'
import {lastSize} from './trainers-sole.js'

// Section stations of the upper. z, width of the upper before cap
// rounding, top surface height, superellipse exponent. The side panels
// and tongue are evaluated against this same last to keep their seams.
const upper=curves([
 [-65.5,47,47,2.5],[-63,47,70,2.45],[-58,47,85,2.30],
 [-52,47,99,2.26],[-46,47,108,2.26],[-39,47,110,2.28],[-33,46.5,109,2.32],
 [-19,45.7,106,2.37],[-4,44.1,105,2.38],[9,43.2,108,2.39],
 [25,42.7,115,2.42],[37,42.5,119,2.43],[48,42.1,119,2.48],
 [61,43,111.7,2.45],[76,46.1,101.6,2.37],[90,50,92.7,2.33],
 [105,52.8,84.9,2.36],[122,54.4,77.9,2.49],[135,54.9,73.5,2.57],
 [154,54.6,69.6,2.66],[173,54,67.9,2.63],[184,54,65.4,2.51],
 [191,54,61.4,2.26],[196.5,54,55.3,2.14],[199.5,54,42.1,2.08]
])
function section(z){
 const [half,h,p]=upper(z)
 const cap=Math.max(0,(-24-z)/41.5,(z-132)/67.5)
 const {top,mid}=lastSize(z)
 const y=top-3.4
 return {h:Math.max(h,y+.005),p,y,mid,w:half*Math.sqrt(Math.max(.000001,1-cap*cap))}
}
export function surface(x,z){
 const {y,h,p,w,mid}=section(z)
 return y+(h-y)*Math.max(0,1-(Math.abs(x-mid)/w)**p)**(1/p)
}
export function sideAt(s,y,z){
 const {y:low,h,p,w,mid}=section(z)
 return mid+s*w*Math.max(.000001,1-clamp((y-low)/(h-low),0,1)**p)**(1/p)
}
function shell(w){
 w.patch(32,58,(u,t,j)=>{
   const z=67-132.5*Math.cos(Math.PI*t)
   const {y,h,p,mid,w:half}=section(z)
   const angle=u*Math.PI,x=Math.cos(angle)
   const a=mid+Math.sign(x)*Math.abs(x)**(2/p)*half
   const b=y+(h-y)*Math.abs(Math.sin(angle))**(2/p)
   const p0=pt(a,b,z)
   const toe=ramp(90,160,z)
   const c=mix(0xe6dceb,0xf0e6f2,.12+.72*toe)
   const dim=.065+.109*(1-ramp(0,11,b-y))+.061*bell((z-54)/88)*bell((Math.abs(a)-31)/12)
   w.vertex(p0,c.multiplyScalar(1-dim),'leather',collarWeight(p0))
 })
}
// Two superimposed leather cutouts carry the silhouette line through
// the heel and the raised arch. No hard-coded world-facing quads.
const stripe=curves([[-30,79,80],[-24,74,78],[-16,68,76],[-8,63,74],[0,57,73],[8,52,72],
 [17,46,70],[32,45,68],[49,43,64],[65,39,59],[80,34,54],[92,30,49.5],[101,28,42],[107,28.8,31]])
const stabiliser=curves([[-63,50,64],[-57,46,75],[-51,47,89],[-47,46,97],[-40,45,93],
 [-31,42,83],[-19,42,72],[-4,42,60],[9,43,51],[15,45,46]])
function heelAt(x,y){
    let lo=-24-41.5*Math.sqrt(Math.max(0,1-(x/47)**2)),hi=-36
    for(let i=0;i<14;i++){
       const z=(lo+hi)*.5
       if(surface(x,z)<y)lo=z
       else hi=z
    }
    return (lo+hi)*.5
 }

function panels(w){
 for(const s of [-1,1]){
   function applique(lo,hi,steps,form,shade,offset){
     w.patch(steps,8,(u,v,j)=>{
       const rear=form===stabiliser
       const start=rear?lo+8*v:lo
       const shank=rear?u*steps-5:0
       const z=lerp(start,hi,rear?Math.max(0,shank)/(steps-5):u)
       const [a,b]=form(z),y=lerp(a,b,v)
       const r=offset+.34*Math.sin(v*Math.PI)
       const p=pt(sideAt(s,y,z)+s*r,y,z)
       if(shank<0){
          // Continue the molded counter around the heel to the centre
          // stay. Coincident centre columns sit beneath the pull tape.
          const t=1+shank/5
          const x=t*sideAt(s,y,z)
          p.y=lerp(45+v*47,y,t)
          p.z=heelAt(x,p.y)-r*(1-t*t)*.74
          p.x=x+s*r*t
       }
       w.vertex(p,shade(u,v,j),'leather',collarWeight(p))
     },s>0)
   }
   applique(-56.1,15,22,stabiliser,(u,v,j)=>{
      const glint=.58*bell((u-.357)/.067)*bell((v-.56)/.106)
      const c=mix(0xff7426,0xffae4c,.24+.68*v)
      return c.lerp(tint(0xffebb5),glint).multiplyScalar(j===8?.7:.98-.12*ramp(.21,0,u))
   },1.03)
   applique(-30,107,31,stripe,(u,v,j)=>{
      const edge=j===0||j===8
      return mix(0x393e74,0x5864a8,edge?.04:.33+.44*v+.17*Math.sin(u*Math.PI))
   },1.55)
   // Curved seam from the heel counter into the eyestay.
   for(const [z0,z1,ya,yb] of [[-28,-8,77,96],[9,47,68,95],[60,106,58,77]]){
     w.patch(16,2,(u,t,j)=>{
       const z=lerp(z0,z1,u)
       const y=lerp(ya,yb,u)-3.9*Math.sin(u*Math.PI)+1.52*(t-.5)
       const p=pt(sideAt(s,y,z)+s*.64,y,z)
       w.vertex(p,j===2?0xf3e9f3:0xad9eba,'leather',collarWeight(p))
     },s>0)
   }
 }
}
function heel(w){
 // Centre-back seam follows the curved heel, leaving the full orange
 // pull loop visible both from behind and in profile.
 // Each row adheres to the rear of the padded upper, including the
 // turned-under edge that closes the old gap seen in strict profile.
 const tape=[-12,-11.4,-10.4,-6,0,6,10.4,11.4,12]
 w.patch(8,14,(u,t,j,i)=>{
    const x=tape[i],y=lerp(45,105.8,t)
    const edge=ramp(10,12,Math.abs(x))
    const p=pt(x,y,heelAt(x,y)-1.96+edge*1.32)
    w.vertex(p,Math.abs(x)>10?0xc55924:0xff9c34,'braid',collarWeight(p))
 },true)
 w.lace(t=>pt(0,91+38*Math.sin(Math.PI*t),-54.6-5*Math.sin(Math.PI*t)-6.6*Math.sin(TAU*t)),
        16,4.8,2.46,(t,a)=>a>.69&&a<.83?0xffb04f:0xff8227,'braid',collarWeight,pt(0,0,1),8)
}
function opening(w){
 const rim=[
   [6.5,-3,0xb6adc6],[5.6,.85,0xbbb1c5],[4.9,2.7,0xe7daeb],[4.2,3.1,0xf3e8f2],
   [3.2,4.9,0xe2dae9],[2.9,5,0x8e88a8],[2.5,5.3,0x3b3a5b],[.2,5.2,0x353451],
   [-3.5,2,0x282942],[-6,-4,0x22233b]
 ]
 w.patch(50,rim.length-1,(u,t,j)=>{
    const a=u*TAU,s=Math.sin(a),c=Math.cos(a),[pad,lift,col]=rim[j]
    const x=(34.1+pad)*s-.7,z=(41.1+pad)*c-1.1
    const h=surface(x,z)
    const front=ramp(.50,.85,c)
    const p=pt(x,h+lift-front*ramp(4,8,j)*1.8,z)
    const lining=mix(col,0xbeb0cc,front*ramp(4,7,j))
    w.vertex(p,lining,'leather',collarWeight(p))
 },false,true)
}
function toe(w){
 // Cap seam curves around the last. The two visible return rows give
 // a narrow rolled edge leading away from the final eyelet.
 w.patch(28,14,(u,t,j)=>{
    const a=Math.PI*u
    const start=lerp(117.1+31.5*Math.sin(a)**2,118.3+22.3*Math.sin(a)**2,ramp(.04,.76,t))
    const z=lerp(start,199.4,t)
    const {y,h,p,w:half,mid}=section(z)
    const radius=j===0?.53:j===1?.8:1.2
    const c=Math.cos(a)
    const x=mid+Math.sign(c)*Math.abs(c)**(2/p)*(half+radius)
    const v=y+(h-y+radius)*Math.sin(a)**(2/p)
    const rim=j===0?0x948aa6:j===1?0xcabbd2:0xefe6f1
    const edge=ramp(170,197,z)*ramp(35,43,v)
    const side=ramp(31,54,Math.abs(x))
    const scoop=bell((j-9.23)/1.49)*ramp(.03,.72,Math.sin(a))
    const pad=bell((j-11.1)/1.43)*edge
    w.vertex(pt(x,v,z),tint(rim,.771+.154*Math.sin(a)-.138*edge-.232*scoop+.087*pad-.105*side),'leather')
 })
}
export function buildUpper(w){
 w.section('upper',()=>shell(w))
 w.section('appliques',()=>panels(w))
 w.section('backstay',()=>heel(w))
 w.section('collar',()=>opening(w))
 w.section('toe',()=>toe(w))
}
