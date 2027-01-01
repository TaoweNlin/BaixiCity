import {Vector3,Quaternion} from 'three'

// A support is a material location on the outsole. Re-evaluate that
// location with the two consecutive *rendered* transforms. Subtracting
// two ankle locations measures the lever motion of the ankle. Taking
// independent minima compares different tread vertices when rolling.
const Y=new Vector3(0,1,0)
export function soleSample(leg,foot,root,profile){
 const frame=new Quaternion().setFromAxisAngle(Y,root.yaw||0)
 const q=frame.clone().multiply(leg.q)
 const ankle=leg.ankle.clone().applyQuaternion(frame)
 ankle.x+=root.x;ankle.y+=root.y||0;ankle.z+=root.z
 const point=new Vector3()
 let bottom=Infinity,x=0,z=0
 for(const [len,h] of profile.soleMM){
   point.set(0,-h*.001,len*.001).applyQuaternion(q).add(ankle)
   if(point.y<bottom){bottom=point.y;x=point.x;z=point.z}
 }
 return {ankle,q,bottom,x,z,held:foot.held,pad:foot.contact.local.clone(),pin:foot.pin.clone()}
}
export function treadDelta(a,b){
 // Use a single support patch in the two frames, even when it transfers
 // to a different pressure point half way through the frame.
 const u=a.pin.clone().applyQuaternion(a.q).add(a.ankle)
 const v=a.pin.clone().applyQuaternion(b.q).add(b.ankle)
 return 1000*Math.hypot(u.x-v.x,u.z-v.z)
}

// A render interval may contain more than one motor step. Independently
// observe *every* substep and retain the worst of the interval, including
// a release and replant occurring between two displayed frames.
export function monitorSoles(hero){
 const stride=hero.stride,solve=stride.solve
 let last=null,peak=[0,0],n=[0,0]
 stride.solve=(...args)=>{
    const pose=args[0]
    const result=solve(...args)
    const frame=stride.frame
    if(!frame){last=null;return result}
    const basis={x:frame.x,y:0,z:frame.z,yaw:frame.yaw}
    const samples=[pose.right,pose.left].map((leg,j)=>soleSample(leg,stride.motion.feet[j],basis,hero.profile))
    for(let j=0;j<2;j++){
       if(last?.[j].held&&samples[j].held){
          peak[j]=Math.max(peak[j],treadDelta(last[j],samples[j]));n[j]++
       }
    }
    last=samples
    return result
 }
 return {
    measure(){const pair=peak.map((v,j)=>n[j]?v:null);peak=[0,0];n=[0,0];return pair},
    reset(){last=null;this.measure()},
    dispose(){stride.solve=solve}
 }
}