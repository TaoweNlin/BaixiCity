import {sealTierPage} from '@arcforge2/streaming/resident'
import {SectorBoxes} from '@arcforge2/streaming/sector-window'
import * as T from 'three'
import {Build,disposeBuilt} from '../library/kit.js'
import {fringe} from './region.js'
import {valleyStands} from './high-forest.js'
import {reveal} from '../pipeline/detail.js'

// The fine grid is for preparing nearby real boughs. The shared canopy
// silhouettes occupy larger batches. Every transform, colour, fork and
// planting point belongs to the same tree in both buffers.
export function forestBatches(scene,clusters,points,{branch,detailed,kernel,mount,outer}){
 const root=new T.Group(),grids=new Map(),local=new Map(),retained=new Set(),shapes=new Map()
 root.name='城际绿廊';scene.add(root)
 const info={tiles:clusters.size,near:0,medium:0,far:0,active:0,rebuilt:0,visible:0}
 const aabb=new T.Box3(),p=new T.Vector3()
 const size=476
 for(const t of clusters.values()){
   aabb.makeEmpty()
   const step=t.rim?799:size
   for(const tree of t.list){
     const x=Math.floor(tree.x/step),z=Math.floor(tree.z/step),key=x+128*z+(tree.old?64000:t.rim?128000:0)
     let batch=grids.get(key)
     if(!batch)grids.set(key,batch={x,z,old:tree.old,list:[],bounds:new T.Box3()})
     batch.list.push(tree)
     const radius=7.7*Math.max(tree.sx,tree.sy,tree.sz)+1
     aabb.expandByPoint(p.set(tree.x-radius,tree.y-1,tree.z-radius));batch.bounds.expandByPoint(p)
     aabb.expandByPoint(p.set(tree.x+radius,tree.y+11.7*tree.sy,tree.z+radius));batch.bounds.expandByPoint(p)
   }
   if(!t.old){
     const key=Math.floor(t.x/288)+256*Math.floor(t.z/288)
     if(!local.has(key))local.set(key,[])
     local.get(key).push({t,box:aabb.clone(),group:null,seen:-1,count:0})
   }
 }
 // Far and medium trees share the same instance matrix and instance colour.
 // Register only the original set once with the long-range shadow renderer.
 for(const chunk of grids.values()){
    const b=new Build(),families=new Map()
    for(const t of chunk.list){
       const k=kernel(t);families.set(k.geometry,k);detailed(b,t)
    }
    const shell=chunk.group=mount(root,'林带 · '+chunk.x+' / '+chunk.z,b)
    chunk.sphere=chunk.bounds.getBoundingSphere(new T.Sphere())
    chunk.count=chunk.list.length;chunk.list=null
    for(const m of shell.children){
       const asset=families.get(m.geometry)
       shapes.set(m,asset)
       m.userData.afForest={asset,old:chunk.old,first:0,last:1}
    }
    sealTierPage(shell)
 }
 const groups=Array.from(grids.values()),mat=new T.Matrix4(),frustum=new T.Frustum()
 const footprint=new SectorBoxes(groups),gates=new Uint8Array(groups.length)
 const valleys=outer&&valleyStands(root,outer,{branch,detailed,kernel,mount})
 const ranges=new Float32Array(8)
 let serial=0
 function activate(cell){
    const b=new Build()
    let count=0
    for(const t of cell.t.list){
       if(t.sy<=.43)continue
       branch(b,t,0);count++
    }
    cell.count=count
    cell.group=mount(root,'近林 · 树干与叶簇',b)
    for(const m of cell.group.children){
       m.userData.afTrunk=true
       m.userData.spatialGrowth=true
    }
 }
 function update(camera,quality){
   serial++
   const eye=camera.position,high=quality==='high'
   const mobile=!!camera.userData.bxLite
   const base=mobile?238:quality==='low'?322:high?618:471
   const lens=Math.max(1,Math.min(1.91,52/camera.fov))
   const mid=base*lens*1.166,far=mid+Math.max(132,base*.32)
   const range=(mobile?2080:quality==='low'?2866:4673)*Math.max(1,lens*.742)
   const level=Math.max(reveal((eye.y-68)/53),reveal((fringe(eye.x,eye.z)-22)/70))
   const approach=Math.sqrt(lens)
   ranges[0]=(mobile?33:49.9)*approach;ranges[1]=(mobile?46:67.5)*approach
   ranges[2]=mid;ranges[3]=far;ranges[4]=range+106;ranges[5]=range+608
   ranges[6]=level;ranges[7]=lens
   camera.userData.afForest=ranges
   camera.updateMatrixWorld()
   mat.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
   frustum.setFromProjectionMatrix(mat)
   info.near=info.medium=info.far=info.active=info.rebuilt=info.visible=info.submissions=0
   for(let i=0;i<groups.length;i++){
     const c=groups[i],d=footprint.distance(i,eye)
     const shown=d<ranges[5]+21&&(d<221||footprint.intersects(i,frustum.planes))
     c.group.visible=shown
     if(!shown)continue
     const maxD=footprint.farthest(i,eye)
     const first=d>far+14?1:0,last=maxD<mid-14?0:1
     const cast=d<186,gate=1+first+2*last+4*cast
     // All meshes in a sealed tree page use the same live range. Distances
     // and coverage uniforms still update even when the end tiers are stable.
     if(gate!==gates[i]){
       gates[i]=gate
       for(const m of c.group.children){
          const f=m.userData.afForest
          f.first=first;f.last=last
          m.castShadow=cast
       }
     }
     info.visible+=c.count;info.submissions+=c.group.children.length
     if(first)info.far+=c.count
     else info.medium+=c.count
   }
   const edge=ranges[1]*1.222+4
   valleys?.(eye,frustum,ranges,info,camera.userData.updateStep===0?1:Math.min(.055,camera.userData.updateStep??1/60))
   const ix=Math.floor(eye.x/288),iz=Math.floor(eye.z/288)
   // The largest potential overlap is half a 192 m plot + crown support
   // + the optical near range + the preparation margin, all below 288 m.
   for(let u=ix-1;u<=ix+1;u++)for(let v=iz-1;v<=iz+1;v++){
     const sector=local.get(u+256*v)
     if(sector)for(const cell of sector)retained.add(cell)
   }
   for(const c of retained){
     const d=c.box.distanceToPoint(eye)
     if(d>edge+26){
       if(c.group){
          c.group.visible=false
          if(serial-c.seen>149||d>716){disposeBuilt(c.group);c.group=null}
       }
       if(!c.group)retained.delete(c)
       continue
     }
     c.seen=serial
     if(!c.group){activate(c);info.rebuilt++}
     c.group.visible=d<edge
     if(!c.group.visible)continue
     info.active++
     info.near+=c.count
   }
   info.near=Math.min(info.near,info.medium);info.medium-=info.near
 }
 return {count:points.length,points,root,shapes,info,update}
}
