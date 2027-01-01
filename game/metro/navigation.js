import {beyond} from '../estuary/route.js'
import {roadAt} from './curvature.js'
// Sparse road routing for the metropolitan scale. The old town retains
// its fine pedestrian raster. Only one gateway crosses between the two.
import {outer,limit,hypot,lerp} from './region.js'
import {summits,lifts} from './decks.js'
const cache=new WeakMap()
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z)
export const atop=p=>lifts.find(q=>p.id===q.deck.id||Math.abs(p.y-q.deck.y)<12&&gap(p,q.deck)<q.deck.r+(q.deck.span||0)+2)||null
const compact=v=>Math.round(v*100)/100
const flat=p=>({x:p.x,z:p.z,surface:p.surface??3})
// Attach endpoints to the continuous segment. Snapping to crossroads alone
// would route a trip of a few metres to the end of the block and back.
function nearest(plan,p){
 let best=null,D=Infinity
 for(const r of plan.roads){
    const {a,b,length:L}=r
    const t=limit(((p.x-a.x)*(b.x-a.x)+(p.z-a.z)*(b.z-a.z))/(L*L),0,1)
    const {x,z}=roadAt(r,t*r.length)
    const d=(p.x-x)**2+(p.z-z)**2
    if(d<D){D=d;best={a,b,r,t,x,z}}
 }
 return best
}
function roadNet(plan){
 if(cache.has(plan))return cache.get(plan)
 const links=new Map()
 for(const r of plan.roads){
   for(const p of [r.a,r.b]){
      if(!links.has(p))links.set(p,[])
      links.get(p).push([p===r.a?r.b:r.a,r.bend?.arcLength??r.length,r.w,r])
   }
 }
 cache.set(plan,links);return links
}
function solve(plan,p,mode){
 const queue=[],prev=new Map(),cost=new Map(),links=roadNet(plan)
 const length=(len,w)=>mode==='free'?len:len*(w>=20?.876:w<=9?1.097:1.)
 const offer=(a,b,m)=>{
   if(cost.has(b)&&cost.get(b)<=m)return
   cost.set(b,m);prev.set(b,a)
   let i=queue.length
   while(i>0){
     const k=(i-1)>>1
     if(queue[k][0]<=m)break
     queue[i]=queue[k];i=k
   }
   queue[i]=[m,b]
 }
 const from=nearest(plan,p)
 offer(null,from.a,length(from.t*from.r.length,from.r.w))
 offer(null,from.b,length((1-from.t)*from.r.length,from.r.w))
 let count=0
 while(queue.length){
   const [value,u]=queue[0],q=queue.pop()
   if(queue.length){
      let i=0
      for(let k=1;k<queue.length;k=2*i+1){
         if(k+1<queue.length&&queue[k+1][0]<queue[k][0])k++
         if(queue[k][0]>=q[0])break
         queue[i]=queue[k];i=k
      }
      queue[i]=q
   }
   if(value!==cost.get(u))continue
   count++
   for(const [v,d,w] of links.get(u))offer(u,v,value+length(d,w))
 }
 // Insert curve knots after graph search. The number and identity of
 // junctions and the sparse Dijkstra frontier are unchanged.
 function follow(path){
    const out=[path[0]]
    for(let i=1;i<path.length;i++){
       const a=path[i-1],b=path[i]
       const r=a.r??b.r??links.get(a)?.find(e=>e[0]===b)?.[3]
       if(r?.bend){
          const t=p=>p===r.a?0:p===r.b?1:p.r===r?p.t:null
          const l=t(a),h=t(b)
          if(l!=null&&h!=null){
             const d=h>l?1:-1,n=r.bend.n
             for(let j=d>0?Math.floor(l*n)+1:Math.ceil(l*n)-1;d*(h*n-j)>.0001;j+=d)out.push(roadAt(r,j*r.length/n))
          }
       }
       out.push(b)
    }
    return out
 }
 const trace=(u,end)=>{
   const points=end?[end]:[]
   for(;u;u=prev.get(u))points.push(u)
   points.push(from)
   return follow(points.reverse())
 }
 function finish(p){
   const to=nearest(plan,p)
   if(to.r===from.r)return follow([from,to])
   const a=cost.get(to.a)+length(to.t*to.r.length,to.r.w)
   const b=cost.get(to.b)+length((1-to.t)*to.r.length,to.r.w)
   return trace(a<b?to.a:to.b,to)
 }
 return {finish,trace,cost,count}
}
function roadwalk(q,plan){
 const mountain=summits.find(p=>gap(q,p)<p.r+2)
 if(!mountain)return []
 return [q,mountain,plan.passes[summits.indexOf(mountain)].to]
}
function packagePath(row,a,b,mode,t,visits,lift){
 const points=[]
 for(const p of row)if(!points.length||gap(p,points.at(-1))>.04)points.push(flat(p))
 if(!points.length)return null
 let len=0
 for(let j=points.length-1;j>=0;j--){
   const p=points[j],q=points[j+1]
   if(q)len+=gap(p,q)
   p.remaining=compact(len)
 }
 return {length:compact(len),points,mode,lift,regional:true,
    startGap:compact(gap(a,points[0])),endGap:compact(gap(b,points.at(-1))),duration:compact(performance.now()-t),visits,cells:points.length}
}
export async function navigate(plan,start,dest,mode,local){
 const t=performance.now(),topA=atop(start),topB=atop(dest)
 if(topA&&topA===topB)return packagePath([start,dest],start,dest,mode,t,0,null)
 const lift=topA?'down':topB?'up':null
 const a=topA?.entry??start,b=topB?.entry??dest
 const enter=beyond(a.x,a.z),leave=beyond(b.x,b.z)
 const edgeA=mode==='free'&&enter?roadwalk(a,plan):[]
 const edgeB=mode==='free'&&leave?roadwalk(b,plan):[]
 const src=edgeA.at(-1)||a,dst=edgeB.at(-1)||b
 const tree=solve(plan,enter?src:dst,mode)
 let path,visits=tree.count
 if(enter&&leave){
    path=tree.finish(dst)
 }else{
    // Do not allocate a multi-kilometre raster. Rank the eight junctions
    // using the real network cost, then solve on foot inside the old town.
    const central=enter?b:a
    const weight=q=>tree.cost.get(q.node)+gap(q.inner,q.node)+gap(q.inner,central)*1.212
    const choices=plan.links.filter(k=>tree.cost.has(k.node)).sort((u,v)=>weight(u)-weight(v))
    for(const gate of choices){
       const block=await local(gate.inner,central,mode)
       if(!block)continue
       const outerSteps=tree.trace(gate.node,gate.l?gate.inner:null)
       path=[...outerSteps,...(gate.leg||[]),...block.points]
       visits+=block.visits||0
       if(!enter)path.reverse()
       break
    }
    if(!path)return null
 }
 if(topA)edgeA.unshift(topA.exit,topA.entry)
 if(topB)edgeB.unshift(topB.exit,topB.entry)
 const rows=[...edgeA,...path,...edgeB.reverse()]
 const pathInfo=packagePath(rows,a,b,mode,t,visits,lift)
 if(pathInfo)pathInfo.originDeck=topA?.deck.id
 return pathInfo
}
