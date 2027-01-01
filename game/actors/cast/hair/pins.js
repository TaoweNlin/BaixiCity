import {V,sew} from './loft.js'
import {Color} from 'three'

function clip(kit,lower){
 const b=kit.part(lower?'Barrette.Honey':'Barrette.Ivory','metal')
 const arc=kit.cage?2:kit.size(4,3,2),cuts=kit.cage?3:kit.size(6,4,3)
 const n=4*arc+2*cuts,starts=[]
 const O=lower?V(46,91,53.6):V(41.5,82.3,57.3)
 const U=V(1,-.375,-.906).normalize()
 const N=V(.906,0,1).normalize()
 const D=V().crossVectors(N,U).normalize()
 const rings=[
   [-3.8,9.8,1.65,.89,0x50222b],
   [-1.2,11.32,2.39,1.15,0x53252a],
   [1.39,11.38,2.39,1.19,0x753c29],
   [1.67,11.31,2.28,1.12,lower?0xf0a541:0xb9825e],
   [2.31,11.14,2.14,1.09,lower?0xffbf53:0xffe7cf],
   [2.7,10.71,1.79,.89,lower?0xffcb62:0xffebda]
 ]
 const color=(c,y)=>new Color(c).multiplyScalar(1-.25*y).toArray()
 const weights={head:.96,sweep1:.04}
 const vertex=(x,y,d,c)=>{
   const p=O.clone().addScaledVector(U,x).addScaledVector(D,y).addScaledVector(N,d)
   return b.v(p.x,p.y,p.z,c,weights,{edge:.67})
 }
 for(const [d,w,h,r,c] of rings){
    for(let corner=0;corner<4;corner++){
       for(let j=0;j<arc;j++){
          const a=(corner+j/(arc-1))*Math.PI/2
          const x=(corner===0||corner===3?1:-1)*(w-r)+r*Math.cos(a)
          const y=(corner<2?1:-1)*(h-r)+r*Math.sin(a)
          const k=vertex(x,y,d,color(c,y/h))
          if(!corner&&!j)starts.push(k)
       }
       if(corner===0||corner===2)for(let j=1;j<=cuts;j++){
         const s=corner===0?1:-1
         vertex(s*(w-r)*(1-2*j/(cuts+1)),s*h,d,color(c,s))
       }
    }
 }
 // The barrette has long planar faces. Bridge opposite sides with quads
 // instead of creating a fan cutting through the polished centre.
 for(let j=1;j<starts.length;j++){
    const l=starts[j-1],k=starts[j]
    for(let i=0;i<n;i++){
       const m=(i+1)%n
       b.q(l+i,k+i,k+m,l+m)
    }
 }
 for(const side of [0,1]){
    const start=side?starts.at(-1):starts[0]
    
    const V=i=>start+(i+n)%n
    for(let i=0;i<n/2-1;i++){
       const a=V(i),m=V(i+1),r=V(n-i-2),l=V(n-i-1)
       if(!side)b.q(a,m,r,l)
       else b.q(a,l,r,m)
    }
 }
}

function brass(kit,s,name,rings,colors){
 const b=kit.part((s<0?'R.':'L.')+name,'metal')
 const n=kit.cage?8:kit.size(12,8,6),starts=[]
 const make=(row,a,j,cap=0)=>{
   const [x,y,z,w,d]=row
   const u=Math.cos(a),v=Math.sin(a)
   const light=.49+.26*v+.48*Math.abs(Math.cos(2*a+.08))+.32*Math.max(0,-u)*v
   const c=new Color(colors[j]).multiplyScalar(cap?.84:light).toArray()
   return b.v(s*x+(cap?0:u*w),y+cap,z+(cap?0:v*d),c,'head',{edge:.61})
 }
 for(let j=0;j<rings.length;j++)for(let i=0;i<n;i++){
    const k=make(rings[j],Math.PI*2*i/n+.17,j)
    if(i===0)starts.push(k)
 }
 sew(b,starts,n,make(rings[0],0,0,-.17),make(rings.at(-1),0,rings.length-1,.17))
}

export function gild(kit){
 clip(kit,false);clip(kit,true)
 for(const sign of [-1,1]){
   brass(kit,sign,'Stud',[
     [43.3,142.1,23.1,1.3,1.5],[43.6,143.3,24,2.4,2.4],[43.2,145,24.4,2.5,2.5],
     [42.3,146.8,24.4,2.2,2.1],[41.4,148.2,24,1.2,1.15]
   ],[0x9c522d,0xfab85d,0xffdc79,0xf0a43e,0x8f4726])
   brass(kit,sign,'Link',[
     [41.7,147,24.3,.85,.82],[41.3,148.1,24,1.5,1.3],[40.8,150.6,23.4,.83,.79],
     [40.6,152.9,23,1.35,1.24],[40.4,154.2,22.7,.89,.76]
   ],[0xde8b2e,0xffd27a,0xba6d24,0xfdbe50,0xab5729])
   brass(kit,sign,'Pendant',[
     [40.4,153.6,22,1.1,1],[40.4,154.5,22,1.89,1.71],[40.4,157,22,2.32,2.16],
     [40.1,165.9,22,2.9,2.48],[40.1,167.1,22,2.83,2.45],[40.1,167.7,22,2.51,2.17]
   ],[0x975024,0xef9c37,0xffcd69,0xeeb056,0xde8e37,0x8d4922])
 }
}
