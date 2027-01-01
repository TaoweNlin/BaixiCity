import {Vector3} from 'three'
import {Space,box,penetration,rayBox} from '@arcforge2/physics'
import {clamp} from '@arcforge2/core'
import {compileCover} from '@arcforge2/gameplay'

// The playable deck shares the city's coordinates and renderer. Keep a
// reversible collision layer so the original shore, traffic and navigation
// do not have to be edited, even when shutters open or props break.
export function makeArena(world,solids,bounds){
 const {west,east,north,south,y}=bounds
 const space=new Space({floor:y})
 const refs=new Map(),bodies=[],shutters=[]
 const origin=new Vector3(),axis=new Vector3()
 let revision=0,surfaces=null
 for(const b of solids){
   const body=box({...b,mask:7})
   body.ref=b;body.kind=b.kind
   if(b.hoist||b.kind==='gate')shutters.push({...body,section:null})
   refs.set(b,body);bodies.push(body)
 }
 function sync(force=false){
  let changed=force
  for(const b of bodies){
   const p=b.ref
   const mask=p.active===false?0:7
   if(mask!==b.mask||b.y!==p.y||b.h!==p.h)changed=true
   b.mask=mask;b.y=p.y;b.h=p.h
  }
  if(changed){space.boxes=bodies.filter(b=>b.mask);revision++;surfaces=null}
 }
 const enter=()=>{world.combatSpace=space;sync(true)}
 const leave=()=>{if(world.combatSpace===space)world.combatSpace=null}
 function clear(x,z,r=.38,ignore=null){
  if(x<west+r||x>east-r||z<north+r||z>south-r)return false
  for(const b of space.boxes){
   if(b.ref!==ignore&&b.y<y+1.79&&b.y+b.h>y+.05&&
       Math.abs(x-b.x)<.5*(Math.abs(b.c)*b.w+Math.abs(b.s)*b.d)+r&&
       Math.abs(z-b.z)<.5*(Math.abs(b.c)*b.d+Math.abs(b.s)*b.w)+r&&penetration(x,z,r,b,y+.83))return false
  }
  return true
 }
 function move(actor,dx,dz,r=.34){
   const p=space.move(actor,{x:dx,z:dz,y:0},{height:1.77,radius:r,mask:1})
   actor.x=clamp(actor.x,west+r,east-r)
   actor.z=clamp(actor.z,north+r,south-r)
   return p
 }
 function segment(a,b,pad=0,stop=0,mask=7){
   axis.subVectors(b,a)
   const d=axis.length()-stop
   if(d<=.0001)return null
   return space.ray(a,axis.normalize(),d,{pad,mask,floor:false})
 }
 function freePath(x,z,tx,tz,pad=.353){
   const d=Math.hypot(tx-x,tz-z)
   if(d<.025)return clear(tx,tz,pad)
   axis.set((tx-x)/d,0,(tz-z)/d)
   origin.set(x,y+.64,z)
   // A foot-height sight ray can pass under a partly raised shutter.
   // Until head clearance, navigation and the player sweep must still
   // use the whole closure. Only the moving doors need this extra check.
   for(const wall of shutters)if(wall.ref.active&&wall.ref.lift>0&&rayBox(origin,axis,wall,d,pad))return false
   return !space.ray(origin,axis,d,{pad,mask:1,floor:false})
 }
 sync(true)
 return {space,bounds,solids,refs,clear,move,segment,freePath,sync,enter,leave,get revision(){return revision},get coverGraph(){return surfaces??=compileCover(solids,y)}}
}

// Iterate the cells covered by each collider, including its padded rim.
// The narrow phase is shared with arena.clear (including custom sections).
// This also keeps breakables and the opening shutters cheap to update.
export function makeWalkGrid(arena,cell=.72,r=.406){
 const {west,east,north,south,y}=arena.bounds
 const W=Math.floor((east-west)/cell),H=Math.floor((south-north)/cell)
 const xs=Float64Array.from({length:W},(_,i)=>west+.5*cell+i*cell)
 const zs=Float64Array.from({length:H},(_,i)=>north+.5*cell+i*cell)
 const open=new Uint8Array(W*H),base=new Uint8Array(W*H)
 for(let j=0;j<H;j++)for(let i=0;i<W;i++)
   base[j*W+i]=+(xs[i]>=west+r&&xs[i]<=east-r&&zs[j]>=north+r&&zs[j]<=south-r)
 function rebuild(){
    if(!arena.space?.boxes){
       for(let k=0;k<open.length;k++)open[k]=+arena.clear(xs[k%W],zs[Math.floor(k/W)],r)
       return
    }
    open.set(base)
    for(const b of arena.space.boxes){
      if(b.y>=y+1.79||b.y+b.h<=y+.05)continue
      const c=Math.abs(b.c),s=Math.abs(b.s)
      const rx=.5*(c*b.w+s*b.d)+r,rz=.5*(c*b.d+s*b.w)+r
      const i0=Math.max(0,Math.floor((b.x-rx-west)/cell)),i1=Math.min(W-1,Math.floor((b.x+rx-west)/cell))
      const j0=Math.max(0,Math.floor((b.z-rz-north)/cell)),j1=Math.min(H-1,Math.floor((b.z+rz-north)/cell))
      for(let j=j0;j<=j1;j++){
        const z=zs[j];if(Math.abs(z-b.z)>=rz)continue
        for(let i=i0,k=j*W+i0;i<=i1;i++,k++){
          if(open[k]&&Math.abs(xs[i]-b.x)<rx&&penetration(xs[i],z,r,b,y+.83))open[k]=0
        }
      }
    }
 }
 return {W,H,open,rebuild,xs,zs}
}

