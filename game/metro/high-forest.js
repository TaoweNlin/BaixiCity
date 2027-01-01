import {sealTierPage} from '@arcforge2/streaming/resident'
import * as T from 'three'
import {Build,disposeBuilt} from '../library/kit.js'
import {reveal} from '../pipeline/detail.js'
import {peak,ridge,step} from './region.js'
import {under} from './decks.js'
import {cutDistance} from './grading.js'

// The two main mountains already have surveyed stands, villas and viewing
// corridors. The outer ring is sampled on the actual triangle mesh. A crest
// gets permanent silhouettes. Approaching a valley reveals the trees
// between them, on the same deterministic lattice.
const pitch=12,side=16
export const span=pitch*side
function field(i,j,k=0){
 let v=Math.imul(i,1597334677)^Math.imul(j,3812015801)^Math.imul(k+17,1013904223)
 v=Math.imul(v^(v>>>15),2246822519)
 v=Math.imul(v^(v>>>13),3266489917)
 return ((v^(v>>>16))>>>0)/4294967296
}
export function outside(x,z,pad=0){
 return z< -505+pad&&(z< -3320+pad||x< -3030+pad||x>4240-pad)&&
    x> -5440-pad&&x<6630+pad&&z> -6520-pad
}
export function highlandGrid(groundAt){
 const grid=new Map()
 const soil={}
 function classify(i,j){
    const key=i+128*j
    if(grid.has(key))return grid.get(key)
    const x=i*span,z=j*span
    if(!outside(x+span*.5,z+span*.5,span*.52))return null
    // Curvature on a much longer baseline than the trunk radius. It
    // captures broken ridge lines, without mistaking a small bank for a hill.
    let bands=null
    for(let u=0;u<4;u++)for(let v=0;v<4;v++){
       const X=x+(u+.5)*48,Z=z+(v+.5)*48
       const y=groundAt(X,Z)
       if(y<3.52)continue
       const a=groundAt(X-47,Z),b=groundAt(X+47,Z),c=groundAt(X,Z-47),d=groundAt(X,Z+47)
       const convex=Math.max(2*y-a-b,2*y-c-d)
       const density=step(2.61,14.3,convex)*step(32,147,y)
       bands??=new Float32Array(16)
       bands[u*4+v]=.012+.384*density
    }
    grid.set(key,bands)
    return bands
 }
 function sites(i,j,permanent,add){
   const bands=classify(i,j)
   if(!bands)return
   for(let u=0;u<side;u++)for(let v=0;v<side;v++){
     const I=i*side+u,J=j*side+v
     const rate=bands[(u>>2)*4+(v>>2)]
     if(!rate||permanent!==(field(I,J,5)<rate))continue
     const x=(I+.16+.722*field(I,J,7))*pitch
     const z=(J+.158+.691*field(I,J,1))*pitch
     if(!outside(x,z)||(x-peak.x)**2+(z-peak.z)**2<1045**2||(x-ridge.x)**2+(z-ridge.z)**2<892**2)continue
     const y=groundAt(x,z,soil)
     if(y<6.3||soil.rock>.043||soil.steep>1.91)continue
     const edge=under(x,z)
     if(edge&&(edge.r.bridge||edge.edge<5.6)||cutDistance(x,z)<10.8)continue
     const age=field(I,J,4),size=(1.797+1.214*age)*(permanent?1.083:1.)
     if(!groundAt.accepts(x,z,1.369*size))continue
     const mix=field(I,J,9)
     add(x,y,z,size,mix,field(I,J,13))
   }
 }
 function ridges(add){
   for(let i=-29;i<=34;i++)for(let j=-34;j<=-2;j++)sites(i,j,true,add)
 }
 return {ridges,sites}
}

function sample(x,y,z,size,tone,angle){
 const moisture=.5+.189*Math.sin(.018*x-.033*z)+.194*Math.cos(.022*z+.027*x)
 const tint=new T.Color(.371+.311*moisture,.436+.222*tone+.131*moisture,.868-.314*moisture)
 const sy=(.89+.173*angle)*size
 return {x,y:y-.172*size,z,size,wild:true,old:false,rim:true,yaw:angle*6.2831853,sy,
     sx:size*(1.132+.259*tone),sz:size*(1.218+.171*angle),
     kind:tone<.46?'camphor':'elm',variant:0,tint}
}
export function timberline(groundAt,clusters,points){
 const field=highlandGrid(groundAt)
 field.ridges((...args)=>{
   const p=sample(...args),i=Math.floor(p.x/span),j=Math.floor(p.z/span)
   const key='rim/'+i+'/'+j
   let bucket=clusters.get(key)
   if(!bucket)clusters.set(key,bucket={x:(i+.5)*span,z:(j+.5)*span,k:span,wild:true,rim:true,old:false,list:[]})
   bucket.list.push(p);points.push(p)
 })
 return field
}

