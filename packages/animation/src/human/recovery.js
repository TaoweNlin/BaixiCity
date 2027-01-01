import {Vector3} from 'three'
import {clamp} from '@arcforge2/core'
const v=(x=0,z=0)=>new Vector3(x,0,z)
const axes=yaw=>[v(Math.cos(yaw),-Math.sin(yaw)),v(Math.sin(yaw),Math.cos(yaw))]
const side=id=>id==='L'?1:-1
const keys=['R','L']
// Signed distance to the support patch in the ground plane. The medial
// margin is smaller than the shoe to reserve torque for deceleration.
const cross=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x)
function hull(points){
 const boundary=[]
 points.sort((a,b)=>a.x-b.x||a.z-b.z)
 for(const pass of [points,points.slice().reverse()]){
    const at=boundary.length
    for(const p of pass){
      while(boundary.length>at+1&&cross(boundary.at(-2),boundary.at(-1),p)<=0)boundary.pop()
      boundary.push(p)
    }
    boundary.pop()
 }
 return boundary
}
function nearest(polygon,x){
 let distance=Infinity,inside=true,point
 for(let i=0;i<polygon.length;i++){
    const a=polygon[i],b=polygon[(i+1)%polygon.length]
    if(cross(a,b,x)<0)inside=false
    const line=b.clone().sub(a)
    const t=clamp(x.clone().sub(a).dot(line)/Math.max(1e-9,line.lengthSq()),0,1)
    const p=line.multiplyScalar(t).add(a)
    const d=p.distanceTo(x)
    if(d<distance){distance=d;point=p}
 }
 return {distance:inside?-distance:distance,point:inside?x.clone():point}
}
function patch(f,width){
 const [right,forward]=axes(f.yaw)
 return [[-1,-.039],[1,-.039],[1,.106],[-1,.106]].map(([s,z])=>
    f.point.clone().addScaledVector(right,s*width).addScaledVector(forward,z))
}
// Rescue steps have no authored pose. Predict the divergent mass state
// at touchdown for either single support. Select the least demanding
// viable placement, with width, leg reach and crossing constraints.
export function captureStep(d,feet,course,observation,height){
 const {capture:x,target}=observation
 if(x.distanceToSquared(target)<.053**2)return null
 const sole={R:patch(feet.R,d.soleWidth*.83),L:patch(feet.L,d.soleWidth*.83)}
 const boundary=nearest(hull([...sole.R,...sole.L]),x)
 if(boundary.distance<.003)return null
 // A forecast ahead of the mass centre during acceleration is not a
 // fall. A recovery foot is needed only for an outward, diverging error.
 if(x.clone().sub(boundary.point).dot(x.clone().sub(target))<=0)return null
 const span=d.thigh+d.shin,[right,forward]=axes(course)
 const omega=Math.sqrt(9.81/Math.max(height,.56))
 const solutions=[]
 for(const id of keys){
   const s=side(id),stance=id==='R'?'L':'R'
   const start=feet[id],base=feet[stance],anchor=base.point
   const pressure=nearest(sole[stance],x).point
   const predicted=x.clone().sub(pressure).multiplyScalar(Math.exp(.215*omega)).add(pressure)
   const end=predicted.clone().sub(anchor).multiplyScalar(1.51).add(anchor).addScaledVector(forward,-.032)
   const spacing=right.clone().multiplyScalar(s)
   const horizontal=end.clone().sub(anchor)
   const width=horizontal.dot(spacing)
   end.addScaledVector(spacing,Math.max(.154-width,0))
   end.sub(start.point).clampLength(0,.496*span).add(start.point)
   end.sub(anchor).clampLength(0,.676*span).add(anchor)
   const dist=end.distanceTo(start.point)
   const duration=clamp(.251+.247*dist,.272,.376)
   const pos=anchor.clone().lerp(end,.665).addScaledVector(forward,.032)
   const actual=x.clone().sub(pressure).multiplyScalar(Math.exp(duration*.674*omega)).add(pressure)
   const err=pos.distanceTo(actual)
   const quality=err+.097*dist+.17*Math.max(0,-width)+
        .43*Math.max(0,.143-end.clone().sub(anchor).dot(spacing))
   if(dist<.047)continue
   solutions.push({id,s,stance,anchor,start,end,yaw:start.yaw,duration,age:0,
     lift:Math.min(.058,.025+.069*dist),arc:spacing,quality,rescue:true,pressure})
 }
 return solutions.sort((a,b)=>a.quality-b.quality)[0]||null
}