import {fixedInstances} from '../pipeline/world-updates.js'
import {lotBand,occupy} from '../pipeline/detail.js'
import {Build} from '../library/kit.js'
import {mount} from '../library/wordmark.js'
import {brandArt} from './brands.js'
// The atlas remains visible in the distance. Near occupied parcels activate
// real letter faces, mounts and glass tubing. One extrusion per design.
export function channels(root,anchors){
 const cells=new Map(),sites=[]
 const pitch=96,loc=(x,z)=>x+512*z
 const active=new Set()
 const stats={installed:0,lit:0,triangles:0,cached:0}
 function add(q){
    const i=Math.floor(q.x/pitch),j=Math.floor(q.z/pitch),key=loc(i,j)
    let c=cells.get(key)
    if(!c){c={list:[],x:(i+.5)*pitch,z:(j+.5)*pitch};cells.set(key,c)}
    sites.push(q);c.list.push(q);stats.installed++
 }
 for(const p of anchors)if(p.name==='channel')add(p)
 function build(c){
    const b=new Build()
    let n=0
    for(const q of c.list)n+=mount(b.at(q.x,q.y,q.z,q.yaw),q.art||brandArt(q.id,q.kind),q.w,q.h,q.crop)
    c.root=b.finish({name:'近景 · 立体店招'}).root
    fixedInstances(c.root);c.triangles=n
    c.band=lotBand({},1,159)
    occupy(c.root,c.band)
    root.add(c.root);stats.cached++
 }
 let prevX=1e6,prevZ=1e6,prevY=1e6
 function update(p){
    if((prevX-p.x)**2+(prevY-p.y)**2+(prevZ-p.z)**2<.49)return
    prevX=p.x;prevZ=p.z;prevY=p.y
    stats.lit=stats.triangles=0
    for(const c of active)c.root.visible=false
    active.clear()
    if(p.y>230)return
    const x=Math.floor(p.x/pitch),z=Math.floor(p.z/pitch)
    for(let i=x-3;i<=x+3;i++)for(let j=z-3;j<=z+3;j++){
       const c=cells.get(loc(i,j))
       if(!c)continue
       const dst=(c.x-p.x)**2+(c.z-p.z)**2+(p.y-5)**2
       if(dst>222**2)continue
       if(!c.root)build(c)
       const d=Math.sqrt(dst),amount=(222-d)/63
       lotBand(c.band,amount,d)
       c.root.visible=true;active.add(c)
       stats.lit+=c.list.length;stats.triangles+=c.triangles
    }
 }
 function survey(){
    return sites.filter(q=>q.w>5&&q.h>1.13).sort((a,b)=>Math.hypot(a.x-1706,a.z+897)-Math.hypot(b.x-1706,b.z+897)).slice(0,65)
      .concat(sites.filter(q=>q.art&&Math.hypot(q.x+31,q.z-60)<216).slice(0,44))
      .map(q=>({...q,name:(q.art||brandArt(q.id,q.kind)).name,art:undefined}))
 }
 return {stats,add,update,survey}
}
