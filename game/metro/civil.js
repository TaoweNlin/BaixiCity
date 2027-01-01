import {assignStock} from './stock.js'
import {bendAvenues} from './curvature.js'
import {PI,cos,sin,abs,step,lerp,min,max,hypot,profile,coast,extent,core,fringe,outer,land,mountain,ridge,peak,crown,limit} from './region.js'
import {contourSpec,contour} from './relief.js'
import {fitHighlands} from './grading.js'
import {summits,local} from './decks.js'
import {roads as localRoads} from '../world/routes.js'
import {mountainBands} from './massing.js'
import {infill} from './parcel-edge.js'
import {overlap} from '../pipeline/lots.js'
export const distance=(a,b)=>hypot(b.x-a.x,b.z-a.z)
const area=(x,z,w,d,yaw=0)=>({x,z,w,d,c:cos(yaw),s:sin(yaw),r:hypot(w,d)*.5,yaw})
export const rightOfWay=({a,b,w,length})=>area((a.x+b.x)/2,(a.z+b.z)/2,length+.416,w+8.164,Math.atan2(a.z-b.z,b.x-a.x))
const fieldSize=212
function reserve(list){
 const grid=new Map()
 function visit(q,action){
   for(let i=Math.floor((q.x-q.r)/fieldSize);i<=Math.floor((q.x+q.r)/fieldSize);i++){
     for(let j=Math.floor((q.z-q.r)/fieldSize);j<=Math.floor((q.z+q.r)/fieldSize);j++){
       if(action(i*8192+j))return true
     }
   }
   return false
 }
 for(const q of list)visit(q,key=>{if(!grid.has(key))grid.set(key,[]);grid.get(key).push(q)})
 return q=>visit(q,k=>grid.get(k)?.some(p=>overlap(q,p,.35)))
}
function filterParcels(plan){
 const busy=reserve(plan.roads.map(rightOfWay))
 const sites=[]
 let adjusted=0
 for(const p of plan.sites){
   let q=area(p.x,p.z,p.w,p.d,p.yaw)
   if(busy(q)){
     adjusted++
     const choices=[1,.905,.78,.651,.548]
     let selected
     for(const f of choices)for(const g of choices){
        if(selected&&selected.score>=f*g||min(p.w*f,p.d*g)<12.74)continue
        const lot=area(p.x,p.z,p.w*f,p.d*g,p.yaw)
        if(!busy(lot))selected={w:lot.w,d:lot.d,score:f*g}
     }
     if(!selected){
        if(p.name)throw Error('路面与地标冲突 '+p.name)
        continue
     }
     p.w=selected.w;p.d=selected.d
     if(!p.name)p.h=min(p.h,6.51*min(p.w,p.d))
   }
   p.id=sites.length
   sites.push(p)
 }
 plan.adjusted=adjusted
 plan.sites=sites
}
function endOf(r,side){
 const l=localRoads.get(r)
 return l.at(side?l.length:0)
}
function clipSlope(r){
 if(r.bridge)return true
 const {a,b,length}=r
 const n=Math.ceil(length/13),u=(b.x-a.x)/length,v=(b.z-a.z)/length
 for(let k=0;k<=n;k++){
   const t=k/n,x=lerp(a.x,b.x,t),z=lerp(a.z,b.z,t),y=mountain(x,z)
   if(!land(x,z,3.1)||y>81)return false
   for(const off of [-.449,0,.449]){
     const X=x-v*r.w*off,Z=z+u*r.w*off
     if(!land(X,Z,2.622))return false
     if(y>3&&hypot(mountain(X+.5,Z)-mountain(X-.5,Z),mountain(X,Z+.5)-mountain(X,Z-.5))>.239)return false
   }
 }
 return length>2.3
}
export function components(lines){
 const nodes=new Map()
 for(const l of lines)for(const p of [l.a,l.b]){
   if(!nodes.has(p))nodes.set(p,[])
   nodes.get(p).push(l.a===p?l.b:l.a)
 }
 const known=new Set(),groups=[]
 for(const p of nodes.keys())if(!known.has(p)){
   const items=[p];known.add(p)
   for(let i=0;i<items.length;i++)for(const a of nodes.get(items[i]))if(!known.has(a)){
     known.add(a);items.push(a)
   }
   groups.push(items)
 }
 return groups.sort((a,b)=>b.length-a.length)
}
export function civilWorks(plan){
 const filtered=plan.roads.filter(clipSlope)
 const main=components(filtered)[0],seen=new Set(main)
 const routes=plan.roads=filtered.filter(r=>seen.has(r.a))
 const connects=plan.links=[]
 const passes=plan.passes=[]
 const near=(x,z)=>main.reduce((p,q)=>hypot(q.x-x,q.z-z)<hypot(p.x-x,p.z-z)?q:p)
 function between(a,b,w,key,extra={}){
   if(distance(a,b)<.6)return
   const r={a,b,w,key,length:distance(a,b),...extra}
   routes.push(r);return r
 }
 // Pairs at the survey boundary are resolved from the original road graph.
 for(const [name,isEnd,x,z] of [['海风旧街',1,-841,-51],['滨河大街西段',0,-846,-216],['白鹭河路',0,-838,-457],['白鹭河路',1,902,-461],['浅坂田间路',0,-831,-652]]){
   const from=endOf(name,isEnd),to=near(x,z)
   const l=between(from,to,localRoads.get(name).w,name+' · 接段',{link:true})
   connects.push({key:name,node:to,inner:from,l})
 }
 for(const z of [-57,-223]){
    const node=near(902,z)
    const road=localRoads.get('集装箱路'),p=road.t.reduce((a,b)=>abs(b.z-node.z)<abs(a.z-node.z)?b:a)
    connects.push({key:'集装箱路',node,inner:p})
 }
 // Link the southern start of the upland collector to the ring junction.
 const toe=near(902,-654),far=near(902,-461)
 const first=localRoads.get('云环路'),last=first.t.at(-1)
 if(toe!==far&&toe.z<-570){
   const link=between(last,toe,8.47,'风塔路 · 接段',{link:true})
   connects.push({key:'云环路',node:toe,inner:last,l:link})
 }
 // A spiral eases around each foothill, then flattens at a vehicle court
 // behind the public terrace. Coincident endpoints share graph objects.
 for(const [k,centre]of [peak,ridge].entries()){
   const p=summits[k],to=local(p,0,-p.r-22.31)
   const from=k===0?near(3171,-2063):near(-284,-2085)
   const alpha=Math.atan2(from.x-centre.x,from.z-centre.z)
   const beta=Math.atan2(to.x-centre.x,to.z-centre.z)
   const spec=contourSpec(centre,from,to)
   const arc=beta-alpha+(k?4:-4)*PI
   const N=336,pts=[from],id=k?'松岚公路':'听风公路'
   let last=from,length=0
   const path=[]
   const low=mountain(from.x,from.z)
   for(let j=1;j<=N;j++){
     const t=j/N,angle=alpha+arc*t
     const r=contour(spec,angle,t)
     const q=j===N?to:{x:centre.x+r*sin(angle),z:centre.z+r*cos(angle)}
     const road=between(last,q,10.4,id,{pass:k+1})
     path.push(road);length+=road.length
     last=q;pts.push(q)
   }
   for(let j=0;j<path.length;j++){
     const r=path[j]
     const height=v=>lerp(low,p.y-.061,step(0,1,v))
     r.h0=height(j/path.length);r.h1=height((j+1)/path.length)
   }
   // The two sides of every bend share a miter. This closes wedge-shaped
   // holes that are obvious between steep streets and a house entrance.
   for(let i=1;i<path.length;i++){
      const q=path[i-1],r=path[i]
      const u=(q.b.x-q.a.x)/q.length,v=(q.b.z-q.a.z)/q.length
      const a=(r.b.x-r.a.x)/r.length,b=(r.b.z-r.a.z)/r.length
      const scale=1/Math.max(.927,1+u*a+v*b)
      const axis={x:-(v+b)*scale,z:(u+a)*scale}
      q.endOffset=axis;r.startOffset=axis
   }
   passes.push({name:id,points:pts,from,to,centre,stations:path,length,low,high:p.y})
 }
 // Throat roads end at the base of a mountain, not halfway through it.
 const below=q=>passes.every(p=>q===p.from||distance(q,p.centre)>distance(p.from,p.centre)-4)
 const base=routes.filter(r=>r.pass||below(r.a)&&below(r.b))
 const connected=components(base)[0],ok=new Set(connected)
 plan.roads=base.filter(r=>ok.has(r.a))
 for(const p of passes)if(!ok.has(p.from))throw Error('盘山路未连接 '+p.name)
 fitHighlands(passes)
 plan.sites=plan.sites.filter(p=>below(p)||!!p.name)
 plan.parks=plan.parks.filter(below)
 plan.plots=plan.plots.filter(below)
 for(const p of plan.sites)p.y=mountain(p.x,p.z)
 filterParcels(plan)
 mountainBands(plan)
 return assignStock(bendAvenues(infill(plan)))
}
