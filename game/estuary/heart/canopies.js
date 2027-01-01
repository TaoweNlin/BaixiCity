// The platform is built separately by the rail team. The two canopies
// below trace the drawn forecourt objects and keep their own clear span.
import {P,T,sin,cos,lerp,plus,blend,pearl,satin,white,navy,tube,membrane,clearPane} from './form.js'
import {letters} from './retail.js'

const gold=0xffb63e,cream=0xffefd7,amber=0xff6a2d,turquoise=0x41edff
function panelMath(loop){
 const at=(i,v)=>{
    const left=loop[(30-i)%30],right=loop[i]
    return [lerp(left[0],right[0],v),lerp(left[1],right[1],v)]
 }
 return (u,v,offset=0)=>{
   const q=u*15,k=Math.min(14,Math.floor(q))
   const l=at(k,v),r=at(k+1,v)
   const t=q-k
   const lift=sin(P*u)
   const y=5.682-.713*sin(P*u*2+.353)+lift*(.495+1.204*(v-.442)**2+.513*v*sin(T*u))
   return [lerp(l[0],r[0],t),y+offset,lerp(l[1],r[1],t)]
 }
}
function bay(m,at,t,k,yaw){
 const {b,lod}=m
 const p=at(t,k)
 const x=p[0],z=p[2],root=[x,0,z]
 const split=plus(root,[0,3.264,0])
 m.pipe(root,split,.251,white,pearl,lod===0?10:6,.189)
 b.solid(x,z,.597,.597,3.522,0,'stop.fork',yaw)
 b.put(lod?'globe':'ball',...split,.516,.482,.501,white,'coat')
 for(let i of [-1,1]){
   const q=at(t+.113*i,k-.171,-.129)
   m.pipe(split,q,.148,white,pearl,lod?5:7,.061)
   m.pipe(split,at(t+.083*i,.823,-.133),.138,white,pearl,lod?5:7,.056)
   if(!lod)m.pipe(blend(split,q,.467),at(t+.174*i,.163,-.093),.076,0xd4b997,satin,5,.036)
 }
 if(lod===2)return
 m.pipe(root,plus(root,[0,.437,0]),.304,navy,satin,8,.278,true)
 m.pipe(plus(root,[0,.46,0]),plus(root,[0,.541,0]),.279,gold,satin,8,.263,true)
 b.anchor('light',x,3.526,z,0,{fixture:'canopy',color:0xffdfa1,power:3.147,reach:6.22})
}
export function stationSail(m,w,loop){
 const {b,lod}=m,at=panelMath(loop)
 const n=lod===0?30:15,vCount=lod===2?3:6
 const g=m.page(),cloth=m.page(membrane)
 for(let i=0;i<n;i++){
   const a=i/n,c=(i+1)/n
   for(let j=0;j<vCount;j++){
      const u=j/vCount,v=(j+1)/vCount
      const l=at(a,u),r=at(c,u),p=at(a,v),q=at(c,v)
      const L=at(a,u,-.142),R=at(c,u,-.142),A=at(a,v,-.142),B=at(c,v,-.142)
      const skylight=j===2&&lod<2&&i/n>.12&&i/n<.839
      const border=j===0||j===vCount-1
      const tint=skylight?0x68d7e5:border?white:i%4===2?0xff9940:j%2?amber:gold
      const panel=skylight?m.page(clearPane):border?g:cloth
      if(!i)panel.tri(l,r,q,tint)
      else if(i===n-1)panel.tri(l,r,p,tint)
      else panel.quad(l,r,q,p,tint)
      if(!skylight){
        const color=border?cream:i%3===0?0xffba48:tint
        if(!i)panel.tri(L,B,R,color)
        else if(i===n-1)panel.tri(L,A,R,color)
        else panel.quad(L,A,B,R,color)
      }
      if(!lod&&i>0){
         if(i%2===0)m.pipe(L,A,.043,white,pearl,5)
         if(j===2||j===3)m.pipe(L,R,.071,white,pearl,5)
      }
   }
   for(const v of [0,1]){
      const p=at(a,v,-.142),q=at(c,v,-.142)
      const hi=at(a,v),end=at(c,v)
      if(!v)g.quad(p,q,end,hi,white)
      else g.quad(q,p,hi,end,white)
      if(lod<2){
        m.pipe(p,q,.106,white,pearl,6)
        if(!lod)m.pipe(at(a,v,-.255),at(c,v,-.255),.027,v?gold:turquoise,tube,5)
      }
   }
 }
 for(const t of [.213,.479,.757])bay(m,at,t,.472,0)
 for(const t of [.228,.417,.626,.817]){
   const v=at(t,.46)
   const front=at(t,.09),back=at(t,.891)
   const width=Math.hypot(front[0]-back[0],front[2]-back[2])
   const yaw=Math.atan2(front[0]-back[0],front[2]-back[2])
   b.solid(v[0],v[2],4.364,width,.274,v[1]-.143,'stop.roof',yaw)
 }
 if(lod===2)return
 const s=.411,a=at(s-.05,0),c=at(s+.05,0),p=at(s,0)
 const yaw=Math.atan2(a[2]-c[2],c[0]-a[0])
 const q=b.at(p[0],p[1]-.837,p[2],yaw)
 q.box(0,0,0,6.322,.844,.173,navy,'coat')
 for(let k of [-1,1]){
    const u=at(s+k*.087,0,-.083)
    const pos=[p[0]+k*2.43*cos(yaw),p[1]-.502,p[2]-k*2.43*sin(yaw)]
    m.pipe(pos,u,.034,white,satin,5)
    const side=q.at(0,0,0,k===1?0:P)
    letters(side,k===1?'橙翼广场':'星环光庭',0,0,.151,3.74,.529,white,.069,lod)
    for(const j of [-1,1])side.line([2.494,.209*j,.118],[2.757,0,.118],.037,0xffd742,'lit',true)
 }
}

export function brow(m,w,loop){
 const {b,lod}=m,n=18
 const g=m.page(),fabric=m.page(membrane)
 const p=(i,v,y=0)=>{
    const a=loop[i],c=loop[2*n+1-i]
    return [lerp(c[0],a[0],v),5.237+.249*v+.096*sin(P*i/n)+y,lerp(c[1],a[1],v)]
 }
 const step=lod===2?3:1
 for(let i=0;i<n;i+=step){
   const j=i+step
   const A=p(i,0),B=p(j,0),C=p(j,1),D=p(i,1)
   const v=[0,-.226,0]
   const under=q=>plus(q,v)
   fabric.quad(A,B,C,D,i%4===1?gold:amber)
   g.quad(under(A),under(D),under(C),under(B),cream)
   g.quad(under(C),under(D),D,C,white)
   g.quad(under(A),under(B),B,A,white)
   if(!i)g.quad(under(D),under(A),A,D,white)
   if(j===n)g.quad(under(B),under(C),C,B,white)
   if(lod<2){
      m.pipe(under(D),under(C),.039,0xffbe58,tube,4)
      if(i%3===0)m.pipe(under(A),under(D),.034,white,pearl,4)
   }
 }
 for(const i of [2,9,16]){
   const origin=p(i,-1.483,-.536)
   const tie=p(i,-1.483,.788)
   m.pipe(origin,p(i,.768,-.223),.103,white,pearl,6,.066)
   m.pipe(tie,p(i,.967,.023),.047,navy,satin,5)
   const mid=p(i,.519)
   const a=p(i,0),c=p(i,1)
   b.solid(mid[0],mid[2],1.647,1.776,.261,mid[1]-.23,'stop.brow',Math.atan2(c[0]-a[0],c[2]-a[2]))
 }
}
