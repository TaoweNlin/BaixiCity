// Horizontal alignment in metres. Heading is integrated along distance.
// The same coordinates drive road meshing, buildings, vehicles and collisions.
// An asset at local +Z faces the positive (right-hand) offset of the centreline.
export function makeBend({length=168,amplitude=.204,phase=-.41,frequency=.032,turn=-.032,z=9.59}={}){
 const lo=-length*.5,hi=length*.5
 const direction=s=>amplitude*Math.sin(frequency*s+phase)+turn
 const curvature=s=>amplitude*frequency*Math.cos(frequency*s+phase)
 const half=Math.ceil(length),count=half*2,ds=length/count
 const x=new Float64Array(count+1),v=new Float64Array(count+1)
 v[half]=z
 for(const sign of [-1,1])for(let i=0;i<half;i++){
   const t=half+i*sign,s=direction((i+.5)*ds*sign)
   x[t+sign]=x[t]+sign*ds*Math.cos(s)
   v[t+sign]=v[t]-sign*ds*Math.sin(s)
 }
 function at(distance,lateral=0){
   const s=Math.min(hi,Math.max(lo,distance)),n=Math.round(s/ds)+half
   const yaw=direction(s),c=Math.cos(yaw),d=Math.sin(yaw)
   const along=distance-(n-half)*ds
   return {x:x[n]+c*along+d*lateral,z:v[n]-d*along+c*lateral,yaw}
 }
 function project(px,pz){
   let s=Math.min(hi,Math.max(lo,px))
   for(let i=0;i<5;i++){
     const p=at(s),dx=px-p.x,dz=pz-p.z
     const c=Math.cos(p.yaw),d=Math.sin(p.yaw)
     const along=dx*c-dz*d,lateral=dx*d+dz*c
     if(Math.abs(along)<.00008)return {s,lateral,yaw:p.yaw}
     s+=along/Math.max(.48,1+lateral*curvature(s))
   }
   const p=at(s)
   return {s,lateral:(px-p.x)*Math.sin(p.yaw)+(pz-p.z)*Math.cos(p.yaw),yaw:p.yaw}
 }
 // Bound the rectangular foundation at both its street face and its rear.
 // On the inside of the curve the back width can be several metres shorter.
 function lot(start,end,offset,facing,depth){
   const mid=(start+end)*.5,p=at(mid,offset),c=Math.cos(p.yaw),d=Math.sin(p.yaw)
   let available=Infinity
   for(const s of [start,end])for(const n of [offset,offset-facing*depth]){
     const q=at(s,n)
     available=Math.min(available,2*Math.abs(c*(q.x-p.x)-d*(q.z-p.z)))
   }
   return {...p,s:mid,w:Math.max(.1,available-.19),d:depth,yaw:p.yaw+(facing<0?Math.PI:0)}
 }
 return {at,project,curvature,direction,lot,lo,hi,length,origin:z}
}
export const blossom=makeBend()
export function along(position){
 const p=blossom.at(position[0],position[2]-blossom.origin)
 return [p.x,position[1],p.z]
}
export function around(s){
 if(!s?.eye)return s
 const eye=along(s.eye),angle=blossom.direction(s.eye[0])
 const dx=s.to[0]-s.eye[0],dz=s.to[2]-s.eye[2],c=Math.cos(angle),r=Math.sin(angle)
 const to=[eye[0]+dx*c+dz*r,s.to[1],eye[2]-dx*r+dz*c]
 let actor=null
 if(s.actor){
   const [x,z,yaw,height]=s.actor,p=blossom.at(x,z-blossom.origin)
   actor=[p.x,p.z,yaw+p.yaw,height]
 }
 return {...s,eye,to,actor}
}

export function tactilePath(s,side){
 const q=6.834*side
 if(side>0)return q
 // Step behind the bus shelter, then merge into the same forward line.
 if(s< -23.862||s> -12.622)return q
 const t=Math.min(1,(s+23.862)/1.732,(-12.622-s)/1.721)
 return q-1.083*t
}
export function walkOffset(s,n){
 return n< -4.716?n+tactilePath(s,-1)+6.834:n
}
