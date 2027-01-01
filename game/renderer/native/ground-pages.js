import {GroundPages as TerrainPages} from '@arcforge2/streaming/ground-pages'
import {flatten} from '../../shops/research/irradiance/world.js'
export {PageRing,pageAt,groundPageBytes,groundLayout,tileWorld} from '@arcforge2/streaming/ground-pages'
export class GroundPages extends TerrainPages{
 constructor(device){super(device,{flatten})}
}
