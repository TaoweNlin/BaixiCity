import * as T from 'three'
import {coast as outline} from '../metro/region.js'
import {PI,TAU,seeded} from './kit.js'
import {seaStops,platformZ,coastEdge,rampLength} from './bay-line.js'
import {coastSheet} from '../pipeline/water.js'
export {sun,evening} from '../pipeline/sky-state.js'
export function seawater(){
 const piers=[[134,102,21,16],[-22,88,8.2,1.34],[-26,93.84,1,6.54]]
 // Keep the foam line just behind the capstone so the shallow shelf and
 // refracted sand belong to the actual station, including its approach.
 for(const p of seaStops)piers.push([p.x,platformZ,17.47,3.45],[p.x,coastEdge+rampLength*.5,2.814,rampLength*.5])
 return coastSheet({piers,outline})
}
export function ridge({seed=1,radius=310,centerX=0,centerZ=-64,minAngle=-PI,maxAngle=PI,base=-2,high=55,width=92,low=false}={}){
 const p=[],c=[],i=[],N=low?78:172,M=low?6:13,r=seeded(seed)
 const A=Array.from({length:14},()=>r()*TAU),tones=[0x537f71,0x446b5a,0x859587].map(c=>new T.Color(c))
 function height(t,k){
  return Math.max(.04,.68+Math.sin(t*10+k+A[0])*.22+.14*Math.sin(t*22+k*3+A[1])+.05*Math.cos(t*44+A[3])+.055*Math.sin(t*89+k*2))
 }
 for(let a=0;a<=N;a++){
  const t=minAngle+(maxAngle-minAngle)*a/N
  const x=Math.sin(t),z=Math.cos(t)
  for(let j=0;j<=M;j++){
   const w=j/M,dist=radius+(width*w)+(Math.sin(t*9+A[7])+Math.sin(t*6+A[11]))*6
   const edge=Math.min(1,Math.min(a,N-a)*8/N)
   const dy=height(t,w)*high*Math.sin(w*PI)**.733*edge*edge*(3-2*edge)
   p.push(centerX+x*dist,base+dy+(j===0?-.66:r()*1.26),centerZ+z*dist)
   const col=tones[0].clone().lerp(tones[1],r()*.41+.45*w).lerp(tones[2],Math.min(.87,dy/high*.71))
   c.push(col.r,col.g,col.b)
   if(a&&j){
    const v=a*(M+1)+j
    i.push(v-M-2,v-M-1,v,v-M-2,v,v-1)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,3));geo.setIndex(i)
 geo.computeVertexNormals()
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.97,flatShading:false}))
 mesh.name='海岬 / 远山'
 return mesh
}
