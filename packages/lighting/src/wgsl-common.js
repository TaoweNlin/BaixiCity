/**
 * Self-contained WGSL helpers used by @arcforge2/lighting so it has zero
 * cross-package imports into @arcforge2/materials, @arcforge2/atmosphere,
 * or @arcforge2/streaming.
 */

export const vectorTools = /* wgsl */ `
fn cameraNormal(encoded:vec2f)->vec3f{
 var v=vec3f(encoded,1.-abs(encoded.x)-abs(encoded.y));
 let w=clamp(-v.z,0.,1.);
 v.x+=select(w,-w,v.x>=0.); v.y+=select(w,-w,v.y>=0.);
 return normalize(v);
}
fn normalOctEncoded(v:vec3f)->vec2f{
 let q=v.xy/max(dot(abs(v),vec3f(1.)),1.e-7);
 return select((1.-abs(q.yx))*select(vec2f(-1.),vec2f(1.),q>=vec2f(0.)),q,v.z>=0.);
}
fn hemiUV(r:vec3f)->vec2f{
 return vec2f(atan2(r.x,-r.z)*.159154943+.5,acos(clamp(r.y,-1.,1.))*.318309886);
}
fn unproject(uv:vec2f,z:f32)->vec3f{
 let pos=frame.invVP*vec4f(uv*vec2f(2.,-2.)+vec2f(-1,1),z,1.);
 return pos.xyz/pos.w;
}
fn clipUV(clip:vec4f)->vec2f{
 return clip.xy/max(clip.w,1.e-6)*vec2f(.5,-.5)+.5;
}
fn hashScalar(p:vec2f)->f32{
 var a=fract(p.xyx*vec3f(.10331,.08923,.13761));
 a+=dot(a,a.yzx+31.715);
 return fract((a.x+a.y)*a.z);
}
`;

export const DEFAULT_CLOUD_SHADOW_DOMAIN = Object.freeze({
  originXZ: [0, 0],
  spanXZ: [11520, 8640],
});

/**
 * Default world-space cloud solar transmission helper.
 * Hosts may inject an alternative chunk via options.sunColumnsWGSL.
 */
export function buildSunColumnsWGSL(
  textureBinding,
  motionBinding,
  samplerName,
  domain = DEFAULT_CLOUD_SHADOW_DOMAIN
) {
  const ox = (domain?.originXZ?.[0] ?? 0).toFixed(2);
  const oz = (domain?.originXZ?.[1] ?? 0).toFixed(2);
  const sx = Math.max(1, domain?.spanXZ?.[0] ?? 11520).toFixed(2);
  const sz = Math.max(1, domain?.spanXZ?.[1] ?? 8640).toFixed(2);
  return /* wgsl */ `
@group(0) @binding(${textureBinding}) var solarVeil:texture_2d<f32>;
@group(0) @binding(${motionBinding}) var<uniform> windSlip:vec4f;
fn skyTransmission(p:vec3f,L:vec3f)->f32{
 let ground=p.xz-p.y*(L.xz/max(.17,L.y));
 let delta=(ground-vec2f(${ox},${oz})+windSlip.xy)/vec2f(${sx},${sz});
 let edge=smoothstep(.414,.493,max(abs(delta.x),abs(delta.y)));
 let q=textureSampleLevel(solarVeil,${samplerName},clamp(delta+.5,vec2f(.003),vec2f(.997)),0.);
 let sunshine=mix(q.r,q.a,.537);
 let veil=.041+.134*q.g+.43*q.b;
 let clear=clamp(1.09-veil,.8,1.035);
 let broad=mix(.127,clear,sunshine);
 let occlusion=max(.0,1.-broad);
 let shaded=max(.063,broad-.2*occlusion);
 return mix(shaded,.891,edge);
}
`;
}

/**
 * Neutral fallback WGSL chunk for foliage subsurface/translucency lighting (kind == 1).
 * Inject a specialized foliage plugin chunk via DirectLight options.foliageLighting.
 */
export const defaultFoliageLighting = /* wgsl */ `
  let leafBack = pow(sat(dot(V, -L)), 3.0) * (0.25 + 0.75 * sat(0.5 + 0.5 * N.y));
  lit += kd * frame.key.rgb * (0.35 * leafBack * S);
`;

/**
 * Neutral fallback WGSL chunk for ground micro-exposure sampling when no
 * external GroundPages provider (@arcforge2/streaming) is bound.
 */
export const defaultGroundFieldWGSL = /* wgsl */ `
struct Exposure { grain: vec4f, contact: vec4f, }
fn sampleRanges(_p: vec2f, _coverage: f32) -> Exposure {
  return Exposure(vec4f(0.), vec4f(0.));
}
`;
