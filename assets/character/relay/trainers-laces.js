import {lerp,smoothstep as ramp,TAU} from '@arcforge2/core'
import {curves} from '@arcforge2/animation'
import {pt,mix,collarWeight} from './trainers-mesh.js'
import {surface} from './trainers-upper.js'

const tongue=curves([
 [27,114,16],[31,132,17],[36,138.6,20],[40,139.2,20.8],[45,135.7,21.2],
 [50,126.3,21.3],[55,120.52,21.8],[63,116.15,23.8],[71,110.8,24],
 [80,104.5,24.5],[99,93,24.1],[113,84.8,23.5],[128,78.9,23],[136,70,22]
])
function tongueAt(x,z){
 const [top,width]=tongue(z),u=Math.abs(x)/width
 return top-3.3*u*u-3.7*u**6-1.8*ramp(.82,.96,u)
}
function pad(w){
 const zs=[27,29,31,33,35,37,39,40.5,42,43.5,45,47,50,54,58,63,69,77,85,94,103,112,120,127,131,136]
 w.patch(18,zs.length-1,(u,v,j,i)=>{
   const z=zs[j],edge=Math.abs(u-.5)*2
   const x=(2*u-1)*tongue(z)[1]
   const p=pt(x,tongueAt(x,z),z)
   // A single padded lining continues under all nine lace runs. The
   // broad cool shadow keeps its edges visible between the white laces.
   const under=ramp(46,54,z)*ramp(136,121,z)
   const shade=1-.184*ramp(.6,.89,edge)-.085*ramp(74,30,z)
   const color=i===0||i===18?0x998da9:i===1||i===17?0xe4d8e9:i===3||i===15?0xe1d6ea:0xeee4f2
   w.vertex(p,mix(color,0x8477a6,under*.93).multiplyScalar(shade),'braid',collarWeight(p))
 },true)
 for(const s of [-1,1]){
    w.patch(zs.length-1,3,(u,v,j,i)=>{
       const z=zs[i],x=s*tongue(z)[1]
       const a=tongueAt(x,z),b=Math.min(a-2.5,surface(x,z)-3)
       const p=pt(x+s*.96*Math.sin(v*Math.PI),lerp(a,b,v),z)
       w.vertex(p,j===0?0xa299af:j===1?0xc4bcd5:0xd1cadf,'leather',collarWeight(p))
    },s<0)
 }
}
// Eyestays sit on top of the vamp, with countersunk navy eyelets.
const rows=[57.1,72.8,89.1,106.5,124.48]
function eye(z,s){
 const u=ramp(44,122,z)
 return s*(27.77+1.06*Math.sin(u*Math.PI)-3.74*u)-.8
}
function facingRise(x,z){
 const r=ramp(38,19,Math.abs(x))
 return r*(3.6+3.5*ramp(119,54,z))
}
function facing(w,s){
 w.patch(10,26,(u,t,j,i)=>{
    const z=lerp(30,132,t)
    const e=ramp(29,43,z)*ramp(132,122,z)
    const interval=(.34+.66*Math.sqrt(e))*(6.6+3.77*ramp(55,116,z))
    const x=eye(z,s)+s*((2*u-1)*interval+.8)
    const edge=i===0||i===10||j===0||j===26
    const p=pt(x,surface(x,z)+(edge?.84:i===9?1.79:2.17)+facingRise(x,z)-4.76*ramp(42,30,z),z)
    w.vertex(p,edge?0x796787:i===9?0xb1a1be:0xe5daeb,'leather',collarWeight(p))
 },s>0)
 for(const z of rows){
    const rr=[[5.46,1.8,0x9589a4],[5.3,2.75,0x645881],[4.5,3.52,0x716791],[3.2,3.21,0x514765],[2.4,2.36,0x3a364e],[.08,2.34,0x362e48]]
    w.patch(12,rr.length-1,(u,v,j)=>{
       const a=TAU*u,[r,h,c]=rr[j]
       const x=eye(z,s)+r*Math.sin(a),b=z+r*Math.cos(a)
       const p=pt(x,surface(x,b)+h+facingRise(x,b),b)
       w.vertex(p,c,'eyelet',collarWeight(p))
    },false,true)
 }
}
function tie(w,s,i){
 const a=rows[i],b=rows[i+1]??a
 const x0=eye(a,s),x1=eye(b,-s)
 const guide=t=>{
    const z=lerp(a,b,t)+(i===4?1.87:.41*Math.cos(Math.PI*t))+.36*Math.sin(Math.PI*t)
    const ease=t+(.018-.011*ramp(85,120,z))*(2*ramp(.13,.87,t)-1)*ramp(0,.08,t)*ramp(1,.92,t)
    const x=lerp(x0,x1,ease),surfaceY=surface(x,z)+facingRise(x,z)*ramp(12.5,17.1,Math.abs(x))
    const tongueY=Math.max(tongueAt(x,z),tongueAt(x*.94,z-1.74)-.35)
    const h=Math.max(surfaceY+2.56,tongueY+.26)
    const bridge=i<4&&((s>0)!==(i%2===0))?3.91*ramp(.066,.36,t)*ramp(.934,.64,t):0
    const rise=ramp(0,.145,t)*ramp(1,.855,t)
    const min=lerp(surfaceY-.66+5.12*ramp(0,.078,t)*ramp(1,.922,t),h+2.31+bridge,rise)
    return [t,x,min,z]
 }
 const control=[0,.052,.117,.22,.34,.48,.53,.66,.78,.883,.948,1].map(guide)
 const f=curves(control)
 const path=t=>pt(...f(t))
 w.lace(path,18,2.69,1.23,(t,u)=>{
    const shade=u>.02&&u<.46?0xece3f3:0xa397b8
    const g=ramp(0,.18,t)*ramp(1,.82,t)
    return mix(0x807397,shade,g)
 },'braid',collarWeight,pt(0,1,.81-.43*ramp(46,120,a)),8,.32)
}
export function laceTrainer(w){
 w.section('tongue',()=>pad(w))
 w.section('eyelets',()=>{for(const s of [-1,1])facing(w,s)})
 w.section('laces',()=>{
    for(let i=0;i<rows.length;i++)for(const s of [-1,1])if(i!==4||s<0)tie(w,s,i)
 })
}
