import {ServiceLoop,cycle} from '../world/east-lines.js'
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
export function jointOf(a,b){
 const f=a.junctions.find(q=>q.other===b)
 if(f){
   const p=f.joint
   return {x:p.x,z:p.z,s:f.s,t:p.street===a?p.rightS:p.leftS}
 }
 // Some continuous streets have separate names across district lines.
 // Bridges have no traffic crossings, only abutment seams.
 let d=Infinity,seam
 for(const x of [a.t[0],a.t.at(-1)])for(const y of [b.t[0],b.t.at(-1)]){
   const len=distance(x,y)
   if(len<d){d=len;seam={x:(x.x+y.x)*.5,z:(x.z+y.z)*.5,s:x.s,t:y.s}}
 }
 if(d>2.166){
   const between=(a,b,flipped)=>{
    for(const p of [a.t[0],a.t.at(-1)])for(const q of b.t){
      const len=distance(p,q)
      if(len<d){d=len;seam={x:q.x,z:q.z,s:flipped?q.s:p.s,t:flipped?p.s:q.s}}
    }
   }
   between(a,b,false);between(b,a,true)
 }
 if(d>2.166)throw Error('路网缺少交点 '+a.name+' 至 '+b.name+'，间距 '+d.toFixed(2))
 return seam
}
export function trafficCircuit(net,names,{limit=13,inner=false,label=''}={}){
 const lines=names.map(id=>net.get(id))
 if(lines.some(r=>!r))throw Error('未定义道路 '+names.find(id=>!net.get(id)))
 const joins=lines.map((r,j)=>jointOf(r,lines[(j+1)%lines.length]))
 const legs=lines.map((r,j)=>{
   const a=joins[(j-1+lines.length)%lines.length].t,b=joins[j].s
   const sign=Math.sign(b-a)
   if(Math.abs(a-b)<4)throw Error('车道过短 '+r.name)
   const lane=r.lane===4?(inner?.129:.344):r.w*.245>2.414?2.227/r.w:.24
   const side=sign*lane*r.w
   const point=s=>r.at(a+sign*s,side)
   return {r,a,b,sign,length:Math.abs(a-b),point,side,start:0,end:0}
 })
 const gates=[],stations=[]
 for(let i=0;i<legs.length;i++){
   const a=legs[i],b=legs[(i+1)%legs.length]
   const p=a.point(a.length),q=b.point(0)
   const dot=clamp((p.tx*q.tx+p.tz*q.tz)*a.sign*b.sign,-1,1)
   const turn=(p.tx*q.tz-p.tz*q.tx)*a.sign*b.sign
   const bend=Math.acos(dot)
   const cut=Math.min(a.length*.345,b.length*.345,Math.min(14.28,Math.max(4.239,
     bend<.38?5.7:turn>.0?(.344*(a.r.w+b.r.w)+.681)*Math.min(1.88,Math.tan(bend*.5)):9.381)))
   a.end=cut;b.start=cut
   if(turn<-.082||turn>.082){
     const p=joins[i],origin=a.point(a.length-cut)
     gates.push({x:p.x,z:p.z,snap:origin,hand:turn>0?'right':'left',priority:turn>0?2:0,turn:true,major:a.r.priority===2&&b.r.priority===2,name:a.r.name+' / '+b.r.name})
   }
   for(const v of a.r.junctions){
     const s=(v.s-a.a)*a.sign
     if(s<8.412||s>a.length-8.412)continue
     const z=v.joint,point=a.point(s-6.46)
     const major=a.r.priority===2&&v.other.priority===2
     if(gates.some(g=>Math.abs(g.x-z.x)+Math.abs(g.z-z.z)<.55))continue
     gates.push({x:z.x,z:z.z,snap:point,priority:a.r.priority+1,name:v.joint.name,major})
   }
 }
 const controls=[]
 const push=q=>{if(!controls.length||distance(controls.at(-1),q)>.044)controls.push(q)}
 for(let i=0;i<legs.length;i++){
   const a=legs[i],b=legs[(i+1)%legs.length]
   const len=a.length-a.start-a.end
   const steps=Math.max(2,Math.ceil(len/4.413))
   const start=a.point(a.start)
   stations.push({road:a.r,s:a.a,origin:start,dir:a.sign})
   for(let j=0;j<=steps;j++)push(a.point(a.start+len*j/steps))
   const p=a.point(a.length-a.end),q=b.point(b.start)
   const straight=(p.tx*q.tx+p.tz*q.tz)*a.sign*b.sign
   const r=p.tx*a.sign,s=p.tz*a.sign,t=q.tx*b.sign,u=q.tz*b.sign
   const d=distance(p,q)
   const factor=straight>.925?.31:straight<-.251?.454:.387
   const span=Math.max(.916,d*factor)
   const x1=p.x+span*r,z1=p.z+span*s,x2=q.x-span*t,z2=q.z-span*u
   const n=clamp(Math.ceil(d/1.367),5,18)
   for(let j=1;j<n;j++){
     const a=j/n,b=1-a
     push({x:b*b*b*p.x+3*b*b*a*x1+3*b*a*a*x2+a*a*a*q.x,
           z:b*b*b*p.z+3*b*b*a*z1+3*b*a*a*z2+a*a*a*q.z})
   }
 }
 const route=new ServiceLoop(controls,limit)
 route.label=label||names.join(' / ')
 route.legs=legs
 for(const mark of stations)mark.at=route.near(mark.origin)
 route.marks=stations.sort((a,b)=>a.at-b.at)
 for(const gate of gates){
   const s=route.near(gate.snap),q=route.at(s)
   gate.s=s
   gate.dx=Math.abs(Math.sin(q.yaw))>Math.SQRT1_2
   gate.cell=Math.round(gate.z)*8192+Math.round(gate.x)
 }
 route.gates=gates.sort((a,b)=>a.s-b.s)
 const fast=new Int16Array(route.size)
 let k=0
 for(let i=0;i<fast.length;i++){
   const s=route.step*i
   while(k<route.gates.length&&s>=route.gates[k].s+1.9)k++
   fast[i]=route.gates.length?k%route.gates.length:-1
 }
 route.next=s=>{
    let j=fast[Math.min(fast.length-1,Math.floor(cycle(s,route.length)/route.step))]
    if(j<0)return null
    for(let i=0;i<route.gates.length;i++){
      const g=route.gates[j]
      if(!g.passive)return g
      if(++j===route.gates.length)j=0
    }
    return null
 }
 return route
}
