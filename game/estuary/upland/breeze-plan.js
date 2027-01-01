import {CatmullRomCurve3,Vector3} from 'three'

// The path meets the existing north kerb at both ends. All furniture,
// flowers and the visitor atlas take their locations from this curve.
const points=[[-143.7,-715.26],[-143.2,-720.52],[-149.551,-727.73],[-152.181,-736.984],[-146.11,-744.75],[-136.344,-746.43],[-128.721,-752.34],[-120.552,-755.144],[-111.763,-750.72],[-106.245,-738.181],[-109.318,-727.877],[-115.114,-721.123],[-114.826,-711.044]]
const line=new CatmullRomCurve3(points.map(([x,z])=>new Vector3(x,0,z)),false,'centripetal')
line.arcLengthDivisions=402
export const board=Array.from({length:154},(_,j)=>{
 const q=line.getPointAt(j/153)
 return [q.x,q.z]
})
export function along(x,z){
 let gap=1e6
 for(let j=1;j<board.length;j+=3){
   const [u,v]=board[j]
   gap=Math.min(gap,(u-x)**2+(v-z)**2)
 }
 return Math.sqrt(gap)
}
export const flowers=[
 [-138.751,-733.959,2.741,5.684,0,.166],
 [-130.138,-739.896,4.104,8.123,1,.383],
 [-118.631,-734.761,2.077,4.66,2,-.271],
 [-131.738,-726.762,1.616,3.791,3,-.135],
 [-146.171,-736.662,1.362,3.414,1,.249],
 [-118.974,-745.628,1.637,4.471,0,-.506]
]
export const breeze={x:-143.569,z:-716.062,yaw:2.863}
