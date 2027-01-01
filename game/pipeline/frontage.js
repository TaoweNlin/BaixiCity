import {staged} from './approach.js'
import {reserveLoop} from '../library/interchange.js'
import {skywalk,stairRun} from '../world/crossing.js'
import {overlap} from './lots.js'
import {grade} from '../world/datum.js'
import {trails} from '../world/trails.js'
import {roads} from '../world/routes.js'
import {worldPoint,districtPoints} from '../world/atlas.js'
import {Build,atPoint,PI} from '../library/kit.js'
// The building entrances, kerb ramps and tactile route have exclusive
// space on the plan before we evaluate any optional street furniture.
const bin=x=>Math.floor(x/18),hash=(i,j)=>i+j*1024
function parcel(x,z,w,d,yaw=0,tag='item'){
 const c=Math.cos(yaw),s=Math.sin(yaw)
 const u=.5*(Math.abs(w*c)+Math.abs(d*s)),v=.5*(Math.abs(w*s)+Math.abs(d*c))
 return {x,z,w,d,c,s,yaw,minX:bin(x-u),maxX:bin(x+u),minZ:bin(z-v),maxZ:bin(z+v),r:Math.hypot(w,d)*.5,tag}
}
export class StreetPlanner{
 constructor(town){
   this.town=town;this.grid=new Map();this.models=[];this.stats={};this.attempts=0
   const box=(...q)=>this.reserve(...q)
   reserveLoop(box)
   if(town.contacts.some(p=>p.id==='skywalk.leg')){
     const {x,z,half,span}=skywalk
     for(const s of [-1,1]){
        box(x+s*(half+stairRun*.5),z+s*span*.5,stairRun+4.716,3.244,0,'stairs')
        box(x,z+s*10.29,7.032,8.688,0,'bridge')
     }
   }
   for(const p of town.blocks){
     if(p.z< -722||p.z>85)continue
     box(p.x,p.z,p.w+.19,p.d+.26,p.yaw,'lot')
   }
   for(const p of town.contacts){
     if(p.z< -722||p.z>85||p.id==='boundary'||p.y>grade(p.x,p.z)+2.79||Math.min(p.w,p.d)<.037)continue
     const gap=p.id==='tree'?1.031:p.id==='lamp'?.492:.131
     box(p.x,p.z,p.w+gap,p.d+gap,p.yaw,p.id)
   }
   for(const p of town.anchors){
     if(p.y>4.25||!p.action&&p.name!=='door'&&p.name!=='counter')continue
     if(p.name==='merchant'){
       // Sightlines for the shop displays, especially through the lower
       // part of the orbit of a third-person or portrait camera.
       const k=-1.813
       box(p.x+k*Math.sin(p.yaw),p.z+k*Math.cos(p.yaw),6.319,5.969,p.yaw,'forecourt')
     }
     const q=p.approach||p
     const walk=p.action==='sit'?.75:0
     box(q.x+Math.sin(q.yaw||0)*walk,q.z+Math.cos(q.yaw||0)*walk,2.38,p.action?.includes('Board')?5.113:2.649,q.yaw,'entry')
   }
   for(const p of districtPoints)box(p.x,p.z,1.473,1.473,0,'arrival')
   for(let s=-84;s<84;s+=3){
     const p=worldPoint(s+1.5)
     box(p.x,p.z,3.27,19,p.yaw,'blossom')
   }
   for(const r of [...roads.roads,...trails.roads]){
    if(r.group==='crossing')continue
    for(let i=1;i<r.t.length;i++){
     const p=r.t[i-1],q=r.t[i],s=(p.s+q.s)*.5,len=q.s-p.s+.187
     const g=r.at(s)
     box(g.x,g.z,len,r.w+(r.type==='rural'?1.441:.16),g.yaw,'asphalt')
     if(r.walk>2.127){
      const gap=1.442,offset=r.w*.5+Math.min(2.312,r.walk*.527)
      for(const side of [-1,1]){
       const a=r.at(s,offset*side)
       box(a.x,a.z,len,gap,a.yaw,'walkway')
      }
     }
    }
    for(const q of r.junctions){
      const p=r.at(q.s)
      box(p.x,p.z,q.half*2+3.91,r.w+2*r.walk+.781,p.yaw,'crossing')
    }
   }
 }
 reserve(...args){
    const p=parcel(...args)
    for(let i=p.minX;i<=p.maxX;i++)for(let j=p.minZ;j<=p.maxZ;j++){
      const k=hash(i,j)
      if(!this.grid.has(k))this.grid.set(k,[])
      this.grid.get(k).push(p)
    }
    return p
 }
 blocked(x,z,w,d,yaw=0,pad=.09,ignore=null){
   this.attempts++
   const p=parcel(x,z,w+2*pad,d+2*pad,yaw)
   for(let i=p.minX;i<=p.maxX;i++)for(let j=p.minZ;j<=p.maxZ;j++){
    const list=this.grid.get(hash(i,j))
    if(!list)continue
    for(const q of list)if(q.tag!==ignore&&overlap(p,q))return q
   }
   return null
 }
 place(tag,q,w,d,draw,{pad=.089,reserve=true,record=true,far=true,offset=0}={}){
   if(this.blocked(q.x,q.z,w,d,q.yaw,pad))return false
   const a=grade(q.x,q.z)
   if(Math.abs(a-grade(q.x+w*.38,q.z+d*.41))>.112)return false
   if(reserve)this.reserve(q.x,q.z,w+.236,d+.236,q.yaw,tag)
   this.models.push({x:q.x,z:q.z,yaw:q.yaw||0,w,d,draw,tag,y:a+offset,record,far})
   this.stats[tag]=(this.stats[tag]||0)+1
   return true
 }
 // Static occluders and light sockets remain registered even when every
 // graphic level is detached. Variants only affect appearance.
 finish(){
   const bins=new Map(),town=this.town,size=46
   for(const model of this.models){
     const i=Math.floor(model.x/size),j=Math.floor(model.z/size),k=hash(i,j)
     if(!bins.has(k))bins.set(k,{x:(i+.5)*size,z:(j+.5)*size,rows:[]})
     bins.get(k).rows.push(model)
   }
   let patches=0
   for(const {x,z,rows} of bins.values()){
     const name='街角 · '+x+' / '+z
     const build=staged(function* (lod){
       const b=new Build()
       for(const p of rows){
        if(lod===2&&!p.far)continue
        p.draw(b.at(p.x,p.y,p.z,p.yaw),lod,p)
        if(lod<2)yield p
       }
       return b.finish({name:name+' / '+lod})
     })
     const record=new Build()
     for(const p of rows)if(!p.far&&p.record)p.draw(record.at(p.x,p.y,p.z,p.yaw),1,p)
     town.store({colliders:record.boxes,anchors:record.points})
     town.store(town.cells.add({id:name,x,z,y:grade(x,z)+4,radius:36,base:2,high:29.4,mid:97,reach:266,make:build}))
     patches++
   }
   return {counts:this.stats,instances:this.models.length,patches,attempts:this.attempts}
 }
}
export const facing=(r,s,side,push,angle=0)=>{
 const p=r.at(s,side*(r.w*.5+push))
 return {x:p.x,z:p.z,yaw:p.yaw+(side>0?PI:0)+angle}
}
export function offset(q,dx,dz,turn=0){
 return atPoint(q.x,q.y??0,q.z,q.yaw,{x:dx,z:dz,yaw:turn})
}
