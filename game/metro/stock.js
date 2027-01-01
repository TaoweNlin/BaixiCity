import {siteBuildings} from './siting.js'
import {seed} from './region.js'

// A block is a mix of uses. Proximity to a financial peak, port, rail
// district or seafront changes the mix without turning the ward into one
// residential or corporate kit. Codes refer to the metre grids in profiles.
const fabric={
   homes:[28,29,35,36,4,28,35,29,36,39],
   hotel:[34,39,31,14,34,39,35,29],
   masonry:[31,32,31,32,3,12,15,26,32],
   brick:[30,30,5,17,34,30,12],
   metal:[33,38,37,38,33,11,13,19],
   mill:[37,30,37,33,5,38,17],
   glass:[0,1,2,6,7,16,18,20,20,21,22,23,24,25,27]
}
const use=['homes','hotel','masonry','brick','metal','mill','glass']
const civic=new Set([6,8,9,12]),finance=new Set([0,1,4,10]),coast=new Set([3,5,11,13,14])
function mix(q){
 if(q.h>86){
   if(finance.has(q.ward))return [14,12,21,4,15,0,34]
   if(coast.has(q.ward))return [29,25,12,3,10,0,21]
   if(civic.has(q.ward))return [23,8,30,5,16,0,18]
   return [26,12,13,7,24,0,18]
 }
 if(q.h>47){
   if(coast.has(q.ward))return [39,18,11,7,8,7,10]
   if(finance.has(q.ward))return [21,13,24,11,13,3,15]
   return [34,8,19,10,12,10,7]
 }
 if(q.arcade)return [36,10,14,27,6,5,2]
 if(q.ward===15||q.ward===7||q.ward===11)return [22,5,12,21,11,27,2]
 return [44,6,13,21,7,7,2]
}
function pick(q,random){
 const list=mix(q)
 let sample=random()*100
 for(let i=0;i<use.length;i++)if((sample-=list[i])<0)return use[i]
 return use[0]
}
const unique={
  deco:31,halo:23,garden:35,loom:33,arc:32,stadium:37,wave:38,beacon:32,
  keel:23,shell:39,twins:20,cylinder:21,twist:24,sail:22,yacht:26
}
export function assignStock(plan){
 const stats={total:0,high:0,uses:{},sky:{},highGlazed:0}
 const blocks=new Map()
 for(const q of plan.sites){
    if(q.name){
       if(unique[q.style]!=null)q.skinCode=unique[q.style]
       continue
    }
    const r=seed(q.seed^0x6d2b79f5)
    const key=q.plot??(Math.floor(q.x/86)+Math.floor(q.z/86)*183)
    let context=blocks.get(key)
    if(!context)blocks.set(key,context={previous:'',last:'',cladding:[]})
    let role=pick(q,r)
    for(let k=0;k<3&&(role===context.last&&role===context.previous||role==='glass'&&context.last==='glass');k++)role=pick(q,r)
    const family=fabric[role]
    let finish=r.pick(family)
    for(let k=0;k<6&&context.cladding.includes(finish);k++)finish=r.pick(family)
    q.stock=role;q.skinCode=finish
    q.design=(r()*2147483647)|0
    context.previous=context.last;context.last=role
    context.cladding.push(finish);if(context.cladding.length>3)context.cladding.shift()
 }
 siteBuildings(plan.sites)
 for(const q of plan.sites){
    if(q.name)continue
    const role=q.stock
    stats.total++;stats.uses[role]=(stats.uses[role]||0)+1
    if(q.h>=100){
       stats.sky[role]=(stats.sky[role]||0)+1;stats.high++
       if(role==='glass')stats.highGlazed++
    }
 }
 plan.stock=stats
 return plan
}
