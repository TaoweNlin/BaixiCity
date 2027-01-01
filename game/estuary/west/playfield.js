import {plaza} from './profile.js'
// The ballpark is crossed by two overhead ramps. Call parkFloor only
// after the deck test, so the ground profile never steals a bridge user.
// These formulas have no renderer dependencies and also drive the mesh.
import drawing from '../drawing.json' with {type:'json'}
const pi=Math.PI,tau=2*pi
const mix=(a,b,t)=>a+(b-a)*t
const Cat=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(-a+3*b-3*c+d)))
export const curves=[
 // x, z, centre height, banking, half width. Crest heights are independent
 // of the longitudinal curvature. A flat run-out is left at both ends.
 [[-732.34,-217.44,.078,0,1.61],[-731.88,-221.05,.899,.128,1.84],
  [-730.09,-225.22,1.055,-.716,2.029],[-727.28,-228.33,.517,-.241,1.878],
  [-723.3,-230.54,.082,0,1.475]],
 [[-730.94,-208.193,.072,0,1.542],[-727.95,-206.43,.647,.16,1.836],
  [-723.5,-204.314,1.157,.412,1.864],[-719.52,-203.415,.372,.245,1.707],
  [-714.19,-203.253,1.238,.278,1.864],[-710.63,-203.96,.745,-.093,1.693],
  [-706.373,-203.79,.084,0,1.423]],
 [[-695.18,-209.12,.076,0,1.647],[-692.061,-206.33,.718,.218,1.697],
  [-687.88,-205.78,1.567,.84,2.103],[-683.14,-207.56,.812,.468,1.824],
  [-678.801,-210.68,.451,.178,1.73],[-674.37,-215.5,1.074,.566,2.167],
  [-672.38,-219.43,.781,.476,1.918],[-672.68,-222.26,.083,0,1.594]],
 [[-709.63,-232.31,.077,0,1.386],[-705.53,-234.51,.621,-.22,1.681],
  [-701.35,-235.47,1.028,-.566,1.877],[-696.96,-235.17,.462,-.114,1.567],
  [-693.15,-235.84,.861,.243,1.461],[-688.41,-236.44,.078,0,1.319]]
]
export function spine(points){
 const at=s=>{
   const k=s*(points.length-1),i=Math.min(points.length-2,Math.floor(k)),t=k-i
   const a=points[i-1]||points[i],b=points[i],c=points[i+1],d=points[i+2]||c
   return b.map((x,j)=>Cat(a[j],x,c[j],d[j],t))
 }
 return s=>{
   const [x,z,h,camber,w]=at(s),a=at(Math.max(0,s-.0001)),c=at(Math.min(1,s+.0001))
   const dx=c[0]-a[0],dz=c[1]-a[1],r=1/Math.hypot(dx,dz),u=dx*r,v=dz*r
   return (side,add=0)=>{
      const X=x-side*w*v,Z=z+side*w*u
      const y=h+camber*side+.72*Math.abs(camber)*side*side
      return [X,y+add,Z]
   }
 }
}

export const trainers=[[-716.37,-230.93,.244],[-684.25,-214.671,.436]]
export const halfPipeYaw=pi*.05,quarterPipeYaw=-11*pi/180
export const halfPipe=x=>.14+1.249*Math.pow(Math.max(0,Math.abs(x)-1.085)/3.539,2.55)
export function quarterPipe(u,v,h=0){
 const x=(u-.5)*10.73,z=(.5-v)*4.828
 const t=Math.max(0,(x+.766)/6.131)
 return [x,.105+2.162*Math.pow(t,3.619)+.084*Math.cos(v*2*pi)*t+h,z]
}

// The shallow gate is part of the same evolving profile as the coping,
// not a hole in a collider. A player can climb out after a rooftop landing.
export function dish(item,lod,emit){
 const west=item.name==='西角碗池',base=west?.128:.102
 const rim=item.outline.map(([x,z])=>[x-item.x,z-item.z])
 const N=rim.length,gate=west?N/4:0
 const n=lod===2?4:lod?7:west?14:12
 const edge=[],lip=[],low=[],foot=[],bottom=[]
 for(let j=0;j<N;j++){
   const [x,z]=rim[j],a=tau*j/N
   const distance=Math.min(Math.abs(j-gate),N-Math.abs(j-gate))
   const t=Math.max(0,Math.min(1,(distance-1)/2.6)),rise=t*t*(3-2*t)
   const height=mix(.171,west?1.528+.442*Math.sin(a)-.216*Math.cos(3*a):1.081,rise)
   const R=west?.982:.968,inside=west?.867:.894
   const shoulder=west?1-.149*Math.pow(Math.cos(a),6):1
   const shape=r=>[x*r*shoulder+(west?.376*Math.sin(2*a)*r*(1-r):0),z*r]
   const [X,Z]=shape(inside)
   const [u,v]=shape(west?.44:.603)
   bottom.push([u,base,v]);edge.push([x*R,height,z*R]);foot.push([x,.031,z])
   lip.push([X,height,Z]);low.push([x*.992,.039+(height-.039)*.293,z*.992])
 }
 const level=(j,i)=>{
   const a=pi*i/(2*n),t=Math.sin(a)
   const [x,y,z]=bottom[j],[X,Y,Z]=lip[j]
   return [mix(x,X,t),mix(y,Y,1-Math.cos(a)),mix(z,Z,t)]
 }
 for(let j=0;j<N;j++){
   const k=(j+1)%N
   emit(foot[j],foot[k],edge[k],edge[j],'shell',j)
   emit(edge[j],edge[k],lip[k],lip[j],'apron',j)
   emit(bottom[j],bottom[k],[0,base,0],null,'base',j)
   for(let v=0;v<n;v++){
      emit(level(j,v+1),level(k,v+1),level(k,v),level(j,v),v===n-1?'coping':'slope',j,v)
   }
 }
 return {west,base,edge,lip,foot,bottom}
}

