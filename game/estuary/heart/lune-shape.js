// Common construction axes for the hotel shaft, circular conservatory
// and winter gardens. X follows the quay. Positive local Z faces the sea.
import {P,T,sin,cos,lerp,unit} from './form.js'

export const podium=10.648,parapet=72.184,storey=(parapet-podium)/16
export const level=j=>podium+storey*j
export const cx=-105.427,cz=-30.176,yaw=.0754
export const axis=13.736,radius=4.549,halfDepth=7.547
export const arcLength=P*radius/2,returnLength=2*(halfDepth-radius)
export const wingLength=2*arcLength+returnLength
export const length=2*(wingLength+axis),perimeter=length+2*axis
export const centre=1.349,hubY=level(12),outer=8.992
export const divisions=[56,32,16]
export const ink=0x133967,copper=0xd69055,champagne=0xffc776,celadon=0x58d2c7
const C=cos(yaw),S=sin(yaw),taper=.092/(parapet-podium)
const shrink=h=>1-(h-podium)*taper
export const at=(x,h,z)=>[cx+x*C+z*S,h,cz-x*S+z*C]
export const local=(b,x,h,z,a=0)=>b.at(...at(x,h,z),yaw+a)
const normal=(x,y,z)=>unit(x*C+z*S,y,-x*S+z*C)
export const sea=(x,h)=>halfDepth*shrink(h)+.435*(1+cos(P*x/axis))
export const bay=(x,h,d=0)=>at(x,h,sea(x,h)+d)
export const glassNormal=x=>normal(.435*P/axis*sin(P*x/axis),halfDepth*taper,1)
export const theta=(i,n)=>T*i/n-P*.5

// Developed distance from the right jamb around the rear to the left.
// Straight runs are tangent to the arcs. All tiers use identical ends.
export function flank(s){
 if(s>wingLength+2*axis){
   const p=flank(length-s)
   p.x=-p.x
   p.nx=-p.nx
   return p
 }
 if(s>=wingLength)return {x:axis-(s-wingLength),z:-halfDepth,nx:0,nz:-1}
 const depth=halfDepth-radius
 if(s>arcLength+returnLength){
    const t=(s-arcLength-returnLength)/radius,nx=cos(t),nz=-sin(t)
    return {x:axis+radius*nx,z:-depth+radius*nz,nx,nz}
 }
 if(s>=arcLength)return {x:axis+radius,z:depth-(s-arcLength),nx:1,nz:0}
 const t=s/radius,nx=sin(t),nz=cos(t)
 return {x:axis+radius*nx,z:depth+radius*nz,nx,nz}
}
export const where=(p,h,d=0)=>at(p.x+d*p.nx,h,p.z*shrink(h)+d*p.nz)
export const unitAt=(p,h)=>normal(p.nx*shrink(h),p.nz*p.z*taper,p.nz)
export const edge=(s,h,d=0)=>where(flank(s),h,d)

export function shell(lod){
 const out=[]
 const n=[8,4,2][lod],side=[3,2,1][lod],back=[12,6,2][lod]
 const intervals=[[arcLength,n],[returnLength,side],[arcLength,n],[2*axis,back],
                  [arcLength,n],[returnLength,side],[arcLength,n]]
 let start=0
 for(const [span,steps] of intervals){
   for(let i=0;i<steps;i++){
      const s=start+span*i/steps,p=flank(s)
      out.push({s,at:(h,d=0)=>where(p,h,d),normal:h=>unitAt(p,h)})
   }
   start+=span
 }
 const p=flank(length)
 out.push({s:length,at:(h,d=0)=>where(p,h,d),normal:h=>unitAt(p,h)})
 return out
}
// Section list from right to left around the flanks, then across the
// seaward bow. The final element closes the front-right seam.
export function loop(lod,back){
 const n=[16,8,4][lod]
 const result=back.slice()
 for(let i=1;i<=n;i++){
    const x=lerp(-axis,axis,i/n)
    result.push({s:length+x+axis,at:(h,d=0)=>bay(x,h,d),normal:()=>glassNormal(x)})
 }
 return result
}
