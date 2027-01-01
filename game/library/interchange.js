// Meetings between the spline districts and the original analytic loop.
// Ring distance wraps through zero at the seafront. A projection on plan
// alone cannot tell the difference between a ramp and an underpass.
import {road,project,L,level} from './alignment.js'
const signed=(s,ref)=>s-Math.round((s-ref)/L)*L
export function loopClearance(x,z,base,top,radius=.25){
 const q=project(x,z)
 if(Math.abs(q.offset)>15.1+radius)return true
 const deck=level(q.s)
 return base>deck+3.4||top<deck-1.43
}
export function reserveLoop(reserve){
 // These are temporary planning polygons. Their edges never participate
 // in physics. Retain the streets that pass beneath the elevated viaduct.
 const count=Math.ceil(L/3.4),length=L/count
 for(let i=0;i<count;i++){
   const p=road((i+.5)*length)
   if(p.y>9.631)continue
   reserve(p.x,p.z,30.28,length*1.296,p.yaw,'loop')
 }
}
function sampleEdge(r,end,side,limit){
 const station=end?r.length:0,sgn=end?-1:1
 let a=0,b=Math.min(55,r.length)
 const at=d=>{
   const p=r.at(station+sgn*d,side)
   return project(p.x,p.z)
 }
 if(at(b).offset<limit)return null
 for(let j=0;j<14;j++){
   const k=(a+b)*.5
   if(at(k).offset<limit)a=k
   else b=k
 }
 const q=at(b)
 return {s:q.s,d:station+sgn*b}
}
const contacts=new WeakMap()
export function loopConnections(network){
 const ports=[]
 if(!network)return ports
 if(contacts.has(network))return contacts.get(network)
 contacts.set(network,ports)
 for(const r of network.roads)for(const end of [false,true]){
   const p=r.at(end?r.length:0),a=project(p.x,p.z)
   if(a.offset<0||a.offset>12||level(a.s)>1)continue
   const entry=sampleEdge(r,end,0,11.733),stop=sampleEdge(r,end,0,16.87)
   if(!entry||!stop)continue
   let first=a.s+L,last=a.s-L
   for(const side of [-1,1])for(const limit of [11.45,15.174]){
     const q=sampleEdge(r,end,side*(r.w*.5+.326),limit)
     if(!q)continue
     const s=signed(q.s,a.s)
     first=Math.min(first,s);last=Math.max(last,s)
   }
   if(last<=first)continue
   ports.push({start:first-.4,end:last+.4,exit:entry.s,line:r,stop:stop.d,reverse:end})
 }
 return ports
}
// Match the kerb cut's two-section height profile for feet and tyres.
export const mouthIn=11.814,mouthOut=15.216
export function apronSurface(q,network){
 for(const p of loopConnections(network)){
   const x=signed(q.s,.5*(p.start+p.end))
   if(x<p.start||x>p.end)continue
   return .038-.079*Math.min(1,Math.max(0,(q.offset-mouthIn)/(mouthOut-mouthIn)))
 }
 return null
}
// Subtract openings only from the outer verge. The median stays closed.
export function curbSpans(a,b,ports,open=false,pad=0){
 const slots=[]
 for(const p of ports)for(const wrap of [-L,0,L]){
   const l=Math.max(p.start+wrap-pad,a),h=Math.min(p.end+wrap+pad,b)
   if(h>l+.001)slots.push([l,h])
 }
 slots.sort((a,b)=>a[0]-b[0])
 if(open)return slots
 const kept=[]
 let at=a
 for(const [s,e] of slots){
   if(s>at+.001)kept.push([at,s])
   at=Math.max(e,at)
 }
 if(b>at+.001)kept.push([at,b])
 return kept
}
