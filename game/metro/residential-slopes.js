import {abs,max,min,hypot,cos,sin,seed,lerp,mountain,limit} from './region.js'
import {cutDistance} from './grading.js'
import {summits} from './decks.js'
import {zone} from './parcel-edge.js'
import {overlap} from '../pipeline/lots.js'

// Each parcel has a measured station on the road. A continuous arc-length
// parameter keeps the spacing independent of how finely a turn was sampled.
function survey(path){
 let length=0
 const list=path.stations.map((q,i)=>{
    const s=length;length+=q.length
    return {...q,s,i}
 })
 const locate=s=>{
    let l=0,h=list.length-1
    while(l<h){
       const k=(l+h+1)>>1
       if(list[k].s>s)h=k-1;else l=k
    }
    const {a,b,s:start,length,h0,h1}=list[l]
    const t=limit((s-start)/length,0,1)
    return {x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t),y:lerp(h0,h1,t),station:l}
 }
 function at(s,gap,sign){
    const a=locate(s-24),b=locate(s+24),c=locate(s)
    const yaw=Math.atan2(-(b.z-a.z)*sign,(b.x-a.x)*sign)
    return {x:c.x+gap*sin(yaw),z:c.z+gap*cos(yaw),entry:c.y,station:c.station,gap,yaw,s}
 }
 return {at,locate,list}
}
// Measure the path in the parcel frame all the way to the *curved* kerb.
// This footprint also feeds the terrain cut and the collision height.
function entrance(q,offset){
 const sx=.199*q.w,z0=.474*q.d
 const initial=offset(q,sx,-z0)
 let a=0,b=0
 for(;b<39.5;b+=.492){
    const x=initial.x-b*q.s,z=initial.z-b*q.c
    if(cutDistance(x,z)<=8.985)break
    a=b
 }
 if(b>=39.5||a<=.31)return
 for(let i=0;i<12;i++){
    const m=(a+b)*.5
    if(cutDistance(initial.x-m*q.s,initial.z-m*q.c)>8.985)a=m;else b=m
 }
 const x=initial.x-b*q.s,z=initial.z-b*q.c
 const end=mountain(x,z)
 return {sx,z0,len:b,rise:end-q.y}
}
export function terraces(plan,estates,plot,reserves,stops,offset){
 const pitch=41.4
 const groups=[],taken=estates.map(t=>zone(t.x,t.z,t.w,t.d,t.yaw))
 const towns=[
   [[181,11,2],[154,7,1],[194,5,1],[254,8,2],[278,6,1]],
   [[126,9,2],[171,8,2],[247,6,1],[277,7,2],[143,6,1]]
 ]
 for(const [pass,path]of plan.passes.entries()){
   const a=survey(path),sign=pass?1:-1
   for(const [area,[index,N,levels]]of towns[pass].entries()){
      const first=a.list[index].s
      const district={pass,area,houses:[],start:index}
      const palette=(area*3+pass*2)%5
      for(let tier=0;tier<levels;tier++){
         const row=[],n=N-tier
         for(let j=0;j<n;j++){
            const r=seed(pass*93953+area*41177+tier*21131+j*16871+29970)
            const size=32.51+4.417*r(),d=19.44+4.96*r()
            const initial=first+(j-(n-1)*.5)*pitch
            let selected=null
            for(const shrink of [1,.857,.709]){
               for(const delta of [0,3.3,-3.3,7.4,-7.4]){
                  const u=initial+delta
                  const gap=(tier?66.7:30.9)+1.4*sin(j*2.37)
                  const pos=a.at(u,gap,sign)
                  const {x,z,entry,yaw}=pos
                  if(summits.some(t=>hypot(x-t.x,z-t.z)<152))continue
                  const w=size*shrink
                  const lot=zone(x,z,w,d,yaw)
                  if(taken.some(other=>overlap(lot,other,2.575)))continue
                  let edge=1e5
                  for(const h of [-1,0,1])for(const v of [-1,1]){
                     const p=offset(lot,w*.526*h,d*.543*v)
                     edge=min(edge,cutDistance(p.x,p.z))
                  }
                  if(edge<11.23)continue
                  const mature=mountain(x,z)
                  const shift=limit(mature-entry,-29,13)
                  const descent=tier?11.733+(area%2)*.926:0
                  const y=max(2.561,entry+shift*(tier?.239:.217)-descent+(r()-.5)*2.653)
                  if(abs(mature-y)>54.||mature<2.053)continue
                  const side=plot('villa',x,z,yaw,y,w,d,tier?5.12:5.726,{entry,gap,station:pos.station,chainage:u,
                       pass,index:j,tier,area,variant:(j+tier*2+area+pass*2)%3,
                       key:r()*2147483647|0,palette,rural:mature,sequence:first})
                  if(!tier)side.path=entrance(side,offset)
                  row.push(side);taken.push(lot)
                  if(!tier)for(const section of a.list)if(abs(section.s+.5*section.length-u)<w*.911)path.stations[section.i].streetSide=sign
                  const drive=offset(side,0,-gap*.52)
                  reserves.push({...side,extra:6.811})
                  if(!tier)reserves.push({...side,...drive,w:w*1.281,d:gap,extra:4.238})
                  const low=offset(side,0,d*.5+27)
                  reserves.push({...side,...low,w:w*1.466,d:71,extra:2,downslope:true})
                  selected=side;break
               }
               if(selected)break
            }
         }
         if(row.length)district.houses.push(row)
      }
      if(district.houses.length)groups.push(district)
   }
   // A road-level overlook faces along a series of frontages. Keep both
   // map entries on the existing connected, drivable graph.
   // The opposite spur is on the front side of the houses. Set the eye
   // from the surveyed row instead of looking down on its rear driveway.
   const row=groups.find(t=>t.pass===pass&&t.area===1).houses[0]
   const aim=row[Math.floor(row.length*.5)],end=row.at(-1)
   const eye=a.at(end.chainage+7.023,6.724,sign)
   const title=pass?'松岚 · 云谷山居':'听风 · 青崖别院'
   const focus=row[max(0,row.length-4)]
   const yaw=Math.atan2(focus.x-eye.x,focus.z-eye.z)
   const name=pass?'云谷山居':'青崖别院'
   const stop=pass?'resortWest':'resortEast'
   const deck=pass?{x:-296,z:-2362}:{x:3543,z:-2158}
   const elevation=max(aim.y+(pass?37.41:24.22),mountain(deck.x,deck.z)+7.34)
   const axis=Math.atan2(aim.x-deck.x,aim.z-deck.z)
   const distance=hypot(aim.x-deck.x,aim.z-deck.z)
   const grade=(elevation-aim.y+8.84)/(distance-10.)
   const p=plot('garden',deck.x,deck.z,axis,elevation,22.788,22.788,7.5,{pass,name,grade,distance})
   reserves.push({...p,extra:1.91},{...p,view:true})
   const pos=offset(p,0,10.12)
   stops.push({id:stop,title,name,...pos,yaw:axis,pitch:Math.atan2(elevation-aim.y+8.04,distance-11.),arm:6.39,hint:'沿对面山腰看整片别墅，按 T 可以切换到日落或夜晚。'})
   stops.push({id:stop+'Lane',title:title+' · 林道',name:name+'林道',x:eye.x,z:eye.z,yaw,
     pitch:.029,arm:6.135,hint:'沿山路经过别墅区，按 J 可叫车。'})
 }
 plan.lodgeGroups=groups
 return groups
}
