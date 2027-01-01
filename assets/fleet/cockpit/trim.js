import {K,hp,tau} from '../surface.js'
import {seq} from '../detail.js'

// Curved trim is described in a tangent frame. Positive depth points toward
// the occupant (negative Z on a flat vertical dashboard).
export function faceAt(x0,y0,z0,pitch=0,yaw=0){
 const ct=Math.cos(pitch),st=Math.sin(pitch),cy=Math.cos(yaw),sy=Math.sin(yaw)
 return (x,y,depth=0)=>{
  const z=st*y-ct*depth
  return [x0+x*cy-z*sy,y0+y*ct+depth*st,z0+z*cy+x*sy]
 }
}
export const offset=(p,dx,dy,d=0)=>(x,y,k=0)=>p(x+dx,y+dy,k+d)
export const plaque=(p,w,h,d=0)=>[p(w*.5,-h*.5,d),p(-w*.5,-h*.5,d),p(-w*.5,h*.5,d),p(w*.5,h*.5,d)]
export function rolled(b,p,w,h,r,steps,tone,n=b.high?7:3){
 const row=[]
 for(let side=0;side<4;side++)for(let j=0;j<=n;j++){
  const angle=(side+j/n)*hp,x=Math.cos(angle),y=Math.sin(angle)
  const x0=(side===0||side===3?1:-1)*(w*.5-r),y0=(side<2?1:-1)*(h*.5-r)
  row.push(steps.map(([edge,d])=>p(x0+x*(r+edge),y0+y*(r+edge),d)))
 }
 row.push(row[0])
 b.grid(row,tone)
}
export function plate(b,p,w,h,d,r,tone,bevel=Math.min(.0028,r*.44),n=b.high?6:3){
 rolled(b,p,w,h,r,[[0,0],[0,d-bevel],[-bevel*.37,d-bevel*.29],[-bevel,d]],tone,n)
 // Flat centre with rounded corners, separate from the smooth edge.
 const edge=[]
 for(let i=0;i<4;i++)for(let j=0;j<=n;j++){
  const a=(i+j/n)*hp
  edge.push(p((i===0||i===3?1:-1)*(w*.5-r)+(r-bevel)*Math.cos(a),
   (i<2?1:-1)*(h*.5-r)+(r-bevel)*Math.sin(a),d))
 }
 b.face(edge.reverse(),tone)
}
export function disk(b,p,steps,tone,n=b.high?38:16){
 b.grid(seq(n,t=>steps.map(([r,d])=>p(r*Math.cos(t*tau),r*Math.sin(t*tau),d))),tone)
}
export function display(b,g,p,w,h,key){
 const r=.012
 plate(b,p,w+.026,h+.024,.019,r,K.dashboard,.004)
 rolled(b,p,w+.013,h+.013,r-.003,[[0,.018],[-.001,.021],[-.003,.022],[-.005,.02]],K.inlay)
 b.sticker(key,plaque(p,w,h,.022),true)
 if(g&&b.high){
  g.grid(seq(4,v=>seq(8,u=>p((.5-u)*w,(v-.5)*h,.023+.001*(1-(2*u-1)**2)))),K.tft)
 }
}
