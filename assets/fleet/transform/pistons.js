import * as T from 'three'
import {U,group,joint,module,bilateral,link,ring,ball,V,lerp,mix,sat,soft} from './forge.js'
const y=new T.Vector3(0,1,0)
// Moving endpoint constraints. The metal barrels are fixed-width even when
// telescoping to follow a rotating wheel carrier or the outboard wing spar.
function ram(g,m,name,r){
 const h=group(g,name);h.userData.channel=true
 const line=joint(h,'铬杆',0,0).pivot,sleeve=joint(h,'滑套',0,0).pivot,cap=joint(h,'铰链',0,0).pivot
 const tube=(o,c,a,b,R,k=R)=>link(o,c,[0,-a,0],[0,-b,0],R*r,k*r,16)
 tube(line,m.mach,0,100,.59)
 tube(line,m.alu,20,96,.592)
 tube(sleeve,m.ink,0,100,1)
 tube(sleeve,m.anod,8,19,1.15)
 tube(sleeve,m.bore,74,86,1.05)
 tube(sleeve,m.brass,86,93,1.1)
 tube(sleeve,m.mach,95,100,1.081)
 link(sleeve,m.laser,[r*.94,-25,0],[r*.94,-69,0],r*.123,r*.123,8)
 for(let o of [h,cap]){
   ball(o,m.anod,[0,0,0],r*1.31)
   link(o,m.alu,[-r*1.39,0,0],[r*1.39,0,0],r*.75,r*.75,16)
   link(o,m.brass,[-r*1.49,0,0],[r*1.49,0,0],r*.55,r*.55,8)
 }
 return {h,line,cap,sleeve}
}
const local=(node,x,y,z)=>V(x,y,z).multiplyScalar(U).multiply(node.scale).applyQuaternion(node.quaternion).add(node.position)
function aim(r,a,b,w){
 const d=b.clone().sub(a),l=d.length()
 const {h,line,cap,sleeve}=r
 h.visible=w>.001&&l>.001
 if(!h.visible)return
 h.position.copy(a);h.quaternion.setFromUnitVectors(y,d.normalize())
 h.scale.set(w,1,w)
 line.scale.y=l/(100*U)
 cap.position.y=l
 sleeve.scale.y=Math.min(.82*l,.29+.33*l)/(100*U)
}
export function actuators(g,m){
 const h=module(g,'变形 · 连杆组')
 return [1,-1].map((s,i)=>({
   spar:ram(h,m,'翼尖拉杆 '+i,16),hub:ram(h,m,'轮轴收放器 '+i,15),
   truss:ram(h,m,'锁止销 '+i,8)
 }))
}
export function pistons(links,wheels,sea,wings,float,air){
 for(let i=0;i<2;i++){
   const {spar,hub,truss}=links[i],s=i?-1:1
   const wheel=wheels[i].hub
   const h=local(wheel,0,0,-s*(i?68:61))
   const a=V(i?827:379,397,-s*54).multiplyScalar(U)
   const load=soft(.04,.2,float)*(1-soft(.75,.973,float))
   aim(hub,a,h,load)
   const bow=sea.halves[i].bow,box=wings.pair[i].case
   let t=local(bow,-4,1,0),u=local(box,-57,9,114)
   const f=soft(.1,.28,air)*(1-soft(.86,1,air))
   t.z*=s;u.z*=s
   const elbow=V(539,387,s*152).multiplyScalar(U).lerp(u,soft(.21,.58,air))
   aim(spar,elbow,t,f)
   aim(truss,elbow.clone().add(V(54,-23,0).multiplyScalar(U)),t.clone().add(V(17,-10,0).multiplyScalar(U)),f)
 }
}

