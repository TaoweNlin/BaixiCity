import {Vector3,Quaternion} from 'three'
import {clamp,damp,smoothstep} from '@arcforge2/core'

const {abs,max,min,sqrt,cos,sin}=Math
const V=()=>new Vector3()

// Fit the jaw and temples in the head's own frame. The final articulated
// head can sit lower than the initial hand task. Transport the previous
// correction instead of assuming the unprojected head is the collider.
// Move the entire grip pair together, preserving bore and palm orientation.
export function faceClearance(){
 const inv=new Quaternion(),reference=V(),residual=V(),centre=V(),normal=V(),offset=V()
 // The chin projects beyond the cranium. Bounds use the character's
 // head-local facial surface, so the same support follows running, turns,
 // ADS and cover. A single inflated skull would push the stock off the neck.
 const skull=[0,-.005,.022,.131],jaw=[0,-.089,.083,.046]
 const contacts=[skull,jaw]
 function clear(pose,prop,{q,cursor},assist,weight,dt){
   reference.copy(pose.head)
   const shell=prop.shell
   if(!shell||weight<=0){offset.setScalar(0);return}
   inv.copy(q).invert()
   // A scope and the receiver can touch opposite sides of the lower
   // face within the same tick. Resolve the entire envelope, reprojecting
   // after each correction. Keep the last offset in actor space so the
   // stock cannot drag the jaw around when the grip rotates underneath.
   offset.multiplyScalar(Math.exp(-37*dt))
   for(let pass=0;pass<5;pass++){
     let depth=0
     for(const bound of contacts){
       const radius=bound[3]
       centre.set(bound[0],bound[1],bound[2]).applyQuaternion(pose.headQ).add(reference)
          .add(residual).sub(cursor).sub(offset).applyQuaternion(inv)
       for(let i=0;i<shell.length;i+=6){
         const z=centre.z-shell[i+2],dz=z-clamp(z,-shell[i+5],shell[i+5])
         if(abs(dz)>=radius-depth)continue
         const x=centre.x-shell[i],dx=x-clamp(x,-shell[i+3],shell[i+3])
         const y=centre.y-shell[i+1],dy=y-clamp(y,-shell[i+4],shell[i+4])
         const distance=sqrt(dx*dx+dy*dy+dz*dz)
         if(distance<.0001||radius-distance<=depth)continue
         depth=radius-distance
         normal.set(-dx,-dy,-dz).multiplyScalar(1/distance)
       }
     }
     if(depth<.0001)break
     offset.addScaledVector(normal.applyQuaternion(q),depth*weight)
     if(weight<.999)break
   }
   cursor.add(offset);assist.add(offset)
 }
 function commit(pose){residual.subVectors(pose.head,reference).clampLength(0,.08)}
 function reset(){residual.setScalar(0);offset.setScalar(0)}
 return {clear,commit,reset}
}

// During a hand-off the moving part has a separate rigid frame. Test its
// actual box against the two tapered thighs in that frame, before solving
// either wrist. Reserve the pelvis travel of the subsequent body solve.
export function magazineClearance(){
 const inv=new Quaternion(),hip=V(),shaft=V(),p=V(),normal=V(),delta=V()
 return function clear(pose,prop,centre,rotation,detached){
   const box=prop.mag?.geometry?.boundingBox
   if(!box||detached<=0)return
   inv.copy(rotation).invert()
   let depth=0
   for(const leg of [pose.left,pose.right]){
     hip.subVectors(leg.hip,centre).applyQuaternion(inv).add(prop.magazine)
     shaft.subVectors(leg.knee,leg.hip).applyQuaternion(inv)
     for(let j=0;j<=12;j++){
       const t=j/12
       p.copy(hip).addScaledVector(shaft,t)
       delta.copy(p).clamp(box.min,box.max).sub(p)
       const gap=delta.length(),amount=.136-.048*t-gap
       if(amount<=depth||gap<.0001)continue
       normal.copy(delta).multiplyScalar(1/gap)
       depth=amount
     }
   }
   if(depth>0)centre.addScaledVector(normal.applyQuaternion(rotation),min(.041,depth)*detached)
 }
}

// Positive clearance costs in the weapon's frame, including the negative
// space between magazine and trigger. The cross sections are shared with
// the wall tests. No mesh traversal or additional ray casts per frame.
function overlap(boxes,x,y,z,r){
 let depth=0
 for(let j=0;j<boxes.length;j+=6){
   const dz=abs(z-boxes[j+2])-boxes[j+5]
   if(dz>=r-depth)continue
   const dx=abs(x-boxes[j])-boxes[j+3]
   if(dx>=r-depth)continue
   const dy=abs(y-boxes[j+1])-boxes[j+4]
   if(dy>=r-depth)continue
   const outside=max(dx,dy,dz)
   const d=outside<=0?outside:sqrt(max(0,dx)**2+max(0,dy)**2+max(0,dz)**2)
   depth=max(depth,r-d)
 }
 return depth
}

