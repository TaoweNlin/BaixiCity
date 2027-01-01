import {Batch,K,pi,hp,tau} from '../../surface.js'
import {seq,shift,mix,cubic,slide} from '../../detail.js'
export {K,pi,hp,tau,seq,shift,mix,cubic,slide}
export const both=[-1,1]
export const chalk=0xf5f1dd,ice=0xecf5f4,ink=0x10344b,marine=0x135978,turquoise=0x66d7cf,
 coral=0xe34e2e,safety=0xf97820,cream=0xffe9bb,deep=0x0a263d
export class Deck extends Batch{
 constructor(level=0,glass=false){
  // Large assemblies use their own station sampling. Keep repeated fasteners
  // and rounded castings at a predictable face count.
  super(level>1,glass,level===2?0:1)
  this.level=level;this.rich=level===0;this.mid=level===1
 }
 steps(high,mid,far=2){return this.rich?high:this.mid?mid:far}
 tube(path,r,tone=K.chrome,n=this.steps(8,5,4)){return this.wire(path,r,tone,n)}
 post(x,y,z,r,h,tone=K.inlay,n=this.steps(10,6,4)){
  return this.rod([x,y,z],[x,y+h,z],r,tone,n)
 }
 // A visible pin head is a low-sided disk. No invisible back or cylinder.
 pin(p,r,tone=K.inlay,align='x',sign=1,n=6){
  const q=seq(n,t=>{
   const a=sign*t*tau,u=r*Math.cos(a),v=r*Math.sin(a)
   return align==='x'?shift(p,0,u,v):align==='y'?shift(p,v,0,u):shift(p,u,v)
  })
  return this.face(q.slice(0,-1),tone)
 }
}
export const arc=(b,axis,center,r,thickness,tone,n=b.steps(26,11,6),m=b.steps(7,4,3),start=0,end=tau)=>{
 const q=seq(n,t=>{
  const a=mix(start,end,t)
  return seq(m,s=>{
   const u=(r+thickness*Math.cos(s*tau))*Math.cos(a)
   const v=(r+thickness*Math.cos(s*tau))*Math.sin(a)
   const d=thickness*Math.sin(s*tau)
   return axis==='x'?shift(center,d,u,v):axis==='y'?shift(center,v,d,u):shift(center,u,v,d)
  })
 })
 b.grid(q,tone)
}
// Spun double-bollard with horn caps, through-bolts and a neatly flaked line.
export function bitt(b,p,scale=1,line=false){
 if(b.far)return
 const at=(x,y,z)=>shift(p,x*scale,y*scale,z*scale)
 b.box(...at(0,.024,0),.236*scale,.048*scale,.604*scale,K.graphite)
 for(const d of both){
  b.post(...at(0,.046,d*.142),.066*scale,.191*scale,K.inlay,b.steps(11,6))
  b.post(...at(0,.222,d*.142),.092*scale,.036*scale,ink,b.steps(13,6))
  if(b.rich){
   b.post(...at(0,.256,d*.142),.072*scale,.011*scale,K.inlay,11)
   for(const s of both)b.pin(at(.071*s,.052,.249*d),.014*scale,K.chrome,'y')
  }
 }
 if(line&&b.rich){
  const path=seq(63,t=>{
   const a=3*tau*t
   return at(.093*Math.cos(a),.069+t*.107,.232*Math.sin(a))
  })
  b.tube(path,.017*scale,K.hawser,5)
 }
}
// One continuous handrail above thin cable runs, aligned to real posts.
export function guard(b,points,h=1.08,{foot=true,cables=3,paint=K.inlay,rail=K.brass}={}){
 if(b.far){
  b.grid(points.map(p=>[shift(p,0,h-.058),shift(p,0,h)]),rail)
  return
 }
 const path=y=>points.map(p=>shift(p,0,h*y))
 b.tube(path(1),.036,rail,b.steps(9,5))
 if(foot)b.tube(path(.058),.025,paint,b.steps(6,4))
 const subs=b.rich?cables:Math.min(cables,1)
 for(let j=0;j<subs;j++){
  const t=(j+1)/(subs+1)
  b.tube(path(t),j===subs-1?.014:.0087,paint,4)
 }
 for(let i=0;i<points.length;i++){
  if(b.mid&&i%2&&i<points.length-1)continue
  const p=points[i]
  b.post(...p,.027,h,paint,b.steps(7,5))
  if(b.rich){
   b.post(...p,.055,.035,paint,8)
   b.post(...shift(p,0,h-.091),.038,.051,ink,7)
  }
 }
}
export function lifeRing(b,p,axis='x'){
 if(b.far)return
 const at=(u,v,d=0)=>axis==='x'?shift(p,d,u,v):shift(p,u,v,d)
 if(b.rich){
  for(let j=0;j<4;j++){
   const a=j*hp
   arc(b,axis,p,.337,.078,safety,11,9,a+.197,a+hp-.197)
   arc(b,axis,p,.337,.08,ice,5,9,a-.197,a+.197)
  }
  const line=seq(48,t=>{
   const a=t*tau,r=.431-.023*Math.cos(4*a)
   return at(r*Math.cos(a),r*Math.sin(a))
  })
  b.tube(line,.013,K.hawser,6)
  for(const s of both)for(const n of both){
   b.rod(at(.298*s,.216*n),at(.344*s,.246*n),.017,ink,6)
  }
 }else arc(b,axis,p,.335,.081,safety)
}
export function canopyPole(b,base,top,tone=K.inlay){
 b.rod(base,top,.045,tone,b.steps(12,6,4))
 if(b.rich){
  for(const t of [.027,.833])b.rod(slide(base,top,t),slide(base,top,t+.037),.06,ink,9)
  b.post(...base,.104,.052,K.inlay,13)
  for(const s of both)b.pin(shift(base,.071*s,.056),.014,K.metal,'y')
 }
}
