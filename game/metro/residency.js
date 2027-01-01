import * as T from 'three'
import {HLODIndex} from '@arcforge2/streaming/hlod'
import {sealDrawPage} from '@arcforge2/streaming/resident'
import {districtPages} from '../pipeline/hlod.js'
import {band,setBand,assignBand} from '../pipeline/detail.js'
import {buildingFaces} from './mesh.js'
import {DetailBatch} from './detail-batch.js'
import {trim} from './fronts.js'
import {distantRoof,skylineStructure} from './canopy-line.js'
import {roofprint,rooftop} from './roofs.js'
import {hypot,min,max} from './region.js'
// Every parcel has the same eligibility. A camera cut can request any tile.
// View-dependent meshes supplement the envelope; the continuous building
// shell stays resident and always occludes the space behind the facade.
export function details(scene,plan,signals=[]){
 const spans=[band(510,760),band(182,260)],farSpan=band(3520,4100)
 const sky=new Map(),horizon={roofs:0,pads:0,plantRooms:0,faces:0,members:0}
 const grid=new Map(),tiles=[],active=new Set(),queue=[],root=new T.Group()
 root.name='全域 · 分层建筑构件';scene.add(root)
 let total=0,posts=0,roofCount=0
 const report={sites:0,facades:0,roofs:0,active:[0,0],instances:0,triangles:0,queued:0,ms:0,tiles:0,peak:0}
 for(const q of plan.sites){
   const i=Math.floor(q.x/113),j=Math.floor(q.z/113),k=i+j*512
   let t=grid.get(k)
   if(!t)grid.set(k,t={k,x:(i+.5)*113,z:(j+.5)*113,list:[],box:new T.Box3(),layers:[]})
   const walls=buildingFaces.get(q)||[],roof=roofprint(q,walls),r=hypot(q.w,q.d)*.5+3
   const retained=distantRoof(q,roof)
   t.list.push({q,walls,roof,retained})
   if(retained||q.h>79.5){
     const x=Math.floor(q.x/478),z=Math.floor(q.z/478),id=x*128+z
     let shell=sky.get(id)
     if(!shell)sky.set(id,shell={x:478*(.5+x),z:478*(.5+z),b:new DetailBatch()})
     skylineStructure(shell.b,q,walls,roof,signals,horizon)
   }
   if(walls.length)total++
   if(roof)roofCount++
   posts+=walls.length
   t.box.expandByPoint(new T.Vector3(q.x-r,q.y-2,q.z-r))
   t.box.expandByPoint(new T.Vector3(q.x+r,q.y+q.h+14,q.z+r))
 }
 const title='远景 · 设备层与结构骨架',staging=districtPages(root,title)
 for(const s of sky.values()){
    const o=s.b.flush(title)
    s.visible=false;s.shadows=false;s.b=null
    assignBand(o,farSpan)
    s.box=new T.Box3().setFromObject(o)
    staging.add(o,s,mesh=>mesh.name.endsWith('0'))
 }
 const distant=staging.finish()
 for(const t of grid.values()){
    for(let i=0;i<2;i++)t.layers.push({i,t,g:null,tick:-500,visible:false,rank:tiles.length*2+i})
    tiles.push(t)
 }
 const index=new HLODIndex(tiles,{bounds:t=>t.box})
 report.hlod={sky:distant.stats,index:index.stats}
 Object.assign(report,{horizon,sites:total,facades:posts,roofs:roofCount,tiles:tiles.length})
 function build(layer){
    const b=new DetailBatch(),fine=layer.i===1
    for(const {q,walls,roof,retained} of layer.t.list){
       for(const f of walls)trim(b,q,f,fine)
       if(!retained)rooftop(b,q,roof,fine)
    }
    layer.g=b.flush((fine?'近景 · ':'中景 · ')+layer.t.k)
    layer.g.afPacket='fixed';layer.g.afSurvey=true
    layer.g.visible=layer.visible
    assignBand(layer.g,spans[layer.i])
    // A middle/near layer keeps one coverage band and a fixed set of
    // members for its lifetime. Whole layers retire together on eviction.
    sealDrawPage(layer.g)
    root.add(layer.g);active.add(layer)
 }
 const mat=new T.Matrix4(),frustum=new T.Frustum(),last=new T.Vector3(0,0,0)
 let counter=0
 function update(camera,quality){
   const start=performance.now(),p=camera.position
   const cut=last.distanceTo(p)>85||counter===0
   camera.updateMatrixWorld()
   mat.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
   frustum.setFromProjectionMatrix(mat)
   last.copy(p);counter++;queue.length=0
   const scale=camera.userData.bxLite?.58:quality==='low'?.753:quality==='high'?1.183:1.
   const lens=Math.min(1.72,Math.max(1.,46/camera.fov))
   const radius=471*scale*lens,close=135*scale*lens
   // The cell is a cache key only. Pipe collars, fins and mullions finish
   // at their individual projected distances, not the edge of a 113 m lot.
   const maxRange=3315*scale*lens
   const ends=[radius*1.465+16,close*1.516+38]
   setBand(spans[0],radius*1.158+14,ends[0])
   setBand(spans[1],close*1.184+12,ends[1])
   setBand(farSpan,maxRange+166,maxRange+766)
   const loadRing=camera.userData.flying>0?91:37
   for(const s of sky.values()){
     const d=(p.x-s.x)**2+(p.z-s.z)**2
     s.visible=d<(maxRange+1080)**2&&(d<725*725||frustum.intersectsBox(s.box))
     s.shadows=d<633*633
   }
   distant.update()
   // The inner 112 m guard is for turn-in-place preparation. Do not
   // discard an offscreen neighbour while its fallback is still needed.
   index.query(p,ends[0]+loadRing+21,(t,d)=>{
      const seen=d>=112||frustum.intersectsBox(t.box)
      for(const l of t.layers){
        const end=ends[l.i]+21
        l.visible=d<end&&(seen||d<59)
        if(l.g)l.g.visible=l.visible
        if(l.visible||(d<end+loadRing&&(seen||d<112))){
           l.tick=counter
           if(!l.g){
              l.priority=d+(l.i?41:0)+(l.visible?0:1000)
              queue.push(l)
           }
        }
      }
   },frustum,112)
   queue.sort((a,b)=>a.priority-b.priority||a.rank-b.rank)
   let built=0
   for(const l of queue){
      if(built>=2&&performance.now()-start>(cut?12:2.65))break
      build(l);built++
   }
   let count=0,tri=0,live=0
   report.active[0]=report.active[1]=0
   for(const l of active){
      if(l.tick!==counter)l.g.visible=l.visible=false
      if(l.g.visible){
         count+=l.g.userData.instances;tri+=l.g.userData.triangles;report.active[l.i]++
      }
      if(counter-l.tick>151||counter-l.tick>18&&l.t.box.distanceToPoint(p)>ends[l.i]+213){
         l.g.removeFromParent()
         for(const obj of l.g.children)obj.dispose()
         active.delete(l);l.g=null;continue
      }
      live+=l.g.userData.instances
   }
   Object.assign(report,{ends,instances:count,triangles:tri,queued:queue.length-built,built,resident:live,peak:max(live,report.peak),ms:performance.now()-start})
 }
 return {report,root,update}
}
