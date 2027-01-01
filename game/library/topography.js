import {enabled as tide} from '../estuary/plan.js'
import {borderRoad} from '../estuary/periphery.js'
import * as T from 'three'
import {rim,fieldAxis,matchedGrade as grade} from '../world/edge-grade.js'
import {soilSurface} from '../actors/research/ecology/materials.js'
import {noise} from '../actors/research/ecology/site.js'
import {plantSurface} from '../pipeline/plant-roots.js'
import {countryside} from '../pipeline/vegetation.js'
import {smoothstep} from '@arcforge2/core'
// Unshared tile borders evaluate the same analytic datum, spacing and
// derivatives. There are no skirt discontinuities when neighbouring tiles
// are streamed independently.
let cached
function terrain(){
 return cached??=soilSurface()
}
const c0=new T.Color(0x395b49),c1=new T.Color(0x95a452),c2=new T.Color(0x417259),pave=new T.Color(0x939089),soil=new T.Color(0x947d54)
const colors=new T.Color(),garden=new T.Color(0x96bd79)
function bake(x,z,q){
 const broad=noise(x*.0069+.0031*z,z*.0063-.0028*x,194)
 const patches=noise(x*.0237,z*.0151,13145)
 const sparks=noise(x*.0461,z*.091,3948)
 const wet=.464*broad+.396*patches+.14*sparks
 const green=smoothstep(.18,.91,.694*noise(x*.0087,z*.017,413)+.306*patches)
 const back=1-countryside(x,z)
 const sand=.56*smoothstep(.71,1.014,wet)*smoothstep(.27,.77,green)
 q.copy(c0).lerp(c1,smoothstep(.141,.896,wet)*.886).lerp(c2,.812*green).lerp(soil,sand).lerp(pave,back)
 if(tide&&z< -669){
    const distance=Math.abs(-696-z)
    const border=1-smoothstep(.39,21+31*broad,distance)
    const grass=1-.118*smoothstep(-190,-115,x)
    q.lerp(garden,grass*border*(.768+.223*green))
 }
 return q
}
// Garden plots and the mountain sheet share the same soil spectrum,
 // UV phase and vertex derivatives across the north boundary.
export function seededLawn(g,hex){
 const base=new T.Color(hex)
 const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv
 const rgb=new Float32Array(p.count*3)
 for(let j=0;j<p.count;j++){
    const x=p.getX(j),z=p.getZ(j)
    const t=smoothstep(-692,-657,z)
    const c=bake(x,z,colors).lerp(base,t)
    if(t>0){
       const light=1-.179*noise(x*.038,z*.026,741)
       c.multiplyScalar(1+(light-1)*t)
    }
    rgb[j*3]=c.r;rgb[j*3+1]=c.g;rgb[j*3+2]=c.b
    const dx=grade(x-.5,z)-grade(x+.5,z),dz=grade(x,z-.5)-grade(x,z+.5)
    const k=1/Math.sqrt(1+dx*dx+dz*dz)
    n.setXYZ(j,dx*k,k,dz*k)
    uv.setXY(j,x*.212,z*.212)
 }
 g.setAttribute('color',new T.BufferAttribute(rgb,3))
 return g
}
export function makeField(x0,z0,w,d,step=2.771){
 const xs=fieldAxis(x0,w,Math.max(2,Math.ceil(w/step)),false)
 const zs=fieldAxis(z0,d,Math.max(2,Math.ceil(d/step)),true)
 const m=xs.length-1,n=zs.length-1
 const verts=[],norms=[],uvs=[],indices=[],rgb=[]
 for(let j=0;j<=n;j++)for(let i=0;i<=m;i++){
    const x=xs[i],z=zs[j]
    // Blend to the garden at the south edge only. The two outer corners
    // must stay on the shared terrain profile used by the hillside mesh.
    const feather=tide&&z<=-695.998&&z>-700&&!borderRoad(x,z,2.61)
      ? (1-smoothstep(.021,4,-696-z))*.078*smoothstep(0,5.54,Math.min(x-rim.left,rim.right-x)) : 0
    const y=grade(x,z)-rim.bias+feather
    const dx=grade(x-.5,z)-grade(x+.5,z),dz=grade(x,z-.5)-grade(x,z+.5)
    const k=1/Math.sqrt(1+dx*dx+dz*dz)
    verts.push(x,y,z);norms.push(dx*k,k,dz*k);uvs.push(x*.212,z*.212)
    const c=bake(x,z,colors)
    rgb.push(c.r,c.g,c.b)
    if(i&&j){
      const k=j*(m+1)+i
      indices.push(k-m-2,k-1,k,k-m-2,k,k-m-1)
    }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(norms,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(indices);g.computeBoundingSphere()
 const root=new T.Mesh(g,terrain());root.receiveShadow=true;root.name='林地 / '+x0+' / '+z0
 return {root,dispose(){root.removeFromParent();g.dispose()}}
}

// Concatenate typed inputs without sampling the relief a second time.
// Adjacent vertices keep the derivative from the same elevation function.
// A visibility page always draws the original triangles at any distance.
export function fieldPages(town,label,x,z,w,d,nx,nz){
 const list=[]
 const width=w/nx,depth=d/nz
 let vertices=0,indices=0
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const left=x+width*i,back=z+depth*j
    const part=makeField(left,back,width,depth)
    plantSurface(town,part.root.geometry)
    list.push(part.root.geometry)
    vertices+=part.root.geometry.attributes.position.count
    indices+=part.root.geometry.index.count
 }
 const g=new T.BufferGeometry(),ix=vertices<65536?new Uint16Array(indices):new Uint32Array(indices)
 for(const key of ['position','normal','uv','color']){
    const size=list[0].attributes[key].itemSize
    const data=new Float32Array(vertices*size)
    let p=0
    for(const source of list){
       const a=source.attributes[key].array
       data.set(a,p);p+=a.length
    }
    g.setAttribute(key,new T.BufferAttribute(data,size))
 }
 const sections=[]
 let start=0,base=0
 for(const src of list){
    const a=src.index.array
    sections.push({start,count:a.length,sphere:src.boundingSphere.clone()})
    for(let k=0;k<a.length;k++)ix[start+k]=a[k]+base
    start+=a.length;base+=src.attributes.position.count
    src.dispose()
 }
 g.afSlices=sections;g.setIndex(new T.BufferAttribute(ix,1))
 g.computeBoundingSphere()
 const root=new T.Mesh(g,town.groundMats?.[0]||terrain())
 root.receiveShadow=true;root.name=label
 const model={root,dispose(){root.removeFromParent();g.dispose()}}
 town.fixed(x+w*.5,z+d*.5,Math.hypot(w,d)*.55,model,Infinity)
 return root
}
