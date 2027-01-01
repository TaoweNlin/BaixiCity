import {climb,run} from './profile.js'
// Sea-facing seats; the unoccupied ones are reserved for visitors.
export const benches=[
 [-498.46,60.03,.057,'cup'],[-487.58,59.46,.057,null],
 [-480.13,58.98,.057,'rest'],[-469.53,58.63,.057,null],
 [-445.27,59.93,0,'cup'],[-435.28,59.55,0,null],
 [-431.06,59.39,0,'cup'],[-417.38,67.54,-1.571,null]
]
export const seatTop=.466
// Signed positions follow the stalls in drawing order. The same table
// decides which booths omit their central cabinet for an attendant.
export const duty=[
 [-.57,1,'wait'],[.18,1,'wipe'],[-.43,-1,'idle'],null,
 [.56,1,'wipe'],[-.37,-1,'wipe'],null,[.65,1,'idle'],
 [-.4,1,'wait'],null
]
export const kioskFloor=.134

// Seat and resident origins are paired here. The school / garden guest
// locations are part of the same survey as their respective bench meshes.
export const orchardBench=[-526.127,-645.642,2.819]
export const readingXs=[-8.443,-2.801,2.801,8.443]
export const shellRows=[13.554,15.697,17.893]
export const sectors=[[-.551,-.217,2],[-.086,.154,2],[.285,.577,2]]
export const shellYaw=-.594
export function seatedGuests(height){
 const [x,z,yaw]=orchardBench
 const R=shellRows[0],a=sectors[1][0]+(sectors[1][1]-sectors[1][0])*.75
 const u=-3.656+R*Math.sin(a),v=-.398+R*Math.cos(a)
 const c=Math.cos(shellYaw),s=Math.sin(shellYaw)
 const j=2,k=2
 return [
   [x,z,height(x,z)+.071,yaw,.399,'cup'],
   [-752+c*u+s*v,-477-s*u+c*v,.034,shellYaw+a+Math.PI,.424,null],
   [-408.5+readingXs[k],-448.5+(2-j)*run-1.333,(j+1)*3*climb+.005,0,.458,'cup']
 ]
}
