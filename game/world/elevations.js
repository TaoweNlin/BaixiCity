import {bridgeAt,crossingBox} from './crossing.js'
import {makeEstuaryFloor} from '../shops/research/estuary/site.js'
import {makeWaterfrontFloor} from '../shops/research/waterfront/site.js'
import {grade,observatory} from './datum.js'
import {makeUplandFloor} from '../shops/research/upland/site.js'
export const summitFloor=makeUplandFloor([observatory])
export {grade}
import {bankRise} from './fields.js'
// Fixed geodetic control for lots that can be approached on multiple levels.
// Separate the raw ground datum from the foot and capsule support queries.
export const publicSites=[
 {kind:'gallery',x:201.916,z:-417.845,yaw:0,seed:13},
 {kind:'terminal',x:825,z:45.871,yaw:0,seed:7}
]
export const terraces=[{kind:'estuary',x:275.4,z:-486.78,yaw:0,side:1,seed:74}]
const mallFloor=makeEstuaryFloor(terraces)
export const publicFloor=makeWaterfrontFloor(publicSites)
export function levelFloor(x,z,fromY=0,foot=false){
 if(x>-498.4&&x< -418.6&&z>46.14&&z<75.9)return 0
 if(x>229.64&&x<281.32&&z>-433.86&&z< -399.1)return 0
 if(x>652.84&&x<714.63&&z>-43.82&&z< -7.96)return 0
 if(crossingBox(x,z))return bridgeAt(x,z,fromY,foot)
 if(z< -448&&z> -525&&x>237&&x<316){
   const value=(foot&&mallFloor.footAt?mallFloor.footAt:mallFloor)(x,z,fromY)
   if(value!==null)return value
 }
 if(z< -923&&x> -306&&x< -231){
   const h=summitFloor(x,z,fromY,foot)
   if(h!==null)return h
 }
 if(x< -300&&z<-161){const h=bankRise(x,z);if(h)return grade(x,z)+h}
 if(z< -496)return grade(x,z)
 if(z< -394&&z>-444||x>790&&x<861&&z>21&&z<70){
   const q=(foot&&publicFloor.footAt?publicFloor.footAt:publicFloor)(x,z,fromY)
   if(q!==null)return q
 }
 return null
}
export function gradeTilt(x,z,yaw){
 const sn=Math.sin(yaw),cs=Math.cos(yaw)
 const gx=grade(x+.5,z)-grade(x-.5,z)
 const gz=grade(x,z+.5)-grade(x,z-.5)
 return {pitch:-Math.atan(gz*cs+gx*sn),bank:Math.atan(gx*cs-gz*sn)}
}
