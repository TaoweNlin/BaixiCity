// One periodic height field serves two physical aggregate sizes. Changing
// the bake density must leave the sizes on the road unchanged.
export const stoneCells=139
export const aggregatePitch=Object.freeze({coarse:.0128,fine:.0028})
export const roadRepeat=Object.freeze({
 coarse:1/(stoneCells*aggregatePitch.coarse),
 fine:1/(stoneCells*aggregatePitch.fine)
})
// Centre of the two through lanes on each side of the ring. The shoulder
// runs outside both. The same wheel gauge applies to the metro streets.
export const ringOffsets=Object.freeze([2.994,6.447])
export const treadHalfGauge=.79

export const matterWGSL=/* wgsl */`
// Return the polished band, the compacted footprint, and its cross slope.
// Track wander is tied to the lane field. Sub-pixel bands conserve area.
fn tireProfile(offset:f32,field:f32,px:f32)->vec3f{
 let lateral=offset-.121*(field-.5);
 let x=abs(lateral)-${treadHalfGauge};
 let footprint=min(2.,px);
 let width=sqrt(.013225+.163*footprint*footprint);
 let shoulder=sqrt(.068644+.163*footprint*footprint);
 let polish=exp(-x*x/(width*width))*(.115/width);
 let compact=exp(-x*x/(shoulder*shoulder))*(.262/shoulder);
 let fade=1.-smoothstep(.38,1.66,px);
 return vec3f(polish,compact,-sign(lateral)*x/shoulder*compact)*fade;
}
// Integrate a recessed joint over the visible interval on each axis.
// Separate widths keep a longitudinal seam visible at a grazing angle.
fn paverGap(dist:vec2f,halfGap:f32,cell:vec2f,span:vec2f)->vec2f{
 let h=vec2f(halfGap);
 let foot=max(span,vec2f(.00083));
 let left=max(dist-.5*foot,-h);
 let right=min(dist+.5*foot,h);
 let area=clamp((right-left)/foot,vec2f(0.),vec2f(1.));
 return mix(area,2.*h/cell,smoothstep(vec2f(.22),vec2f(.78),foot/cell));
}
// Resolve the visible side wall of a recessed mortar joint. Moving down
// from the walking surface along the view ray, a pixel reaches either
// the bottom or the far wall first. Integrate that silhouette over one
// pixel using the same spans as the top layer. Values are a tangent-space
// wall normal, coverage and the sun-facing fraction of the wall.
fn paverWall(edge:vec2f,halfGap:f32,t:vec2f,foot:vec2f,viewRay:vec3f,light:vec3f,depth:f32)->vec4f{
 let width=2.*halfGap;
 let x=edge.x<edge.y;
 let s=select(1.,-1.,select(t.y,t.x,x)>.5);
 let v=select(viewRay.y,viewRay.x,x);
 let facing=abs(v)/max(.14,viewRay.z);
 let px=max(.00034,select(foot.y,foot.x,x));
 let d=halfGap+sign(v)*s*min(edge.x,edge.y);
 let area=clamp(.5+(depth*facing-d)/px,0.,1.);
 let protect=width/(width+px*.65);
 let wall=area*protect*smoothstep(.09,.36,viewRay.z)*smoothstep(.02,.37,facing);
 let sun=select(light.y,light.x,x)*sign(v);
 let lit=smoothstep(-.18,.73,sun)*smoothstep(.02,.38,light.z)*(1.-frame.clock.y);
 let upright=select(vec2f(0.,1.),vec2f(1.,0.),x)*sign(v);
 return vec4f(upright*wall,wall,lit);
}
// Signed distance increases towards the top of the slab. The chamfer
// faces the recessed joint, with no normal change in the joint itself.
fn paverSlope(edge:vec2f,gap:f32,width:f32,t:vec2f,span:vec2f)->vec2f{
 let offset=abs(edge-(gap+.5*width));
 let spread=.5*width+.49*span;
 let profile=1.-smoothstep(vec2f(0.),spread,offset);
 return sign(t-.5)*profile*(width/(width+span));
}
`
