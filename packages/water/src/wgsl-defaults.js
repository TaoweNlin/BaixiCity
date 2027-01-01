/**
 * Self-contained default WGSL helper chunks for @arcforge2/water.
 * Allows @arcforge2/water to compile standalone without importing
 * @arcforge2/materials, @arcforge2/lighting, or @arcforge2/atmosphere.
 * Callers may override any chunk via constructor / factory options.
 */

export const defaultVectorTools = /* wgsl */ `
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

export const defaultLightFunctions = /* wgsl */ `
const PI_INV=.318309886;
fn sat(n:f32)->f32{return clamp(n,0.,1.);}
fn pow5(x:f32)->f32{let y=x*x;return y*y*x;}
// Fresnel of the air/water interface plus the broad reflected skylight.
// Shared with the planar replacement to conserve reflected radiance.
fn waterSpec(mu:f32,rough:f32)->f32{
 let g=clamp(1.-mu,0.,1.);
 let sheen=1.-smoothstep(.128,.264,rough);
 let F=.0201+.9799*pow5(g);
 return clamp(.041+.688*F+(.192+.083*sheen)*g*g*(.67+.33*g),.0,.95);
}
fn schlick(f0:vec3f,lh:f32)->vec3f{return mix(f0,vec3f(1.),pow5(1.-lh));}
fn splitEnv(f0:vec3f,r:f32,ndv:f32)->vec3f{
 let k=r*vec4f(-1.,-.0275,-.572,.022)+vec4f(1.,.0425,1.04,-.04);
 let a=min(k.x*k.x,exp2(-9.28*ndv))*k.x+k.y;
 let bias=vec2f(-1.04,1.04)*a+k.zw;
 return f0*bias.x+bias.y*sat(50.*f0.g);
}
fn shadeDirect(n:vec3f,l:vec3f,v:vec3f,r:f32,f0:vec3f,kd:vec3f,coat:f32)->vec3f{
 let Nl=sat(dot(n,l));
 let Nv=max(.036,dot(n,v));
 let h=normalize(l+v+vec3f(.00001));
 let Nh=sat(dot(n,h));let Lh=sat(dot(l,h));
 let a=max(.06,r*r);let a2=a*a;
 let factor=Nh*Nh*(a2-1.)+1.;
 let D=a2*PI_INV/max(.00001,factor*factor);
 let vis=.5/max(.008,Nl*sqrt(max(.0,Nv*Nv*(1.-a2)+a2))+Nv*sqrt(max(.0,Nl*Nl*(1.-a2)+a2)));
 let F=schlick(f0,Lh);
 let diffuse=(1.-F)*kd*PI_INV;
 let shine=F*min(24.,D*vis);
 let flake=.68*coat*pow(Nh,278.)*(.19+.81*F.x);
 return Nl*(diffuse+shine+flake);
}
`;

/**
 * Parameterized default solar cloud transmission lookup chunk.
 * Mirrors the exact attenuation math of the atmosphere sky transmission field
 * without hardcoding any city coordinates.
 * @param {number} textureBinding
 * @param {number} motionBinding
 * @param {string} [samplerName='skySampler']
 * @param {{ originXZ?: [number, number], spanXZ?: [number, number] }} [projection]
 */
export function defaultSunColumns(
  textureBinding,
  motionBinding,
  samplerName = 'skySampler',
  projection = {}
) {
  const ox = Number.isFinite(projection.originXZ?.[0]) ? projection.originXZ[0] : 0;
  const oz = Number.isFinite(projection.originXZ?.[1]) ? projection.originXZ[1] : 0;
  const sx = Number.isFinite(projection.spanXZ?.[0]) && projection.spanXZ[0] > 0 ? projection.spanXZ[0] : 11520;
  const sz = Number.isFinite(projection.spanXZ?.[1]) && projection.spanXZ[1] > 0 ? projection.spanXZ[1] : 8640;
  return /* wgsl */ `
@group(0) @binding(${textureBinding}) var solarVeil:texture_2d<f32>;
@group(0) @binding(${motionBinding}) var<uniform> windSlip:vec4f;
fn skyTransmission(p:vec3f,L:vec3f)->f32{
 let ground=p.xz-p.y*(L.xz/max(.17,L.y));
 let delta=(ground-vec2f(${ox}.,${oz}.)+windSlip.xy)/vec2f(${sx}.,${sz}.);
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
 * Default neutral tiled lighting hook stub when no external tiled WGSL chunk is supplied.
 */
export const defaultTiled = /* wgsl */ ``;
