// Reuse the world's ABI and exact visibility-weighted trilinear/tetrahedral
// query. No camera-depth image here. Offscreen walls still contribute.
import {shared,bytesPerProbe} from '../../shops/research/irradiance/shared.js'
import {gather} from '../../shops/research/irradiance/gather.js'

const struct=shared.indexOf('struct Config')
const lookup=gather.indexOf('fn signedAxis(')
const end=gather.indexOf('@compute',lookup)
if(struct<0||lookup<0||end<=lookup||!gather.includes('fn sampleCache(')){
 throw Error('Irradiance ABI no longer exports a world query')
}
const config=shared.slice(struct).replace('@binding(1)','@binding(3)')
export const worldProbeBytes=bytesPerProbe
export const probeSource=config+`
@group(0) @binding(4) var<storage,read> cache:array<Probe>;
`+gather.slice(lookup,end)+`
fn actorProbe(point:vec3f,direction:vec3f)->vec4f{
 if(f.tune.w<.5||conf.dims.w==0u){return vec4f(0.,0.,0.,1.);}
 let n=select(vec3f(0.,1.,0.),direction,dot(direction,direction)>.001);
 return sampleCache(point,n);
}
`
