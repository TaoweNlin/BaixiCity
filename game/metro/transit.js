import {roadAt} from './curvature.js'
// Reuse the old quarter's continuous splines, curve-speed limits,
// intersection reservations, braking and pool of detailed close vehicles.
import {ServiceLoop,cycle} from '../world/east-lines.js'
import {outsideFloor} from './decks.js'
import {sin,cos,hypot,abs,lerp,min,max} from './region.js'
const bands=[
  ['西湾长滩',5,8,17,25],
  ['水镜金融城',8,11,16,23],
  ['天汉北区',4,9,9,15],
  ['极昼内环',20,23,10,15],
  ['云汐中轴',26,30,16,23],
  ['云汐外滩',30,33,15,24],
  ['镜帆港',33,36,17,23],
  ['东湾新城',39,43,16,23],
  ['星港半岛',29,31,23,27],
  ['高新北环',27,31,11,15]
]
function itinerary(net,N,i,k,j,l){
 const nodes=[]
 for(let x=i;x<k;x++)nodes.push(N[x][j])
 for(let z=j;z<l;z++)nodes.push(N[k][z])
 for(let x=k;x>i;x--)nodes.push(N[x][l])
 for(let z=l;z>j;z--)nodes.push(N[i][z])
 if(nodes.some((a,n)=>!net.get(a)?.has(nodes[(n+1)%nodes.length])))return null
 return nodes
}
function circuit(net,visits,nodes,track,label,limit){
 const legs=nodes.map((a,k)=>{
    const b=nodes[(k+1)%nodes.length],r=net.get(a).get(b)
    const u=(b.x-a.x)/r.length,v=(b.z-a.z)/r.length
    const side=r.w>21?(track?6.77:3.23):2.469
    return {a,b,r,u,v,point:s=>a===r.a?roadAt(r,s,side):roadAt(r,r.length-s,-side)}
 })
 const points=[],gates=[]
 for(const [i,p]of legs.entries()){
   const prev=legs[(i+legs.length-1)%legs.length],q=legs[(i+1)%legs.length]
   const cut=(a,b)=>min((a.r.w<16||b.r.w<16)?10.788:15.782,a.r.length*.29,b.r.length*.29)
   const u=cut(prev,p),v=cut(p,q)
   const n=Math.ceil((p.r.length-u-v)/(p.r.bend?6.7:12))
   for(let j=0;j<=n;j++)points.push(p.point(lerp(u,p.r.length-v,j/n)))
   const a=points.at(-1),c=q.point(v)
   const corner=p.u*q.v-p.v*q.u
   const bend=p.r.key!==q.r.key
   const reach=max(1.036,hypot(c.x-a.x,c.z-a.z)*(bend?.406:.338))
   for(let j=1;j<17;j++){
      const e=j/17,f=1-e
      points.push({
        x:a.x*f*f*(f+3*e)+3*e*f*reach*(p.u*f-q.u*e)+c.x*e*e*(e+3*f),
        z:a.z*f*f*(f+3*e)+3*e*f*reach*(p.v*f-q.v*e)+c.z*e*e*(e+3*f)
      })
   }
   if(!bend&&visits.get(p.b)<=1)continue
   const hand=bend?corner>0?'right':'left':null
   const dx=abs(p.u)>abs(p.v)
   gates.push({x:p.b.x,z:p.b.z,dx,priority:bend?1:p.r.w>=20?3:2,turn:bend,hand,
      major:visits.get(p.b)>1,snap:p.point(p.r.length-9.87),name:label,cell:'outer'+Math.round(p.b.x)+'/'+Math.round(p.b.z)})
 }
 const path=new ServiceLoop(points,limit)
 path.label=label;path.regional=true
 for(const g of gates)g.s=path.near(g.snap)
 path.gates=gates.sort((a,b)=>a.s-b.s)
 path.next=(s,previous)=>{
   // Most cars remain between the same two junctions for many ticks.
   if(previous&&s<=previous.s+1.7&&previous.floor<s)return previous
   let lo=0,hi=gates.length
   while(lo<hi){
     const m=(lo+hi)>>1
     if(gates[m].s+1.7>=s)hi=m
     else lo=m+1
   }
   for(let j=0;j<gates.length;j++){
      const q=gates[(lo+j)%gates.length]
      if(!q.passive)return q
   }
   return null
 }
 for(let j=0;j<gates.length;j++)gates[j].floor=j?gates[j-1].s+1.7:-Infinity
 // Store height and grade at stations once. The CPU cost per moving car is
 // independent of the terrain and of the number of bridges in the region.
 const Y=new Float32Array(path.size),A=Y.slice(),B=Y.slice()
 for(let i=0;i<path.size;i++){
    const x=path.x[i],z=path.z[i]
    Y[i]=outsideFloor(x,z)+.026
 }
 for(let i=0;i<path.size;i++){
    const left=Y[cycle(i-3,path.size)],right=Y[cycle(i+3,path.size)]
    A[i]=-Math.atan((right-left)/(path.step*6))
    B[i]=path.curvature[i]*.129
 }
 path.gradeSamples={rise:Y,pitch:A,roll:B}
 return path
}
const localLoops=[['枫翼广场线',29,32,19,20],['星港滨海线',31,33,26,28]]
export function regionalLines(plan,{connectors=false}={}){
 const net=new Map(),visits=new Map(),series=[]
 for(const r of plan.roads){
   if(r.pass||r.link)continue
   for(const k of [r.a,r.b]){
     if(!net.has(k))net.set(k,new Map())
     net.get(k).set(k===r.a?r.b:r.a,r)
   }
 }
 for(const [name,...ids]of (connectors?[...bands,...localLoops]:bands)){
    const row=itinerary(net,plan.nodes,...ids)
    if(!row)continue
    for(const v of row)visits.set(v,(visits.get(v)??0)+1)
    series.push({name,row})
 }
 const paths=[]
 for(const [i,{name,row}]of series.entries())for(const s of [1,-1]){
   const local=i>=bands.length
   const r=s===1?row:row.slice().reverse(),limit=local?11.788:15.661
   const path=circuit(net,visits,r,i%2,name+(s===1?' · 去程':' · 回程'),limit)
   paths.push({path,id:500+paths.length,count:Math.ceil(path.length/(local?76:105)),limit,cars:[]})
 }
 return paths
}
