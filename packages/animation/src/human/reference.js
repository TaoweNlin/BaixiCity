// End-effector descriptions in metres. One set of references feeds all
// actions. No motion name, weapon identity or per-clip adjustment enters
// the joint model. Angle inputs are radians.
import {Vector3,Quaternion,Euler,Matrix4} from 'three'
import {decodeSwing} from './projection.js'
import {clamp,smoothstep as ease} from '@arcforge2/core'
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const Q=()=>new Quaternion()
const X=V(1),Y=V(0,1),Z=V(0,0,1)
const spin=a=>Q().setFromAxisAngle(Y,a)
const axes=(a,b)=>a.clone().invert().multiply(b)
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const down=V(0,-1),origin=V()
const tags=['R','L']
const frame=new Matrix4()
function pair(a,b){return a.clone().sub(b)}
// Use an analytic seed for each limb. Only the joint coordinates survive
// this operation. A coupled IK solve and the dynamics choose the result.
function seed(parent,start,end,hint,upper,lower,leg){
 const line=pair(end,start),dist=clamp(line.length(),Math.abs(upper-lower)+.0005,upper+lower-.00015)
 if(line.lengthSq()<1e-10)line.copy(down)
 line.normalize()
 const pole=hint.clone().addScaledVector(line,-hint.dot(line))
 if(pole.lengthSq()<.00001){
    pole.copy(Math.abs(line.z)<.85?Z:X)
    pole.addScaledVector(line,-pole.dot(line))
 }
 pole.normalize()
 const advance=(upper*upper-lower*lower+dist*dist)/ (2*dist)
 const a=line.clone().multiplyScalar(-advance).addScaledVector(pole,-Math.sqrt(Math.max(0,upper*upper-advance*advance))).normalize()
 const lateral=pole.cross(line).multiplyScalar(leg?1:-1)
 const forward=lateral.clone().cross(a)
 const base=Q().setFromRotationMatrix(frame.makeBasis(lateral,a,forward))
 const flex=Math.acos(clamp((dist*dist-upper*upper-lower*lower)/(2*upper*lower),-1,1))
 const endQ=base.clone().multiply(Q().setFromAxisAngle(X,leg?flex:-flex))
 return {base:axes(parent,base),endQ,flex}
}
function trunk(q,k,cmd){
 const {heading:y=0,yaw=y,look=yaw,lean=0,pitch=0,tilt=0,headTilt=0}=cmd
 const twist=wrap(yaw-y)
 const gaze=wrap(look-yaw)
 q[3]=y
 q[4]=cmd.pelvicPitch??.34*lean
 q[5]=cmd.pelvicRoll??.21*tilt
 const chain=[[.31*twist,.37*lean,.32*tilt],[.69*twist,lean-q[4]-.37*lean,tilt-q[5]-.32*tilt],
   [.42*gaze,.41*(pitch-lean),.42*(headTilt-tilt)],[.58*gaze,.59*(pitch-lean),.58*(headTilt-tilt)]]
 for(const [i,b] of ['lumbar','chest','neck','head'].entries())q.set(chain[i],k.byName[b].first)
}
function seedAnkle(q,k,side,foot){
 const B=k.byName,p=k.profile,hip=B['thigh'+side],shin=B['shin'+side],ankle=B['foot'+side]
 const pole=foot.pole||Z.clone().applyQuaternion(foot.rotation).setY(0).normalize()
 const axis=seed(B.pelvis.q,hip.pos,foot.position,pole,p.thigh,p.shin,true)
 decodeSwing(q,hip,axis.base)
 q[shin.first]=axis.flex
 const to=new Euler().setFromQuaternion(axes(axis.endQ,foot.rotation),'YXZ')
 const s=side==='R'?-1:1
 q.set([to.y*s,to.x,to.z*s],ankle.first)
}
function scapula(q,k,side,hand){
 const B=k.byName,c=B['clavicle'+side],arm=B['arm'+side]
 const s=side==='R'?-1:1
 let reach=.042,rise=-.026
 if(hand){
   const v=pair(hand.position,arm.pos).applyQuaternion(B.chest.q.clone().invert())
   const range=v.length()/(k.profile.upper+k.profile.lower)
   const high=v.angleTo(down)
   const extend=ease(.48,1.08,range)
   reach+=clamp(.49*v.z-.37*s*v.x+.173*extend,-.32,.55)
   rise+=Math.max(0,high-.74)*.274+.072*extend
   const f=hand.weight??1
   reach*=f;rise*=f
 }
 q[c.first]=reach;q[c.first+1]=rise
}
function seedArm(q,k,side,hand){
 const B=k.byName,p=k.profile,u=B['arm'+side],el=B['fore'+side],w=B['hand'+side]
 const s=side==='R'?-1:1
 if(!hand)return
 const dst=hand.position.clone()
 if(hand.rotation)dst.sub((hand.local||origin).clone().applyQuaternion(hand.rotation))
 const under=V(.57*s,-1,-.39).applyQuaternion(B.chest.q)
 const pole=hand.pole||under
 const contact=hand.rotation?0:clamp(-(hand.local?.y??0),0,.106)
 const seedQ=seed(B['clavicle'+side].q,u.pos,dst,pole,p.upper,p.lower+contact,false)
 const t=hand.weight??1
 const was=[q[u.first],q[u.first+1],q[u.first+2],q[el.first]]
 decodeSwing(q,u,seedQ.base)
 q[el.first]=seedQ.flex
 if(hand.rotation){
    const a=new Euler().setFromQuaternion(axes(seedQ.endQ,hand.rotation),'YZX')
    q[el.first+1]=wrap(a.y+s*p.palm)*s*t;q[w.first]=a.z*s*t;q[w.first+1]=a.x*t
 }else{
    // A free hand opens and pronates gradually as it comes forward.
    // A specified grasp frame takes precedence over this preference.
    const lift=ease(-.233,.391,dst.y-u.pos.y)
    q[el.first+1]+=(.48+.256*lift-q[el.first+1])*t
    q[w.first]+=(.048-q[w.first])*t
    q[w.first+1]+=(.087+.13*lift-q[w.first+1])*t
 }
 for(let i=0;i<4;i++){
    const j=u.first+i
    q[j]=was[i]+(q[j]-was[i])*t
 }
}
export function createReference(k){
 const B=k.byName,profile=k.profile,p=k.zeros()
 const footTasks={},handTasks={}
 function build(cmd){
   const goals=[]
   if(cmd.bias)p.set(cmd.bias)
   else{
     p.fill(0)
     cmd.pelvis.toArray(p,0)
     trunk(p,k,cmd)
     // Free arms hang in the gravity frame. When the hip goes behind
     // the load centre, the free arm mass provides a restoring moment.
     const trunkAngle=cmd.lean||0
     const rear=cmd.balancePoint?pair(cmd.balancePoint,cmd.pelvis).dot(Z.clone().applyQuaternion(spin(cmd.heading||0))):0
     const moment=clamp((rear-.036)/(profile.upper+profile.lower),0,.62)
     const roll=cmd.tilt||0
     for(const side of tags){
        const arm=B['arm'+side].first,fore=B['fore'+side].first
        const s=side==='L'?1:-1
        const swing=cmd.swing?.[side]||0
        const reach=moment*1.69
        const flex=.273+.42*moment+.27*Math.abs(swing)+(cmd.armFlex||0)
        p[arm]=trunkAngle+reach+swing-.46*flex
        p[arm+1]=.151+.218*moment-s*.68*roll+(cmd.armSpread?.[side]||0)
        p[arm+2]=-.192-.174*moment
        p[fore]=flex;p[fore+1]=.164-.18*moment+.276*swing
        const hand=B['hand'+side].first
        p[hand]=.043+.044*swing
        p[hand+1]=-.081-.128*swing
     }
   }
   k.fk(p)
   // Optional task builder sees the proposed trunk, never the live
   // skeleton. This lets a carried tool track the body in a turn.
   if(cmd.manipulate)cmd.hands=cmd.manipulate(k,cmd,goals)
   for(const side of tags){
      const foot=cmd.feet?.[side],hand=cmd.hands?.[side]
      if(foot){
        seedAnkle(p,k,side,foot)
        const f=footTasks[side]={body:'foot'+side,position:foot.position,rotation:foot.rotation,
          weight:foot.planted?980:139,orient:foot.planted?9.9:1.84}
        goals.push(f)
      }
      if(hand||!cmd.bias)scapula(p,k,side,hand)
   }
   k.fk(p)
   for(const side of tags){
      const hand=cmd.hands?.[side]
      if(!hand)continue
      seedArm(p,k,side,hand)
      const h=handTasks[side]={body:'hand'+side,local:hand.local,position:hand.position,rotation:hand.rotation,
        weight:(hand.stiffness??12)*(hand.weight??1),orient:(hand.orient??.239)*(hand.weight??1)}
      goals.push(h)
   }
   if(cmd.balancePoint)goals.push({position:cmd.balancePoint,scale:[1,0,1],weight:cmd.balanceWeight??37})
   if(cmd.pelvis)goals.push({body:'pelvis',position:cmd.pelvis,weight:cmd.pelvisWeight??12,scale:[1,2.31,1]})
   if(cmd.head)goals.push({body:'head',...cmd.head})
   if(cmd.targets)goals.push(...cmd.targets)
   return {p,goals}
 }
 return {build,footTasks,handTasks}
}
