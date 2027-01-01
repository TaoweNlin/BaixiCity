import {SceneStreams as Streams} from '@arcforge2/streaming/geometry'
import {createDrawVisitor} from '@arcforge2/streaming/draw-visitor'
export {geometryFormat,instancesWGSL,metadata,blockSize} from '@arcforge2/streaming/geometry'

// The forest controller publishes the LOD ranges on the viewing camera. They
// change with lens, visibility and quality. The compute pass reads them from
// the frame, including cameras attached to the vehicle and the panorama tour.
const emptyRanges=new Float32Array(8)
function cameraRanges(scene,frame){
 frame.forestParams=frame.cam.userData.afForest??emptyRanges
}
export class SceneStreams extends Streams{
 constructor(d,pack,materials,actor,layout,bench=false){
   const visitFrame=createDrawVisitor({joints:'bxDrawJoints',resident:'bxResidentPose',pose:'bxStreetPose'})
   // Include a full pan through both sides of a dense district; the
   // indirect command arena must not resize at the first blind corner.
   const reserve=bench?undefined:{instances:1179648,batches:16384,visibleSlots:3145728,transforms:16384}
   super(d,pack,materials,actor,layout,{bench,reserve,residentPages:true,multiDraw:false,indexRanges:true,residentFrames:504,visitFrame,onBeforeCollect:cameraRanges})
 }
}
