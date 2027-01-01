/**
 * World-space cloud solar transmission lookup helper.
 * Shared by opaque surfaces, water, participating media, and forward shading.
 * Parameterized by cloud shadow domain (defaults to centered 11.52 x 8.64 km).
 */

export const DEFAULT_CLOUD_DOMAIN = Object.freeze({
  originXZ: [0, 0],
  spanXZ: [11520, 8640],
});

export function createSunColumnsWGSL(textureBinding, motionBinding, samplerName, domain = DEFAULT_CLOUD_DOMAIN) {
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

export function sunColumns(texture, motion, sampler, domain) {
  return createSunColumnsWGSL(texture, motion, sampler, domain);
}
