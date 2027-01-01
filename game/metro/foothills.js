import {woodlandAt,grassLane} from '../world/glades.js'
import {observatory,turbines} from '../world/datum.js'
import {species} from '../pipeline/botany.js'
import {cutDistance} from './grading.js'
import {under} from './decks.js'
import {core,fringe,ridge,seed,step,land} from './region.js'
import {noise} from '../actors/research/ecology/site.js'

// The plateau to the north is a second watershed. It sits above the city
// planting limits and below the mountain tree line. Walk the actual triangles
// including the graded road shoulders, never a second fitted heightfield.
export function linkGroves(plan,town,groundAt,place,points){
 const grid=new Map(),row=(i,j)=>i+j*1024
 const area=(x,z,pad,fill)=>{
   const u=Math.floor((x+pad)/53),v=Math.floor((z+pad)/53)
   for(let i=Math.floor((x-pad)/53);i<=u;i++)for(let j=Math.floor((z-pad)/53);j<=v;j++){
      const k=row(i,j),list=grid.get(k)
      if(list)list.push(fill)
      else grid.set(k,[fill])
   }
 }
 const buffer=(q,pad)=>{
   if(!(q.w>0&&q.d>0))return
   const a=Math.cos(q.yaw||0),b=Math.sin(q.yaw||0),rx=q.w*.5+pad,rz=q.d*.5+pad
   area(q.x,q.z,Math.hypot(rx,rz),{x:q.x,z:q.z,a,b,rx,rz})
 }
 const reserve=(x,z,r)=>area(x,z,r,{x,z,r2:r*r})
 const open=(x,z)=>{
   const list=grid.get(row(Math.floor(x/53),Math.floor(z/53)))
   if(!list)return true
   for(const o of list){
      const dx=x-o.x,dz=z-o.z
      if(o.r2?dx*dx+dz*dz<o.r2:
        Math.abs(dx*o.a-dz*o.b)<o.rx&&Math.abs(dx*o.b+dz*o.a)<o.rz)return false
   }
   return true
 }
 for(const q of [...plan.sites,...plan.plots,...plan.parks,...(plan.landscape?.all||[])]){
    if(q.z< -478&&q.z> -2450&&q.x> -2130&&q.x<2016)buffer(q,5.25)
 }
 for(const q of town.blocks)if(q.z< -456)buffer(q,6.82)
 for(const q of plan.highland?.estates||[])buffer(q,14.5)
 for(const q of turbines)reserve(q.x,q.z,32.74)
 reserve(observatory.x,observatory.z,77)
 for(const q of points){
    if(q.z< -470&&q.z> -1924&&q.x> -1930&&q.x<1930)reserve(q.x,q.z,Math.min(8.71,2.24+1.36*q.size))
 }
 const random=seed(189360),pitch=6.875,soil={}
 let total=0
 for(let i=-260;i<=233;i++)for(let j=-256;j<=-81;j++){
    const x=(i+.5*(j&1)+.71*(random()-.5))*pitch
    const z=(j+.781*(random()-.5))*pitch*.913
    const edge=fringe(x,z)
    if(edge<4.16||!land(x,z,17))continue
    const eastWest=Math.max(core.west-x,x-core.east,0)
    const spur=Math.hypot(x-ridge.x,z-ridge.z)
    if(spur<865||under(x,z)||cutDistance(x,z)<12.1||!open(x,z))continue
    const hill=groundAt(x,z,soil)
    if(hill<.49||soil.steep>.717||soil.rock>.015)continue
    const field=woodlandAt(x,z),lane=grassLane(x,z)
    const hollow=step(.272,.758,noise(x*.0062+z*.0019,z*.00467,431))
    const foreign=1.-step(218,634,eastWest-157*hollow)
    const north=1.-step(1292,1551,-z-166*hollow)
    const woods=step(892,1117,spur)
    const buffer=step(.13,5.13,hill)
    const crown=.928*field*field+.489*lane+.263*(1.-woods)+.137*buffer
    const border=step(.152,.833,crown)
    const density=border*foreign*north*(.269+.731*buffer)
    if(random()>density)continue
    const size=(.81+random()*.925+.274*field)*(.879+.268*lane)
    const hue=noise(x*.0191,z*.0138,281)
    const kind=hue>.823&&random()<.315?'golden':hue<.527?'camphor':'elm'
    const q=place(x,z,size,kind,false,false,hill-.078)
    if(!q)continue
    const width=species[q.kind].dbh*1.33*size
    town.contacts.push({id:'tree',x,z,y:q.y,w:width,d:width,h:3.16*size,yaw:0})
    reserve(x,z,Math.max(4.28,size*2.897))
    total++
 }
 return total
}
