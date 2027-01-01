import {rollDistance} from '@arcforge2/animation'
import {lerp,clamp} from '@arcforge2/core'

// Integrate the distance the ankle actually travels about each point of
// support. The outsole has a rocker profile, so its effective radius
// varies between first touchdown, midfoot load, and toe-off.
export function soleTravel(hull){
 const rad=Math.PI/180,step=.25*rad,values=new Float64Array(301)
 let along=0
 for(let i=1;i<values.length;i++){
   const angle=(i-.5)*step,s=Math.sin(angle),c=Math.cos(angle)
   let height=0
   for(const [z,d] of hull)height=Math.max(height,z*s+d*c)
   along+=height*step
   values[i]=(along-1000*rollDistance(i*.25))*.1
 }
 return pitch=>{
   const f=clamp(pitch*4,0,values.length-1.001),i=Math.floor(f)
   return lerp(values[i],values[i+1],f-i)
 }
}

