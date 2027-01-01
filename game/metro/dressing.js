import {borderRoad} from '../estuary/periphery.js'
import {treeGrill} from '../library/detail.js'
import {Build,seeded} from '../library/kit.js'
import {bunch} from '../library/attractors.js'
import {dressCurb,prepareCurb} from '../library/curbside.js'
import {fringe,mountain,land} from './region.js'
import {under} from './decks.js'
import {roadAt} from './curvature.js'
const {sin,cos,abs,min,max,hypot,floor}=Math
const key=(x,z)=>floor(x/16)+floor(z/16)*1024
// Reserve a clear strip inside every pavement. The outside 1.48 m is the
// furnishing zone. The inner edge only accepts groups next to a shop wall
// when there is a separate forecourt. No overhang onto a crossing.
export function streetGroups(town,plan,trees,poles,doors){
 prepareCurb()
 const contacts=town.contacts,clusters=[],cells=new Map(),hash=new Map(),pockets=new Map()
 const stats={door:0,pit:0,pole:0,drain:0,items:0,clusters:0,types:{},narrowest:4}
 function index(o){
   if(o.y>17||o.d<=0||o.w<=0||o.h<.052||o.id==='boundary'||o.w+o.d>361)return
   if(fringe(o.x,o.z)<-8)return
   const c=cos(o.yaw||0),s=sin(o.yaw||0)
   const a={x:o.x,z:o.z,w:.5*o.w,d:.5*o.d,c,s}
   const w=abs(c)*a.w+abs(s)*a.d+1.28,d=abs(c)*a.d+abs(s)*a.w+1.28
   for(let x=o.x-w;x<=o.x+w+16;x+=16)for(let z=o.z-d;z<=o.z+d+16;z+=16){
      const k=key(x,z)
      if(!hash.has(k))hash.set(k,[])
      hash.get(k).push(a)
   }
 }
 function clear(o){
    const list=hash.get(key(o.x,o.z));if(!list)return true
    const r=o.radius+.088
    for(const v of list){
       const dx=o.x-v.x,dz=o.z-v.z
       const u=max(0,abs(dx*v.c-dz*v.s)-v.w),w=max(0,abs(dx*v.s+dz*v.c)-v.d)
       if(u*u+w*w<r*r)return false
    }
    return true
 }
 for(const c of contacts)index(c)
 for(const p of town.anchors)if(p.action)index({...p,w:3.24,d:3.24,h:2})
 for(const o of plan.landscape.actors)index(o)
 const shade=[]
 for(const o of trees){
   if(o.wild||o.old||o.y>9)continue
   const d=.814*min(1.54,o.size)
   index({x:o.x,y:o.y,z:o.z,w:d,d,h:3})
   if(o.seed%5===0)shade.push(o)
 }
 for(const o of poles)index({x:o.footX,z:o.footZ,y:0,w:.48,d:.48,h:2})
 function add(o){
   const k=floor(o.x/92)+512*floor(o.z/92)
   if(!cells.has(k))cells.set(k,{x:(floor(o.x/92)+.5)*92,z:(floor(o.z/92)+.5)*92,rows:[]})
   cells.get(k).rows.push(o)
 }
 function pack(a){
    if(fringe(a.x,a.z)<24||!land(a.x,a.z,9)||mountain(a.x,a.z)>5.81)return
    const sector=key(a.x,a.z)
    for(const q of pockets.get(sector)||[])if((q.x-a.x)**2+(q.z-a.z)**2<16.23**2)return
    const shop=a.type==='door',sign=sin(a.yaw),front=cos(a.yaw)
    const row=bunch(a,(p,u,v)=>{
       if(!clear(p)||borderRoad(p.x,p.z,p.radius+.57,true))return false
       const r=under(p.x,p.z)
       if(shop){
          // The anchor is next to a portal. Do not place across the door.
          const entry=a.entry
          if(abs(entry+u)<1.48+p.radius||abs(entry+u)+p.radius>a.w*.5-.23)return false
          if(r&&r.edge<4.616+p.radius)return false
       }else{
          if(!r||r.r!==a.road||r.s<15.3||r.s>r.r.length-15.3||r.edge<.38||r.edge>1.174)return false
          const lean=p.yaw-a.yaw
          const cross=.5*(abs(sin(lean))*p.w+abs(cos(lean))*p.d)
          if(r.edge-cross<.097||r.edge+cross>1.48)return false
          p.clearance=3.94-r.edge-cross
       }
       const base=mountain(p.x,p.z)
       if(abs(base-mountain(p.x+front*.5,p.z-sign*.5))>.027)return false
       p.y=base+(shop?.003:.082+(r.r.key.startsWith('N')?.008:0))
       return true
    })
    if(!row.length)return
    for(let x=a.x-17;x<=a.x+33;x+=16)for(let z=a.z-17;z<=a.z+33;z+=16){
       const k=key(x,z)
       if(!pockets.has(k))pockets.set(k,[])
       pockets.get(k).push(a)
    }
    const group={type:a.type,x:a.x,z:a.z,y:row[0].y,yaw:a.yaw,items:row.map(p=>p.kind)}
    stats[a.type]++;clusters.push(group)
    for(const p of row){
       stats.types[p.kind]=(stats.types[p.kind]||0)+1
       stats.items++;stats.narrowest=min(stats.narrowest,p.clearance??4)
       add(p)
       const contact={x:p.x,z:p.z,y:p.y,w:p.w,d:p.d,h:p.h,yaw:p.yaw,id:'metro.'+p.kind}
       contacts.push(contact);index(contact)
    }
    if(a.type==='drain'){
       const r=under(a.x,a.z)
       const k=r.r.w*.5+.238,p=roadAt(r.r,r.s,r.across<0?-k:k)
       const q={...p,y:mountain(p.x,p.z)+.083+(r.r.key.startsWith('N')?.008:0),yaw:a.yaw,kind:'drain',seed:a.seed}
       add(q)
    }
 }
 // Use the identical tree root and deck station at all LODs. Avoid
 // mountain faces, planted beds, bridge footways and step transitions.
 let grates=0
 for(const tree of trees){
    if(tree.old||tree.wild||tree.y>5.64)continue
    const hit=under(tree.x,tree.z)
    if(!hit||hit.r.pass||hit.r.link||hit.r.bridge||hit.edge<1.49||hit.edge>3.24||
       hit.s<14.76||hit.s>hit.r.length-14.76)continue
    if(abs(tree.y-mountain(tree.x,tree.z))>.049)continue
    add({x:tree.x,z:tree.z,y:tree.y+.081+(hit.r.key.startsWith('N')?.008:0),
      yaw:hit.angle-1.57079632679,kind:'grill',seed:tree.seed})
    grates++
 }
 stats.grates=grates
 for(const a of doors)if(seeded(a.seed)()<.373)pack(a)
 for(const o of poles){
    const r=o.road
    if(r.bridge)continue
    const seed=(o.x*28679+o.z*23481)>>>0
    if(seeded(seed)()>.153)continue
    const p=roadAt(r,o.station)
    pack({x:o.footX,z:o.footZ,yaw:Math.atan2(p.v*o.side,-p.u*o.side),type:'pole',seed,road:r})
 }
 for(const o of shade){
    const u=under(o.x,o.z);if(!u||u.r.pass||u.r.link||u.r.bridge||u.edge<1.17||u.edge>3.6)continue
    const side=u.across>0?1:-1
    const p=roadAt(u.r,u.s,side*(u.r.w*.5+.805))
    pack({...p,yaw:Math.atan2(p.v*side,-p.u*side),type:'pit',seed:o.seed,road:u.r})
 }
 for(const [i,r]of plan.roads.entries()){
    if(r.pass||r.bridge||r.link||r.length<93||i%4===0)continue
    const seed=i*57331+273,rand=seeded(seed),side=rand()<.5?-1:1
    const p=roadAt(r,r.length*(.206+.588*rand()),side*(r.w*.5+.809))
    pack({...p,yaw:Math.atan2(p.v*side,-p.u*side),type:'drain',seed,road:r})
 }
 stats.clusters=clusters.length
 for(const t of cells.values()){
    const make=lod=>{
       const b=new Build()
       if(lod<2)for(const o of t.rows){
          const at=b.at(o.x,o.y,o.z,o.yaw)
          if(o.kind==='grill')treeGrill(at,{lod})
          else dressCurb(at,o.kind,o.seed,lod)
       }
       return b.finish({name:'街簇 · '+t.x+'/'+t.z})
    }
    town.cells.add({id:'curb/'+t.x+'/'+t.z,x:t.x,z:t.z,y:2,radius:66,high:29,mid:82,reach:117,base:2,make})
 }
 function survey(){
    return clusters.filter(q=>abs(q.x-1706)<223&&abs(q.z+870)<261)
 }
 return {stats,survey}
}
