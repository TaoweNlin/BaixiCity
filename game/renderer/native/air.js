import {Air as AirVolume} from '@arcforge2/atmosphere'
import {tiled,shadowDomain} from '@arcforge2/lighting'
import {coordinates} from './solar-map.js'
import {sunColumns} from './solar-disc.js'

export class Air extends AirVolume{
 resize(t,f,lights,sky){
   if(!f.lite)return super.resize(t,f,lights,sky)
   if(this.volume){
     if(this.resources)this.resources.release(this.volume)
     else this.volume.destroy()
   }
   // TAA can sample the main HDR target directly after rain and particles.
   this.volume=this.group=this.mix=null;this.bytes=0
   t.air=t.main;t.airTex=t.mainTex
 }
 encode(e,t,f,tm){if(!f.lite)super.encode(e,t,f,tm)}
 constructor(device,bank,resources){
   super(device,bank,{resources,photometryWGSL:tiled,
     solarCoordsWGSL:coordinates,shadowDomainWGSL:shadowDomain,
     sunColumnsWGSL:sunColumns(8,9,'skySampler')})
 }
}
