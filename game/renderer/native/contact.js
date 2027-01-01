import {ContactLight as Grounding} from '@arcforge2/lighting'
export class ContactLight extends Grounding {
 constructor(device,resources){
   // Resolve the pending local palette used by the resident vertex pass.
   super(device,{resources,getSkeletonPose:skeleton=>skeleton.bxStreetPose})
 }
}
