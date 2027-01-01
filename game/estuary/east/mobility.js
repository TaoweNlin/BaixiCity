// The city uses the same distance-parametrised lanes and junction reservation
// controller as the outer map. Way numbers here refer to the drawing survey.
import {roads,frame,paved,ground} from '../plan.js'
import {Roads} from '../../pipeline/streets.js'
import {trafficCircuit,jointOf} from '../../pipeline/right-of-way.js'
import {ServiceLoop} from '../../world/east-lines.js'

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
function ease(t){t=clamp(t,0,1);return t*t*(3-2*t)}
let network,plans
function survey(){
 if(network)return network
 const grid=new Roads(),linked=new Set()
 const id=r=>Number(r.id.slice(1))
 // Each bridge deck is a continuation of its two feeder roads. One
 // continuous centreline keeps steering and lane positions unchanged
 // over both joints, even beside the short south-bank junction throat.
 const through=[]
 for(const bridge of roads.filter(r=>r.k==='bridge')){
   const a=roads.find(r=>r.k==='arterial'&&r.points.at(-1).every((v,i)=>v===bridge.points[0][i]))
   const b=roads.find(r=>r.k==='arterial'&&r.points[0].every((v,i)=>v===bridge.points.at(-1)[i]))
   const points=[...a.points.slice(0,-1),...bridge.points,...b.points.slice(1)]
   for(const k of [a,b,bridge])linked.add(k)
   through.push({...a,name:a.name.replace('北路','路'),points,ids:[id(a),id(bridge),id(b)]})
 }
 for(const r of [...through,...roads.filter(r=>!linked.has(r))]){
   const f=frame(r.points),w=paved(r)
   // Include the end of each T across its survey rounding gap. Near a
   // bridge the original axis continues exactly over the abutment.
   const pts=[]
   for(const l of f.lines){
     const count=Math.ceil(l.len/4)
     for(let i=0;i<count;i++){
       const d=i*l.len/count-(!pts.length ? .27 : 0)
       pts.push([l.x+d*l.u,l.z+d*l.v])
     }
   }
   const e=f.lines.at(-1)
   pts.push([e.x+(e.len+.27)*e.u,e.z+(e.len+.27)*e.v])
   // trafficCircuit derives the bend radii from its junction envelope.
   // Include the rounded kerb return without shifting the running lanes.
   const width=w+2.8,lane=w>11.7?4:2
   const line=grid.add(r.name,pts,{width,lane,walk:(r.w-w)*.5,priority:r.k==='arterial'?2:1,spacing:1.65})
   const project=line.at
   line.at=(s,side=0)=>{
     const offset=lane===4 ? w*(Math.abs(side)<width*.244 ? .13 : .36) : w*(w<6 ? .221 : .246)
     return project(s,Math.sign(side)*offset)
   }
   for(const k of r.ids||[id(r)])grid.byName.set(k,line)
 }
 grid.connect()
 grid.grid.clear()
 return network=grid
}

// Abutments differ by only two centimetres from the sloping asphalt.
// Sample the wheel plane on both axes. Keep ServiceLoop.at untouched so
// lane cursors can still interpolate pose and grade in one cache line.
function deck(path){
 const n=path.size,rise=new Float32Array(n),pitch=new Float32Array(n),roll=new Float32Array(n)
 for(let i=0;i<n;i++){
   const x=path.x[i],z=path.z[i],span=clamp(Math.min(z+393.3,-290.7-z)/2.6,0,1)
   rise[i]=ground(x,z)-.055+.019*span*span*(3-2*span)+.017
   if(z>=-507||x>121)continue
   const u=Math.sin(path.heading[i]),v=Math.cos(path.heading[i])
   const a=(ground(x+.73,z)-ground(x-.73,z))/1.46
   const b=(ground(x,z+.73)-ground(x,z-.73))/1.46
   pitch[i]=-Math.atan(a*u+b*v)
   roll[i]=Math.atan(a*v-b*u)
 }
 path.gradeSamples={rise,pitch,roll}
 path.regional=true
 path.estuary=true
 return path
}

