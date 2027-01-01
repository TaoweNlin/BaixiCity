import {Vector3} from 'three'
import {clamp,smoothstep as ramp} from '@arcforge2/core'

// The ordinary road filter fits a yielding plane. Across a curb, fitting
// one plane through both terraces sinks the toe into the upper terrace.
// Use a narrow-phase test of the fitted shoe when the floor is not locally
// planar and a separate approach probe for the advancing foot.
export function createFootprint(d){
 const point=new Vector3(),edge=new Vector3(),origin=new Vector3()
 const slots=[-1,1]
 const outline=d.sole
 const half=d.soleWidth*.793
 const nose=outline.reduce((a,b)=>a.z>b.z?a:b)
 const tail=outline.reduce((a,b)=>a.z<b.z?a:b)
 const ball=outline.reduce((a,b)=>Math.abs(a.z-.134)<Math.abs(b.z-.134)?a:b)
 function fit(f,g,state,h){
    const pose=state.physics,sample=state.floorAt
    if(!pose||!pose.ground||!sample||f.gap>.23)return
    const {position:p,rotation:r}=f
    const c=Math.cos(pose.yaw),s=Math.sin(pose.yaw)
    origin.set(pose.x+p.x*c+p.z*s,pose.y+p.y,pose.z+p.z*c-p.x*s)
    const dx=f.probe?origin.x-f.probe.x:0,dz=f.probe?origin.z-f.probe.z:0
    if(!f.probe)f.probe=new Vector3()
    f.probe.copy(origin)
    const surface=(x,z)=>{
       const y=sample(x,z)
       return Number.isFinite(y)&&Math.abs(y-pose.y)<.283?y:pose.y
    }
    const samplePad=(pad,across)=>{
       point.copy(pad).setX(across).applyQuaternion(r)
       const ax=point.x*c+point.z*s,az=point.z*c-point.x*s
       point.set(origin.x+ax,origin.y+point.y,origin.z+az)
       return surface(point.x,point.z)
    }
    const heel=samplePad(tail,0),mid=samplePad(ball,0),toe=samplePad(nose,0)
    edge.copy(point)
    let approach=0
    if(!f.held&&f.gap>.002){
       const dist=Math.hypot(dx,dz),reach=Math.min(.166,dist*.062/h)
       if(dist>.002){
          const ahead=surface(edge.x+dx*reach/dist,edge.z+dz*reach/dist)
          const rise=ahead-Math.max(toe,mid)
          if(rise>.024)approach=(rise+.011)*ramp(.002,.027,f.gap)
       }
    }
    const plane=heel+(toe-heel)*(ball.z-tail.z)/(nose.z-tail.z)
    const wide=Math.abs(plane-mid)>.0035||Math.abs(toe-heel)>.046||Math.abs(g.bank)>.126||Math.abs(g.rise)>.041
    if(!wide&&!approach&&Math.abs(pose.y-heel)<.014&&Math.abs(pose.y-toe)<.014)return
    // Two pads at each station. This branch is only reached at an edge
    // or steep change of grade. The normal flat path needs three queries.
    let lift=-Infinity
    if(wide||Math.abs(pose.y-heel)>.016||Math.abs(pose.y-toe)>.016){
       for(const pad of outline)for(const side of slots){
          const ground=samplePad(pad,side*half)
          lift=Math.max(lift,ground-point.y)
       }
    }
    const low=clamp(lift,-.11,.174)
    let correction=0
    if(lift>-Infinity){
       correction=low>0?low+(f.gap>.002?.002:0):low*(1-ramp(.002,.015,f.gap))
    }
    // The ball rises before the high edge, then descends to the measured
    // contact. The stance leg keeps the vertical reference on the road.
    if(approach>0)correction=Math.max(correction,approach-f.gap)
    if(Math.abs(correction)>.00005)p.y+=correction
 }
 return {fit}
}