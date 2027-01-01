import {enabled} from '../estuary/plan.js'
import * as T from 'three'
import {bounds as map,cut} from './atlas.js'
import {roads} from './routes.js'
import {RoadMesh} from '../library/avenue.js'
import {roadsLayer,streetscape} from '../library/city-roads.js'
import {soilSurface} from '../actors/research/ecology/materials.js'
import {fieldPages} from '../library/topography.js'
import {grade,publicSites,terraces} from './elevations.js'
import {assets} from '../pipeline/assets.js'
import {Build} from '../library/kit.js'
import {finish} from '../pipeline/finish.js'
export function municipalBlocks(town){
 for(const site of [...publicSites,...terraces]){
   const {kind,x,z,yaw,seed}=site
   const record='public.'+kind
   const {w,d,h}=assets.get(record)
   town.blocks.push({asset:record,x,z,yaw,w,d,h,seed})
   const build=lod=>{
    const b=new Build()
    const a=b.at(x,0,z,yaw)
    a.box(0,-.082,0,w+3.53,.162,d+4.13,0xffffff,finish(kind==='terminal'?'granite':'sandstone'))
    assets.draw(a,record,{seed,lod})
    return b.finish({name:'公建 · '+kind+'/'+lod})
   }
   town.store(town.cells.add({id:record,x,y:h*.5,z,radius:.5*Math.hypot(w,d,h)+1.02,reach:514,high:63,mid:187,base:2,make:build,skyline:true}))
 }
}
export function foundations(town){
 const {west,east,north,south}=map
 const turf=soilSurface().clone(),paving=soilSurface().clone()
 turf.name=paving.name='ecology.block'
 paving.vertexColors=false;paving.bxSlab=true
 town.groundMats=[turf,paving]
 const pavement=(name,x1,z1,x2,z2,c,into=-.089)=>{
   const x=(x1+x2)*.5,z=(z1+z2)*.5,w=x2-x1,d=z2-z1
   town.batch(name,x,z,Math.hypot(w,d)*.5,b=>b.box(x,into-.503,z,w,1.006,d,c,paving),Infinity,false)
 }
 if(!enabled){
 pavement('白帆 · 西岸台地',west,cut.south,-230,south,0xa9ab9c,-.093)
 fieldPages(town,'林地 · 西街台地',west,-279,470,363,4,3)
 pavement('滨河西岸',-232,cut.south,238,-232,0xb2b3b6,-.095)
 pavement('云港 · 港区台地',648,cut.south,east,south,0x939697,-.084)
 pavement('云渡川 · 公共步道',west,-496,east,cut.north,0xbabbb8,-.069)
 }
 // The outer metropolitan relief now shares this seam.
 fieldPages(town,'林地 · 浅坂',west,north,east-west,(enabled?-696:-496)-north,11,4)
 // Keep the foundation below the relief and the quays out to the horizon.
 const x0=(west+east)*.5,z0=(north+south)*.5
 town.batch('白汐 · 远岸基底',x0,z0,1120,b=>{
   for(const [low,high] of [[cut.south,south],[-496,cut.north]]){
     if(enabled&&low===cut.south)continue
     b.box(x0,-2.238,(low+high)/2,east-west,3.828,high-low,0xa6aeb5,'stone')
   }
   for(const edge of [cut.south,cut.north]){
     b.box(x0,-2.148,edge+(edge===cut.south?.36:-.36),east-west,4.042,.72,0x627679,'concrete')
   }
 },Infinity,false)
 // These limits are now urban seams. The outer edge is tested in Ground.
 const ground=[
  {x:x0,z:(cut.south+south)*.5,w:east-west,d:south-cut.south},
  {x:x0,z:(cut.north+north)*.5,w:east-west,d:cut.north-north}
 ]
 return {ground,river:true}
}
export function outerRoads(town){
 for(const k of ['southbank','northbank','westbank','port','upland']){
   const lines=roads.roads.filter(r=>r.group===k&&(!enabled||r.t.every(p=>p.z<=-696)))
   const pavement=new RoadMesh()
   for(const r of lines){
     const box=new T.Box3()
     for(const p of r.t)box.expandByPoint(p)
     const center=box.getCenter(new T.Vector3())
     const radius=box.getSize(new T.Vector3()).length()*.5+r.w+r.walk
     const street=roadsLayer([r],{name:r.name,network:roads,pavement})
     town.fixed(center.x,center.z,radius,street,375)
     if(r.type==='rural')continue
     town.fixed(center.x,center.z,radius,streetscape([r],{network:roads,name:r.name+' / 街具'}),207)
   }
   town.cells.scene.add(pavement.finish('白帆道路 / '+k))
 }
}
