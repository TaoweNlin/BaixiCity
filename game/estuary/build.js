import {avenues} from './avenues.js'
import {shopSteps,walls} from '../shops/avenue/building.js'
import {installBreeze} from './upland/breeze.js'
import {installRelief} from './west/relief.js'
import {windDays} from './west/kites.js'
import {survey as measureRoof} from './architecture/model.js'
import {starry} from './upland/camp.js'
import {finishGarden} from './joining/index.js'
import {lagoon} from './east/lagoon.js'
import {volumes} from './north/index.js'
import {entrance} from './wheel/gates.js'
import {mobileRoot,turnMobile} from './civic/installation.js'
import {elevators} from './civic/elevators.js'
import {hasPool} from './civic/basins.js'
import {tieNetwork} from './route.js'
import {trolleyInfrastructure} from './rail.js'
import {buildEdges,relocated} from './periphery.js'
import {Build,disposeBuilt} from '../library/kit.js'
import {staged,finishSteps} from '../pipeline/approach.js'
import {offlineLayer,prepareArrival} from '../pipeline/offline.js'
import {drawing,within,dimension,ground,frame,roads,paved,avenue} from './plan.js'
import {house,feature,contactExtras} from './frontage.js'
import {pave} from './pavement.js'
import {landings} from './landings.js'
import {outdoor} from './outdoor.js'
import {avenueTrees} from './bloom.js'
import {dress} from './streets.js'

