import {compilePosePalette,bindReach} from '@arcforge2/animation/baked'
import {Quaternion,Vector3} from 'three'

export function bindSourceArms(driver,feet){
 const work=driver.work
 return feet.map((f,i)=>bindReach({
   shoulder:driver.armAnchor,priorShoulder:f.src.upper.pos,priorElbow:f.src.elbow.pos,priorWrist:f.src.hand.pos,
   target:work.wrist,pole:work.pole,elbow:new Vector3(),upper:work.a,fore:work.b,
   spinA:work.axes[i].upper,spinB:work.axes[i].fore,lengths:[.279,.258],range:[.164,.5368],
   turnRate:7.713,bendRate:5.864,poleRate:8.846,jointRate:42,anchorHeight:.103,liveHeight:.127
 }))
}

// The fitted upper/lower IK controllers provide absolute transforms. The
// smaller chains use the same parent pivots as the source drawing, then the
// native kernel resolves all descendants and applies the full inverse binds.
export function bindSkinStream(rig,feet,contacts){
 const local=new Map(),absolute=[]
 for(const foot of feet)for(const d of foot.hand){
   local.set(d.target,d.ref?.parent?'local':'inherit')
   d.word=d.target.id*8+4
 }
 const layout=rig.list.map((o,i)=>{
   const mode=local.get(o)??'absolute'
   if(mode==='absolute'&&!o.watchers)absolute.push(o)
   return {mode,parent:o.parent,offset:o.offset,inverse:rig.skeleton.boneInverses[i].elements}
 })
 const chains=feet.map((f,i)=>({
   joints:['thigh','knee','patella','foot','toe','arm','elbow','joint','hand','cuff'].map(key=>f.joints[key].id),
   contact:contacts[i],lengthA:f.upper,lengthB:f.lower,floor:.061,spinA:f.spinThigh,spinB:f.spinShin,
   rayA:f.thigh,rayB:f.shin,axis:f.line,twistGain:.207,twistLimit:3.47,initialLimit:2.7,unwrapLimit:4.45
 }))
 const bank=compilePosePalette(layout,rig.slab,chains),data=bank.transforms
 const delta=new Quaternion(),turn=new Quaternion()
 const stream=rig.poseStream={active:false,palette:bank.palette,solve,leg,arm,dispose:bank.dispose}
 for(const f of feet){
   const j=f.joints
   f.packedDigits=f.hand.filter(d=>d.ref?.parent)
   f.channels=f.packedDigits.filter(d=>d.channel>=0)
   f.extra=f.packedDigits.filter(d=>d.channel<0)
   f.base=j.thigh.id*8;f.ankle=j.foot.id*8;f.digit=j.toe.id*8+4
   f.socket=j.arm.id*8;f.forearm=j.elbow.id*8+4;f.wrist=j.hand.id*8+4
 }
 function point(k,p){data[k]=p.x;data[k+1]=p.y;data[k+2]=p.z}
 function orient(k,q){data[k]=q.x;data[k+1]=q.y;data[k+2]=q.z;data[k+3]=q.w}
 function leg(i,base,ankle,rotation,toe,pole){
   const f=feet[i],k=i*6,c=bank.constraints
   point(f.base,base);point(f.ankle,ankle);orient(f.ankle+4,rotation);orient(f.digit,toe)
   c[k]=pole.x;c[k+1]=pole.y;c[k+2]=pole.z
 }
 function arm(i,origin,upper,fore,hand,seat){
   const f=feet[i],lastTwist=f.lastTwist
   point(f.socket,origin);orient(f.socket+4,upper);orient(f.forearm,fore);orient(f.wrist,hand)
   const at=i*6,c=bank.constraints
   c[at+3]=lastTwist??0;c[at+4]=Number(lastTwist!=null)
   c[at+5]=1-Math.min(.998,seat*1.55)
 }
 function solve(run,wave,articulated){
   for(let i=0;i<absolute.length;i++){
      const o=absolute[i],t=o.id*8,p=o.pos,q=o.q
      data[t]=p.x;data[t+1]=p.y;data[t+2]=p.z
      data[t+4]=q.x;data[t+5]=q.y;data[t+6]=q.z;data[t+7]=q.w
   }
   for(let side=0;side<2;side++){
      const foot=feet[side],s=foot.s,a=foot.track
      if(foot.sampled){
         const channels=foot.channels
         if(run<=.001)for(let j=0;j<channels.length;j++){
            const d=channels[j],t=d.word,k=d.channel
            data[t]=a[k];data[t+1]=s*a[k+1];data[t+2]=s*a[k+2];data[t+3]=a[k+3]
         }
         else for(let j=0;j<channels.length;j++){
            const d=channels[j],k=d.channel
            turn.set(a[k],s*a[k+1],s*a[k+2],a[k+3])
            turn.multiply(delta.setFromAxisAngle(d.axis,d.curl*run*(1-wave)))
            orient(d.word,turn)
         }
      }
      const live=foot.sampled?foot.extra:foot.packedDigits
      for(let j=0;j<live.length;j++){
         const d=live[j],ref=d.ref
         // Reading a contact must not change its pose. A fitted source
         // always records the local value, even on an observed joint.
         const rel=ref.relative??delta.copy(ref.parent.q).invert().multiply(ref.q)
         turn.identity().slerp(rel,d.weight)
         if(d.curl&&run>.001)turn.multiply(delta.setFromAxisAngle(d.axis,d.curl*run*(1-wave)))
         orient(d.word,turn)
      }
   }
   bank.solve(articulated)
   rig.watchers.revision++
   if(articulated){
     feet[0].lastTwist=bank.constraints[3]
     feet[1].lastTwist=bank.constraints[9]
   }
   for(const o of rig.watchers)o.evaluate()
   stream.active=true
 }
 return stream
}
