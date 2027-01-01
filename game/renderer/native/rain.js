import {Precipitation as Rain} from '@arcforge2/atmosphere'
export class Precipitation extends Rain {
 prepare(city,frame){
   // Resets may replace climate in-place. Resolve it before the engine checks
   // the roof map, even if the last frame had no rain.
   frame.weather=city?.climate
   super.prepare(city,frame)
 }
}
