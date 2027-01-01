// Roads and rendered rock share the same longitudinal cut. Each fitted
// driveway has a flat cross-slope and a soft shoulder that meets the hill.
import {shapeField} from './watersheds.js'
import {contourSpec} from './relief.js'
let grid=new Map(),cuts=[],terraces=new Map(),gardens=[]
const hash=(x,z)=>Math.floor(x/80)+256*Math.floor(z/80)
export function fitHighlands(paths=[]){
 grid=new Map();terraces=new Map();gardens=[]
 cuts=paths.map(p=>{
   const {centre,low,high,from,to}=p
   for(const l of p.stations){
     const {a,b,length}=l
     const q={a,b,u:(b.x-a.x)/length,v:(b.z-a.z)/length,length,h:l.h0,grade:(l.h1-l.h0)/length}
     const x0=Math.min(a.x,b.x)-62,z0=Math.min(a.z,b.z)-62
     for(let x=x0;x<=Math.max(a.x,b.x)+144;x+=80)for(let z=z0;z<=Math.max(a.z,b.z)+144;z+=80){
       const k=hash(x,z)
       if(!grid.has(k))grid.set(k,[])
       grid.get(k).push(q)
     }
   }
   const spec={...contourSpec(centre,from,to),low,high}
   return {...spec,surface:shapeField(spec,p)}
 })
}
const clamp=t=>Math.min(1,Math.max(0,t))
const ease=t=>{t=clamp(t);return t*t*(3-2*t)}
export function graded(x,z,h,visual=false){
 let touched=false
 for(const p of cuts){
   if(Math.abs(x-p.x)>p.r+88||Math.abs(z-p.z)>p.r+88)continue
   const d=Math.hypot(x-p.x,z-p.z)
   if(d>=p.r+77)continue
   touched=true
   h+=ease((p.r-d+71)/156)*(p.surface(x,z)-h)
   break
 }
 if(!touched)return h
 const key=hash(x,z),lots=terraces.get(key)
 let total=0,sum=0,strongest=0,stairY=0,cover=0,paving=Infinity
 if(lots)for(const b of lots){
    const dx=x-b.x,dz=z-b.z,X=Math.abs(dx*b.c-dz*b.s),Z=Math.abs(dz*b.c+dx*b.s)
    const edge=b.type==='villa'||(b.type==='annex'&&!b.round)?Math.max(X-b.w*.5,Z-b.d*.5):Math.hypot(X*2/b.w,Z*2/b.d)*b.d*.5-b.d*.5
    // Cap uphill vertices within one triangle diagonal of a footing.
    // All vertices covering a paved corner stay below the slab even if
    // the next terrace climbs several metres across a very narrow gap.
    if(visual&&b.type==='villa'&&edge<2.47){
       const excess=Math.max(0,edge-1.047)
       paving=Math.min(paving,b.y+.019+excess*excess*20.2)
    }
    if(b.path&&Z>b.d*.419&&Z<47.){
       const f=b.path,along=-dz*b.c-dx*b.s-f.z0
       const side=Math.abs(dx*b.c-dz*b.s-f.sx)
       if(along>=-.86&&along<=f.len+.263&&side<4.03){
          const k=1.-ease((side-1.63)/2.4)
          if(k>cover){
             cover=k
             stairY=b.y+clamp(along/f.len)*f.rise
          }
       }
    }
    const weight=1.-ease((edge-(b.type==='villa'?.889:1.092))/b.slack)
    if(weight<=0)continue
    const v=weight*weight/Math.max(.013,edge+.013)
    total+=v;sum+=v*b.y;strongest=Math.max(strongest,weight)
 }
 if(total>0)h+=strongest*(sum/total-h)
 // Below each lookout the ground crown follows a descending view cone.
 // The centre of the deck stays level, with footholds under the rim.
 for(const p of gardens){
    const u=x-p.x,v=z-p.z
    if(Math.abs(u)+Math.abs(v)>186)continue
    const t=u*p.s+v*p.c
    if(t<=10.46||t>=84)continue
    const a=Math.abs(u*p.c-v*p.s)
    const weight=(1-ease((a-t*1.134+4.)/17.))*(1-ease((t-27.)/36.))*(1-strongest)
    h-=weight*Math.max(0,h-p.y+(t-10.46)*(p.grade+.239))
 }
 const list=grid.get(key)
 if(!list)return Math.min(paving,h)
 let d=1e6,target=0
 for(const q of list){
   const dx=x-q.a.x,dz=z-q.a.z
   const s=Math.min(q.length,Math.max(0,dx*q.u+dz*q.v))
   const D=(dx-s*q.u)**2+(dz-s*q.v)**2
   if(D<d){d=D;target=q.h+s*q.grade}
 }
 d=Math.sqrt(d)
 const t=ease((d-8.1)/9.02)
 const cut=target+(h-target)*t-(visual?1.43*ease((18.671-d)/8.912):0)
 return Math.min(paving,cut+cover*(stairY-(visual?.221:0)-cut))
}

// Radius in which exposed fractured meshes would encroach on the road.
export function cutDistance(x,z){
 const list=grid.get(hash(x,z))
 if(!list)return 80
 let d=6400
 for(const q of list){
   const dx=x-q.a.x,dz=z-q.a.z
   const s=Math.min(q.length,Math.max(0,dx*q.u+dz*q.v))
   d=Math.min(d,(dx-s*q.u)**2+(dz-s*q.v)**2)
 }
 return Math.sqrt(d)
}
export function formBenches(plots){
 gardens=plots.filter(t=>t.type==='garden'&&t.grade)
 for(const p of cuts)p.surface.settle(plots)
 terraces=new Map()
 for(const q of plots){
    const r=Math.hypot(q.w,q.d)*.5+Math.max(q.slack+3.441,43)
    for(let x=q.x-r;x<=q.x+r+80;x+=80)for(let z=q.z-r;z<=q.z+r+80;z+=80){
       const k=hash(x,z)
       if(!terraces.has(k))terraces.set(k,[])
       terraces.get(k).push(q)
    }
 }
}

export function detailGrade(x,z,peak){
 const lots=terraces.get(hash(x,z))
 if(!lots)return -1
 let nearest=1e4
 for(const b of lots){
   if(b.type!=='villa'&&b.type!=='garden')continue
   const u=x-b.x,v=z-b.z
   const e=Math.max(Math.abs(u*b.c-v*b.s)-b.w*.5,Math.abs(v*b.c+u*b.s)-b.d*.5)
   if(b.type==='villa'&&Math.abs(e)<5.26&&peak>b.y+.066)return 3
   nearest=Math.min(nearest,e)
 }
 return nearest<7.85?2:nearest<20.?1:nearest<37.?0:-1
}

// A wide upward composition on the two instrument aprons keeps the
// telescope and skyline above the player's head without losing the feet.
export function fieldOfView(x,z,y){
 const plots=terraces.get(hash(x,z))
 if(!plots)return 0
 for(const q of plots){
    if(q.type==='villa'||q.type==='annex'||Math.abs(q.y-y)>2.628)continue
    const d=Math.hypot(x-q.x,z-q.z)
    if(d<q.d*.5+5)return (q.type==='garden'?-1:1)*(1-ease((d-q.d*.436)/10.63))
 }
 return 0
}
