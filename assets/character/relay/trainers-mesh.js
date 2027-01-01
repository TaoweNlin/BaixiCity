import {Vector3,Color,BufferAttribute,BufferGeometry} from 'three'
import {smoothstep as fade,TAU} from '@arcforge2/core'

const tones=new Map()
const materials={
 rubber:[.18,.21,.04,.01], foam:[.25,.18,.07,.012], leather:[.28,.36,.24,.01],
 braid:[.69,.19,.025,.011], gloss:[.10,.56,.50,.007], eyelet:[.09,.81,.71,.035]
}
export const pt=(x=0,y=0,z=0)=>new Vector3(x,y,z)
export const bell=x=>Math.exp(-x*x)
export const tint=(rgb,weight=1)=> {
 if(!tones.has(rgb))tones.set(rgb,new Color(rgb))
 return tones.get(rgb).clone().multiplyScalar(weight)
}
export const mix=(a,b,k)=>tint(a).lerp(tint(b),k)

// All coordinates here are shoe-local millimetres. +X is the lateral
// edge. Mirror only after the seam normals, laces and weights are built.
export class TrainerMesh{
 constructor(){
    this.p=[];this.rgb=[];this.weights=[];this.finish=[];this.index=[]
    this.layout={}
 }
 get count(){return this.p.length/3}
 vertex(p,color,material='leather',shin=0){
    const i=this.count
    // The 06 profile has a broad tongue rising forward of the ankle.
    // Apply the camber across every layer so the laces still clear it.
    const seat=fade(27,65,p.z)*fade(180,113,p.z)*fade(49,81,p.y)
    const axial=fade(42,10,Math.abs(p.x))
    const arch=fade(28,43,p.z)*fade(169,120,p.z)*fade(49,78,p.y)*(.2+.8*axial)
    const high=fade(32,44,p.z)*fade(168,148,p.z)*fade(49,76,p.y)*(.34+.66*axial)
    const length=11.3+5.84*fade(78,56,p.z)+5.12*fade(117,137,p.y)
    const lift=1.69-2.61*fade(58,79,p.z)+2.52*fade(114,146,p.y)+2.94*fade(120,135,p.z)
    const q=pt(p.x,p.y-7.8*seat+lift*high,p.z+length*arch)
    // Let the eye stays and tongue follow a fuller instep. Preserve
    // the measured heel and the outsole contact points.
    const rise=fade(42,105,q.y)
    const lace=fade(10,46,q.z)*fade(159,105,q.z)
    q.x*=1+rise*(.055+.064*lace)
    q.y+=rise*(5.43+3.54*lace+2.31*fade(115,136,p.y))
    if(arch>0&&shin)shin=collarWeight(q)
    this.p.push(q.x,q.y,q.z)
    const c=color.isColor?color:tint(color)
    this.rgb.push(c.r,c.g,c.b)
    this.weights.push(Math.round(255*shin))
    this.finish.push(...materials[material])
    return i
 }
 section(name,draw){
    const start=this.count;draw();this.layout[name]=[start,this.count]
 }
 patch(cols,rows,point,reverse=false,closed=false){
    const start=this.count,m=cols+(closed?0:1)
    for(let j=0;j<=rows;j++)for(let i=0;i<m;i++){
      const a=start+j*m+i,b=start+j*m+(i+1)%m
      point(i/cols,j/rows,j,i)
      if(j<rows&&i<cols){
        if(reverse)this.index.push(a,a+m,b,b,a+m,b+m)
        else this.index.push(a,b,a+m,b,b+m,a+m)
      }
    }
 }
 // Pull loops parallel-transport their section. Crossed laces use the
 // slope of the supporting panel and taper as they enter each eyelet.
 lace(path,links,width,thick,color,material,weight,axis=pt(0,1,0),divisions=8,pinch=0){
    const e=axis.clone(),u=pt()
    this.patch(divisions,links,(a,t,j,i)=>{
       const d=path(Math.min(1,t+.0004)).sub(path(Math.max(0,t-.0004))).normalize()
       if(i===0){
          if(pinch)e.copy(axis)
          e.addScaledVector(d,-e.dot(d)).normalize()
          u.crossVectors(e,d)
       }
       const k=1-pinch*(1-fade(0,.18,t)*fade(1,.82,t))
       const p=path(t).addScaledVector(u,width*k*Math.cos(a*TAU)).addScaledVector(e,thick*k*Math.sin(a*TAU))
       this.vertex(p,typeof color==='function'?color(t,a):color,material,weight?.(p,t)||0)
    },false,true)
 }
 finishNormals(){
    const b=new BufferGeometry()
    b.setAttribute('position',new BufferAttribute(Float32Array.from(this.p),3))
    b.setIndex(this.index)
    b.computeVertexNormals()
    this.n=b.getAttribute('normal').array
    b.dispose()
 }
}

// Flexible leather at the shoe mouth settles with the shin. All outsole
// and tread vertices and the whole toe stay rigid on the foot bone.
export function collarWeight({y,z}){
 const cuff=fade(77,130,y)*(1-fade(16,94,z))*.81
 // The top of the padded tongue wraps around the sock as the ankle
 // dorsiflexes. Keep the heel loop and forefoot free of that extra bend.
 const theta=Math.atan2(y-83,Math.max(1,z))
 const arc=Math.min(1,Math.max(0,(theta+.18)/1.21))
 const tongue=arc*fade(141,74,z)*fade(58,82,y)
 return cuff+(tongue-cuff)*fade(8,35,z)
}
