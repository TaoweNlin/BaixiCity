import {Vector3,Color} from 'three'
import {clamp,lerp} from '@arcforge2/core'

export const bell=x=>Math.exp(-x*x)
export const V=(...xyz)=>new Vector3(...xyz)
export const patch=(x,y,w,h)=>bell(x/w)*bell(y/h)
const swatches=new Map()
export function tone(c,i,hex,mix=1,light=1){
  if(!swatches.has(hex))swatches.set(hex,new Color(hex))
  const base=swatches.get(hex)
  c.setXYZ(i,lerp(c.getX(i),base.r,mix)*light,lerp(c.getY(i),base.g,mix)*light,lerp(c.getZ(i),base.b,mix)*light)
}

// Retire only the indices of replaced patches. The wardrobe's original
// vertex offsets remain valid, including for the other outfit layers.
export function retire(g,exclude){
  const ids=g.index.array,kept=[]
  for(let i=0;i<ids.length;i+=3){
    const a=ids[i],b=ids[i+1],c=ids[i+2]
    if(!exclude(a,b,c))kept.push(a,b,c)
  }
  g.setIndex(kept)
}

// Rebuild the shading normals on reshaped shells and leave separately
// authored hard bevels, face normals and boot seams alone.
export function normals(g,lo,hi){
  const {position:p,normal:n}=g.attributes,index=g.index.array
  const values=new Float32Array(3*(hi-lo))
  const a=V(),b=V(),c=V()
  for(let j=0;j<index.length;j+=3){
    const i=index[j]
    if(i<lo||i>=hi)continue
    a.fromBufferAttribute(p,i)
    b.fromBufferAttribute(p,index[j+1]).sub(a)
    c.fromBufferAttribute(p,index[j+2]).sub(a)
    b.cross(c)
    for(let k=j;k<j+3;k++){
      const v=(index[k]-lo)*3
      values[v]+=b.x;values[v+1]+=b.y;values[v+2]+=b.z
    }
  }
  for(let i=lo;i<hi;i++){
    b.fromArray(values,(i-lo)*3)
    if(b.lengthSq()<1e-18)continue
    if(b.dot(a.fromBufferAttribute(n,i))<0)b.negate()
    b.normalize()
    n.setXYZ(i,b.x,b.y,b.z)
  }
}

// A local surface sampler for trim. The same triangle supplies the
// fabric point and the four bone weights. The embroidery therefore
// follows the drape, including the elbow and hip counter-rotation.
export function atlas(g,lo,hi){
  const {position:p,skinIndex:j,skinWeight:w}=g.attributes,idx=g.index.array
  const point=i=>V().fromBufferAttribute(p,i).multiplyScalar(1000)
  const vertices=Array.from({length:hi-lo},(_,k)=>point(k+lo))
  const bins=new Map(),unit=24
  for(let i=0;i<idx.length;i+=3){
    const u=idx[i],v=idx[i+1],t=idx[i+2]
    if(u<lo||u>=hi)continue
    const a=vertices[u-lo],b=vertices[v-lo],c=vertices[t-lo]
    const ab=b.clone().sub(a),ac=c.clone().sub(a)
    const cross=ab.clone().cross(ac)
    if(Math.abs(cross.z)<1e-5)continue
    const tri={a,ab,ac,u,v,t,iz:1/cross.z}
    const l=Math.floor(Math.min(a.x,b.x,c.x)/unit),r=Math.floor(Math.max(a.x,b.x,c.x)/unit)
    const y0=Math.floor(Math.min(a.y,b.y,c.y)/unit),y1=Math.floor(Math.max(a.y,b.y,c.y)/unit)
    for(let x=l;x<=r;x++)for(let y=y0;y<=y1;y++){
      const key=128*y+x
      if(!bins.has(key))bins.set(key,[])
      bins.get(key).push(tri)
    }
  }
  function locate(x,y,face=1){
    const bin=bins.get(Math.floor(x/unit)+128*Math.floor(y/unit))
    let best=-Infinity,hit
    if(!bin)return null
    for(const {a,ab,ac,u,v,t,iz} of bin){
      const dx=x-a.x,dy=y-a.y
      const k=(dx*ac.y-dy*ac.x)*iz
      const l=(dy*ab.x-dx*ab.y)*iz
      if(k<-.00004||l<-.00004||k+l>1.00004)continue
      const z=a.z+ab.z*k+ac.z*l
      if(z*face<best)continue
      best=z*face
      hit={x,y,z,blend:[[u,1-k-l],[v,k],[t,l]]}
    }
    return hit
  }
  function vertex(cut,x,y,hex,offset=.92,face=1,material='woven'){
    let hit=locate(x,y,face)
    if(!hit){
      for(let i=1;i<15&&!hit;i++)hit=locate(x-Math.sign(x)*i,y,face)
    }
    if(!hit)throw Error('Missing fabric at '+[x,y,lo])
    if(cut.seams&&!cut.closeSeams){
      cut.seams.push({index:cut.p.length/3,weights:hit.blend,depth:offset*face*.001,type:'surface'})
    }
    cut.vertex(V(hit.x,hit.y,hit.z+offset*face),hex,material)
    const weights=new Map()
    for(const [id,t] of hit.blend)for(let k=0;k<4;k++){
      const bone=j.getComponent(id,k),b=w.getComponent(id,k)
      if(b>0)weights.set(bone,(weights.get(bone)||0)+t*b)
    }
    const total=[...weights.entries()].sort((a,b)=>b[1]-a[1]).slice(0,4)
    const a=cut.w.length-4
    let rest=255
    for(let k=3;k>=1;k--){
      cut.j[a+k]=total[k]?.[0]||0
      cut.w[a+k]=clamp(Math.round((total[k]?.[1]||0)*255),0,rest)
      rest-=cut.w[a+k]
    }
    cut.j[a]=total[0][0];cut.w[a]=rest
  }
  return {locate,vertex}
}

