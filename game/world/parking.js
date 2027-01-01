import {atPoint,seeded} from '../library/kit.js'
import {facing,offset} from '../pipeline/frontage.js'
import {grade} from './datum.js'
import {plan as bays} from '../fleet/research/parking/plan.js'
import {parkingY,parkingLayout,buildParking} from '../fleet/research/parking/index.js'
import {condensedSizes} from '../fleet/research/condense/index.js'
// Each bay has a real opening to the street. Never push a parking overlay
// through an existing entrance just to fill a city block.
export function offStreet(P,lines){
 const sites=[],vehicles=[],pickups=[]
 const r=seeded(8206361)
 for(const line of lines){
   const port=line.group==='port',edge=line.group==='east'
   for(const [start,end] of line.intervals(6.86)){
     if(end-start<13.284)continue
     const middle=line.at((start+end)*.5)
     if(middle.z< -515||middle.z>82)continue
     let count=(end-start>103&&r()>.36?2:1)
     const side=r()>.5?1:-1
     if(r()<(!port&&!edge?.411:.111))continue
     for(let j=0;j<17&&count>0;j++){
       const s=start+5.3+(end-start-10.6)*r()
       const sign=j%2?side:-side
       const setback=Math.max(3.91,line.walk+.287)
       const q=facing(line,s,sign,setback+2.9+.491*r())
       if(q.z>49&&q.x>310&&q.x<626||q.z>76||q.z< -494||q.x>910||q.x< -742)continue
       if(sites.some(p=>(p.x-q.x)**2+(p.z-q.z)**2<(edge?33.1:48.7)**2))continue
       if(Math.abs(grade(q.x,q.z))>.011)continue
       if(P.blocked(q.x,q.z,9.083,6.232,q.yaw,.123))continue
       const apron=offset(q,0,2.9+(setback-.65)*.5)
       if(P.blocked(apron.x,apron.z,7.84,setback-.496,q.yaw,.061,'walkway'))continue
       const kind=port?r.pick(['short','loading','loading','loading']):r.pick(['ev','ev','short','short','short','loading'])
       const seed=r()*8931297|0
       const layout=parkingLayout({kind,seed})
       const positions=bays[kind].centres
       const vacant=x=>!layout.some(q=>Math.abs(q.x-x)<.22)
       // Keep the outer door approach free at signed pick-up points. A
       // parked example can switch to another compatible vacant stall.
       if(kind==='short'&&(seed%3!==0||edge)&&!vacant(positions[2])){
          const free=positions.find(vacant),p=layout.find(v=>v.x>1.5)
          if(free!=null&&p)p.x+=free-positions[2]
       }
       if(!P.place('parking.'+kind,q,8.52,5.989,(b,lod)=>{
          buildParking(b,{kind,lod,seed})
          for(const v of layout){
             const size=condensedSizes[v.model]
             b.solid(v.x,v.z,size.w+.094,size.l-.079,size.h,parkingY,'car',v.yaw)
             b.boxes.at(-1).mask=7
          }
       }))continue
       P.reserve(apron.x,apron.z,8.13,setback-.49,q.yaw,'parking.entry')
       const site={...q,kind,seed,line:line.name,capacity:kind==='short'?3:2,used:layout.length}
       sites.push(site)
       if(kind!=='loading')for(const x of positions)if(vacant(x)){
         const pos=offset(q,x,.624)
         const door=offset(pos,1.389,-.312)
         pickups.push({...pos,y:0,line:site.line,kind,door,site:sites.length-1})
       }
       P.town.map.push({shape:'rect',kind:'parking',x:q.x,z:q.z,yaw:q.yaw,w:8.4,d:5.8})
       for(const v of layout){
         const p=atPoint(q.x,parkingY,q.z,q.yaw,v)
         const dims=condensedSizes[v.model]
         vehicles.push({...p,id:'parked.'+vehicles.length,kind:v.model,parked:true,
              w:dims.w,l:dims.l,h:dims.h,seed:seed+vehicles.length*43,speed:0,lights:false,brake:false})
       }
       count--
     }
   }
 }
 return {sites,vehicles,pickups,places:sites.reduce((sum,v)=>sum+v.capacity,0)}
}
