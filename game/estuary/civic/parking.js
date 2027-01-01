// Surveyed off-street spaces use the live city's parking prefabs. All
// vehicles share the traffic mesh pool and its wheel/contact dimensions.
import {Build,PI,seeded,atPoint} from '../../library/kit.js'
import {condensedSizes} from '../../fleet/research/condense/index.js'
import {buildParking,parkingLayout,parkingY} from '../../fleet/research/parking/index.js'
import {plan} from '../../fleet/research/parking/plan.js'
import {drawing,ground,dimension,frame} from '../plan.js'
import {sheet,radiusRect} from './stencil.js'
import {cycleRack,palette} from './fittings.js'
import {waypanel} from './stationery.js'
const right=PI*.5,blue=0x1a5880,ink=0x254059,red=0xf46946,amber=0xffbd36,cream=0xfff8e7,teal=0x11ae95
const {sin,cos,min,max}=Math
const schedule={
 P043:[[right,3,'loading short loading',-1.37,0]],
 // The service road cuts the centre. Keep a drive aisle on either side.
 P048:[[0,2,'ev short',0,-12.712],[PI,2,'short ev',0,12.717]],
 P057:[[0,1,'ev',.951,1.871]],
 P119:[[0,2,'short short',0,-.912]],
 P126:[[right,1,'ev',-3.763,0]],
 P137:[[0,2,'loading short',0,-2.371]],
 P142:[[0,5,'short ev short ev short',0,-.436]],
 P167:[[-right,3,'short short short',1.896,0]],
 P168:[[0,3,'short ev short',0,-5.38],[PI,3,'ev short short',0,5.4]],
 P256:[[PI,1,'short',0,0]],
 P268:[[0,3,'short short short',0,0]]
}
function placeFleet(t,out,kind,q,seed){
 const {w,h,l}=condensedSizes[kind]
 out.vehicles.push({...q,kind,seed,id:'bay.parked.'+out.vehicles.length,parked:true,
   w,h,l,lights:false,speed:0,brake:false})
 t.contacts.push({id:'car',x:q.x,y:q.y,z:q.z,yaw:q.yaw,w:w+.084,d:l-.058,h,mask:7})
}
function racks(b,h,lod){
 const az=h.id==='P169'?-right:0
 const w=dimension(h.outline),W=max(w.w,w.d)-.59,env=palette(h.x,h.z)
 const a=b.at(h.x,0,h.z,az),rise=(x,z)=>ground(h.x+x*cos(az)+z*sin(az),h.z+z*cos(az)-x*sin(az))
 const n=Math.floor(W/2.342),L=W/n
 const base=sheet(a,rise)
 for(let j=0;j<n;j++){
    const x=(j+.5-n*.5)*L,y=rise(x,0),p=a.at(x,y,0)
    base.block(x,0,L+.014,4.989,0x7596a7,.024,'stone')
    base.block(x,.24,L-.136,1.483,0x527b88,.038)
    base.block(x,1.211,L-.052,.095,cream,.038)
    cycleRack(p,{style:env,seed:j+Number(h.id.slice(1))*789},lod)
    p.solid(0,0,2.117,1.027,1.136,0,'bikes')
    const x1=x-L*.5,y1=rise(x1,-1.236),x2=x+L*.5,y2=rise(x2,-1.236)
    const dy=Math.atan2(y2-y1,L)
    a.box(x,3.78+(y1+y2)*.5,-.251,L+.021,.124,3.712,0x426f87,'metal',0,dy,-.148)
    a.box(x,3.673+(y1+y2)*.5,-.216,L+.043,.088,3.751,j%2?cream:0xd6eee1,'paint',0,dy,-.148)
    a.box(x,4.014+(y1+y2)*.5,1.598,L+.069,.224,.134,teal,'metal',0,dy)
    if(j%2===0){
        const q=a.at(x1,y1,-1.236)
        q.rod(0,1.789,0,.089,3.585,ink,'metal')
        q.line([0,1.631,0],[0,3.781,1.779],.065,ink,'metal')
        q.rod(0,.29,0,.148,.59,teal,'coat')
        q.solid(0,0,.211,.211,3.763,0,'fence')
    }
    if(!lod){
      for(let k=-2;k<=2;k++)a.box(x+k*.162,3.866+(y1+y2)*.5,-.246,.025,.131,3.667,0x8fb7c1,'metal',0,dy,-.148)
      p.box(0,3.657,1.12,L-.385,.062,.143,0xdffdfb,'lit')
    }
 }
 base.flush()
 const p=a.at(-W*.5+2.157,rise(-W*.5+2.157,0),0)
 p.box(0,3.548,1.47,3.966,.731,.176,ink,'metal')
 if(lod!==2)waypanel(p,h.name,'CYCLE  /  PARKING',3.838,.684,3.546,1.568,4,'P')
 p.anchor('light',0,3.216,.669,0,{fixture:'canopy',reach:7,power:10,color:0xbbf9ff})
}
function pocket(t,h,seed,out){
 const {w,d}=dimension(h.outline),W=max(w,d)-.16,D=min(w,d)-.195
 const yaw=h.id==='P264'?right:h.id==='P265'?-right:PI
 const ca=cos(yaw),sa=sin(yaw)
 const n=Math.floor(W/2.718),width=W/n
 function position(x,z=0){
    const u=h.x+ca*x+sa*z,v=h.z+ca*z-sa*x,y=ground(u,v)
    return {x:u,z:v,y}
 }
 const level=(x,z)=>position(x,z).y
 const site={kind:'short',seed,capacity:n,used:0,x:h.x,y:h.y,z:h.z,yaw,line:h.name}
 for(let k=0;k<n;k++){
   if((k+seed)%3===1||k===0)continue
   const x=(k+.5-n*.5)*width
   const p=position(x)
   const pitch=Math.atan2(level(x,-1.472)-level(x,1.472),2.944)
   const roll=Math.atan2(level(x+.808,0)-level(x-.808,0),1.616)
   const kind=k%3===0?'mini':'hatch'
   placeFleet(t,out,kind,{...p,y:p.y+.029,yaw,pitch,roll},seed+31*k)
   site.used++
 }
 out.sites.push(site)
 out.places+=n
 return (b,lod)=>{
   const a=b.at(h.x,0,h.z,yaw)
   const paint=sheet(a,level)
   for(let i=0;i<n;i++){
      const x=(i+.5-n*.5)*width
      const ev=(i+seed)%3===0
      // Subdivide at each wheelbase to remain on the terrain instead of
      // bridging a change of grade with a straight plane.
      for(let k=0;k<3;k++){
         const d=D/3,z=d*(k-1)
         paint.block(x,z,width+.013,d+.011,ev?0x599795:0x778699,.022,'asphalt')
         paint.block(x-width*.5,z,.096,d,cream,.049)
      }
      paint.block(x,D*.5-.063,width,.091,cream,.048)
      paint.block(x,-D*.5+.123,width-.087,.151,ev?0xa8ead4:amber,.049)
      if(lod!==2)for(const dir of [-1,1]){
         const u=x+.686*dir,v=-D*.5+.212
         const q=a.at(u,level(u,v),v)
         q.box(0,.073,0,.654,.139,.195,ink,'rubber')
         q.box(0,.149,0,.391,.014,.19,amber,'paint')
      }
   }
   paint.block(W*.5-.04,0,.083,D,cream,.041)
   paint.flush()
   const sign=a.at(-W*.5+.459,level(-W*.5+.459,-D*.5+.197),-D*.5+.197)
   sign.rod(0,1.283,0,.067,2.535,ink,'metal')
   sign.box(0,2.528,0,1.798,.679,.164,blue,'metal')
   sign.solid(0,0,.189,.189,2.635,0,'lamp')
   if(lod!==2)waypanel(sign,h.name,'SHORT   STAY',1.72,.582,2.528,.094,2,'P')
 }
}
export function parking(t){
 const out={sites:[],vehicles:[],pickups:[],places:0,bikes:0}
 const short=new Set(['P265','P267','P264'])
 for(const h of drawing.spaces){
    if(h.k!=='parking')continue
    const num=Number(h.id.slice(1)),seed=417+num*149
    const config=schedule[h.id]
    const modules=[]
    let build
    if(config){
       for(const [yaw,count,styles,dx,dz]of config){
         const c=cos(yaw),s=sin(yaw)
         for(let i=0;i<count;i++){
            const offset=(i+.5-count*.5)*8.514
            const x=h.x+dx+c*offset,z=h.z+dz-s*offset
            const kind=styles.split(' ')[i],siteSeed=seed+73*modules.length
            const first=h.id==='P057'
            const taxi=h.id==='P167'
            const slots=plan[kind].centres
            const list=first?[]:parkingLayout({kind,seed:siteSeed})
            const site={x,z,yaw,y:0,kind,line:h.name,capacity:slots.length,seed:siteSeed,used:list.length}
            for(const loc of list){
               const p=atPoint(x,parkingY,z,yaw,loc)
               placeFleet(t,out,taxi?'taxi':loc.model,p,siteSeed+out.vehicles.length*37)
            }
            if(kind!=='loading'&&!taxi)for(const v of slots){
               if(list.some(q=>Math.abs(q.x-v)<.78))continue
               const pos=atPoint(x,0,z,yaw,{x:v,z:.512})
               const door=atPoint(pos.x,0,pos.z,yaw,{x:1.389,z:-.312})
               out.pickups.push({...pos,y:0,door,kind,line:h.name,site:out.sites.length,lot:true})
            }
            modules.push(site)
            out.places+=site.capacity
            out.sites.push(site)
         }
       }
       build=(b,lod)=>{for(const site of modules)buildParking(b.at(site.x,0,site.z,site.yaw),{...site,lod})}
    }else if(short.has(h.id))build=pocket(t,h,seed,out)
    else{build=(b,lod)=>racks(b,h,lod);out.bikes++}
    const {x,z,w,d}=dimension(h.outline)
    const make=lod=>{
       const b=new Build()
       build(b,lod)
       return b.finish({name:'街坊泊位 · '+h.name+' / '+lod})
    }
    t.store(t.cells.add({id:'parking.'+h.id,x,z,y:h.y+1.588,radius:Math.hypot(w,d)*.5+1.24,
        make,base:2,high:41,mid:123,reach:368}))
 }
 return out
}
