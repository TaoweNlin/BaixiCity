// Planting fields are specified in absolute metres. Do not send closures,
// meshes or street objects to the worker. One compact OBB grid is shared by
// deterministic tree, soil, grass and collision layout.
import * as T from 'three'
import {makeSite} from '../actors/research/ecology/site.js'
import {scatter} from '../actors/research/ecology/scatter.js'
import {farmPlots,plotAt,fieldMask,soilHeight} from '../world/datum.js'
import {smoothstep} from '@arcforge2/core'
const size=22
export const pastureSize=size
const id=(i,j)=>i+j*1024
export function countryside(x,z){
 if(z< -495.92){
   // An irregular, mixed-use strip on the edge of the city. Leave the
   // forecourts on both sides of the urban collector paved.
   const bank=1-smoothstep(-138,73,x)
   const rim=641+28*Math.sin(x*.017)+16*Math.cos(x*.039)
   const shoulder=smoothstep(500,528,-z)*bank
   return Math.max(shoulder,smoothstep(rim,rim+62,-z))
 }
 if(z< -277||z>82||x> -294)return 0
 const face=smoothstep(323,373,-x)
 const shore=smoothstep(-59,-11,-z)
 const west=smoothstep(599,686,-x)
 return face*Math.max(.937*shore,west)*smoothstep(-276,-243,z)*smoothstep(-81,-52,-z)
}
export function meadowTile(i,j){
 const x=(i+.5)*size,z=(j+.5)*size
 if(x< -789||x>969||z>96||z< -1054)return false
 if(z< -490)return x<129||z< -565
 return x< -300&&z> -289
}
export function exclusions(){
 const cells=new Map()
 const add=(x,z,hw,hd,c,s,taper=1)=>{
  const a=hw*Math.abs(c)+hd*Math.abs(s)+taper+4.6
  const b=hw*Math.abs(s)+hd*Math.abs(c)+taper+4.6
  const q=[x,z,hw,hd,c,s,taper]
  for(let i=Math.floor((x-a)/size);i<=Math.floor((x+a)/size);i++)
   for(let j=Math.floor((z-b)/size);j<=Math.floor((z+b)/size);j++){
     if(!meadowTile(i,j))continue
     const k=id(i,j)
     if(!cells.has(k))cells.set(k,[])
     cells.get(k).push(q)
   }
 }
 const box=(x,z,w,d,yaw=0,taper=1)=>add(x,z,w*.5,d*.5,Math.cos(yaw),Math.sin(yaw),taper)
 const path=(a,b,half,fade=.864,overlap=.106)=>{
   const dx=b.x-a.x,dz=b.z-a.z,k=Math.hypot(dx,dz)
   if(k<.001)return
   add((a.x+b.x)*.5,(a.z+b.z)*.5,k*.5+overlap,half,dx/k,-dz/k,fade)
 }
 const forTile=(i,j)=>cells.get(id(i,j))||[]
 return {add,box,path,forTile,cells}
}
export function room(features,x,z,clearance=0){
 let weight=1
 for(let k=0;k<features.length;k++){
   const q=features[k],u=x-q[0],v=z-q[1]
   const a=Math.abs(u*q[4]-v*q[5])-q[2]
   if(a>=q[6]+clearance)continue
   const b=Math.abs(u*q[5]+v*q[4])-q[3]
   const d=Math.max(a,b)-clearance
   if(d<=0)return 0
   if(d<q[6])weight=Math.min(weight,smoothstep(0,q[6],d))
 }
 return weight
}
const isBed=(x,z)=>plotAt(x,z,.082)
// The last tile can extend beyond the high-resolution survey. End the
// meadow in a soft, fixed belt and leave the whole seafront apron paved.
export function pasture(x,z){
 const boundary=Math.min(x+791,967-x,z+1055)
 if(boundary>26&&z<=63)return countryside(x,z)
 const wind=3.3*Math.sin(.143*x+.052*z)+2.6*Math.cos(.092*z-.134*x)
 return countryside(x,z)*smoothstep(1,19+wind,boundary)*(1-smoothstep(63,74,z))
}
export function sow({i,j,lod,features}){
 const x=(i+.5)*size,z=(j+.5)*size
 // A transform-only receiver avoids allocating a Mesh, GPU attributes and
 // a second copy of each matrix just to transfer the placement to the game.
 const map=new Map(),mx=new T.Matrix4(),scale=new T.Vector3(),p=new T.Vector3(),identity=new T.Quaternion()
 const receiver={put(g,x,y,z,w,h,d,tint,mat,q){
   let data=map.get(g.name)
   if(!data)map.set(g.name,data=[])
   mx.compose(p.set(x,y,z),q||identity,scale.set(w,h,d))
   const e=mx.elements
   data.push(e[0],e[1],e[2],e[4],e[5],e[6],e[8],e[9],e[10],x,y,z,tint.r,tint.g,tint.b)
 }}
 const shared={x,z,w:size,d:size,grade:soilHeight,ground:false,lod}
 const mask=(x,z)=>isBed(x,z)?0:pasture(x,z)*room(features,x,z)
 // No surface mesh per patch. The permanent soil and ridges come from the
 // independent terrain grid, and therefore survive worker cancellation.
 const stat={submit(){},add(){},high(){}}
 const grass=makeSite({...shared,seed:731,kind:'meadow',mask,density:[.93,.841,.679][lod]})
 scatter(receiver,grass,stat)
 for(const f of farmPlots)if(Math.abs(x-f.x)<f.w*.5+size*.5&&Math.abs(z-f.z)<f.d*.5+size*.5){
   const rows=makeSite({...shared,seed:f.seed,rowYaw:f.rowYaw,kind:'paddy',density:1,mask:(u,v)=>fieldMask(f,u,v)})
   scatter(receiver,rows,stat)
 }
 return {i,j,lod,groups:Array.from(map,([name,v])=>({name,data:new Float32Array(v)}))}
}
