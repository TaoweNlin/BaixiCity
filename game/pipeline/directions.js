import {createDirectionsRouter} from '@arcforge2/navigation'
// Keep the connected component containing the boulevard. In the inner bay,
// surface class 10 includes footbridges that motor traffic cannot enter.
export function directions(wasmBytes,survey){
 return createDirectionsRouter({wasmBytes,survey,seed:{x:319,z:-108},
   surfaceAccess:survey.innerBay?{10:['free']}:undefined})
}
