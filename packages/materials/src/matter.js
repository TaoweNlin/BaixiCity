/**
 * Periodic aggregate and joint geometry helpers shared across pavement,
 * streets, and masonry materials. One periodic height field serves two
 * physical aggregate sizes so changing bake density preserves road grain scale.
 */
export const stoneCells = 139;

export const aggregatePitch = Object.freeze({ coarse: 0.0128, fine: 0.0028 });

export const roadRepeat = Object.freeze({
  coarse: 1 / (stoneCells * aggregatePitch.coarse),
  fine: 1 / (stoneCells * aggregatePitch.fine),
});

/**
 * Default centre offsets of the two through lanes on each side of a ring road.
 */
export const ringOffsets = Object.freeze([2.994, 6.447]);

export const treadHalfGauge = 0.79;

export const matterWGSL = /* wgsl */`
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
// Signed distance increases towards the top of the slab. The chamfer
// faces the recessed joint, with no normal change in the joint itself.
fn paverSlope(edge:vec2f,gap:f32,width:f32,t:vec2f,span:vec2f)->vec2f{
  let offset=abs(edge-(gap+.5*width));
  let spread=.5*width+.49*span;
  let profile=1.-smoothstep(vec2f(0.),spread,offset);
  return sign(t-.5)*profile*(width/(width+span));
}
`;
