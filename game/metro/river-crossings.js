// Bridge families on the estuary. The same clear 24 m carriageway fits
// the arch ribs, crossed stays and the twin suspension spans.
import {PI,sin,cos,abs,lerp,min,max} from './region.js'
const steel=0x526979,ivory=0xf0ebde,coral=0xe83d27
export function crossing(b,r,at){
 const id=+r.key.slice(1),L=r.length,W=r.w*.5
 const style=id===30||id===8?'arch':id===33||id===11?'suspension':id===36||id===5||id===39?'delta':'truss'
 const height=.143*L,amber=0xffb762,ice=0x69dbff
 const span=(x,k,h)=>[r.a.x+(r.b.x-r.a.x)*x-(r.b.z-r.a.z)*k/L,h,r.a.z+(r.b.z-r.a.z)*x+(r.b.x-r.a.x)*k/L]
 const beam=(a,d,width,c,emission=false,n=5)=>b.tube(a,d,width,c,emission?-2:-1,n)
 const yaw=Math.atan2(r.b.x-r.a.x,r.b.z-r.a.z)
 function pier(t,wide){
   const p=at(t,0,-1.35)
   b.solid(p[0],-4,p[2],wide,p[1]+4,6.54,0x909dab,-1,.167,steel,yaw)
   b.solid(p[0],-1.27,p[2],wide+5,2.26,9.71,steel,-1,.201,ivory,yaw)
 }
 if(style==='arch'){
    // Interlocking basket handles. The stays remain vertical in world space.
    const radius=height*1.541
    for(const i of [.231,.769])pier(i,41.6)
    for(const s of [-1,1]){
      const P=(u,up=0)=>{
         const f=4*u*(1-u)
         return span(.231+.538*u,s*(19.187-11.457*f),7.9+f*radius+up)
      }
      for(let k=0;k<36;k++){
         const v=k/36,u=(k+1)/36
         beam(P(v),P(u),2.099,coral,false,6)
         beam(P(v,2.41),P(u,2.41),.436,0xff5a22,true)
         if(k>1&&k<35&&k%2===0)beam(P(v),at(.231+.538*v,s*14,.7),.341,ivory)
         if(k>1&&k<35&&s>0&&k%3===1){
            const p=P(v),q=P(u)
            beam(p,span(.231+.538*u,-(19.187-11.457*4*u*(1-u)),q[1]),.491,steel)
         }
      }
    }
 }else if(style==='suspension'){
   for(const t of [.226,.774]){
      pier(t,46)
      for(const s of [-1,1]){
         beam(span(t,21.57*s,4),span(t,16.87*s,height+14.3),3.61,ivory)
         beam(span(t,24.208*s,4),span(t,19.322*s,height+16.1),.812,ice,true)
         beam(span(t,16.87*s,height+14.3),span(t,16.87*s,height+18.84),1.476,amber,true)
      }
      for(const j of [.3,.761,.932])beam(span(t,-17.77,height*j+13),span(t,17.77,height*j+13),1.628,ivory)
   }
   for(const s of [-1,1])for(const [f,g,a,c] of [[.04,.226,6,height+14],[.226,.774,height+14,height+14],[.774,.96,height+14,6]]){
      const p=(v,d=0)=>span(lerp(f,g,v),s*16.923,lerp(a,c,v)-4*v*(1-v)*height*(a===c?.921:.141)+d)
      const n=a===c?36:14
      for(let j=0;j<n;j++){
         beam(p(j/n),p((j+1)/n),.979,steel)
         beam(p(j/n,1.07),p((j+1)/n,1.07),.43,ice,true)
         if(j>0)beam(p(j/n),at(lerp(f,g,j/n),s*14,.511),.236,ivory)
      }
   }
 }else if(style==='delta'){
    const t=.484,m=height*1.347
    pier(t,47.4)
    for(const side of [-1,1]){
      beam(span(t,21*side,2),span(t-.051,side*1.294,m+17),2.821,0xe0e2e9)
      beam(span(t,22.671*side,3),span(t-.055,side*3.516,m+16),.764,amber,true)
      for(let k=1;k<=16;k++)for(const j of [-1,1]){
         const u=k/16
         beam(span(t-.047,.61*side,m*(.512+.411*u)+16),at(t+j*(.032+.353*u),14.334*side,.427),k%4?.216:.383,k%4?ivory:amber,k%4===0)
      }
    }
 }else{
   for(const j of [.26,.5,.74])pier(j,27)
   for(const side of [-1,1])for(let j=0;j<16;j++){
      const q=(s,h)=>span(.26+s*.03,14.567*side,12+h)
      const f=sin(j*PI/16),g=sin((j+1)*PI/16),a=6+14*f,c=6+14*g
      beam(q(j,a),q(j+1,c),.987,steel)
      beam(q(j,a+.861),q(j+1,c+.861),.352,ice,true)
      beam(q(j,0),q(j,a),.672,steel)
      beam(q(j,0),q(j+1,c),.348,ivory)
   }
 }
}