// Each candidate is an exact point on the two-bone solution circle.
// Find the least obstructed bend plane, subject to the authored pole,
// temporal continuity and chest clearance. The hand never leaves its
// socket to obtain the clearance. Samples are in metres along each link.
export function elbowClearance(){
 const u=V(),v=V(),mid=V(),normal=V(),up=V(),side=V(),elbow=V(),rib=V(),sample=V()
 const inv=new Quaternion()
 const legs=[{origin:V(),shaft:V()},{origin:V(),shaft:V()}]
 const delta=V(),outside=V(),rise=V()
 let turn=0,weight=0,prop=null,folded=false,guard=0,sitting=0
 function limbDepth(q,armRadius){
   let depth=0
   for(let i=0;i<2;i++){
     const {origin,shaft,scale}=legs[i]
     delta.subVectors(q,origin)
     const u=clamp(delta.dot(shaft)*scale,0,1)
     const clearance=armRadius+.115-.037*u
     depth=max(depth,clearance-delta.addScaledVector(shaft,-u).length())
   }
   return depth
 }
 function solve(p,sh,wrist,pole,upper,lower,dt){
   const {root,shell}=prop
   inv.copy(root.quaternion).invert()
   u.subVectors(sh,root.position).applyQuaternion(inv)
   v.subVectors(wrist,root.position).applyQuaternion(inv)
   normal.subVectors(v,u)
   const d=clamp(normal.length(),abs(upper-lower)+.0001,upper+lower-.0002)
   normal.normalize()
   const h=(upper*upper-lower*lower+d*d)/(2*d)
   const span=sqrt(max(0,upper*upper-h*h))
   mid.copy(u).addScaledVector(normal,h)
   up.copy(pole).applyQuaternion(inv)
   up.addScaledVector(normal,-up.dot(normal))
   if(up.lengthSq()<1e-7||span<.012){turn*=1-damp(24,dt);return}
   up.normalize();side.crossVectors(normal,up)
   rib.copy(p.chest).lerp(p.waist,.285).sub(root.position).applyQuaternion(inv)
   const trigger=sh===p.a.sh
   rise.set(0,1,0).applyQuaternion(inv)
   if(folded)outside.set(trigger?-1:1,0,0).applyQuaternion(p.hipsQ).applyQuaternion(inv)
   if(folded)for(let i=0;i<2;i++){
     const leg=i?p.left:p.right,zone=legs[i]
     zone.origin.subVectors(leg.hip,root.position).applyQuaternion(inv)
     zone.shaft.subVectors(leg.knee,leg.hip).applyQuaternion(inv)
     // Extend the anatomical cap to include the rolling patella.
     zone.scale=1/max(.0001,zone.shaft.lengthSq())
   }
   function score(angle){
     elbow.copy(mid).addScaledVector(up,span*cos(angle)).addScaledVector(side,span*sin(angle))
     const near=max(0,.171-elbow.distanceTo(rib))
     const dy=delta.subVectors(elbow,u).dot(rise)
     const above=max(0,dy+(folded?.084:.061))
     let loss=.00051*angle*angle+.00053*(angle-turn)**2+near*near*2+above*above*(folded?2.98:.762)*guard,peak=0
     if(folded){
       const lateral=delta.subVectors(elbow,u).dot(outside)
       loss+=8.9*limbDepth(elbow,.091)**2+max(0,(trigger?.124:.062)-lateral)**2*(trigger?2.39:.475)*sitting
     }
     for(let j=0;j<8;j++){
       if(j<4)sample.copy(u).lerp(elbow,.303+j*.212)
       else sample.copy(elbow).lerp(v,.115+(j-4)*.214)
       const radius=j===0?.069:j<4?.073:j===4?.071:j===5?.065:j===6?.057:.044
       const depth=overlap(shell,sample.x,sample.y,sample.z,radius)
       peak=max(peak,depth);loss+=depth*depth*.38
       if(folded&&j>=2)loss+=2.31*limbDepth(sample,radius)**2
     }
     return loss+peak*peak
   }
   let best=0,cost=score(0)
   if(cost>.000012){
     const step=.169
     const range=folded?10:7
     for(let i=-range;i<=range;i++){
       if(!i)continue
       const a=i*step,e=score(a)
       if(e<cost){cost=e;best=a}
     }
     // Continuous minimum within the selected interval avoids quantised
     // elbow and wrist roll at a grazing edge of the stock.
     const a=score(best-step),b=score(best+step)
     best+=clamp(.5*(a-b)/max(1e-8,a+b-2*cost),-.5,.5)*step
   }
   const rate=folded?13.3:8
   turn+=clamp((best-turn)*damp(folded?42:29,dt),-rate*dt,rate*dt)
   normal.applyQuaternion(root.quaternion)
   pole.applyAxisAngle(normal,turn*weight*smoothstep(.029,.083,span))
 }
 return function configure(ctrl,weapon,alpha,kneel=false,carry=0,height=0){
    folded=kneel;guard=carry;sitting=1-height
    if(!weapon?.shell||alpha<.003){turn=0;ctrl.steerElbow=null;return}
    prop=weapon;weight=alpha;ctrl.steerElbow=solve
 }
}
