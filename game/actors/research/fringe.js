// Cropped reverse-Z screen depth. Only the character's own deformed hair
// and high garment neckline are rasterised. No face, eye or nose triangle
// can become a caster. A screen crop keeps the close-up edge sharp without
// allocating a second full-resolution view on a high-DPI window.
export const fringeSize=576
export function frameFringe(dst,frame,slot){
 dst.fill(0,112,120)
 if(!slot?.head||!frame.proj?.elements||!frame.vp?.elements)return false
 const {x,y:headY,z}=slot.centre,y=headY-.047
 const v=frame.vp.elements,q=frame.proj.elements
 const w=v[3]*x+v[7]*y+v[11]*z+v[15]
 if(w<.16||w>11)return false
 const u=(v[0]*x+v[4]*y+v[8]*z+v[12])/w
 const t=(v[1]*x+v[5]*y+v[9]*z+v[13])/w
 const sx=w/(Math.abs(q[0])*.284),sy=w/(Math.abs(q[5])*.284)
 if(Math.abs(u)>1+1/sx||Math.abs(t)>1+1/sy)return false
 dst.set([u,t,sx,sy,q[14],-q[10],Math.min(1,(11-w)*.213),w],112)
 return true
}
export const fringeProgram=/*wgsl*/`
@group(0) @binding(9) var fringeLayer:texture_depth_2d;
fn cropToFace(p:vec4f)->vec4f{
 return vec4f((p.xy-f.crop.xy*p.w)*f.crop.zw,p.zw);
}
@vertex fn fringeVertex(input:Source)->@builtin(position) vec4f{
 let pose=skin(input,jobs[input.instance>>2u]);
 return cropToFace(f.vp*vec4f(pose.world,1.));
}
@vertex fn fringePosition(input:DepthSource)->@builtin(position) vec4f{
 let pose=skin(forDepth(input),jobs[input.instance>>2u]);
 return cropToFace(f.vp*vec4f(pose.world,1.));
}
fn nearStrand(p:vec2i,viewZ:f32)->f32{
 let raw=textureLoad(fringeLayer,p,0);
 let z=f.lens.x/max(.000001,raw-f.lens.y);
 let gap=viewZ-z;
 return smoothstep(.0008,.0043,gap)*(1.-smoothstep(.085,.141,gap));
}
fn fringeShadow(i:Vertex,collar:bool)->f32{
 if(f.lens.z<=0.){return 0.;}
 let focus=cropToFace(f.vp*vec4f(i.head.xyz-vec3f(0.,.047,0.),1.));
 if(abs(focus.w-f.lens.w)>.04||length(focus.xy)>.033*focus.w){return 0.;}
 let sun=unit(f.sun.xyz);
 let origin=f.vp*vec4f(i.world,1.);
 // Reproject a physical offset along the key rather than shifting the
 // lookup by a constant pixel count. The penumbra stays attached at zoom.
 let delta=select(.0131,.0083,collar);
 let clip=cropToFace(origin+f.vp*vec4f(sun*delta,0.));
 let uv=clip.xy/max(.01,clip.w)*vec2f(.5,-.5)+.5;
 if(any(abs(uv-.5)>vec2f(.495))){return 0.;}
 let coord=uv*vec2f(textureDimensions(fringeLayer))-.5;
 let p=vec2i(floor(coord));let a=fract(coord);
 let top=mix(nearStrand(p,origin.w),nearStrand(p+vec2i(1,0),origin.w),a.x);
 let bottom=mix(nearStrand(p+vec2i(0,1),origin.w),nearStrand(p+vec2i(1),origin.w),a.x);
 return mix(top,bottom,a.y)*f.lens.z;
}
`
