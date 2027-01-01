// Native water surfaces use RGB as flow data. Component zero selects the
// surface role, component one carries ballistic time in seconds, component
// two is a deterministic phase. Opaque stone and water are never batched.
import {waterMaterial} from '../../shops/research/fountain/material.js'
import {P,T,sin,cos,sub,unit,cross,plus,blend,lerp,clamp,white,navy,aqua,pearl,satin,stone,tube} from './form.js'
import {seeded} from '../../library/kit.js'

const flight=h=>Math.sqrt(8*h/9.81)
export const surface=.314
const foam=0xccf7f9,gold=0xf9bd65
const uv=(u,v,U,V)=>[[u,v],[U,v],[U,V],[u,V]]

export function fill(m,ring,y,kind='pool'){
 const g=m.page(waterMaterial(kind))
 const o=g.vertex([0,y,0],[0,1,0],[0,0],[0,0,0])
 for(const [x,z]of ring)g.vertex([x,y,z],[0,1,0],[x,z],[0,1,0])
 for(let i=0;i<ring.length;i++)g.idx.push(o,o+1+i,o+1+(i+1)%ring.length)
}
function surround(b,w,x,z){
 // Tangential boxes follow the lip. Inscribed rows fill the centre so
 // gliders can also land on the bowl without an invisible square corner.
 const count=18
 const rz=z
 const step=P/count
 for(let i=1;i<count-1;i++){
   const a=i*step,beta=a+step
   const l=-x*cos(a),r=-x*cos(beta)
   const size=Math.min(sin(a),sin(beta))*rz
   b.solid((l+r)*.5,0,r-l+.004,2*size,.478,0,'well.bowl')
 }
 for(const f of w.frames){
   const q=w.base(b,f.s+f.w*.5,-.493)
   q.solid(0,0,f.w+.012,.984,.485,0,'well.edge')
 }
}
export function basin(m,w,rx,rz,seat=false){
 const {b,lod}=m
 const stonework=m.page(stone),metal=m.page(satin)
 surround(b,w,rx,rz)
 if(lod===2){
   w.profile(stonework,[[0,0],[0,.47,white],[-.653,.47,white],[-.653,.18,0x356477]])
   fill(m,w.offset(-.61),.153,'bed')
   fill(m,w.offset(-.655),surface)
   return
 }
 w.profile(stonework,[[-.106,0],[-.106,.124,0x547081],[-.049,.168,0x617e8f],
     [-.049,.292,0x19768c],[0,.342,white],[0,.431,white],[-.045,.478,white],
     [-.628,.478,0xfaf2e0],[-.674,.437,white],[-.674,.364,white],[-.71,.033,0x267885]])
 w.panel(metal,-.027,.224,.058,gold)
 w.band(metal,-.097,.485,-.142,.485,gold)
 w.band(metal,-.497,.486,-.536,.486,0x246e81)
 w.panel(m.page(tube),-.69,.351,-.036,aqua)
 fill(m,w.offset(-.703),.094,'bed')
 fill(m,w.offset(-.684),surface)
 if(!lod){
    for(let i=0;i<36;i++){
      const s=w.L*(i+.453)/36
      w.band(metal,-.047,.483,-.606,.483,0x80919c,s,s+.012)
      if(i%3===0){
         const q=w.base(b,s,-.32,.482)
         q.box(.142,.007,0,.065,.012,.207,gold,'brass',.183)
         q.box(-.142,.007,0,.065,.012,.207,gold,'brass',-.183)
      }
    }
 }
 if(seat){
    for(let i=0;i<10;i++){
       const s=w.L*(i+.47)/10
       w.base(b,s,-.28).anchor('bench',0,0,0,0,{title:'在潮轮旁坐下',action:'sit',seatHeight:.482})
    }
 }
 for(let j=0;j<6;j++){
    const s=w.L*(j+.371)/6
    const q=w.base(b,s,-1.067)
    q.rod(0,.156,0,.207,.115,0x16365b,'metal')
    q.rod(0,.224,0,.151,.032,j%3===0?gold:foam,'lit')
    if(j%2===0)q.anchor('light',0,.594,0,0,{fixture:'neon',color:0x5cf1fc,power:1.717,reach:3.741})
 }
}
export class Water{
 constructor(m,seed){
   this.m=m;this.lod=m.lod;this.rand=seeded(seed)
   this.flow=m.page(waterMaterial('flow'))
 }
 nozzle(a,height=.248){
   const b=this.m.b,[x,y,z]=a
   if(this.lod===2)return
   b.rod(x,y-height*.5,z,.109,height,0x184361,'metal')
   b.rod(x,y+.013,z,.111,.029,gold,'brass')
   if(!this.lod)b.rod(x,y+.034,z,.076,.019,foam,'lit')
 }
 impact(p,diameter=.905,count=3){
   if(this.lod===2)return
   const r=this.rand,g=this.flow
   const h=diameter*.5
   const hue=[5/8,.481,r()]
   const at=(u,v)=>plus(p,[u*h,.012+.018*hue[2],v*h])
   const crest=plus(p,[0,.061+.074*hue[2],0])
   const frame=[[-1,1],[1,1],[1,-1],[-1,-1]]
   const coord=([x,z])=>[.5+.5*x,.5-.5*z]
   for(let j=0;j<4;j++){
     const q=frame[j],v=frame[(j+1)%4]
     g.tri(at(...q),at(...v),crest,hue,[coord(q),coord(v),[.5,.5]])
   }
   if(this.lod)return
   for(let j=0;j<count;j++){
      const a=(j+.35*r())*T/count,R=h*(.588+.785*r()),H=.121+.192*r()
      const width=.013+.016*r(),phase=r()
      const pos=(t,k)=>plus(p,[cos(a)*R*t+sin(a)*width*k,.037+4*H*t*(1-t),sin(a)*R*t-cos(a)*width*k])
      const n=5
      for(let i=0;i<n;i++){
         const u=i/n,v=(i+1)/n
         g.quad(pos(u,-1),pos(u,1),pos(v,1),pos(v,-1),[4/8,flight(H),phase],uv(0,u,1,v))
      }
   }
 }
 // Positions and flight duration solve y(t)=y0+v*t-g*t²/2 and allow
 // source and impact to be at different water levels. Narrow streams
 // broaden towards the crest as their speed drops.
 stream(a,b,rise,radius=.048,extras=true){
   const e=sub(b,a),g=this.flow,lod=this.lod
   const n=[18,10,6][lod],sides=[6,4,3][lod]
   const A=unit(e[2],0,-e[0])
   const speed=t=>[e[0],e[1]+4*rise*(1-2*t),e[2]]
   const outer=Math.hypot(...speed(0))
   const raw=t=>plus(blend(a,b,t),[0,4*rise*t*(1-t),0])
   const phase=this.rand()
   const data=[2/8,flight(rise),phase]
   const station=t=>{
     const v=speed(t),B=unit(...cross(v,A))
     const d=radius*clamp(Math.sqrt(outer/Math.hypot(...v)),.655,1.47)*(1-.209*t)
     const center=raw(t),row=[]
     for(let i=0;i<=sides;i++){
       const k=T*i/sides
       const normal=plus(A.map(x=>x*cos(k)),B,sin(k))
       row.push({p:plus(center,normal,d),n:normal})
     }
     return row
   }
   let p=station(0)
   for(let j=0;j<n;j++){
     const q=station((j+1)/n)
     for(let i=0;i<sides;i++){
       const a=p[i],b=p[i+1],c=q[i+1],d=q[i]
       g.quad(a.p,b.p,c.p,d.p,data,uv(i/sides,j/n,(i+1)/sides,(j+1)/n),[a.n,b.n,c.n,d.n])
     }
     p=q
   }
   if(extras&&lod<2){
     this.impact(b,.986,4)
     if(!lod){
       for(const side of [-1,1]){
          const off=t=>side*(.034+.117*t*t)
          const pos=(t,k)=>plus(raw(t),A,off(t)+k*.019)
          for(let i=0;i<n;i++){
             const q=i/n,p=(i+1)/n
             g.quad(pos(q,0),pos(q,1),pos(p,1),pos(p,0),
               [6/8,flight(rise),phase+.037*side],uv(0,q,1,p))
          }
       }
     }
   }
 }
 // Thin gravity-fed curtain. Local v follows elapsed fall time; sheet
 // thickness is expressed by the procedural optics shared with the pool.
 sheet(trajectory,n,steps,phase=0,special=null){
    const layer=special?this.m.page(special):this.flow
    const g=this.flow
    for(let i=0;i<n;i++){
       const u=i/n,v=(i+1)/n
       const T=Math.sqrt(2*(trajectory(u,0)[1]-trajectory(u,1)[1])/9.81)
       for(let j=0;j<steps;j++){
          const a=j/steps,b=(j+1)/steps
          layer.quad(trajectory(v,a),trajectory(u,a),trajectory(u,b),trajectory(v,b),
              [1/8,T,phase],uv(v,a,u,b))
       }
       if(this.lod===2)continue
       const p=trajectory(u,1),q=trajectory(v,1)
       const normal=unit(q[2]-p[2],0,p[0]-q[0])
       const line=(t,k)=>{
          const p=trajectory(t,1)
          return plus(plus(p,normal,(k-.5)*1.141),[0,.037+.044*sin(P*k),0])
       }
       for(let j=0;j<2;j++){
         const a=j*.5,b=(j+1)*.5
         g.quad(line(v,a),line(u,a),line(u,b),line(v,b),[3/8,.618,phase],uv(v,a,u,b))
       }
       if(!this.lod&&i%4===0)this.impact(q,.613,3)
    }
 }
}
