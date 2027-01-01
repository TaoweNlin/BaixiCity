// Scene-linear split toning. Parameters are offsets from unity, so an all-zero
// profile is the identity. Saturation and contrast ride in the two W channels.
// No additive lift: black stays black and the LUT retains its highlight roll-off.
export const splitGradeWGSL = /* wgsl */ `
fn splitGrade(c:vec3f, lows:vec4f, highs:vec4f, strength:f32)->vec3f{
  let y=dot(c,vec3f(.2126,.7152,.0722));
  let pivot=(y-.18)/(y+.18);
  let tone=mix(lows.xyz,highs.xyz,smoothstep(.048,.596,y));
  // Limit hue shifts around warm skin at different levels of exposure and
  // soften saturation close to an already saturated channel.
  let peak=max(max(c.r,c.g),max(.002,c.b));
  let hue=c/peak;
  let skin=smoothstep(.024,.116,hue.r-hue.g)*smoothstep(.011,.098,hue.g-hue.b)*
           (1.-smoothstep(.315,.565,hue.r-hue.g));
  let vivid=smoothstep(.65,.94,1.-min(hue.r,min(hue.g,hue.b)));
  let chroma=(c-y)*lows.w*(1.-.84*vivid);
  let adjusted=(c+chroma)*(1.+tone)*(1.+highs.w*pivot);
  let amount=strength*(1.-.77*skin)*(1.-smoothstep(1.38,5.42,peak));
  return mix(c,adjusted,amount);
}
`;
