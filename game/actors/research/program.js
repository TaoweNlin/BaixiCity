import {screenOwnership} from '../../renderer/native/detail.wgsl.js'
import {fringeProgram} from './fringe.js'
import {vertexSource} from './vertex.js'
import {coveredSurfaces,splitOpaqueEntries} from './coverage.js'
import {probeSource} from './probe-light.js'
import {light} from './lighting.js'
import {portrait} from './portrait.js'
import {cloth} from './cloth.js'
import {response} from './textile.js'
import {hair} from './hair.js'
import {suits} from './suits.js'
// Keep the one-target shader independent. The motion option introduces no
// extra skin reads, layout bindings or attachments in the base variant.
const reprojection=`
struct DualTarget { @location(0) color:vec4f, @location(1) motion:vec2f }
fn resolvePixel(pixel:vec4f,previous:vec4f,colour:vec4f)->DualTarget{
 // Fragment @builtin(position) is top-left WebGPU pixel space. Prior
 // homogeneous coordinates are perspective-correct interpolants until
 // this division; never interpolate a vertex-normalized UV velocity.
 let now=pixel.xy/vec2f(f.sky.w,f.bounce.w);
 var velocity=vec2f(0.);
 if(previous.w>.0001){
    let projected=(previous.xy/previous.w)*vec2f(.5,-.5)+vec2f(.5);
    velocity=now-projected;
 }
 return DualTarget(colour,velocity);
}
`
export function shaderCode(motion=false,mode=0){
 const earlyZ=mode>=2
 let code=[vertexSource(motion,earlyZ,mode===3),fringeProgram,probeSource,light,portrait,response,cloth,hair,suits].join('\n')
 if(earlyZ)code=splitOpaqueEntries(code)
 // Garments, hair, face and the contour all use one partition of the pixel.
 // The lower byte of info.w still holds the unmodified morph count.
 code+=screenOwnership
 code=code.replace(/@fragment fn (?:ink|cloth|hair|face|crowd)Pixel\((\w+):(?:Vertex|Contour)\)->@location\(0\) vec4f\{/g,
   (entry,p)=>entry+`
      if(${p}.coverage!=0u&&outsideCoverage(${p}.clip.xy,${p}.coverage&4095u,(${p}.coverage>>12u)*24576u)){discard;}
   `)
 if(!motion)return code
 // Generate wrappers for the existing fragment entry points so both
 // variants always execute identical shading and discard operations.
 const wrappers=[]
 code=code.replace(/@fragment fn (\w+)\((\w+):(Vertex|Contour)(,@builtin\(front_facing\) front:bool)?\)->@location\(0\) vec4f\{/g,
  (_,name,arg,source,face)=>{
   wrappers.push(`@fragment fn ${name}(${arg}:${source}${face||''})->DualTarget{
     let shaded=colour_${name}(${arg}${face?',front':''});
     return resolvePixel(${arg}.clip,${arg}.priorClip,shaded);
   }`)
   return `fn colour_${name}(${arg}:${source}${face?',front:bool':''})->vec4f{`
  })
 if(wrappers.length!==11+(earlyZ?coveredSurfaces.length:0))throw Error('Missing character motion entry point ('+wrappers.length+')')
 return code+reprojection+wrappers.join('\n')
}
export const program=shaderCode(false)
