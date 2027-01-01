import {fitPieces} from '../head-fit.js'
import * as T from 'three'
// Hardware is modelled on the face's curved bridge. The bridge, temples
// and the two profiled lens rims are skinned to the same Head joint.
export function spectacles(kit,index){
 if(!index)return
 const {F,spec:p}=kit,lod=kit.lod
 const start=kit.parts.length
 const b=kit.part('Frames','metal')
 const E=p.original?.eyes??p.eyes,A=F?22.45:19.35,R=F?18.1:15.77
 const ry=index===1?R*.84:index===2?R*.607:R*.724
 const dark=index===1?0x76523e:index===2?0x232839:0x764146
 const gold=index===2?0x658395:0xc59853
 const V=(...x)=>new T.Vector3(...x)
 function line(steps,point,r,close=false,dye=dark){
    const n=kit.size(6,4,3),count=close?steps:steps+1,begin=b.count
    for(let j=0;j<count;j++){
       const t=j/steps,p=point(t)
       const tangent=point(t+.0002).sub(point(t-.0002)).normalize()
       const other=V(0,0,1).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(1,0,0),tangent))
       const across=V().crossVectors(tangent,other).normalize()
       for(let i=0;i<n;i++){
          const a=i/n*2*Math.PI,thickness=typeof r==='number'?r:r(t)
          const x=p.clone().addScaledVector(other,Math.cos(a)*thickness).addScaledVector(across,Math.sin(a)*thickness)
          const c=new T.Color(dye).multiplyScalar(1.14+.32*Math.cos(a))
          b.v(x.x,x.y,x.z,c,'head')
       }
    }
    for(let j=0;j<steps;j++)for(let k=0;k<n;k++){
       const l=begin+j*n,r=begin+((j+1)%count)*n,o=(k+1)%n
       b.q(l+k,r+k,r+o,l+o)
    }
 }
 const depth=x=>72.8-x*x*(F?.0081:.0103)
 for(const s of [-1,1]){
    const soften=x=>Math.sign(x)*Math.pow(Math.abs(x),index===2?.612:index===3?.79:1)
    const rim=t=>{
       const q=t*Math.PI*2,dy=soften(Math.sin(q))
       const x=s*(A+R*soften(Math.cos(q))*(1-.033*dy))
       return V(x,E+.57+ry*dy-.071*(Math.abs(x)-A),depth(x))
    }
    line(kit.size(44,28,12),rim,t=>index===1?.694:index===2?1.05-.41*Math.sin(2*Math.PI*t):.936,true)
    const a=rim(0)
    line(kit.size(8,5,2),t=>V(a.x+s*(F?4.6:4.4)*Math.sin(Math.PI*t*.77),a.y-1.23*t,a.z-45*t),index===1?.68:1.04,false,dark)
    if(lod===0)line(3,t=>V(a.x+s*.78,a.y-1.34*t,a.z+.24),1.22,false,gold)
 }
 const gap=A-R
 line(kit.size(12,7,4),t=>V((2*t-1)*gap,E+.55-2.15*Math.sin(t*Math.PI),depth(gap)+1.27*Math.sin(t*Math.PI)),index===2?1.16:.792)
 fitPieces(kit,start)
}
