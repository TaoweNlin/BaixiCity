import field from '../fringe.json' with {type:'json'}
import {frame,enabled} from '../plan.js'
export const {tiles,bush}=field
// Keep the line of sight between the corner and the clubhouse entrance.
export const trees=field.trees.map(([x,z,r,t])=>x===1176.01&&z===-61.22?[1182.7,-62.71,2.476,t]:[x,z,r,t])
export const paths=field.traces.map(([name,w,tone,points])=>({name,w,tone,points,line:frame(points)}))
// Share occupancy between the older wilderness, this garden, and the map.
const map=new Map(),idx=x=>Math.floor(x/16),key=(i,j)=>i+j*1024
function register(x,z,dx,dz,r){
 const D=Math.hypot(dx,dz),u=D?dx/D:0,v=D?dz/D:0
 const p={x,z,u,v,D,r}
 for(let i=idx(Math.min(x,x+dx)-r-1);i<=idx(Math.max(x,x+dx)+r+1);i++){
    for(let j=idx(Math.min(z,z+dz)-r-1);j<=idx(Math.max(z,z+dz)+r+1);j++){
       const k=key(i,j)
       if(!map.has(k))map.set(k,[])
       map.get(k).push(p)
    }
 }
}
for(const {line,w}of paths)for(const {x,z,u,v,len}of line.lines)register(x,z,u*len,v*len,w*.5+.942)
for(const [x,z]of trees)register(x,z,0,0,4.617)
for(const [x,z,r]of [[1192,-6,12],[1173,-79.5,19.72],[1165.6,-136.5,9],[1166,-200,9.8],[-818.8,-127,9],[-813,-499,8],[1166,-479,7.2]])register(x,z,0,0,r)
export function onBeds(x,z){
 if(!enabled)return false
 const a=map.get(key(idx(x),idx(z)))
 if(!a)return false
 for(const p of a){
    const dx=x-p.x,dz=z-p.z,k=Math.min(p.D,Math.max(0,dx*p.u+dz*p.v))
    if((dx-k*p.u)**2+(dz-k*p.v)**2<p.r*p.r)return true
 }
 return false
}
export function reserveBeds(grid){
 for(const {line,w}of paths)for(const f of line.lines)if(f.z< -679&&f.x<975)grid.path(f,{x:f.x+f.u*f.len,z:f.z+f.v*f.len},w*.5+.303,.923,.13)
}
