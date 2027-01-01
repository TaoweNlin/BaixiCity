import { sampleLOD } from '../../detail-wgsl.js';
import { fringeProgram } from './fringe.js';
import { vertexSource } from './vertex.js';
import { buildProbeLightWGSL } from './probe-light.js';
import { buildCharacterLightingWGSL } from './lighting.js';
import { portrait } from './portrait.js';
import { cloth } from './cloth.js';
import { response } from './textile.js';
import { hair } from './hair.js';
import { suits } from './suits.js';

// Extract screen-door coverage helper without pulling in `outOfLOD`, which
// references the standard pass uniform `frame` instead of character uniform `f`.
const screenOwnership = sampleLOD.includes('fn outOfLOD(')
  ? sampleLOD.slice(0, sampleLOD.indexOf('fn outOfLOD('))
  : sampleLOD;

// Single-target variant stays independent; motion vectors add no extra skin
// reads, layout bindings, or attachments in the base variant.
const reprojection = /* wgsl */`
struct DualTarget { @location(0) color:vec4f, @location(1) motion:vec2f }
fn resolvePixel(pixel:vec4f,previous:vec4f,colour:vec4f)->DualTarget{
  // Fragment @builtin(position) is top-left WebGPU pixel space; divide prior
  // homogeneous clip coordinates here rather than interpolating UV velocity.
  let now=pixel.xy/vec2f(f.sky.w,f.bounce.w);
  var velocity=vec2f(0.);
  if(previous.w>.0001){
    let projected=(previous.xy/previous.w)*vec2f(.5,-.5)+vec2f(.5);
    velocity=now-projected;
  }
  return DualTarget(colour,velocity);
}
`;

/**
 * Assemble the complete forward NPR character WGSL module.
 *
 * @param {boolean | {
 *   motion?: boolean,
 *   lightingWGSL?: string,
 *   probeWGSL?: string,
 *   photometryWGSL?: string,
 *   solarDiscWGSL?: string,
 *   solarOrigin?: [number, number],
 *   solarExtent?: [number, number],
 *   irradianceSharedWGSL?: string,
 *   irradianceGatherWGSL?: string,
 * }} [motionOrOptions=false]
 * @returns {string}
 */
export function shaderCode(motionOrOptions = false) {
  const opts = typeof motionOrOptions === 'boolean'
    ? { motion: motionOrOptions }
    : (motionOrOptions || {});
  const motion = opts.motion === true;

  const probeChunk = opts.probeWGSL ?? buildProbeLightWGSL({
    irradianceSharedWGSL: opts.irradianceSharedWGSL,
    irradianceGatherWGSL: opts.irradianceGatherWGSL,
  });
  const lightingChunk = opts.lightingWGSL ?? buildCharacterLightingWGSL({
    photometryWGSL: opts.photometryWGSL,
    solarDiscWGSL: opts.solarDiscWGSL,
    solarOrigin: opts.solarOrigin,
    solarExtent: opts.solarExtent,
  });

  let code = [
    vertexSource(motion),
    fringeProgram,
    probeChunk,
    lightingChunk,
    portrait,
    response,
    cloth,
    hair,
    suits,
  ].join('\n');

  // Garments, hair, face, and contour share a single pixel coverage partition.
  code += screenOwnership;
  code = code.replace(
    /@fragment fn (?:ink|cloth|hair|face|crowd)Pixel\((\w+):(?:Vertex|Contour)\)->@location\(0\) vec4f\{/g,
    (entry, p) => `${entry}
  if(${p}.coverage!=0u&&outsideCoverage(${p}.clip.xy,${p}.coverage&4095u,(${p}.coverage>>12u)*24576u)){discard;}
`,
  );

  if (!motion) return code;

  const wrappers = [];
  code = code.replace(
    /@fragment fn (\w+)\((\w+):(Vertex|Contour)(,@builtin\(front_facing\) front:bool)?\)->@location\(0\) vec4f\{/g,
    (_, name, arg, source, face) => {
      wrappers.push(`@fragment fn ${name}(${arg}:${source}${face || ''})->DualTarget{
  let shaded=colour_${name}(${arg}${face ? ',front' : ''});
  return resolvePixel(${arg}.clip,${arg}.priorClip,shaded);
}`);
      return `fn colour_${name}(${arg}:${source}${face ? ',front:bool' : ''})->vec4f{`;
    },
  );
  if (wrappers.length !== 11) {
    throw new Error(`Missing character motion entry point (${wrappers.length})`);
  }
  return code + reprojection + wrappers.join('\n');
}

export const program = shaderCode(false);
