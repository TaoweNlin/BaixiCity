import {resolveSize} from './head-fit.js'
// Shared drafting space. Coordinates follow front and side orthographic
// drawings. Bone pivots, garment panels and portrait have the same origin.
import * as T from 'three'
import {roster} from './recipe.js'
import source from './forms.json' with {type:'json'}
export const patterns=roster(Object.fromEntries(Object.entries(source.masters).map(([id,p])=>[id,resolveSize(p)])),source.variants)
export const catalogue=Object.values(patterns)
export const styleOf=id=>typeof id==='object'?id:patterns[id]
export function vectorFor(p,x,y,z){
 return new T.Vector3(x*p.unit,(p.floor-y)*p.unit,z*p.unit)
}
export function spaceFor(p){return (x,y,z)=>vectorFor(p,x,y,z)}
export const sides=[-1,1]
const SWATCH=new Map()
export function rgb(c){
 if(Array.isArray(c)||ArrayBuffer.isView(c))return c
 if(c?.isColor)return [c.r,c.g,c.b]
 if(!SWATCH.has(c))SWATCH.set(c,new T.Color(c).toArray())
 return SWATCH.get(c)
}
const empty=Object.freeze({})
export function createKit(profile,lod=0,options={}){
 const spec=styleOf(profile)
 if(!spec||!Number.isInteger(lod)||lod<0||lod>2)throw Error('Missing character specification or detail tier')
 const parts=[],{F,unit,floor}=spec
 const size=(a,b,c)=>lod===0?a:lod===1?b:c
 const part=(name,material='cloth')=>{
   const points=[],colors=[],weights=[],extras=[],quads=[],triangles=[]
   const b={name,material,points,colors,weights,extras,quads,triangles,
    v(x,y,z,color,weight,extra=empty){
       const i=weights.length
       points.push(x,y,z);const col=rgb(color)
       colors.push(col[0],col[1],col[2])
       weights.push(weight);extras.push(extra)
       return i
    },
    q(a,b,c,d){quads.push(a,b,c,d)},
    t(a,b,c){triangles.push(a,b,c)},
    size,lod,F,spec,
    get count(){return weights.length}
   }
   parts.push(b)
   return b
 }
 return {F,lod,unit,floor,spec,parts,part,size,cage:!!options.cage,toWorld:spaceFor(spec),options}
}
export function triangleIndex(b,tie){
 const index=[],p=b.points
 for(let i=0;i<b.quads.length;i+=4){
   const a=b.quads[i],v=b.quads[i+1],c=b.quads[i+2],d=b.quads[i+3]
   const ac=(p[a*3]-p[c*3])**2+(p[3*a+1]-p[3*c+1])**2+(p[3*a+2]-p[3*c+2])**2
   const bd=(p[v*3]-p[d*3])**2+(p[3*v+1]-p[3*d+1])**2+(p[3*v+2]-p[3*d+2])**2
   const useAC=tie&&Math.abs(ac-bd)<(1+ac+bd)*1e-10?tie(ac<=bd):ac<=bd
   if(useAC)index.push(a,v,c,a,c,d)
   else index.push(a,v,d,v,c,d)
 }
 for(const t of b.triangles)index.push(t)
 return index
}
// A material-independent part preview, in metres with the contact plane y=0.
export function geometryOf(b){
 const g=new T.BufferGeometry(),{unit,floor}=b.spec,count=b.count
 const coords=new Float32Array(count*3)
 for(let i=0;i<coords.length;i+=3){
   coords[i]=b.points[i]*unit;coords[i+1]=(floor-b.points[i+1])*unit;coords[i+2]=b.points[i+2]*unit
 }
 g.name=b.name
 g.setAttribute('position',new T.BufferAttribute(coords,3))
 g.setAttribute('color',new T.Float32BufferAttribute(b.colors,3))
 g.setIndex(triangleIndex(b));g.computeVertexNormals()
 return g
}
export function inspectParts(kit,material){
 const group=new T.Group()
 for(const b of kit.parts){
   if(!b.count)continue
   const g=geometryOf(b)
   const m=material?material(b):new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
   const mesh=new T.Mesh(g,m)
   mesh.name=b.name;group.add(mesh)
 }
 return group
}