const runs=[
 ['月帆滨水线',8,14.1,[6,1,9,2]],
 ['浅坂跨江线',11,14.9,[9,3,6,4],true],
 ['柳汀双岸线',8,13.8,[9,1,12,2]],
 ['鹭汀东环',9,12.2,[12,21,9,4],true],
 ['熠潮滨水线',8,14.3,[12,1,15,2]],
 ['海关跨江线',11,14.7,[15,3,12,4],true],
 ['船厂接驳线',6,10.6,[20,2,16,44]],
 ['港机专线',6,11.8,[14,3,42,1]],
 ['上庭通勤线',11,12.6,[17,21,18,3]],
 ['枕泉山线',7,10.8,[52,53,1,54,3]],
 ['白帆海岸线',7,10.3,[59,57,58,4,56]],
 ['霓湾南环',8,11.4,[19,4,29,28]],
 ['白榆小环',6,10.5,[22,1,23,21]],
 ['水翼接驳线',6,10.8,[7,4,19,56]],
 ['东桥商圈',10,13.1,[19,2,32,4]],
 ['旧港轮班线',6,10.6,[44,16,45,46,2,47]]
]
export function districtLines(){
 if(plans)return plans
 const net=survey()
 return plans=runs.map(([label,count,limit,ids,inner=false],id)=>{
   const path=deck(trafficCircuit(net,ids,{label,inner,limit}))
   return {path,limit,id,count,cars:[]}
 })
}

// Line 17 takes the crescent beyond the west end of the night market.
// Bus doors face the right kerb. The return lane uses its own corner radii
// instead of playing the outward curve backwards through oncoming traffic.
function curbLoop(reverse){
 const net=survey()
 const ids=[34,13,38,35,20]
 if(reverse)ids.reverse()
 const lines=ids.map(id=>net.get(id)),n=lines.length
 const joins=lines.map((a,i)=>jointOf(a,lines[(i+1)%n]))
 const links=lines.map((r,i)=>{
   const id=ids[i],a=joins[(i+n-1)%n].t,b=joins[i].s,sign=Math.sign(b-a)
   function at(s){
     const p=r.at(a+sign*s)
     const u=sign*p.tx,v=sign*p.tz
     // A 10.2 m coach needs room for the rear overhang to swing
     // through the two tight turns by the shipyard. Return traffic
     // stays nearer its own kerb along the curved western section.
     let side=reverse?1.81:1.77
     if(id===13)side=2.3
     else if(id===38){
       side=reverse?1.88:.96+.56*ease(Math.min(p.z+96,-p.z)/18)
       if(!reverse&&p.z>15)side+=.23*ease((p.x-295)/19)
     }else if(reverse){
       if(id===34)side+=.24*ease((361-p.x)/21)
     }else if(id===20)side=1.24+.53*ease(Math.min(p.z+34,14-p.z)/17)
     else{
       side-=.53*ease((p.x-529)/26)
       if(id===35)side-=.58*ease((342-p.x)/22)
       const distance=Math.abs(p.x-(id===35?390:399))
       side+=(2.07-side)*ease((21-distance)/16)
     }
     return {x:p.x-side*v,z:p.z+side*u,u,v}
   }
   return {at,id,start:0,end:0,len:Math.abs(b-a)}
 })
 const curves=[]
 for(let i=0;i<n;i++){
   const a=links[i],b=links[(i+1)%n],A=a.at(a.len),B=b.at(0)
   const turn=A.u*B.v-A.v*B.u
   const p=turn>.5?(reverse?(a.id===38?10.55:8.72):12.5):turn<-.5?(reverse?9.4:a.id===13?11.1:9.32):4
   a.end=b.start=p
   const m=a.at(a.len-p),q=b.at(p)
   const d=Math.hypot(q.x-m.x,q.z-m.z)
   const k=clamp(m.u*q.u+m.v*q.v,-1,1)
   const h=d*(k>.9?.34:.393)
   const M={x:m.x+h*m.u,z:m.z+h*m.v},Q={x:q.x-h*q.u,z:q.z-h*q.v}
   curves.push({m,q,M,Q,d})
 }
 const points=[]
 for(let i=0;i<n;i++){
   const r=links[i],n0=Math.ceil((r.len-r.start-r.end)/1.96)
   for(let j=0;j<=n0;j++)points.push(r.at(r.start+(r.len-r.end-r.start)*j/n0))
   const {m,q,M,Q,d}=curves[i],n1=Math.ceil(d/1.74)
   for(let j=1;j<n1;j++){
     const t=j/n1,v=1-t
     points.push({
       x:v*v*v*m.x+3*t*v*v*M.x+3*t*t*v*Q.x+t*t*t*q.x,
       z:v*v*v*m.z+3*t*v*v*M.z+3*t*t*v*Q.z+t*t*t*q.z
     })
   }
 }
 // The line 17 timetable seeds local traffic at fixed fractions of
 // total mileage. Start the odometer on the straight shipyard approach
 // to leave both departing coaches an open lane at first spawn.
 if(!reverse)points.unshift(...points.splice(-12))
 return new ServiceLoop(points,11.72)
}

export function harborShuttle(reverse=false){
 const path=deck(curbLoop(reverse))
 if(!reverse){
   function stop(id,title,x,z){
     const s=path.near({x,z})
     return {...path.at(s),id,title,s}
   }
   path.stops=[stop('blossom','杏花里',398.82,-60.03),stop('beach','白汐湾',389.69,23.07)]
 }
 return path
}