// Cache the affine height of each triangle in 1.7 m cells. Spatial queries
// allocate nothing, and see identical vertices at every camera LOD.
let cache
const tile=x=>Math.floor(x/1.7),key=(i,j)=>i+j*256
function sampler(grid){
 function triangle(A,B,C){
    const x=A[0],y=A[1],z=A[2],a=B[0]-x,c=B[2]-z,d=C[0]-x,f=C[2]-z
    const det=a*f-c*d
    if(Math.abs(det)<1e-9)return
    const face={x,y,z,ux:f/det,uz:-d/det,vx:-c/det,vz:a/det,dh:B[1]-y,dv:C[1]-y}
    const i0=tile(Math.min(x,B[0],C[0])),i1=tile(Math.max(x,B[0],C[0]))
    const j0=tile(Math.min(z,B[2],C[2])),j1=tile(Math.max(z,B[2],C[2]))
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
       const k=key(i,j)
       if(!grid.has(k))grid.set(k,[])
       grid.get(k).push(face)
    }
 }
 function quad(A,B,C,D){triangle(A,B,C);if(D)triangle(A,C,D)}
 function local(x,z,yaw=0){
   const c=Math.cos(yaw),s=Math.sin(yaw)
   const at=([u,h,v])=>[x+c*u+s*v,h,z-s*u+c*v]
   return (a,b,c,d)=>quad(at(a),at(b),at(c),d?at(d):null)
 }
 function patch(n,m,at,emit=quad){
   let last
   for(let j=0;j<=m;j++){
      const row=Array.from({length:n+1},(_,i)=>at(i/n,j/m))
      if(j)for(let i=0;i<n;i++)emit(last[i],last[i+1],row[i+1],row[i])
      last=row
   }
 }
 for(const q of drawing.icons){
   if(q.name==='滑板碗池'||q.name==='西角碗池')dish(q,0,local(q.x,q.z))
   if(q.name==='双弧跳台'){
      patch(36,1,(u,v)=>{const x=(u-.5)*9.247;return [x,halfPipe(x),5.795*(.5-v)]},local(q.x,q.z,halfPipeYaw))
   }
   if(q.name==='卷浪跳台')patch(39,4,quarterPipe,local(q.x,q.z,quarterPipeYaw))
 }
 for(const [x,z,yaw]of trainers){
   const face=local(x,z,yaw),s=[[-3.4725,.043],[-1.097,.811],[1.097,.811],[3.4725,.043]]
   for(let j=0;j<3;j++){
      const [a,y]=s[j],[c,Y]=s[j+1]
      face([a,y,1.0935],[c,Y,1.0935],[c,Y,-1.0935],[a,y,-1.0935])
   }
 }
 for(const road of curves){
   const at=spine(road),n=(road.length-1)*9
   const rows=Array.from({length:n+1},(_,j)=>at(j/n))
   for(const [a,b,m]of [[-1,-.935,1],[-.935,-.883,1],[-.883,.883,8],[.883,.935,1],[.935,1,1]])
     patch(n,m,(u,v)=>rows[Math.round(u*n)](mix(b,a,v)))
 }
}
export function preparePark(){
 if(!cache){cache=new Map();sampler(cache)}
}
export function parkFloor(x,z,g=0){
 if(z< -444&&x> -421&&x< -325)return plaza(x,z,g)
 // The shore stage has a single low, rounded timber step.
 if(z>-480.33&&z<-473.67&&x>-759.04&&x<-744.96){
   const dx=x+752,dz=z+477,c=.99756405,s=.06975647
   const u=Math.max(0,Math.abs(dx*c-dz*s)-4.8)
   const v=Math.max(0,Math.abs(dz*c+dx*s)-.8)
   if(u*u+v*v<=4.84)return .134
 }
 if(!(x>=-742&&x<=-665&&z>=-243&&z<=-194)&&!(x>=-795&&x<=-756&&z>=-98&&z<=-20))return g
 if(!cache)preparePark()
 const faces=cache.get(key(tile(x),tile(z)))
 if(!faces)return g
 let y=g
 for(const f of faces){
    const X=x-f.x,Z=z-f.z,u=X*f.ux+Z*f.uz
    if(u<-.00001||u>1.00001)continue
    const v=X*f.vx+Z*f.vz
    if(v<-.00001||v+u>1.00001)continue
    y=Math.max(y,f.y+u*f.dh+v*f.dv)
 }
 return y
}
