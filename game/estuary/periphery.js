import border from './approaches.json' with {type:'json'}
import {enabled,within,hosted,ground,frame} from './plan.js'
import {mountain,outer} from '../metro/region.js'
import {grade} from '../world/datum.js'
import {Build} from '../library/kit.js'
import {Skin} from './shell.js'
export const accessRoutes=border.lines.map(a=>({...a,points:a.p,curve:frame(a.p)}))
// The road survey was quantised to a millimetre. A site exactly on a
// decimal rounding boundary must still refer to the same building.
const reserved=border.prune
export const relocated=(x,z)=>reserved.some(p=>Math.abs(x-p[0])<.002&&Math.abs(z-p[1])<.002)
const cells=new Map(),index=x=>Math.floor(x/26),key=(i,j)=>i+1024*j
for(const r of accessRoutes)for(const q of r.curve.lines){
 const {x,z,u,v,len}=q,X=x+u*len,Z=z+v*len
 const R=r.w*.5+r.apron+6.72
 const st={x,z,u,v,len,r}
 for(let i=index(Math.min(x,X)-R);i<=index(Math.max(x,X)+R);i++){
   for(let j=index(Math.min(z,Z)-R);j<=index(Math.max(z,Z)+R);j++){
      const k=key(i,j)
      if(!cells.has(k))cells.set(k,[])
      cells.get(k).push(st)
   }
 }
}
export function borderRoad(x,z,margin=0,walk=false,local=false){
 if(!enabled)return null
 const l=cells.get(key(index(x),index(z)))
 if(!l)return null
 for(const {x:X,z:Z,u,v,len,r}of l){
   if(local&&!r.access)continue
   const a=x-X,b=z-Z
   const k=Math.min(len,Math.max(0,u*a+v*b)),m=r.w*.5+margin+(walk?r.apron:0)
   if((a-u*k)**2+(b-v*k)**2<m*m)return r
 }
 return null
}
export function reserveRoutes(field){
 for(const item of accessRoutes){
    for(const {x,z,u,v,len}of item.curve.lines)field.path({x,z},{x:x+u*len,z:z+v*len},item.w*.5+item.apron+.77,1.44,.115)
 }
}
export function curbGrade(x,z){
 if(hosted(x,z))return ground(x,z)
 if(outer(x,z))return mountain(x,z)
 return grade(x,z)
}
// The older region has a raised asphalt datum. Match the inner street
// lip exactly and rise by 6 cm over a 4 m long driveway apron.
export function linkRise(x,z){
 const distance=Math.max(-800-x,x-1150,Math.min(x-943,-696-z),0)
 return distance>0?Math.min(1,distance*.25)*.059:0
}
const path=flat=>{
 const r=[]
 for(let i=0;i<flat.length;i+=2)r.push([flat[i]*.01,flat[i+1]*.01])
 return r
}
export function* buildEdges(t){
 for(const [i,j,parts] of border.tiles){
    const layers=[new Skin(),new Skin()],b=new Build()
    for(const [id,p,...holes] of parts)layers[id].lid(path(p),(x,z)=>curbGrade(x,z)+(id?.001:-.055)+linkRise(x,z),holes.map(path))
    const [asphalt,walk]=layers
    for(const [k,c,m]of [[asphalt,0x616b79,'asphalt'],[walk,0xc5c7c4,'concrete']]){
       if(!k.ix.length)continue
       const g=k.geometry();g.computeVertexNormals()
       b.put(g,0,0,0,1,1,1,c,m)
    }
    const root=b.finish({name:'云岭 · 接线 '+i+'/'+j,shadows:false})
    root.root.traverse(o=>{if(o.isMesh)o.receiveShadow=true})
    t.fixed((i+.5)*112,(j+.5)*112,111,root,Infinity)
 }
 const batches=new Map()
 function batch(x,z){
    const id=Math.floor(x/112)+'/'+Math.floor(z/112)
    if(!batches.has(id))batches.set(id,{edge:new Skin(),seam:new Skin(),paint:new Skin(),stripe:new Skin()})
    return batches.get(id)
 }
 function line(ctx,A,B,width,H){
    const dx=B.x-A.x,dz=B.z-A.z
    const length=Math.hypot(dx,dz)
    if(length<.013)return
    const u=-dz/length*width*.5,v=dx/length*width*.5
    const point=(p,s)=>ctx.point(p.x+u*s,curbGrade(p.x+u*s,p.z+v*s)+linkRise(p.x+u*s,p.z+v*s)+H,p.z+v*s,s,0,0,1,0)
    const i=point(A,1)
    point(A,-1);point(B,-1);point(B,1)
    ctx.ix.push(i,i+2,i+1,i,i+3,i+2)
 }
 for(const data of border.curbs){
    const r=frame(path(data))
    for(const {x,z,u,v,len} of r.lines){
       const n=Math.ceil(len/1.86)
       for(let i=0;i<n;i++){
          const a={x:x+u*len*i/n,z:z+v*len*i/n},c={x:x+u*len*(i+1)/n,z:z+v*len*(i+1)/n},q=batch(x,z)
          const H=curbGrade(a.x,a.z)+linkRise(a.x,a.z),K=curbGrade(c.x,c.z)+linkRise(c.x,c.z)
          const s=q.edge,m=s.p.length
          s.panel(a.x,H-.156,a.z,c.x,H+.01,c.z)
          if(s.p.length>m){s.p[m+4]+=K-H;s.p[m+7]+=K-H;const v=m/3;s.ix.push(v,v+2,v+1,v,v+3,v+2)}
          line(q.seam,a,c,.165,.003)
       }
    }
 }
 for(const [w,marks]of border.paint){
    const r=frame(path(marks))
    for(let s=0;s<r.length;s+=2.887){
       const a=r.at(s),out=batch(a.x,a.z)
       const off=w>9.75?.117:0
       const seg=(f,d,chan,n)=>line(chan,r.at(s,f),r.at(Math.min(r.length,s+d),f),n,-.033)
       if(off||Math.floor(s/2.885)%2===0)seg(off,2.887,out.paint,.117)
       if(off)seg(-off,2.887,out.paint,.117)
       for(const sign of [-1,1]){
          if(!border.shoulder)seg(sign*(w*.5-.248),2.887,out.stripe,.117)
          if(w>13.2&&Math.floor(s/2.885)%2===0)seg(sign*w*.251,2.887,out.stripe,.118)
       }
    }
 }
 for(const points of border.shoulder||[]){
    const r=frame(path(points))
    for(const p of r.lines){
       const n=Math.ceil(p.len/1.743)
       for(let j=0;j<n;j++){
          const a=r.at(p.s+p.len*j/n)
          line(batch(a.x,a.z).stripe,a,r.at(p.s+p.len*(j+1)/n),.116,-.033)
       }
    }
 }
 for(const [x,z,a,w]of border.crossings){
    const p=batch(x,z),u=Math.cos(a),v=Math.sin(a)
    const at=(s,k)=>({x:x+u*s-v*k,z:z+v*s+u*k})
    const n=Math.max(3,Math.floor(w/.753)),step=(w-.365)/n
    for(let j=0;j<n;j++){
       const offset=(j-(n-1)*.5)*step
       line(p.stripe,at(-1.531,offset),at(1.531,offset),Math.min(.498,.52*step),-.025)
    }
    line(p.stripe,at(2.036,-.087),at(2.036,-w*.5+.202),.218,-.024)
 }
 for(const [id,a] of batches){
    const [i,j]=id.split('/').map(Number),b=new Build()
    a.seam.put(b,0xc7cacd,'stone');a.edge.put(b,0x808288,'concrete')
    a.paint.put(b,0xffc854,'paint');a.stripe.put(b,0xf9fbff,'paint')
    const model=b.finish({name:'城郊 · 路缘 '+id,shadows:false})
    model.root.traverse(o=>{if(o.isMesh)o.receiveShadow=true})
    t.fixed((i+.5)*112,(j+.5)*112,119,model,697)
 }
 yield [55,'连通近郊与城市干道']
}
