import {boardState} from './mount.js'
import * as T from 'three'
import {D,U,lerp,soft,sat} from './forge.js'
import {barCentre,handPoint,pegPoint} from './cockpit.js'
const up=new T.Vector3(0,1,0)
const rad=Math.PI/180
const pivot=D(...barCentre)
export function saddlePose(h,q={}){
 let {steer=0,speed=0,time=0,power=0,brake=0,air=0,water=0,roll=0,park=0,night=0,seatX=751,seatY=172,knee=18,plant=0,ankleX=758,ankleZ=124,ankleY=424.68,footAngle=19}=q
 const load=soft(0,25,Math.abs(speed))
 const breath=Math.sin(time*2.43),tuck=.42*load+.28*power+.22*air+.06*water
 const lean=q.lean??(48+10*tuck-3*brake+.42*breath)
 const pelvis=D(seatX+7*tuck-5*brake,seatY-1.2*load)
 const grips={},feet={},targets=[]
 for(const s of [-1,1]){
   const hand=D(handPoint[0],handPoint[1],s*handPoint[2]).sub(pivot).applyAxisAngle(up,steer).add(pivot)
   grips[s>0?'left':'right']=hand
   const f=D(ankleX,ankleY,s*ankleZ)
   let w=s===(q.mountSide??1)?plant:0
   feet[s>0?'left':'right']=[lerp(f.x,.386*s,w)+.061*s*Math.sin(w*Math.PI),lerp(f.y+.033*Math.sin(w*Math.PI),.012,w),lerp(f.z,-.144,w),s*lerp(4,14,w),lerp(footAngle,1,w),s*lerp(knee,59,w)]
   targets.push({point:hand,contact:1})
 }
 const angle=steer*31-roll*7
 const anchors={pelvis,steered:true,grips,feet}
 const transfer={kind:'ride',x:0,z:0,t:1,yaw:0,weight:1,offset:[0,0,pelvis.z],pelvis:pelvis.y,lean,twist:steer*4,body:angle,bank:steer*8-roll*9,gaze:-lean*.422+6+2.5*brake-.32*breath,look:steer*12,feet:[feet.right,feet.left],hands:targets}
 const state={mode:'ride',anchors,steer,grips,transfer,night,speed,beforeGrip:(pose,t)=>{
   // Rotate the pelvis into the saddle and lay each segment along the
   // spinal arc. This avoids using the upright walk's pelvic pitch override.
   const e=new T.Euler().setFromQuaternion(pose.bodyQ,'YXZ')
   const turn=new T.Euler().setFromQuaternion(pose.hipsQ,'YXZ')
   turn.x=e.x*(q.hipPitch??.858)
   pose.hipsQ=new T.Quaternion().setFromEuler(turn)
   pose.spineQ=pose.hipsQ.clone().slerp(pose.bodyQ,.46)
   const low=pose.hipsQ.clone().slerp(pose.spineQ,.63)
   const high=pose.spineQ.clone().slerp(pose.bodyQ,.65)
   const waist=new T.Vector3(0,.147,0).applyQuaternion(low).add(pose.base)
   const chest=new T.Vector3(0,.266,0).applyQuaternion(high).add(waist)
   const offset=chest.clone().sub(pose.chest)
   for(let key of ['a','o'])for(let p of ['sh','elbow','hand'])pose[key][p]=pose[key][p].clone().add(offset)
   pose.neck=pose.neck.clone().add(offset)
   pose.neckQ=pose.headQ.clone().slerp(pose.bodyQ,.48)
   pose.head=new T.Vector3(0,.064,.011).applyQuaternion(pose.neckQ).add(pose.neck)
      .add(new T.Vector3(0,.0745,.014).applyQuaternion(pose.headQ))
   pose.waist=waist;pose.chest=chest
   for(let [k,s] of [['left',1],['right',-1]]){
     const leg=pose[k],pt=feet[k]
     leg.q=new T.Quaternion().setFromEuler(new T.Euler(pt[4]*rad,pt[3]*rad,0,'YXZ'))
     leg.pitch=pt[4];leg.yaw=pt[3]
   }
   h.driver.flightWind={forward:Math.abs(speed),pressure:sat(load*.64+.36*power),side:roll,cross:steer,dive:0}
   for(let i=0;i<2;i++){
     const s=i?1:-1
     t[i].axis.set(1,-s*.126,-s*.225).normalize().applyAxisAngle(up,steer)
     if(i===1)t[i].axis.negate()
     t[i].pole.set(.56*s,-.68,-.94)
   }
 }}
 return q.mount!=null?boardState(h,q,state):state
}
export function pilot(h,dt,q){
 const state=saddlePose(h,q);h.update(dt,state);return state
}
export function poseReadout(h,q){
 const {pose:p}=h
 const at=v=>v?[612-v.z/U,564-v.y/U,v.x/U].map(n=>Math.round(n*10)/10):[]
 const dir=q=>new T.Euler().setFromQuaternion(q,'YXZ').toArray().slice(0,3).map(x=>Math.round(x/rad))
 return {pelvis:at(p.base),upper:dir(p.bodyQ),tilt:dir(p.hipsQ),chin:dir(p.headQ),ankle:at(p.left.ankle),knee:at(p.left.knee),hand:at(p.contacts[1].centre),elbow:at(p.o.elbow),sh:at(p.o.sh),reach:p.contacts.map(c=>+(c.centre.distanceTo(c.goal)*1000).toFixed(3))}
}

