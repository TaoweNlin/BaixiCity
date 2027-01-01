// Terrain correction lives after the flat contact solver. Do not feed its
// vertical correction back into the stride history or the simulation capsule.
import {Quaternion,Vector3} from 'three'
import {clamp,damp,lerp,smoothstep} from '@arcforge2/core'
import {joint} from '@arcforge2/animation'
import {soleFloor} from '@arcforge2/animation'
import {transferWeight} from './transition.js'
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const Y=V(0,1),D=Math.PI/180
const edges=['base','waist','chest','neck','head','mount','grip','tip','end']
export function translatePose(p,source,delta){
 for(const label of edges)p[label]=source[label].clone().add(delta)
 for(const key of ['a','o','left','right']){
   const stations=key==='a'||key==='o'?['sh','elbow','hand']:['hip','knee','ankle']
   p[key]={...source[key]}
   for(const name of stations)p[key][name]=source[key][name].clone().add(delta)
 }
}
const surface=(sample,x,z,ref)=>{
 const h=sample(x,z)
 // Ignore overpass discontinuities and neighbouring storeys.
 return Number.isFinite(h)&&Math.abs(h-ref)<.263?h-ref:0
}
function station(){
 return {point:V(),normal:V(),bank:0,pitch:0,clear:0,rise:0,slope:0,contact:false}
}
const delta=(a,b,c,d)=>new Quaternion().setFromUnitVectors(b.clone().sub(a).normalize(),d.clone().sub(c).normalize())
export class RoadContact{
 constructor(profile){
   this.profile=profile
   this.feet=[station(),station()]
   this.normal=V(0,1);this.rotation=new Quaternion()
   this.reset()
 }
 reset(){this.riseAhead=this.drop=this.groundDelta=this.gx=this.gz=0;this.active=this.tracking=false}
 apply(root,state,raw,p,dt){
   const {floorAt,transfer}=state
   const w=transfer?1-transferWeight(transfer.t):1
   if(!w||typeof floorAt!=='function'||state.mode==='jump'){
     this.reset();return
   }
   const origin=root.position
   const ground=floorAt(origin.x,origin.z)
   if(!Number.isFinite(ground)||Math.abs(ground-origin.y)>.287){this.reset();return}
   const offset=ground-origin.y
   const forward=V(0,0,1).applyQuaternion(root.quaternion)
   const worldYaw=Math.atan2(forward.x,forward.z)
   const c=Math.cos(worldYaw),s=Math.sin(worldYaw)
   const L=this.profile.thigh+this.profile.shin
   // Use the same broad support plane for both hips. Sampling only under
   // one sole at a time causes the pelvis to alternate height every step.
   // A step in the road moves the gameplay origin immediately. Estimate
   // the intermediate height under the pelvis without more terrain calls.
   this.riseAhead=0
   const slope=(u,v)=>{
     const d=.84
     const hi=surface(floorAt,origin.x+d*u,origin.z+d*v,ground)
     const lo=surface(floorAt,origin.x-d*u,origin.z-d*v,ground)
     const mean=.5*(hi+lo)
     if(Math.abs(mean)>Math.abs(this.riseAhead))this.riseAhead=mean
     return clamp((hi-lo)/1.68,-.193,.193)
   }
   const rate=this.tracking?damp(17,dt):1
   this.tracking=true
   this.gx=lerp(this.gx,slope(1,0),rate)
   this.gz=lerp(this.gz,slope(0,1),rate)
   const gx=(this.gx*c-this.gz*s)*w,gz=(this.gz*c+this.gx*s)*w
   this.normal.set(-gx,1,-gz).normalize()
   const turn=this.rotation.setFromUnitVectors(Y,this.normal)
   const shift=raw.base.clone().applyQuaternion(turn).sub(raw.base)
   let cap=0,maxChange=0
   for(let j=0;j<2;j++){
     const leg=j?raw.left:raw.right,f=this.feet[j],ankle=leg.ankle
     const theta=leg.yaw*D+worldYaw,ux=Math.sin(theta),uz=Math.cos(theta)
     const clearance=Math.max(0,ankle.y-soleFloor(this.profile.soleMM,leg.pitch))
     const frame=w*(1-smoothstep(.031,.194,clearance))
     f.clear=clearance;f.contact=clearance<.002
     f.point.copy(ankle).applyQuaternion(turn)
     f.normal.copy(this.normal)
     f.bank=f.pitch=f.rise=f.slope=0
     if(frame<1.e-5)continue
     // Follow the height field with the contact patch. The gradient used
     // here is local to each shoe, so a foot can straddle a low kerb.
     const x=origin.x+c*f.point.x+s*f.point.z,z=origin.z-s*f.point.x+c*f.point.z
     const toe=surface(floorAt,x+.156*ux,z+.156*uz,ground)
     const heel=surface(floorAt,x-.069*ux,z-.069*uz,ground)
     const left=surface(floorAt,x+.076*uz,z-.076*ux,ground)
     const right=surface(floorAt,x-.076*uz,z+.076*ux,ground)
     const along=clamp((toe-heel)/.225,-.225,.225)*w
     const across=clamp((left-right)/.152,-.204,.204)*w
     const plane=lerp(heel,toe,.069/.225)*w
     const yaw=leg.yaw*D
     const lift=ankle.y*Math.hypot(1,along,across)
     const deltaY=clamp(lift+plane-f.point.y,-.079,.079)*frame
     f.rise=deltaY
     f.point.y+=deltaY
     const actual=V(-across,1,-along).normalize().applyAxisAngle(Y,yaw)
     f.normal.lerp(actual,frame).normalize()
     f.pitch=-Math.atan(along);f.bank=Math.atan(across);f.slope=along
     maxChange=Math.max(maxChange,Math.abs(deltaY),Math.abs(along),Math.abs(across))
     if(clearance<.062&&deltaY<0){
       const hip=leg.hip.clone().applyQuaternion(turn)
       const dx=f.point.x-hip.x,dz=f.point.z-hip.z
       const bound=Math.sqrt(Math.max(0,(L-.0016)**2-dx*dx-dz*dz))
       const maxRise=f.point.y+bound-hip.y
       if(maxRise<0)cap=Math.min(cap,Math.max(deltaY,maxRise))
     }
   }
   // The only remaining height correction is local non-planarity.
   // Attack and release speeds are bounded independently of frame rate.
   this.drop+=clamp(lerp(this.drop,cap,damp(25,dt))-this.drop,-.34*dt,.22*dt)
   this.drop*=w
   this.groundDelta=offset
   this.active=Math.max(Math.abs(this.drop),Math.abs(offset),maxChange,Math.abs(gx),Math.abs(gz))>1.e-5
   if(!this.active)return
   const fall=offset+this.drop
   shift.y+=fall
   translatePose(p,raw,shift)
   p.hipsQ=turn.clone().multiply(raw.hipsQ)
   for(let j=0;j<2;j++){
     const k=j?'left':'right',tag=j?'L':'R',base=raw[k],leg=p[k],f=this.feet[j]
     leg.hip.copy(base.hip).applyQuaternion(turn);leg.hip.y+=fall
     leg.ankle.copy(f.point);leg.ankle.y+=offset
     leg.knee.copy(base.knee).applyQuaternion(turn);leg.knee.y+=fall
     if(Math.abs(this.drop)+Math.abs(f.rise)>.00001){
       const medial=base.hip.clone().lerp(base.ankle,this.profile.thigh/L)
       const pole=base.knee.clone().sub(medial).normalize().applyQuaternion(turn)
       leg.knee=joint(leg.hip,leg.ankle,pole,this.profile.thigh,this.profile.shin,j?1:-1,leg.knee,dt,this.profile.kneeFloor)
     }
     const ti='thigh'+tag,sh='shin'+tag
     p.frames[ti]=delta(base.hip,base.knee,leg.hip,leg.knee).multiply(raw.frames[ti])
     p.frames[sh]=delta(base.knee,base.ankle,leg.knee,leg.ankle).multiply(raw.frames[sh])
     leg.q=new Quaternion().setFromUnitVectors(Y,f.normal).multiply(base.q)
     leg.pitch+=f.pitch/D
   }
 }
}