// A walkability grid is shared by an entire squad. Rebuild only on a
// change to the collision set. Eight-connected A* disallows corner cuts.
export function makeNavigator(arena){
 const {west,north}=arena.bounds
 const cell=.72,{W,H,open:traversable,rebuild,xs,zs}=makeWalkGrid(arena,cell),size=W*H
 const scores=new Float32Array(size)
 const parent=new Int32Array(size),seen=new Uint32Array(size),closed=new Uint32Array(size)
 const heap=[],dx=[1,-1,0,0,1,1,-1,-1],dz=[0,0,1,-1,1,-1,1,-1]
 let version=-1,stamp=0
 const xAt=i=>xs[i%W],zAt=i=>zs[Math.floor(i/W)]
 function bake(){
  if(version===arena.revision)return
  rebuild()
  version=arena.revision
 }
 function nearest(x,z){
   const c=clamp(Math.floor((x-west)/cell),0,W-1),r=clamp(Math.floor((z-north)/cell),0,H-1)
   let best=-1,cost=Infinity
   for(let pad=0;pad<=6;pad++){
    for(let i=Math.max(0,c-pad);i<=Math.min(W-1,c+pad);i++){
     for(let j=Math.max(0,r-pad);j<=Math.min(H-1,r+pad);j++){
      const k=i+j*W
      if(!traversable[k])continue
      const d=(xAt(k)-x)**2+(zAt(k)-z)**2
      if(d<cost){cost=d;best=k}
     }
    }
    if(best>=0)return best
   }
   return -1
 }
 function push(id,value){
   let n=heap.length
   const node={id,value}
   heap.push(node)
   while(n){
    const parent=(n-1)>>1
    if(heap[parent].value<=value)break
    heap[n]=heap[parent];n=parent
   }
   heap[n]=node
 }
 function pop(){
   const q=heap[0].id,tail=heap.pop()
   if(heap.length){
    let n=0
    while(2*n+1<heap.length){
     const l=2*n+1,r=l+1,i=r<heap.length&&heap[r].value<heap[l].value?r:l
     if(heap[i].value>=tail.value)break
     heap[n]=heap[i];n=i
    }
    heap[n]=tail
   }
   return q
 }
 function route(from,to){
   if(arena.freePath(from.x,from.z,to.x,to.z))return [{x:to.x,z:to.z}]
   bake()
   const a=nearest(from.x,from.z),b=nearest(to.x,to.z)
   if(a<0||b<0)return []
   heap.length=0;stamp++;scores[a]=0;parent[a]=-1;seen[a]=stamp;push(a,0)
   const bx=b%W,bz=Math.floor(b/W)
   while(heap.length){
    const here=pop()
    if(closed[here]===stamp)continue
    closed[here]=stamp
    if(here===b){
      const path=[]
      for(let i=here;i!==a&&i>=0;i=parent[i])path.push({x:xAt(i),z:zAt(i)})
      path.reverse()
      if(arena.clear(to.x,to.z,.352))path.push({x:to.x,z:to.z})
      const out=[]
      for(let i=0;i<path.length;){
        let far=path.length-1
        const cur=out.at(-1)||from
        while(far>i&&!arena.freePath(cur.x,cur.z,path[far].x,path[far].z,.357))far--
        out.push(path[far]);i=far+1
      }
      return out
    }
    const x=here%W,z=Math.floor(here/W)
    for(let i=0;i<8;i++){
     const u=x+dx[i],v=z+dz[i]
     if(u<0||u>=W||v<0||v>=H)continue
     const j=u+v*W
     if(!traversable[j]||closed[j]===stamp||i>=4&&(!traversable[here+dx[i]]||!traversable[here+dz[i]*W]))continue
     const g=scores[here]+(i<4?1:1.41422)
     if(seen[j]===stamp&&scores[j]<=g)continue
     scores[j]=g;seen[j]=stamp;parent[j]=here
     const rx=Math.abs(bx-u),rz=Math.abs(bz-v)
     push(j,g+Math.max(rx,rz)+.4142*Math.min(rx,rz))
    }
   }
   return []
 }
 return {route,bake}
}
