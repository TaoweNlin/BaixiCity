import {SkyTransfer as EngineTransfer,createSkyTransferWGSL,createBakeSkyWGSL} from '@arcforge2/lighting'
import {reliefBounds} from './sky-view.js'
export {directionTable} from '@arcforge2/lighting'
export const bakeSky=createBakeSkyWGSL(reliefBounds)
export const skyTransferWGSL=createSkyTransferWGSL(reliefBounds)
export class SkyTransfer extends EngineTransfer {
 constructor(device,atlas,sampler,quality,resources){
   super(device,atlas,sampler,quality,{resources,bounds:reliefBounds})
 }
}
