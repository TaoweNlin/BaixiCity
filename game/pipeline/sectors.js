import {Approach} from './approach.js'
import {fixedInstances} from './world-updates.js'
import {sealDrawPage} from '@arcforge2/streaming/resident'
import {SectorWindow} from '@arcforge2/streaming/sector-window'
import * as T from 'three'
import {handoff,reveal,lotBand,occupy,edgePad} from './detail.js'
import {disposeBuilt} from '../library/kit.js'
// A cell always owns the same footprint. Only its visual description can
// change. Fixed collision and navigation are available before it is drawn.
const matrix=new T.Matrix4(),frustum=new T.Frustum()
const d2=(x,z,a,b)=>(x-a)*(x-a)+(z-b)*(z-b)
const probeSphere=new T.Sphere(),probeBox=new T.Box3(),pivot=new T.Vector3()
// Keep the exact current metrics externally readable even for distant
// parcels that the broad phase never passes to the residency selector.
const samples=Symbol('sector samples')
const cellState={
 get distance(){return this[samples]?this[samples].edge[this.rank]:this.initialDistance},
 set distance(d){this.initialDistance=d},
 get inView(){return this[samples]?!!(this[samples].masks[this.rank>>2]&(1<<(this.rank&3))):this.initialView},
 set inView(v){this.initialView=v}
}
// Authoring radii also drive residency, so they cannot be enlarged for
// visibility. Validate the actual render envelope independently. Late
// variants can expand it, never shrink it on the next retire.
function surveyEnvelope(c,v){
 const root=v.root||v
 if(!root.isObject3D||c.measured.has(root))return
 c.measured.add(root)
 root.updateWorldMatrix(true,true);pivot.set(c.x,c.y,c.z)
 root.traverse(m=>{
   if(!m.isMesh||m.isSkinnedMesh||!m.geometry.attributes.position?.count)return
   const shape=m.isInstancedMesh?m:m.geometry
   if(!shape.boundingSphere)shape.computeBoundingSphere()
   probeSphere.copy(shape.boundingSphere).applyMatrix4(m.matrixWorld)
   const radial=probeSphere.radius+pivot.distanceTo(probeSphere.center)
   if(radial<=c.visibilityRadius-.72)return
   // A sphere around a long street of instances can be very loose. Both
   // bounds contain every vertex, so choose the tighter conservative one.
   if(!shape.boundingBox)shape.computeBoundingBox()
   const {min:a,max:b}=probeBox.copy(shape.boundingBox).applyMatrix4(m.matrixWorld)
   if(probeBox.isEmpty())return
   const x=Math.max(pivot.x-a.x,b.x-pivot.x)
   const y=Math.max(pivot.y-a.y,b.y-pivot.y)
   const z=Math.max(pivot.z-a.z,b.z-pivot.z)
   c.visibilityRadius=Math.max(c.visibilityRadius,.72+Math.min(radial,Math.sqrt(x*x+y*y+z*z)))
 })
}
function order(a,b){return a.score-b.score}
// Only for decorations wholly determined by the absolute simulation clock.
// Interpolated motion, collisions, controllers and event producers must run
// on every tick. A menu or cut can interrupt a run of catch-up ticks, so the
// render path also drains the last pending state before collecting the world.
export function clockPresentation(publish){
 let time=0,pending=false
 function flush(){
   if(!pending)return
   pending=false
   publish(time)
 }
 function stage(clock,present=true){
   time=clock;pending=true
   if(present)flush()
 }
 return {stage,flush}
}
function visibleFallback(ranges,planes,masks){
 let visible=0
 for(let k=0;k<masks.length;k++){
  let mask=0
  for(let i=0;i<4;i++){
    const n=k*16+i,r=ranges[n+12]
    if(r<0)continue
    const x=ranges[n],y=ranges[n+4],z=ranges[n+8]
    let keep=true
    for(let j=0;j<24;j+=4)if(planes[j]*x+planes[j+1]*y+planes[j+2]*z+planes[j+3]<-r){keep=false;break}
    if(keep){mask|=1<<i;visible++}
  }
  masks[k]=mask
 }
 return visible
}
export class CellSet{
 constructor(scene){
   this.approach=new Approach()
   this.placements=new WeakMap()
   // Keep the registration order of simulation callbacks, independent of
   // frustum activation and replacement of a cell's current LOD.
   this.updaters=[]
   this.scene=scene;this.cells=[];this.queue=[];this.serial=0;this.fades=new Set()
   this.stats={lookAhead:this.approach.stats,cells:0,active:0,visible:0,levels:[0,0,0],queued:0,built:0,buildMs:0,simd:false}
   this.planes=new Float32Array(24)
   this.center=new T.Vector3(1e6,0,1e6)
 }
 add({id,x,y=5,z,radius=24,reach=442,high=61,mid=164,base=2,make,object,run,evict=true,skyline=false,solar=false}){
   if(!id||![x,y,z,radius].every(Number.isFinite)||(!object&&!make))throw Error('区块描述无效 '+id)
   // Earlier entry for a deterministic subset breaks up simultaneous
   // upgrades on a shared street. Never move the original cutoff closer.
   let seed=1779033703
   for(const c of String(id))seed=Math.imul(seed^c.charCodeAt(0),16777619)
   const cell={id,x,y,z,radius,reach,skyline,solar,high,mid,base,make,steps:run?null:make?.steps,run,evict,versions:[],active:null,level:-1,target:base,used:0,
     __proto__:cellState,[samples]:null,rank:this.cells.length,score:undefined,
     measured:new WeakSet(),visibilityRadius:radius+3.466,offset:-1,
     advance:(seed>>>0)/4294967296,fade:1,previous:null,reversed:false,
     outer:skyline||!Number.isFinite(reach)?null:{word:0,flags:4096}}
   const start=object||make(base)
   cell.versions[base]=start
   this.cells.push(cell)
   if(run)this.updaters.push(cell)
   this.ranges=null;this.stats.cells=this.cells.length
   return start
 }
 static(object,{x,z,y=5,radius,reach,...opt}){
   return this.add({id:object.root?.name||object.name||'suburb',x,z,y,radius,reach,base:0,object,evict:false,...opt})
 }
 rebuild(){
   this.window=new SectorWindow(this.cells,edgePad,78)
   const count=Math.ceil(this.cells.length/4)
   this.ranges=new Float32Array(count*16)
   this.masks=new Uint8Array(count)
   const metrics={edge:this.window.edge,masks:this.masks}
   for(let i=0;i<count*4;i++){
     const p=this.cells[i],j=(i>>2)*16+(i&3)
     if(!p){this.ranges[j+12]=-1;continue}
     p[samples]=metrics;p.rank=i
     p.offset=j+12
     for(const obj of p.versions)if(obj)surveyEnvelope(p,obj)
     this.ranges[j]=p.x;this.ranges[j+4]=p.y;this.ranges[j+8]=p.z;this.ranges[j+12]=p.visibilityRadius
   }
 }
 cover(c){
   if(!c.active)return
   const next=c.active.root||c.active
   if(!c.previous){
     handoff(next,0)
     return
   }
   const prev=c.previous.root||c.previous
   const t=reveal(c.fade)
   // Keep the same pixels on a reversal. Swap the owners of the intervals,
   // not the low and high ends of the coverage function.
   const k=Math.max(.002,Math.min(.998,c.reversed?1-t:t))
   handoff(next,c.reversed?-k:k)
   handoff(prev,c.reversed?k:-k)
 }
 finishFade(c){
   if(!c.previous)return
   const prev=c.previous.root||c.previous
   handoff(prev,0)
   prev.removeFromParent()
   c.previous=null;c.fade=1;this.fades.delete(c)
   this.cover(c)
 }
 blend(dt){
   for(const c of this.fades){
     c.fade=Math.min(1,c.fade+dt*(3.78+.83*c.advance))
     if(c.fade>=1||this.cut){this.finishFade(c);continue}
     this.cover(c)
   }
 }
 activate(cell,level){
   const next=cell.versions[level]||null
   if(cell.active===next)return
   if(this.window)this.window.live[cell.rank]=+!!next
   const old=cell.active
   if(next&&old&&cell.inView&&!this.cut){
     if(cell.previous===next){
       cell.previous=old;cell.active=next;cell.level=level
       cell.fade=1-cell.fade;cell.reversed=!cell.reversed
       this.cover(cell)
       return
     }
     this.finishFade(cell)
     cell.previous=old;cell.reversed=false;cell.fade=0;this.fades.add(cell)
   }else{
     this.finishFade(cell)
     if(old)(old.root||old).removeFromParent()
   }
   if(next){
     const root=next.root||next
     surveyEnvelope(cell,next)
     if(this.ranges&&cell.offset>=0)this.ranges[cell.offset]=cell.visibilityRadius
     if(cell.outer&&root.userData.bxEdge!==cell.outer){
       occupy(root,cell.outer);root.userData.bxEdge=cell.outer
     }
     this.scene.add(root)
     // Hiding a static parcel on a pan doesn't change its placement. A
     // real reparent, edited hierarchy or root transform still rebinds it.
     const placement=this.placements.get(root)
     root.updateWorldMatrix(true,false)
     const same=placement&&placement.epoch===root.afPlacementEpoch&&placement.count===root.children.length&&
       placement.matrix.equals(root.matrixWorld)&&placement.parent===root.parent
     if(!same)root.updateWorldMatrix(false,true)
     if(!same&&!cell.run&&!next.update&&root.isGroup&&root.children.every(v=>v.isInstancedMesh&&v.children.length===0)){
        fixedInstances(root)
        // No per-frame updater. This grouping and its local arrays stay bound
        // until the next placement epoch. Fade and visibility remain live.
        root.afPacket='fixed'
        sealDrawPage(root)
        this.placements.set(root,{parent:root.parent,matrix:root.matrixWorld.clone(),count:root.children.length,epoch:root.afPlacementEpoch})
        if(root.afSurvey===undefined)
           root.afSurvey=/^(?:inlet\.|pavement\.|promenade\.|云渡 · (地面|车路)|两岸 · 行道林|白汐 · 行驶方向)/.test(cell.id)
     }
   }
   cell.active=next;cell.level=level
   if(cell.previous)this.cover(cell)
 }
 prepare(camera,viewer,pack,quality='high'){
   if(!this.ranges)this.rebuild()
   const {stats,queue}=this,hi=quality==='high',lo=quality==='low'
   camera.updateMatrixWorld(true)
   matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
   frustum.setFromProjectionMatrix(matrix)
   for(let i=0;i<6;i++){
     const p=frustum.planes[i]
     p.normal.toArray(this.planes,4*i);this.planes[4*i+3]=p.constant
   }
   stats.simd=!!pack?.visibility
   stats.visible=stats.simd?pack.visibility(this.ranges,this.planes,this.masks):visibleFallback(this.ranges,this.planes,this.masks)
   const horizon=camera.userData.reach??13980
   const lod=(horizon<3000?.66:horizon<6000?.79:horizon<10000?.91:1)*(camera.userData.bxLite?.86:1)
   // Narrower lenses also need higher visual tiers at long range. Leave
   // the full distance available throughout normal and wide-angle movement.
   const optical=this.optical=Math.max(1,Math.min(1.48,.445*camera.projectionMatrix.elements[5]))
   const middle=Math.sqrt(optical),x=viewer.x,z=viewer.z
   const jump=d2(x,z,this.center.x,this.center.z)>53**2
   this.cut=jump||!this.serial||camera.userData.updateStep===0
   this.blend(Math.min(.055,camera.userData.updateStep??1/60))
   this.approach.begin(x-this.center.x,z-this.center.z,camera.userData.updateStep??1/60,this.cut,lo)
   this.center.set(x,0,z)
   queue.length=0;stats.active=0;stats.levels.fill(0)
   this.serial++
   const scope=camera.userData.scope,zoom=scope?1.38:1,window=this.window
   window.update(x,z,horizon,lo?68:121,lod,Math.max(middle,zoom),Math.max(optical,zoom),scope?1:lo?.801:1)
   const {state,edge:distances}=window,{cells,masks}=this
   const ahead=camera.userData.flying?13:6,closeFactor=hi?1.22:lo?.544:1,middleFactor=hi?1.22:lo?.727:1
   const selected=window.collect(masks,this.serial>512),indices=window.indices
   for(let at=0;at<selected;at++){
     const id=indices[at],i=id<0?~id:id
     const c=cells[i],edge=distances[i],policy=state[i]
     // A building keeps the coarsest level of its own silhouette in view.
     // It can still release expensive street-level detail exactly as before.
     if(id<0){
       if(c.active)this.activate(c,-1)
       // Near assets age out after the player has genuinely left the block.
       // Repeated pivots in a single intersection keep both levels resident.
       if(c.evict&&c.base>0&&edge>c.mid+78&&this.serial-c.used>512){
        for(let k=0;k<c.base;k++)if(c.versions[k]){
          const v=c.versions[k]
          if(v.dispose)v.dispose();else disposeBuilt(v.root||v)
          c.versions[k]=null
        }
       }
       continue
     }
     const distant=policy&4
     if(c.outer){
       if(distant)lotBand(c.outer,1-(edge-window.range[i])/window.pad[i],edge+c.radius)
       else c.outer.word=0
     }
     c.used=this.serial
     let desired=c.base
     if(!distant&&desired){
       const lead=c.advance*ahead
       const near=c.high*lod*optical*closeFactor+(c.level===0?12:0)+Math.min(lead,c.high*.27)
       const mid=c.mid*lod*middle*middleFactor+(c.level<=1&&c.level>=0?19:0)+Math.min(lead*1.799,c.mid*.19)
       const visualEdge=c.skyline?Math.max(edge,Math.abs(camera.position.y-c.y)-c.radius):edge
       desired=Math.min(c.base,visualEdge<near?0:visualEdge<mid?1:2)
       c.target=desired
       if(desired&&c.steps)this.approach.consider(c,desired-1,x,z,visualEdge,desired===1?near:mid)
     }else c.target=desired
     if(c.versions[desired]){if(c.active!==c.versions[desired])this.activate(c,desired)}
     else{
       if(!c.active)this.activate(c,c.versions[1]?1:c.base)
       c.score=edge+(!c.inView?52:0)+desired*32
       queue.push(c)
     }
     stats.active++;stats.levels[c.level]++
   }
   queue.sort(order)
   const start=performance.now(),max=jump?8:lo?1:2
   let created=0
   for(const c of queue){
     if(created>0&&(created>=max||performance.now()-start>(jump?32:2.71)))break
     c.versions[c.target]=this.approach.demand(c,c.target)
     stats.levels[c.level]--;this.activate(c,c.target);stats.levels[c.level]++
     created++;stats.built++
   }
   this.approach.tick(this.serial,queue.length>0)
   stats.queued=queue.length-created;stats.fades=this.fades.size
   stats.buildMs=Math.round((performance.now()-start)*100)/100
   return stats
 }
 update(dt,clock,viewer,night){
   for(const c of this.updaters)if(c.active&&c.run)c.run(c.active,dt,clock,viewer,night,c.distance)
 }
 dispose(){
   this.approach.clear()
   for(const c of this.fades)this.finishFade(c)
   for(const c of this.cells)for(const v of c.versions){
     if(v?.dispose)v.dispose()
     else if(v)disposeBuilt(v.root||v)
   }
   this.cells.length=0
   this.window=this.ranges=null
   this.updaters.length=0
 }
}