// Clip just the parcels and local links that would have occupied the new
// survey. Leave the controlling highland and outer transit nodes in place.
export function cutback(plan){
 for(const k of ['sites','plots','parks']){
   plan[k]=plan[k].filter(p=>!relocated(p.x,p.z)&&!within(p.x,p.z,Math.hypot(p.w||5,p.d||5)*.5+2.2))
 }
 plan.roads=plan.roads.filter(({a,b})=>!within(a.x,a.z)&&!within(b.x,b.z)&&!within(.5*(a.x+b.x),.5*(a.z+b.z)))
 tieNetwork(plan)
 return plan
}
const interiors=new Set(['NW054','DY075','DY079','DY081'])
export function contact(t,h){
 const loops=[h.outline,...h.holes]
 const low=h.lo??Math.min(h.y,...h.outline.map(([x,z])=>ground(x,z)))-.27
 const top=h.y+h.h
 const sin=h.normal[0],cos=h.normal[1],yaw=Math.atan2(sin,cos)
 function put(u,v,w,d){
   if(w<.004||d<.004)return
   t.contacts.push({id:'parcel.'+h.id,x:h.x+u*cos+v*sin,z:h.z+v*cos-u*sin,y:low,yaw,w,d,h:top-low})
 }
 // Orthogonal stations in frontage space keep recessed lobby corners,
 // enclosed gardens and the public paths between wings physically open.
 const rings=loops.map(l=>l.map(([x,z])=>[(x-h.x)*cos-(z-h.z)*sin,(x-h.x)*sin+(z-h.z)*cos]))
 const spans=rings.flatMap(k=>k.map(q=>q[1])).sort((a,b)=>a-b)
 const breaks=[]
 for(const v of spans)if(!breaks.length||v-breaks.at(-1)>.055)breaks.push(v)
 for(let j=1;j<breaks.length;j++){
    const a=breaks[j-1],c=breaks[j],cuts=[]
    for(const ring of rings){
       let [x,z]=ring.at(-1)
       for(const [X,Z]of ring){
          const v=(a+c)*.5
          if((z>v)!==(Z>v)){
            const q=(X-x)/(Z-z)
            cuts.push([x+(v-z)*q,q])
          }
          x=X;z=Z
       }
    }
    cuts.sort((p,q)=>p[0]-q[0])
    for(let k=0;k<cuts.length-1;k+=2){
       const [x,f]=cuts[k],[X,g]=cuts[k+1]
       const n=Math.max(1,Math.min(48,Math.ceil(Math.max(Math.abs(f),Math.abs(g))*(c-a)/.58)))
       const step=(c-a)/n
       for(let i=0;i<n;i++){
          const v=a+(i+.5)*step,s=v-(a+c)*.5
          const left=x+f*s+.41*step*Math.abs(f)
          const right=X+g*s-.41*step*Math.abs(g)
          put((left+right)*.5,v,right-left,step+.007)
       }
    }
 }
 // Smooth a curved corner with its actual wall for glancing collisions.
 for(const r of loops){
    let [x,z]=r.at(-1)
    for(const [X,Z]of r){
       const dx=X-x,dz=Z-z
       if(Math.abs(dx*cos-dz*sin)>.034&&Math.abs(dx*sin+dz*cos)>.034){
          t.contacts.push({x:(x+X)*.5,z:(z+Z)*.5,y:low,h:top-low,yaw:Math.atan2(-dz,dx),w:Math.hypot(dx,dz)+.014,d:.082,id:'curtain.'+h.id})
       }
       x=X;z=Z
    }
 }
}
function tower(t,h,index){
 const p=dimension(h.outline)
 const {x,z}=p
 const y=h.y+h.h*.5,radius=Math.hypot(p.w,p.d,h.h)*.5+2
 const block={asset:'block.terrace',x,z,w:p.w,d:p.d,h:h.h,y:h.y,yaw:0,id:h.id,seed:index+211,entry:{x:h.entry[0],z:h.entry[1]},parcel:h}
 t.blocks.push(block)
 let standard=false
 const branch=avenues.lookup(h),highStreet=branch?.site
 const focus=h.h>34||p.w*p.d>800||h.source==='heart'&&h.use==='商业'
 const build=highStreet?staged(function* (lod){
    const page=offlineLayer(h.id,lod,h,highStreet)
    if(page){
       const restored=yield* page
       if(restored)return restored
    }
    const b=Build.buffered()
    let finished=false
    try{
       yield* shopSteps(b,highStreet,lod)
       const result=yield* b.finishSteps({name:h.id+' · '+h.name+' / '+lod})
       finished=true
       return result
    }catch(error){throw new Error(h.id+' '+h.name+' '+lod+' '+error.stack)}
    finally{if(!finished)disposeBuilt(b.root)}
 }):lod=>{
    const page=offlineLayer(h.id,lod,h)
    if(page){
       const restored=finishSteps(page)
       if(restored){
          if(lod===2)standard=!restored.custom
          return restored
       }
    }
    const b=new Build()
    try {const fitted=house(b,h,lod);if(lod===2)standard=fitted}
    catch(error){throw new Error(h.id+' '+h.name+' '+lod+' '+error.stack)}
    return b.finish({name:h.id+' · '+h.name+' / '+lod})
 }
 const shell=t.cells.add({id:'inlet.'+h.id,x,z,y,radius,base:2,skyline:true,make:build,
    high:branch?.detail[0]??(focus?80:47),mid:branch?.detail[1]??(focus?228:151),reach:Math.min(1938,480+h.h*12.5)})
 // Construct the vertical collision stack from the same stepped rings
 // as the visible facade. A terrace is not an invisible extension of a
 // penthouse. Rooftop fixtures are registered once, never on LOD changes.
 if(highStreet){
    walls(t,highStreet,contact)
    branch.setup(t,highStreet)
    return
 }else if(standard){
    const {levels,facets,k}=measureRoof(h)
    for(const [j,level]of levels.entries()){
       const last=j===levels.length-1
       const cap=last&&!facets?.length&&k!=='shell'?Math.min(.165,(h.h-level.hi)*.466):0
       const y=h.y+level.lo
       contact(t,{...h,outline:level.p,holes:level.holes,lo:j?y:undefined,y,h:level.hi-level.lo+cap})
    }
    t.contacts.push(...shell.colliders)
 }else if(h.id==='BF093'){
    t.store(shell)
    contact(t,{...h,lo:6.181,y:6.181,h:2.334})
 }else if(!volumes(t,h,contact))contact(t,h)
 if(h.use==='商业'||h.use==='商住'||h.floors>5){
    const [a,d]=h.entry
    t.anchors.push({name:'light',fixture:'canopy',color:index%4===0?0xb1f1ff:0xffdeab,power:9.5,reach:5.2,
     x:a+.83*h.normal[0],y:h.y+3.37,z:d+.83*h.normal[1],yaw:Math.atan2(h.normal[0],h.normal[1])})
 }
}
function objects(t,h){
 if(hasPool(h)||h.id==='S044'||h.id==='S045'||h.id==='S022'||h.id==='S015'||h.id==='S038'||h.k==='wheel'||h.k==='courtball'||h.name.startsWith('杏花夜集摊位'))return
 const {x,z,w,d}=dimension(h.outline)
 const radius=.5*Math.hypot(w,d)+5
 const make=lod=>{
   const b=new Build()
   if(!feature(b,h,lod))outdoor(b,h,lod)
   const rotor=mobileRoot(h,b,lod)
   const o=b.finish({name:h.id+' · '+h.name+' / '+lod})
   o.rotor=rotor
   return o
 }
 const big=radius>12||['sculpture','stage','crane','silo','tank'].includes(h.k)
 t.store(t.cells.add({id:'promenade.'+h.id,x,y:h.y+3,z,radius:h.k==='crane'?45:big?radius+10:radius,
   reach:big?605:271,high:big?69:44,mid:big?172:117,base:2,skyline:big,make,
   run:h.id==='S011'||h.id==='S068'?(o,dt,clock)=>turnMobile(o,clock,h.id):null}))
}
export function* construct(t){
 yield* pave(t)
 yield* buildEdges(t)
 finishGarden(t)
 starry(t)
 windDays(t)
 installRelief(t)
 installBreeze(t)
 yield [55,'镶嵌双湾的玻璃幕墙']
 yield* prepareArrival(avenues.byId)
 let count=0
 for(const h of drawing.houses){
   if(!interiors.has(h.id))tower(t,h,count)
   if(++count%42===0)yield [55+Math.floor(count/130),'铺设街屋 · '+count+' / '+drawing.houses.length]
 }
 landings(t)
 elevators(t)
 entrance(t)
 lagoon(t)
 trolleyInfrastructure(t)
 yield [59,'架设映潮桥与回声桥']
 for(const h of drawing.icons)objects(t,h)
 t.contacts.push({id:'skywalk.hotel',x:-116.45,z:-5.10,y:4.92,w:4.28,d:7.85,h:4.59,yaw:.049},{id:'workboat',x:683.5,z:65.5,y:-.75,w:6.6,d:21,h:6.55,yaw:0},
   {id:'bikes',x:-648.44,z:-198.2,y:0,w:6.4,d:3.25,h:2.2,yaw:.052})
 contactExtras(t)
 yield* avenueTrees(t)
 avenues.install(t)
 yield* dress(t)
}
export function localParking(t){
 const pickups=[]
 for(const r of roads){
   if(r.k==='bridge'||r.w<13)continue
   const f=frame(r.points)
   for(let s=19;s<f.length-12;s+=54.6){
    for(const side of [1,-1]){
     const a=f.at(s,side*(paved(r)*.5-1.51))
     if(Math.abs(ground(a.x,a.z))>.04||!within(a.x,a.z,-8))continue
     const yaw=a.yaw+(side<0?0:Math.PI)
     const door={x:a.x+1.39*Math.cos(yaw),z:a.z-1.39*Math.sin(yaw),y:0,yaw}
     pickups.push({line:r.name,kind:'short',x:a.x,y:0,z:a.z,yaw,door,site:pickups.length})
    }
   }
 }
 return {props:[],parking:{...t.parked,pickups:t.parked.pickups.concat(pickups)}}
}
