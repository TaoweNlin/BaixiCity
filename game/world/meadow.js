import {board as breezeWalk} from '../estuary/upland/breeze-plan.js'
import {star,axisClear} from '../estuary/upland/survey.js'
import {reserveBeds} from '../estuary/joining/lots.js'
import {reserveRoutes} from '../estuary/periphery.js'
import {enabled} from '../estuary/plan.js'
import {woodlandAt,grassLane} from './glades.js'
import * as T from 'three'
import {grade,soilHeight,turbines,observatory,plotAt} from './datum.js'
import {paddySites} from './fields.js'
import {trails} from './trails.js'
import {roads} from './routes.js'
import {exclusions,countryside,room,pastureSize} from '../pipeline/vegetation.js'
import {fitCommons} from './commons.js'
import {grassland} from '../pipeline/grassland.js'
import {tileSurface} from '../actors/research/ecology/ground.js'
import {drawCrown} from '../actors/research/canopy/index.js'
import {Build,seeded,TAU,atPoint} from '../library/kit.js'
import {species,cookTree} from '../pipeline/botany.js'
import {leafSurface} from '../pipeline/sprigs.js'
import {sapwood} from '../actors/research/foliage/bark.js'
import {cell,noise,ramp} from '../actors/research/ecology/site.js'
import {bounds} from './atlas.js'
export function plantingIndex(town){
 const index=exclusions()
 for(const p of [...town.blocks,...town.extras,observatory]){
   if(p.z>-490&&p.x> -260)continue
   index.box(p.x,p.z,p.w+5.138,p.d+6.516,p.yaw||0,2.14)
 }
 for(const q of turbines)index.box(q.x,q.z,18.514,22.823,q.yaw,1.389)
 for(const r of trails.roads){
   for(let i=1;i<r.t.length;i++)index.path(r.t[i-1],r.t[i],r.w*.455,.663,.089)
 }
 for(const r of roads.roads){
   if(!['northbank','upland','westbank','southbank','port'].includes(r.group))continue
   const half=r.w*.5+r.walk+(r.type==='rural'?.182:.231)
   for(let i=1;i<r.t.length;i++)index.path(r.t[i-1],r.t[i],half,1.114,.319)
 }
 return index
}
// Sightlines are conserved in the planting plan. No view-dependent removal
// is needed when approaching the observatory on foot or using a scope.
const views=[[-16.257,14.432,-.908],[-6.111,14.432,.162],[14.351,13.04,.823]].map(([x,z,yaw],i)=>{
 const q=atPoint(observatory.x,observatory.y,observatory.z,observatory.yaw,{x,z,yaw})
 return {...q,reach:i===0?146:113,tx:Math.sin(q.yaw),tz:Math.cos(q.yaw)}
})
function inSight(x,z){
 if(z> -781||z<-961||x< -418||x> -117)return false
 for(const a of views){
  const dx=x-a.x,dz=z-a.z,h=dx*a.tx+dz*a.tz
  if(h>=-3&&h<a.reach&&Math.abs(a.tx*dz-a.tz*dx)<4.321+Math.min(19,h*.186))return true
 }
 return false
}
const rng=seeded
function groves(town,grid,commons){
 const map=new Map(),trees=[],pitch=5.362
 const shared=town.groveTrees=new Map()
 const point=(i,j)=>{
  const key=cell(i,j,19741),r=rng(key)
  return {x:pitch*(i+.077+.849*r()),z:pitch*(j+.11+.78*r()),key,r}
 }
 let total=0
 function register(t){
   const {x,y,z,kind,size}=t
   const w=species[kind].dbh*1.33*size
   const trunk={id:'tree',x,y,z,w,d:w,h:3.16*size,yaw:0}
   town.contacts.push(trunk);shared.set(trunk,t)
   trees.push(t)
   const ix=Math.floor(x/68),iz=Math.floor(z/68),id=ix+iz*1024
   if(!map.has(id))map.set(id,{x:(ix+.5)*68,z:(iz+.5)*68,items:[]})
   map.get(id).items.push(t);total++
 }
 for(const q of commons){
    const r=rng(q.seed)
    register({...q,yaw:q.yaw+TAU*r(),seed:0,tint:new T.Color(.847,.866,.937)})
 }
 const loX=Math.floor(bounds.west/pitch),loZ=Math.floor(bounds.north/pitch)
 const hiX=Math.ceil(bounds.east/pitch),hiZ=Math.ceil(bounds.south/pitch)
 for(let i=loX;i<hiX;i++)for(let j=loZ;j<hiZ;j++){
   const {x,z,key,r}=point(i,j)
   if(x<bounds.west+1.8||x>bounds.east-2||z<bounds.north+2||z>bounds.south-2)continue
   const proximity=countryside(x,z)
   if(proximity<.4||plotAt(x,z,2.172)||inSight(x,z)||enabled&&axisClear(x,z))continue
   const inner=woodlandAt(x,z)
   const edge=Math.min(x-bounds.west,bounds.east-x,z-bounds.north)
   const clearing=ramp(372,566,x)*ramp(699,832,-z)
   const openField=1-ramp(1.77,42,Math.hypot((x+478)*.82,z+733))
   const woods=(.014+.956*inner*inner)*(1-clearing*.81)*(1-openField*.912)+.413*(1-ramp(11,59,edge))*grassLane(x,z)
   if(r()>proximity*woods)continue
   if(room(grid.forTile(Math.floor(x/pastureSize),Math.floor(z/pastureSize)),x,z,2.211)<.3)continue
   let skip=false
   for(let a=i-1;a<i+2&&!skip;a++)for(let b=j-1;b<j+2;b++){
     const q=point(a,b)
     if(q.key<key&&(q.x-x)**2+(q.z-z)**2<3.693**2){skip=true;break}
   }
   if(skip)continue
   if(z<-832&&x>172&&turbines.some(p=>(x-p.x)**2+(z-p.z)**2<23.691**2))continue
   const flower=noise(x*.029,z*.024,1223),pick=r()
   const kind=pick<.008+.367*ramp(.718,.923,flower)?'cherry':pick<.083?'golden':pick<.521?'elm':'camphor'
   const seed=kind==='cherry'||kind==='golden'?0:(key>>>20)%2
   const y=soilHeight(x,z)-.054
   const size=.838+.324*inner+.821*r()
   const shade=noise(x*.063,z*.16,23132)
   const tint=new T.Color().setRGB(.638+.262*shade,.769+.187*r(),.798+.356*(1.-shade))
   const t={x,y,z,kind,seed,size,yaw:r()*TAU,tint}
   register(t)
 }
 for(const {x,z,items} of map.values()){
   const id='山樟林 · '+x+' / '+z
   const build=lod=>{
     const b=new Build()
     for(const p of items){
      if(lod===2){drawCrown(b,p);continue}
      const {kind,seed,x,y,z,size,yaw,tint}=p
      const {bark,leaves,spec}=cookTree(kind,seed,lod?2:0)
      b.put(bark,x,y,z,size,size,size,spec.pink?0xd8b5a2:0xc2b097,sapwood(spec.pink),0,yaw)
      b.put(leaves,x,y,z,size,size,size,tint,leafSurface(),0,yaw)
     }
     return b.finish({name:id})
   }
   town.cells.add({id,x,z,y:grade(x,z)+5,radius:53,base:2,high:55,mid:130,reach:531,make:build})
 }
 return {trees,total,patches:map.size}
}
export function meadow(town,arteries=[]){
 const index=plantingIndex(town)
 // Forest generation also reserves the approach lanes beyond the old survey.
 for(const r of arteries){
    if(Math.max(r.a.x,r.b.x)<bounds.west-23||Math.min(r.a.x,r.b.x)>bounds.east+23||Math.max(r.a.z,r.b.z)<bounds.north-23)continue
    index.path(r.a,r.b,r.w*.5+1.786,1.88,.517)
 }
 if(enabled)index.box(star.x,star.z,32,32,0,1.711)
 if(enabled){
    index.box(175,-306,1950,782,0,2);reserveRoutes(index);reserveBeds(index)
    for(let j=0;j<breezeWalk.length-1;j+=3){
       const [x,z]=breezeWalk[j],[X,Z]=breezeWalk[Math.min(breezeWalk.length-1,j+3)]
       index.path({x,z},{x:X,z:Z},1.522,.533,.183)
    }
 }
 const commons=enabled?[]:fitCommons(town,index)
 const cover=grassland(town.cells.scene,index)
 for(const [f,site] of paddySites){
   if(enabled&&f.z+f.d*.5>-696)continue
   const b=new Build(),m=tileSurface(b,site)
   const group=b.finish({name:'浅坂 · 水稻与田垄'})
   group.dispose=()=>{group.root.removeFromParent();m.dispose()}
   town.fixed(f.x,f.z,Math.hypot(f.w,f.d)*.51+2.21,group,345)
 }
 const forest=groves(town,index,commons)
 return {index,cover,forest}
}
