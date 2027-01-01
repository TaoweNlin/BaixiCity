// The end walls carry two views of the same moon. The outline is the
// difference between intersecting circles; there is no projected decal.
import {P,T,sin,cos,lerp,plus,pearl,satin,tube,white,navy} from './form.js'

const gold=0xffcf69,brass=0xc08546,sea=0x2dc4d7
export function moonSeal(m,w,last){
 const {lod,b}=m
 const N=w.loop.length/2-1
 const f=last?w.frames[N]:w.frames[w.frames.length-1]
 const s=f.s+f.w*.5
 const q=w.base(b,s,0)
 const height=last?10.668:8.796,r=last?1.677:2.942
 const at=(x,y,d)=>{
   const t=f.w*.5+x*r
   return [f.x+f.u*t-f.v*d,height+y*r,f.z+f.v*t+f.u*d]
 }
 const first=m.page(),brushed=m.page(satin),dots=m.page(tube)
 const edge=(t,k,d)=>at(k*cos(t),k*sin(t),d)
 const n=[44,25,13][lod]
 for(let j=0;j<n;j++){
   const u=T*j/n,v=T*(j+1)/n
   first.tri(at(0,0,.216),edge(u,1,.216),edge(v,1,.216),navy)
   brushed.quad(edge(u,1,.216),edge(u,1.048,.222),edge(v,1.048,.222),edge(v,1,.216),gold)
   if(lod===2)continue
   brushed.quad(edge(u,1.048,-.012),edge(v,1.048,-.012),edge(v,1.048,.222),edge(u,1.048,.222),brass)
   if(!lod){
     const mark=j%4===0
     m.pipe(edge(u,.891,.229),edge(u,mark?.979:.938,.229),mark?.033:.017,mark?white:sea,tube,4)
     m.pipe(edge(u,1.055,.219),edge(v,1.055,.219),.031,white,pearl,5)
   }
 }
 const delta=.375,hole=.893
 const meet=(1-hole*hole+delta*delta)/(2*delta)
 const a=Math.acos(meet),c=Math.acos((meet-delta)/hole)
 const outside=(t,z)=>edge(a+(T-2*a)*t,.739,z)
 const inside=(t,z)=>{
   const v=c+(T-2*c)*t
   return at(.739*(delta+hole*cos(v)),.739*hole*sin(v),z)
 }
 const count=[27,13,7][lod]
 for(let i=0;i<count;i++){
   const v=i/count,u=(i+1)/count
   const l=outside(v,.482),r=outside(u,.482),p=inside(v,.482),t=inside(u,.482)
   if(i===0)first.tri(l,r,t,gold)
   else if(i===count-1)first.tri(l,r,p,gold)
   else first.quad(l,r,t,p,gold)
   if(lod===2)continue
   brushed.quad(outside(v,.211),outside(u,.211),r,l,brass)
   brushed.quad(inside(u,.211),inside(v,.211),p,t,0xfa944b)
   if(!lod)m.pipe(l,r,.027,0xffe982,tube,5)
 }
 for(let [x,y,scale]of [[.279,.231,.192],[.521,-.163,.103],[.056,-.284,.057]]){
    const vertex=k=>{
       const t=k*P*.25,R=k%2?.231:1
       return at(x+scale*R*cos(t),y+scale*R*1.416*sin(t),.234)
    }
    for(let j=0;j<8;j++)dots.tri(vertex(j),vertex(j+1),at(x,y,.397),j%2?white:0x6ff6ff)
 }
 if(lod===2)return
 for(let k of [-1,1]){
   const count=last?9:7
   for(let j=0;j<count;j++){
      const u=(j+.5)/count
      const x=lerp(r+.239,f.w*.5-.218,u)*k
      const h=(last?2.444:4.22)*(.41+.479*sin(P*u+.41))
      const y=height+.081*cos(u*P)
      q.box(x,y,.079,last?.126:.144,h,.174,j%4===0?0x1895aa:brass,'metal')
      if(!lod)q.box(x,y-h*.5-.118,.091,.082,.141,.172,0xffe398,'lit')
   }
 }
 q.anchor('light',0,height,.736,0,{fixture:'neon',color:0xffc775,power:1.876,reach:r+2.617})
}

// Continuous returns are bent to the construction axes of the hall. The
// two staff lines run above the lettering from either side of the pool.
export function musicStaff(m,ceiling,i,N){
 const {lod}=m
 const g=m.page(),brassEdge=m.page(satin),lit=m.page(tube)
 const n=lod===2?1:lod===1?2:4
 for(let side of [0,1]){
   const sign=side?1:-1
   const pos=(u,d,y)=>{
      const t=(i+u)/N
      const phase=4.24*P*t+(side?.247:1.192)
      const v=side+sign*(d+.017*sin(phase+.46))
      return ceiling(i,u,v,-1.521+.631*sin(phase)+y)
   }
   for(let j=0;j<n;j++){
     const a=j/n,b=(j+1)/n
     const u=side?b:a,v=side?a:b
     const A=pos(u,.109,-.113),B=pos(v,.109,-.113),C=pos(v,.109,.176),D=pos(u,.109,.176)
     g.quad(A,B,C,D,white)
     if(lod===2)continue
     brassEdge.quad(pos(u,.028,-.113),pos(v,.028,-.113),B,A,0xc7985a)
     g.quad(D,C,pos(v,.028,.176),pos(u,.028,.176),white)
     lit.quad(pos(u,.112,-.057),pos(v,.112,-.057),pos(v,.112,.024),pos(u,.112,.024),side?0xffc469:0x60f6fb)
     if(!lod){
        m.pipe(pos(a,.081,-.428),pos(b,.081,-.428),.047,brass,satin,4)
        if(!j)m.pipe(pos(a,.081,-.452),pos(a,.082,-.046),.043,white,pearl,5)
     }
   }
 }
}
