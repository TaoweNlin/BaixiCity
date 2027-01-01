import {staged} from '../pipeline/approach.js'
import {PI,atPoint,Build,seeded} from '../library/kit.js'
import {assets} from '../pipeline/assets.js'
import {finish} from '../pipeline/finish.js'
import {tower} from '../library/architecture.js'
import {arcade,worldPoint} from './atlas.js'
import {frontages,homes} from './show-street.js'
const scale=PI/180
export class TownBuilder{
 constructor(cells,contacts,anchors,proxies){
  this.cells=cells;this.contacts=contacts;this.anchors=anchors;this.proxies=proxies
  this.blocks=[];this.lots=[];this.map=[];this.activities=[];this.props=[];this.extras=[]
 }
 store(model){
  for(const box of model.colliders||[])this.contacts.push(box)
  for(const a of model.anchors||[])this.anchors.push(a)
  return model
 }
 // Variants share collision shapes from the authored footprint. Never move a
 // door, ramp or stair because the camera changed the detail level.
 fixed(x,z,radius,model,reach=378,run){
   this.store(model)
   this.cells.static(model,{x,z,radius,reach,run})
   return model
 }
 batch(name,x,z,radius,draw,reach=378,shadows=true){
   const b=new Build()
   draw(b)
   return this.fixed(x,z,radius,b.finish({name,shadows}),reach)
 }
 parcel(asset,x,z,yaw,options={}){
   const e=assets.get(asset),angle=yaw*scale
   const {seed=1,w=e.w,d=e.d,h=e.h,levels,y=0,high=49,mid=151,reach=631,steps=true,override={}}=options
   const origin=asset.startsWith('block.')||asset.startsWith('corner.')||asset.startsWith('landmark.')
   const center=origin?atPoint(x,0,z,angle,{x:0,z:-d*.5}):{x,z}
   const height=levels?4.5+(levels-1)*3.24:h
   const id=asset+'@'+x+'/'+z
   if(this.blocks.some(q=>q.id===id))throw Error('重复建筑 '+id)
   const model={asset,id,x:center.x,y,z:center.z,w,d,h:height,yaw:angle,seed,entry:{x,z}}
   this.blocks.push(model)
   const build=staged(function* (lod){
     const b=new Build()
     const t=b.at(x,y,z,angle)
     const options={seed,w,d,h,lod,...(levels?{levels}:{}),...override}
     if(e.stages&&lod<2)yield* assets.drawSteps(t,asset,options)
     else assets.draw(t,asset,options)
     if(steps){
       // The plinth reaches under a recessed retail entrance but stops short
       // of the carriageway. Grounded geometry replaces a dark floating gap.
       const F=origin?-d*.5:0
       t.box(0,-.052,F,w+.938,.089,d+.98,0xffffff,finish(asset.startsWith('habitat.')?'sandstone':'granite'))
     }
     return b.finish({name:id+' / '+lod})
   })
   if(!e.stages)delete build.steps
   const rad=Math.hypot(w,d,height)*.5+1.8
   const base=e.levels-1
   const model0=this.cells.add({id,x:center.x,y:y+height*.5,z:center.z,radius:rad,reach,high,mid,base,make:build,skyline:true})
   this.store(model0)
   if(!model0.colliders.length)this.contacts.push({x:center.x,z:center.z,w:w-.537,d:d-.611,h:height,y,yaw:angle,id:'tower'})
   if(origin&&base===2&&asset.startsWith('block.')){
     const p=atPoint(x,0,z,angle,{x:0,z:.061})
     this.anchors.push({name:'light',x:p.x,y:y+2.91,z:p.z,power:9.813,reach:6.342,color:seed%3===0?0xffb580:0xffdda4,fixture:'canopy'})
   }
   return model
 }
 rooftop(x,z,yaw,w,d,h,seed){
   const angle=yaw*scale,b=new Build()
   const r=b.at(x,0,z,angle)
   tower(r,{seed,w,d,h,style:seed%5,lit:seed%4!==0,antenna:h>62})
   r.solid(0,0,w+.164,d+.164,h,0,'tower')
   this.blocks.push({asset:'tower.glass',x,z,w,d,h,yaw:angle,seed})
   const base=this.store(b.finish({name:'天际线 / '+x+' / '+z}))
   this.cells.static(base,{x,y:h*.5,z,radius:Math.hypot(w,d,h)*.5,reach:Infinity,solar:true})
   return base
 }
 alley(){
   const {x:X,z:Z}=arcade
   const plan=homes()
   const vehicles=[]
   const near=plan.items.filter(q=>{
     if(q.asset.startsWith('vehicle.')){vehicles.push(q);return false}
     return true
   })
   const build=lod=>{
     const items=near.filter(q=>!lod||(!q.asset.startsWith('market.')&&q.asset!=='brand.board'&&q.asset!=='fixture.bin'&&q.asset!=='detail.flower'))
     const group=assets.build({...plan,items},{lod})
     group.root.position.set(X,0,Z)
     return group
   }
   const street=build(0)
   for(const q of street.colliders)this.contacts.push({...q,x:X+q.x,z:Z+q.z})
   for(const q of street.anchors)this.anchors.push({...q,x:X+q.x,z:Z+q.z})
   const skyline=assets.build({...plan,items:near.filter(q=>q.asset.startsWith('block.')||q.asset==='road.blossom')},{lod:2})
   skyline.root.position.set(X,0,Z)
   this.cells.add({id:'杏花里',x:X,z:Z+3,y:11,radius:99,high:257,mid:333,reach:364,
     base:1,object:skyline,make:lod=>lod?skyline:street,evict:false,skyline:true})
   for(const p of frontages()){
    const center=atPoint(X+p.x,0,Z+p.z,p.yaw,{x:0,z:-p.d*.5})
    this.blocks.push({asset:'block.'+p.kind,x:center.x,z:center.z,w:p.w-1.42,d:p.d,
     h:4.5+(p.levels-1)*3.24,yaw:p.yaw,seed:p.seed,entry:{x:X+p.x,z:Z+p.z}})
   }
   // Fill the rear alleys and narrow service paths. A single common mesh
   // sits below the near paving but above the base of the city.
   this.batch('杏花里 · 建筑基础',X,Z,116,b=>{
      b.box(X,-.117,Z+2.531,167.119,.074,78.24,0xb3afb2,'concrete')
   },388,false)
   this.vehicles=vehicles
   return street
 }
 placeMany(rows){
   for(const [id,x,z,yaw,seed,w,d,h,levels] of rows)this.parcel(id,x,z,yaw,{seed,w,d,h,levels})
 }
}
