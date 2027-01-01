import {bakeContactCloud,bindContactCloud} from '@arcforge2/animation/baked'

const cache=new WeakMap()
export function contactPlan(rig,rows){
 let chart=cache.get(rows)
 if(!chart){
   chart=bakeContactCloud(rows)
   cache.set(rows,chart)
 }
 const cloud=bindContactCloud(chart,key=>{
   const bone=rig.map[key]
   // The compiled path projects directly from the current pose slab. Only
   // the scalar override path needs this exact Matrix4 in the JS hierarchy.
   bone.probe=true
   return {matrix:(bone.pose??bone.matrix).elements,origin:bone.template??bone.rest,scale:bone.fit,index:bone.id}
 })
 return {cloud,probes:new Float64Array(28)}
}
export function deform(plan,side){plan.cloud.deform(side)}
function sphere(data,at,s,p,r){
 data[at]=s*p.x;data[at+1]=p.y;data[at+2]=p.z;data[at+3]=r
}
export function contacts(plan,s,fit,elbow,wrist,forward,point){
 const {probes,cloud}=plan,margin=fit?0:.003
 sphere(probes,0,s,elbow,fit?.071:.062)
 sphere(probes,4,s,point.copy(elbow).lerp(wrist,.58),fit?.093:.082)
 sphere(probes,8,s,point.copy(elbow).lerp(wrist,.36),fit?.091:.076)
 sphere(probes,12,s,point.copy(elbow).lerp(wrist,.77),fit?.078:.071)
 sphere(probes,16,s,wrist,.046+margin)
 sphere(probes,20,s,point.copy(wrist).addScaledVector(forward,.077),.049+margin)
 sphere(probes,24,s,point.copy(wrist).addScaledVector(forward,.138),.049+margin)
 return cloud.query(probes,-.014)
}
