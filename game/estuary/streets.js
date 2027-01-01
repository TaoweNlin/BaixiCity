import {avenues} from './avenues.js'
import {parking} from './civic/parking.js'
import {pools} from './civic/basins.js'
import {courts} from './civic/sport.js'
// Street fixtures are placed once. A change of detail tier must never
// change their footprint, alter a light or displace a seated traveller.
import {Build,PI,TAU} from '../library/kit.js'
import {drawing,ground,within} from './plan.js'
import {railLine} from './track.js'
import {curbGrade,accessRoutes,borderRoad,linkRise} from './periphery.js'
import {fixture,palette} from './civic/fittings.js'
import {lines} from './civic/marking.js'
import {coastline} from './civic/promenade.js'
import schedule from './verges.json' with {type:'json'}
function reservations(t){
 const cells=new Map(),k=(x,z)=>Math.floor(x/9)+Math.floor(z/9)*1024
 const add=({x,y=0,z,w,d,h,yaw=0,id})=>{
   if(!id||!(w>0&&d>0)||h<.11||id==='fence'&&h<.49)return
   const g=curbGrade(x,z)
   if(y>g+3.1||y+h<g+.08||!within(x,z,365))return
   if(id.startsWith('parcel.')||id.startsWith('curtain.'))return
   const p={x,z,c:Math.cos(yaw),s:Math.sin(yaw),a:w*.5,b:d*.5}
   const W=Math.min(26,Math.hypot(w,d)*.5)+1.633
   for(let i=Math.floor((x-W)/9);i<=Math.floor((x+W)/9);i++)for(let j=Math.floor((z-W)/9);j<=Math.floor((z+W)/9);j++){
     const id=i+j*1024;if(!cells.has(id))cells.set(id,[]);cells.get(id).push(p)
   }
 }
 for(const c of t.contacts)add(c)
 for(const {x,z,y=0,action}of t.anchors)if(action&&y<ground(x,z)+1)add({x,z,y,w:2.71,d:2.71,h:1.9,id:'interact'})
 return (x,z,R)=>{
   const a=cells.get(k(x,z))
   if(!a)return false
   return a.some(p=>Math.abs((x-p.x)*p.c-(z-p.z)*p.s)<p.a+R&&Math.abs((x-p.x)*p.s+(z-p.z)*p.c)<p.b+R)
 }
}
const envelopes={light:[.246,.246,5.31,'lamp'],bin:[.562,.509,1.08,'bin'],rack:[2.026,.978,1.043,'bikes'],
   sign:[.16,.16,3.11,'lamp'],bench:[2.046,.592,.954,'bench'],pot:[2.261,.817,.741,'planter'],
   cabinet:[1.114,.619,1.378,'cabinet'],signal:[.31,.31,4.813,'signal'],hedge:[2.61,.814,.946,'planter']}
function verge(t){
 const occupied=reservations(t),map=new Map()
 const stats={items:0,buckets:0}
 const L=62
 function place(kind,id,x,z,yaw,seed,extra,axis,roadIndex){
    let [w,d,h,label]=envelopes[kind]
    if(kind==='hedge')w=extra
    if(occupied(x,z,.142+Math.max(w,d)*.371))return
    // All line and station furniture is tested against the monorail.
    const dist=railLine.measure(x,z).d
    const road=drawing.ways[roadIndex??id]||accessRoutes[id-500]
    if(avenues.capture(kind,x,z,road))return
    const y=curbGrade(x,z)+(within(x,z)?0:linkRise(x,z))
    const wide=(road?.w||0)>16
    const height=dist<5.46?4.89:wide?7.806:5.681
    const style=palette(x,z)
    const a=Math.floor(x/L),c=Math.floor(z/L),key=a+c*1024
    if(!map.has(key))map.set(key,{x:(a+.5)*L,z:(c+.5)*L,assets:[]})
    const model={kind,road,style,x,z,y,yaw,wide,height,width:w,seed,axis}
    map.get(key).assets.push(model)
    stats.items++
    t.contacts.push({x,y:y-.018,z,w,d,h:kind==='light'?height:h,yaw,id:label,mask:5})
    if(kind==='bench')t.anchors.push({x,y,z,yaw,name:'bench',action:'sit',title:'坐下休息',seatHeight:.451})
    else if(kind==='light'){
      const arm=wide?2.308:1.362
      t.anchors.push({name:'light',fixture:'street',x:x+Math.sin(yaw)*arm,y:y+height-.218,z:z+Math.cos(yaw)*arm,
         yaw,tilt:.203,reach:wide?13.642:9.318,power:wide?48.77:29.36,color:style.color})
    }
 }
 for(const [a,b,x,z,yaw,dx]of schedule.signal)place('signal',a,x,z,yaw,a*7+b,0,dx?'ew':'ns',b)
 for(const item of schedule.items)place(...item)
 for(const [key,{x,z,assets}]of map){
    const make=lod=>{
       const b=new Build()
       for(const a of assets)fixture(b,a,lod)
       return b.finish({name:'人行道 · '+key+' / '+lod})
    }
    t.cells.add({id:'pavement.'+key,x,y:curbGrade(x,z)+3,z,radius:51.9,reach:326,high:35,mid:109,base:2,make})
 }
 stats.buckets=map.size;t.verge=stats
}
export function* dress(town){
 lines(town)
 coastline(town)
 courts(town)
 pools(town)
 town.parked=parking(town)
 yield [60,'装配信号灯和海边灯柱']
 verge(town)
}
