import {upperSkin} from '../estuary/north/upper-skin.js'
import {star} from '../estuary/upland/survey.js'
import {hosted,support} from '../estuary/plan.js'
/* Analytic centreline. Positive S runs east along the seafront and increases
 * counterclockwise in a north-up plan. Offset is positive on the right.
 * Geometry, traffic, colliders and the map all sample the same alignment. */
import {outsideFloor} from '../metro/decks.js'
import {outer} from '../metro/region.js'
import {levelFloor,gradeTilt} from '../world/elevations.js'
import {pierFloor} from './tour-line.js'
import {seaFloor} from './bay-line.js'
import {clamp,lerp,smoothstep,TAU} from '@arcforge2/core'
export const R=55,A=160,B=60,Z=-63,Q=R*Math.PI/2,H=2*(A+B+Q),L=2*H
const W=2*A,V=2*B,S0=Z+B,N0=Z-B
export const deckHalf=11.72
export function throughAt(t){
 const phase=t-Math.floor(t/36)*36
 return phase<21?'green':phase<23.5?'yellow':'red'
}
export const junctions=[-104,-52,0,52,104].map(x=>x+A)
export const pos=s=>s-L*Math.floor(s/L)
export function level(s){
 s=pos(s)
 return 12.42*smoothstep(272,391,s)*(1-smoothstep(593,726,s))
}
export function tangentSlope(s,offset=0){
 const bend=(s%H+H)%H
 const k=bend>W&&bend<W+Q||bend>W+Q+V?1+offset/R:1
 return (level(s+.09)-level(s-.09))/(.18*k)
}
export function road(s,offset=0){
 const m=pos(s),u=m%H,k=m>=H?-1:1,r=R+offset
 let x,z,ang
 if(u<=W){ang=0;x=u-A;z=B+r}
 else if(u<=W+Q){ang=(u-W)/R;x=A+r*Math.sin(ang);z=B+r*Math.cos(ang)}
 else if(u<=W+Q+V){ang=Math.PI*.5;x=A+r;z=B-u+W+Q}
 else{ang=(u-W-V-Q)/R+Math.PI*.5;x=A+r*Math.sin(ang);z=-B+r*Math.cos(ang)}
 const alpha=ang+(k<0?Math.PI:0)
 const nx=Math.sin(alpha),nz=Math.cos(alpha)
 return {x:k*x,y:level(m),z:Z+k*z,yaw:alpha+Math.PI*.5,tx:nz,tz:-nx,nx,nz,offset,s:m,slope:tangentSlope(m,offset)}
}
export function project(x,z){
 const dx=x-clamp(x,-A,A),dz=z-clamp(z,N0,S0)
 let s,offset
 if(!dx&&!dz){
  if(A-Math.abs(x)<B-Math.abs(z-Z)){
   s=x>=0?W+Q+S0-z:H+W+Q+z-N0;offset=Math.abs(x)-(A+R)
  }else{s=z>=Z?x+A:H+A-x;offset=Math.abs(z-Z)-(B+R)}
 }else if(!dx){s=dz>0?x+A:H+A-x;offset=Math.abs(dz)-R}
 else if(!dz){s=dx>0?W+Q+S0-z:H+W+Q+z-N0;offset=Math.abs(dx)-R}
 else{
  const p=R*Math.atan2(Math.abs(dx),Math.abs(dz))
  s=dx>0?(dz>0?W+p:H-p):(dz<0?H+W+p:L-p)
  offset=Math.hypot(dx,dz)-R
 }
 return {s:pos(s),offset}
}
export function roadFloor(x,z,fromY=Infinity,foot=false){
 if(hosted(x,z))return support(x,z,fromY)
 if(outer(x,z))return outsideFloor(x,z,fromY)
 if(fromY>26.59&&x>star.x-14&&x<star.x+14&&z<star.z+14&&z>star.z-14){
   const roof=upperSkin(x,z,fromY)
   if(roof>0)return roof
 }
 const special=levelFloor(x,z,fromY,foot)
 if(special!==null)return special
 if(z>83.9)return pierFloor(x,z)??seaFloor(x,z)??0
 if(x<36||x>233||z>65||z< -193)return 0
 const {s,offset}=project(x,z)
 const y=Math.abs(offset)<12.3?level(s):0
 // Project on the running surface that the actor actually occupies. A deck
 // more than a storey overhead is a ceiling, even on the same plan trace.
 return y>3.641&&fromY<y-2.612?0:y
}
export function roadTilt(x,z,yaw,fromY=Infinity){
 if(hosted(x,z)||outer(x,z)){
   const probe=hosted(x,z)?roadFloor:outsideFloor
   const gx=probe(x+.5,z,fromY)-probe(x-.5,z,fromY),gz=probe(x,z+.5,fromY)-probe(x,z-.5,fromY)
   return {pitch:-Math.atan(gz*Math.cos(yaw)+gx*Math.sin(yaw)),bank:Math.atan(gx*Math.cos(yaw)-gz*Math.sin(yaw))}
 }
 if(z< -496)return gradeTilt(x,z,yaw)
 if(z>83.9)return {pitch:0,bank:0}
 const {s,offset}=project(x,z)
 if(Math.abs(offset)>12.75||!level(s)||fromY+2.612<level(s)&&level(s)>3.641)return {pitch:0,bank:0}
 const p=road(s,offset)
 return {pitch:-Math.atan(p.slope*Math.cos(p.yaw-yaw)),bank:Math.atan(p.slope*Math.sin(p.yaw-yaw))}
}
export function isJunction(s,pad=0){
 return junctions.some(c=>Math.abs(s-c)<=7.12+pad)
}
export function zone(s){
 s=pos(s)
 return s<94?'海湾公园':s<270?'滨海大道':s<497?'东屿高架':s<715?'云渡桥':s<955?'花见大道':s<1110?'松岬公路':'白帆堤岸'
}
