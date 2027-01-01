import {ScreenLight as EngineScreen} from '@arcforge2/post'
import {Gloss} from './reflections.js'

export class ScreenLight extends EngineScreen{
 constructor(device,bank){
   super(device,bank,{gloss:new Gloss(device,bank)})
 }
}
