import {star} from '../estuary/upland/survey.js'
const inner=typeof location==='undefined'||!location.hash.includes('classic17')
import {smoothstep} from '@arcforge2/core'
// Pure geometry, also imported in the vegetation worker. Datum values are
// survey heights. The visible running surface adds its few cm of asphalt.
export const observatory=Object.freeze({x:-268.114,z:-963.238,y:36.861,w:53.2,d:41.37,yaw:.1892,seed:711})
export const turbines=Object.freeze([
 [568.81,-957.18,.267],[672.36,-977.15,.87],[773.7,-947.89,.666],[888.91,-962.11,.338],
 [709.411,-895.643,.063],[471.81,-981.451,.938],[211.146,-938.332,.141]
].map(([x,z,yaw],i)=>({x,z,yaw,seed:11+i})))
export const farmPlots=Object.freeze([
 {x:-580,z:-748,w:90,d:64,seed:834,rowYaw:.117},
 {x:-350,z:-746,w:78,d:62,seed:834,rowYaw:-.163},
 {x:-576,z:-212,w:86,d:60,seed:183,rowYaw:-.052},
 {x:-395,z:-211,w:65,d:49,seed:183,rowYaw:.158}
])
export function plotAt(x,z,pad=0){
 if(z>-163||x> -300||z<-800||x< -643)return null
 for(const f of farmPlots)if(Math.abs(x-f.x)<=f.w*.5+pad&&Math.abs(z-f.z)<=f.d*.5+pad)return f
 return null
}
export function fieldMask(f,x,z){
 return smoothstep(0,1.584,Math.min(f.w*.5-Math.abs(x-f.x),f.d*.5-Math.abs(z-f.z)))
}
// The terrace stone meets the river at y=0. Farther inland the land rises
// into a wide, buildable plateau. Heights remain equal along shared seams.
function hill(x,z){
 if(z>=-496)return 0
 const north=-z
 const village=1-smoothstep(-303,120,x)
 const shoulder=smoothstep(509,706,north)*village
 const shelf=smoothstep(777,926,north)*smoothstep(-141,114,x)
 const spine=smoothstep(786,1058,north)*(1-smoothstep(-362,-37,x))
 const rise=Math.sin(x*.01211+.85)*.484+Math.sin(z*.01561+1.325)*.281
 return shoulder*26.672+shelf*11.19+spine*(21.365+5.94*rise)
}

export function grade(x,z){
 if(z>=-496)return 0
 let h=hill(x,z)
 if(z< -850&&x>-388&&x< -143){
  const range=Math.sqrt((x-observatory.x)**2+(z-observatory.z)**2)
  h=observatory.y+(h-observatory.y)*smoothstep(37.63,104.1,range)
 }
 if(inner&&z< -784&&z> -850&&x< -188&&x> -254){
   const d=Math.hypot(x-star.x,z-star.z)
   if(d<31.79){
     const y0=hill(star.x,star.z)
     h=y0+(h-y0)*smoothstep(14.53,31.79,d)
   }
 }
 if(z< -836&&z> -955&&x>410){
  for(const p of turbines){
    if(p.z< -940)continue
    const t=Math.max(Math.abs(x-p.x),Math.abs(z-p.z))
    if(t>49.33)continue
    const top=hill(p.x,p.z)
    h=top+(h-top)*smoothstep(17.52,49.33,t)
  }
 }
 return h
}
export function soilHeight(x,z){return grade(x,z)-.063}
