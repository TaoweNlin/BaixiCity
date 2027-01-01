/**
 * Camera shadow cascade coordinate helpers.
 * Shadow cascades use orthographic clip space (0 = near, 1 = far).
 * Measure support on all six faces to avoid sampling beyond the depth slab.
 */
export const shadowDomain = /* wgsl */ `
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
