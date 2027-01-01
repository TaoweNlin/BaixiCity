import * as T from 'three'
import {seeded} from '../../../library/kit.js'
import {plan} from './plan.js'

// One paint mesh per footprint. The native mineral path recognises 'mark'
// and applies the same water film and stone grain as lane paint in the road.
export const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.789})
paint.name='mark'

const bone=0xf1eacb
const strokeCode=['abcedf','bc','abged','abgcd']
const bars={a:[.069,0,.943,0],b:[1,.061,1,.44],c:[1,.562,1,.936],d:[.068,1,.944,1],
 e:[0,.564,0,.938],f:[0,.062,0,.441],g:[.074,.50,.94,.50]}
export function striping(kind,lod){
 const {centres,width,paint:accent}=plan[kind]
 const white=kind==='loading'?0xffc154:bone,ev=kind==='ev'
 const v=[],ix=[],tint=[],c=new T.Color()
 const r=seeded(842+centres.length*17)
 function quad(a,b,d,e,colour){
  const base=v.length/3
  c.set(colour)
  for(const p of [a,b,d,e]){
   v.push(p[0],0,p[1]);tint.push(c.r,c.g,c.b)
  }
  const face=(b[1]-a[1])*(d[0]-a[0])-(b[0]-a[0])*(d[1]-a[1])
  if(face>0)ix.push(base,base+1,base+2,base,base+2,base+3)
  else ix.push(base,base+2,base+1,base,base+3,base+2)
 }
 function line(x,z,u,w,size,colour,worn=false){
  const dx=u-x,dz=w-z,len=Math.hypot(dx,dz)
  if(len<1e-6)return
  const a=-dz*size*.5/len,b=dx*size*.5/len
  const point=(s,f)=>[x+s*dx+a*f,z+s*dz+b*f]
  const n=!lod&&worn?Math.max(2,Math.ceil(len*3.77)):1
  for(let i=0;i<n;i++){
   const start=i/n,end=(i+1)/n
   if(n===1){quad(point(start,-1),point(start,1),point(end,1),point(end,-1),colour);continue}
   const patina=.823+r()*.177
   const t=c.set(colour).multiplyScalar(patina).getHex()
   const chip=r()>.771?.12*r()/n:0
   const inset=(r()>.642?.39:.06)*r()
   quad(point(start,-1),point(start+chip,1-inset),point(end,1),point(end-.168*chip,-1+.153*r()),t)
  }
 }
 function number(x,z,n){
  for(let j=0;j<2;j++)for(const key of strokeCode[j?n:0]){
   const [u,v,t,w]=bars[key],a=x-.256+.292*j
   line(a+.219*u,z+.398*v,a+.219*t,z+.398*w,.052,bone)
  }
 }
 const top=-2.503,base=2.663
 const boundaries=new Set()
 for(const [i,x] of centres.entries()){
  const start=x-width*.5,end=x+width*.5
  const edge=ev?.105:.081
  for(const X of [start,end])boundaries.add(+X.toFixed(4))
  line(start+edge*.5,top,end-edge*.5,top,edge,ev?accent:white,true)
  for(const s of [-1,1]){
    const tip=x+s*(width*.5-edge*.5)
    line(tip,base,x+s*(width*.5-.477),base,.092,ev?accent:white,true)
  }
  if(lod===2)continue
  const off=kind==='loading'?-1.186:0
  number(x+off,kind==='loading'?2.033:2.256,i+1)
  if(kind==='loading'){
   for(const s of [-1,1])for(let j=0;j<5;j++){
    const k=x+1.253*s
    line(k,-1.423+j*.62,k,-1.123+j*.62,.071,white)
   }
   for(const s of [-1,1])line(x+s*.46,-.782,x+s*.023,-1.214,.136,bone)
   line(x,.724,x,-.876,.145,bone,true)
   continue
  }
  // Broken corner brackets delineate the steering target and leave asphalt
  // exposed through the centre. No alpha decals overlap the weather pass.
  if(ev){
   for(const s of [-1,1]){
    const xx=x+s*1.287
    line(xx,-1.49,xx,1.981,.044,accent,true)
    line(xx,2.027,x+s*.838,2.027,.063,accent)
   }
   const blue=0x55d9b6
   const a=[x-.525,.197],b=[x-.084,.048],c=[x+.531,.012],d=[x+.061,.151]
   quad(a,b,[x+.38,-1.147],[x+.263,-1.086],blue)
   quad(a,b,c,d,blue)
   quad(c,d,[x-.365,1.418],[x-.248,1.343],blue)
  }else{
   const blue=0x60b6be
   for(const s of [-1,1]){
    line(x+s*1.15,1.834,x+s*.841,1.834,.054,blue)
    line(x+s*1.15,1.798,x+s*1.15,1.547,.054,blue)
   }
   line(x-.294,-.546,x-.294,.715,.136,bone,true)
   line(x-.226,-.478,x+.091,-.478,.136,bone)
   line(x+.091,.141,x-.226,.141,.136,bone)
   const p=(t,r)=>[x+.091+r*Math.sin(Math.PI*t),-.1685-r*Math.cos(Math.PI*t)]
   const count=lod?6:14
   for(let k=0;k<count;k++){
    const a=k/count,b=(k+1)/count
    quad(p(a,.2415),p(a,.3775),p(b,.3775),p(b,.2415),bone)
   }
  }
 }
 for(const x of boundaries)line(x,top-.042,x,base+.046,ev?.105:.081,ev?accent:white,true)
 if(lod!==2&&kind==='loading'){
  for(let j=0;j<10;j++){
   const z=-2.412+j*.484
   line(2.314,z,4.031,z+.561,.114,accent,true)
  }
  line(4.139,top,4.139,base,.06,accent,true)
 }
 if(lod!==2&&ev){
  for(let j=0;j<8;j++){
   const z=-.839+j*.408
   line(-.382,z,.382,z+.276,.081,accent)
  }
 }
 const g=new T.BufferGeometry()
 g.name='停车线 / '+kind+' / '+lod
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(v.length/3*2),2))
 g.setIndex(ix);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 return g
}
