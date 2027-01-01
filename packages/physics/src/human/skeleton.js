// Floating-base articulated model. Distances in m, mass in kg, local
// angles in radians. X is anatomical left, Y up and Z forward. Bone
// lengths are structural. A task can never scale or translate a joint.
import {Vector3,Quaternion} from 'three'
export const rad=Math.PI/180
export const vec=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const basis=[vec(1),vec(0,1),vec(0,0,1)]
const {sin,cos,hypot,min,max}=Math
export const clamp=(a,lo,hi)=>min(hi,max(lo,a))
export const wrap=t=>Math.atan2(sin(t),cos(t))
export const alpha=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)}
export const quat=()=>new Quaternion()
export const axes=basis
const tmp=quat(),swing=vec(),cross=vec(),gg=vec()
const card=[0,1,2]
// Joint descriptors are in degrees only here. Joint space permits
// fewer degrees of freedom than the rendering rig. The skin's hinge,
// radial roll and cloth/corrective helpers are derived from this tree.
export function makeSkeleton(d){
 const nodes=[],parts=[],dofs=[],byName={},slots={},v=vec,hinge=(k,j,a,b,sign=1)=>[k,j,a,b,sign]
 const X=(k,a,b,s)=>hinge(k,0,a,b,s), Y=(k,a,b,s)=>hinge(k,1,a,b,s), Z=(k,a,b,s)=>hinge(k,2,a,b,s)
 function add(id,parent,offset,angles,opts={}){
   const begin=dofs.length
   const p=parent?byName[parent]:null
   const body={id,parent:p,offset,first:begin,axes:[],chain:p?p.chain.slice():[],
     pos:v(),q:quat(),com:v(),velocity:v(),omega:v(),linearBias:v(),angularBias:v(),swing:!!opts.swing,pre:opts.pre,axisSign:opts.sign||1}
   for(const [key,ax,a,b,sign] of angles){
      const i=dofs.length
      const dof={name:id+'.'+key,body,i,ax,sign,angular:!!p||i>=3,
        worldAxis:v(),lo:a*rad,hi:b*rad}
      dofs.push(dof);slots[dof.name]=i
      body.axes.push(dof);body.chain.push(i)
   }
   nodes.push(body);byName[id]=body
   return body
 }
 // Joint envelopes are conservative controller limits. The coupled
 // limits below and in the motor solver act before these hard stops.
 add('pelvis',null,v(),[
    X('x',-Infinity,Infinity),Y('y',-Infinity,Infinity),Z('z',-Infinity,Infinity),
    Y('yaw',-Infinity,Infinity),X('pitch',-Infinity,Infinity),Z('roll',-Infinity,Infinity)])
 add('lumbar','pelvis',d.waist,[Y('twist',-14,14),X('flex',-17,26),Z('side',-15,15)])
 add('chest','lumbar',d.chest,[Y('twist',-29,29),X('flex',-15,25),Z('side',-22,22)])
 add('neck','chest',d.neck,[Y('twist',-31,31),X('flex',-23,30),Z('side',-20,20)])
 add('head','neck',d.head,[Y('twist',-44,44),X('flex',-31,36),Z('side',-20,20)])
 for(const side of ['R','L']){
   const s=side==='L'?1:-1
   add('clavicle'+side,'chest',d.sternum[side],[Y('reach',-26,42,-s),Z('rise',-16,37,s)])
   add('arm'+side,'clavicle'+side,d.collar[side],[X('flex',-49,166,-1),Z('out',-56,162,s),Y('twist',-87,101,s)],{swing:true,sign:s})
   add('fore'+side,'arm'+side,v(0,-d.upper),[X('flex',1.5,149,-1),Y('roll',-84,88,s)])
   add('hand'+side,'fore'+side,v(0,-d.lower),[Z('side',-28,34,s),X('flex',-62,66)],{pre:quat().setFromAxisAngle(basis[1],-s*d.palm)})
   add('thigh'+side,'pelvis',d.hips[side],[X('flex',-24,140,-1),Z('out',-26,63,s),Y('twist',-41,57,s)],{swing:true,sign:s})
   add('shin'+side,'thigh'+side,v(0,-d.thigh),[X('flex',0,148)])
   add('foot'+side,'shin'+side,v(0,-d.shin),[Y('turn',-19,23,s),X('pitch',-36,58),Z('bank',-19,24,s)])
 }
 function part(id,fraction,center,length,radius,width=radius){
   const node=byName[id],mass=fraction*d.mass/.9999
   const I=v(mass*(length*length+3*radius*radius)/12,
     mass*(radius*radius+width*width)/4,mass*(length*length+3*width*width)/12)
   Object.assign(node,{mass,center,localI:I,radius})
   parts.push(node)
 }
 // Segment fractions are based on de Leva's female reference set.
 // Partition the trunk and distribute the head/neck and shoulder girdle
 // fractions. Centres and radii are scaled to this character.
 part('pelvis',.139,v(0,.048),d.waist.length(),.098,.137)
 part('lumbar',.112,d.chest.clone().multiplyScalar(.42),d.chest.length(),.084,.096)
 part('chest',.1627,v(0,-.046,.009),.191,.092,.128)
 part('neck',.012,d.head.clone().multiplyScalar(.27),.075,.05)
 part('head',.0548,v(0,.015,.016),.213,.107,.099)
 for(const side of ['R','L']){
    part('clavicle'+side,.006,d.collar[side].clone().multiplyScalar(.51),d.shoulder,.036)
    part('arm'+side,.0255,v(0,-.56*d.upper),d.upper,d.upper*.22)
    part('fore'+side,.0138,v(0,-.456*d.lower),d.lower,d.lower*.19)
    part('hand'+side,.0056,v(0,-.062,.003),.132,.031)
    part('thigh'+side,.1478,v(0,-.361*d.thigh,-.006),d.thigh,d.thigh*.153)
    part('shin'+side,.0481,v(0,-.435*d.shin,-.016),d.shin,d.shin*.105)
    part('foot'+side,.0129,v(0,-.034,.061),.223,.053)
 }
 const dims=dofs.length
 const zeros=()=>new Float64Array(dims)
 const makeState=()=>({q:zeros(),v:zeros()})
 const root=nodes[0],com=v()
 // A spherical socket uses a rotation vector in its tangent plane and
 // one twist around the swung shaft. No XYZ Euler gimbal at 90 degrees.
 // The SO(3) left Jacobian supplies the true instantaneous moment arms.
 function fk(q){
   com.set(0,0,0)
   for(const node of nodes){
     const {parent:p,pos,q:r,axes:a,first:k}=node
     let i=0
     if(p){
       pos.copy(node.offset).applyQuaternion(p.q).add(p.pos)
       r.copy(p.q)
       if(node.pre)r.multiply(node.pre)
     }else{
       pos.fromArray(q);r.identity()
       for(const j of card)a[j].worldAxis.copy(basis[j])
       i=3
     }
     if(node.swing){
       const x=q[k]*a[0].sign,z=q[k+1]*a[1].sign,t=hypot(x,z)
       swing.set(x,0,z)
       const b=t<1e-4?.5-t*t/24:(1-cos(t))/(t*t)
       const h=t<1e-4?1/6-t*t/120:(t-sin(t))/(t*t*t)
       for(i=0;i<2;i++){
         const u=a[i],v=u.worldAxis.copy(basis[u.ax]).multiplyScalar(u.sign)
         cross.crossVectors(swing,v)
         v.addScaledVector(cross,b).addScaledVector(gg.crossVectors(swing,cross),h).applyQuaternion(r)
       }
       const f=t>.000001?sin(.5*t)/t:.5
       r.multiply(tmp.set(x*f,0,z*f,cos(.5*t)))
     }
     for(;i<a.length;i++){
       const {worldAxis,ax,sign}=a[i]
       worldAxis.copy(basis[ax]).multiplyScalar(sign).applyQuaternion(r)
       r.multiply(tmp.setFromAxisAngle(basis[ax],q[k+i]*sign))
     }
     node.com.copy(node.center).applyQuaternion(r).add(pos)
     com.addScaledVector(node.com,node.mass)
   }
   com.multiplyScalar(1/d.mass)
   return nodes
 }
 function joint(name,key){return slots[name+'.'+key]}
 function point(node,local,out=v()){
    return out.copy(local).applyQuaternion(node.q).add(node.pos)
 }
 function derivative(i,site,out=v()){
    const a=dofs[i]
    if(!a.angular)return out.copy(a.worldAxis)
    return out.subVectors(site,a.body.pos).cross(a.worldAxis).negate()
 }
 return {profile:d,nodes,parts,root,dofs,slots,byName,dims,zeros,makeState,joint,point,derivative,fk,com}
}
