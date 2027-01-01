/**
 * Self-contained WGSL helpers used by @arcforge2/atmosphere so it has zero
 * cross-package imports into @arcforge2/lighting, @arcforge2/materials,
 * or @arcforge2/streaming.
 */

export const alphaBlend = Object.freeze({
  color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' },
  alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
});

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

export const defaultPhotometryWGSL = /* wgsl */ `
struct Light { sphere:vec4f, lumens:vec4f, axis:vec4f, profile:vec4f, }
struct Bundle { n:vec4u, value:array<Light>, }
struct Tile { count:u32, index:array<u32,48> }
const edgeSize=16u;
fn evalLightProfile(lamp:Light,outgoing:vec3f,d:f32)->f32{
 let typeId=lamp.lumens.w;
 if(typeId<.5){return 1.;}
 let cosTheta=dot(lamp.axis.xyz,outgoing);
 if(cosTheta<=lamp.axis.w){return .0;}
 let shape=smoothstep(lamp.axis.w,lamp.profile.x,cosTheta);
 if(typeId<1.5){
   let span=dot(outgoing.xz,vec2f(-lamp.axis.z,lamp.axis.x));
   return shape*(.76+.39*smoothstep(.0,.054,abs(span)));
 }
 let right=normalize(vec3f(lamp.axis.z,0.,-lamp.axis.x));
 let up=cross(lamp.axis.xyz,right);
 let rcp=1./max(.03,cosTheta);
 let xy=vec2f(dot(outgoing,right),dot(outgoing,up))*rcp;
 let x=xy.x/lamp.profile.z;
 let shelf=.037+.039*smoothstep(-.5,.29,-x);
 let cutoff=1.-smoothstep(shelf-.033,shelf+.045,xy.y);
 let y=(xy.y+.044)/lamp.profile.w;
 let focus=exp2(-1.317*x*x-1.071*y*y);
 let spread=exp2(-.477*x*x-.378*y*y);
 let nearField=smoothstep(.045,.519,d);
 return nearField*shape*(.669*focus+.331*spread)*(.033+.967*cutoff);
}
fn evalLightIntensity(lamp:Light,toLight:vec3f,d2:f32)->f32{
 let reach=lamp.sphere.w;
 let f=d2/(reach*reach);
 let k=max(.0,1.-f*f);
 if(lamp.lumens.w>2.5){
    let area=4.*lamp.axis.w*lamp.profile.w;
    return k*k*max(0.,-dot(lamp.axis.xyz,toLight))*area/(.337*area+d2);
 }
 let weight=evalLightProfile(lamp,-toLight,sqrt(d2));
 let cutoff=select(.356,2.8,lamp.lumens.w>1.5);
 return weight*k*k/(cutoff+d2);
}
fn binFor(p:vec2u)->u32{
 return p.x/edgeSize+(p.y/edgeSize)*((u32(frame.screen.x)+edgeSize-1u)/edgeSize);
}
`;

export const defaultShadowDomainWGSL = /* wgsl */ `
fn shadowUV(point:vec3f,k:i32)->vec3f{
 let v=vec4f(point,1.);
 var q=frame.shadow0*v;
 if(k==1){q=frame.shadow1*v;}
 if(k==2){q=frame.shadow2*v;}
 return vec3f(clipUV(q),q.z);
}
fn shadowMargin(q:vec3f)->f32{
 let b=min(q,vec3f(1.)-q);
 return min(min(b.x,b.y),2.25*b.z);
}
`;

/**
 * Parameterized world-space solar coordinate functions for froxel air shadow lookup.
 */
export function buildDefaultSolarCoordsWGSL(projection = {}) {
  const ox = (projection?.originXZ?.[0] ?? 0).toFixed(2);
  const oz = (projection?.originXZ?.[1] ?? 0).toFixed(2);
  const sx = Math.max(1, projection?.spanXZ?.[0] ?? 8192).toFixed(2);
  const sz = Math.max(1, projection?.spanXZ?.[1] ?? 8192).toFixed(2);
  const top = (projection?.altitudeTop ?? 1024).toFixed(2);
  const span = Math.max(1, projection?.altitudeSpan ?? 1536).toFixed(2);
  const altCenter = (projection?.altitudeCenter ?? 0).toFixed(2);
  const depthRange = Math.max(1, projection?.depthRange ?? 7168).toFixed(2);
  const halfDepth = (Math.max(1, projection?.depthRange ?? 7168) * 0.5).toFixed(2);
  return /* wgsl */ `
fn projectedMetres(p:vec3f)->vec3f{
 let foot=p.xz-p.y*frame.sun.xz/max(.161,frame.sun.y);
 return vec3f((foot-vec2f(${ox},${oz}))/vec2f(${sx},${sz}),(${top}-p.y)/${span});
}
fn blockSun(p:vec3f,width:f32)->vec3f{
 let span=width*.25;
 let snapped=floor(frame.eye.xz/span+.5)*span;
 let x=normalize(vec3f(-frame.sun.z,0.,frame.sun.x));
 let y=cross(x,frame.sun.xyz);
 let off=p-vec3f(snapped.x,${altCenter},snapped.y);
 let depth=(${halfDepth}-dot(off,frame.sun.xyz))/${depthRange};
 return vec3f(vec2f(dot(off,x),dot(off,y))*(2./width),depth);
}
`;
}
