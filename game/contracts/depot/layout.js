import {rng} from '@arcforge2/core'
export const stations=[
 {id:'station.a',letter:'A',x:7.23,z:-5.26,color:0xff963e,name:['琥珀区','Amber']},
 {id:'station.b',letter:'B',x:-7.23,z:-4.31,color:0x67dcff,name:['海蓝区','Azure']},
 {id:'station.c',letter:'C',x:5.5,z:6.53,color:0xd6a2ff,name:['紫罗兰区','Violet']}
]
export const entry={x:0,y:0,z:-10.64,yaw:0,pitch:.046}
export const exit={id:'hatch',x:0,y:0,z:13.57,radius:1.96,name:['发货闸门','Dispatch gate']}
export const doorZ=11.72
export const bonusTicks=60*26,limitTicks=60*75
export function waybill(serial){
 const pick=rng((serial*1664525+104729)>>>0)
 const result=stations.slice()
 for(let i=result.length-1;i>0;i--){
    const k=Math.floor(pick.next()*(i+1))
    const held=result[k];result[k]=result[i];result[i]=held
 }
 return result
}
export const beamAt=t=>-.207+3.18*Math.sin(t*1.24-.5)
export function crossesBeam(oldZ,z,y,first,last){
  const a=oldZ-first,b=z-last
  return y<.54&&((a<0&&b>=0)||(a>0&&b<=0))
}
