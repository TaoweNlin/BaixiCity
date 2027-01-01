import {createTransformVehicle} from '../../../assets/fleet/transform/model.js'
// Preserve direct inspection calls which apply their own winding correction.
export function createZhuxi(options){
 return createTransformVehicle({name:'逐汐  /  ZHUXI',nativeWinding:false,...options})
}
