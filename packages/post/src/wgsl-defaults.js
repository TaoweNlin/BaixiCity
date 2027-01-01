/**
 * Self-contained default WGSL helper chunks for @arcforge2/post.
 * Avoids importing other Level 3 packages (@arcforge2/materials, @arcforge2/water).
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