// Keep the distant silhouette independent of valley streaming. Only the
// space between those trees needs new transforms on approach. All geometry
// is shared with existing urban trees and may be retired by tile.
export function valleyStands(root,field,{branch,detailed,kernel,mount}){
 const active=new Map(),queue=[],sky=new T.Box3(),p=new T.Vector3()
 let serial=0
 const last=new T.Vector3(1e6,0,1e6)
 function grow(c){
   const b=new Build(),families=new Map()
   sky.makeEmpty()
   field.sites(c.i,c.j,false,(...args)=>{
      const tree=sample(...args)
      c.list.push(tree)
      const asset=kernel(tree)
      families.set(asset.geometry,asset)
      detailed(b,tree)
      const span=7.7*Math.max(tree.sx,tree.sz)+1
      sky.expandByPoint(p.set(tree.x-span,tree.y-1,tree.z-span))
      sky.expandByPoint(p.set(tree.x+span,tree.y+11.7*tree.sy,tree.z+span))
   })
   c.done=true
   if(!c.list.length)return
   c.box=sky.clone()
   c.group=mount(root,'山谷 · '+c.i+' / '+c.j,b)
   for(const m of c.group.children){
     m.userData.afForest={asset:families.get(m.geometry),first:0,last:1,valley:true}
     m.userData.skipTide=true
   }
   sealTierPage(c.group)
 }
 function wake(c){
   const b=new Build()
   for(const tree of c.list)branch(b,tree,0)
   c.close=mount(root,'近林 · 山谷枝梢',b)
   for(const m of c.close.children){
      m.userData.afTrunk=true;m.userData.spatialGrowth=true
   }
 }
 return function update(eye,frustum,ranges,info,dt){
   const lens=Math.min(1.39,Math.sqrt(ranges[7]))
   const near=ranges[1]*1.222+5,far=504*lens,edge=1814*lens,load=edge+168
   const cut=last.distanceToSquared(eye)>155*155
   last.copy(eye);serial++;queue.length=0
   info.valley=info.valleyTiles=info.valleyQueue=0
   if(outside(eye.x,eye.z,load+span)){
     const fromX=Math.floor((eye.x-load)/span),toX=Math.floor((eye.x+load)/span)
     const fromZ=Math.floor((eye.z-load)/span),toZ=Math.floor((eye.z+load)/span)
     for(let i=fromX;i<=toX;i++)for(let j=fromZ;j<=toZ;j++){
       const x=(i+.5)*span,z=(j+.5)*span
       if(!outside(x,z,span*.52))continue
       const d=Math.max(0,Math.abs(x-eye.x)-span*.5)**2+Math.max(0,Math.abs(z-eye.z)-span*.5)**2
       if(d>load*load)continue
       const k=i+128*j
       let c=active.get(k)
       if(!c)active.set(k,c={i,j,done:false,group:null,list:[],close:null,fade:cut?1:0,transition:{weight:0}})
       c.seen=serial
       if(cut)c.fade=1
       if(c.done)continue
       c.d=d;queue.push(c)
     }
   }
   if(queue.length){
     const start=performance.now()
     queue.sort((a,b)=>a.d-b.d)
     const budget=cut?6.31:1.27
     let index=0
     for(const c of queue){
        grow(c);index++
        if(index>1&&performance.now()-start>budget)break
     }
     info.valleyQueue=queue.length-index
   }
   for(const [k,c] of active){
     if(c.seen!==serial){
       if(c.group)c.group.visible=false
       if(c.close)c.close.visible=false
       if(serial-c.seen>119||cut){
         if(c.group)disposeBuilt(c.group)
         if(c.close)disposeBuilt(c.close)
         active.delete(k)
       }
       continue
     }
     if(!c.group)continue
     info.valleyTiles++
     const d=c.box.distanceToPoint(eye)
     const live=d<edge+18&&(d<190||frustum.intersectsBox(c.box))
     c.group.visible=live
     c.fade=Math.min(1,c.fade+dt*3.79)
     c.transition.weight=c.fade>=1?0:Math.max(.002,reveal(c.fade))
     if(d<near+24&&!c.close)wake(c)
     if(c.close){
       c.close.visible=d<near
       if(d>near+148){disposeBuilt(c.close);c.close=null}
       else for(const m of c.close.children)m.userData.afTransit=c.transition
     }
     if(!live)continue
     info.valley+=c.list.length
     const first=d>far+16?1:0
     for(const m of c.group.children){
        m.castShadow=d<185
        m.userData.afForest.first=first
        m.userData.afTransit=c.transition
     }
   }
 }
}
