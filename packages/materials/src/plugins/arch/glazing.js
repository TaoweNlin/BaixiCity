// The pane, its rubber gasket and the aluminium glazing bead share one
// chart. Distances are evaluated in metres on the frame, never in pixels.
export const beadWidth = 0.019;
export const gasketWidth = 0.008;

export const glazingWGSL = /* wgsl */ `
struct InsulatingGlass {
 slope:vec2f, bead:f32, seal:f32, haze:f32, through:vec3f,
}
fn glassStrip(distance:f32,span:f32,width:f32)->f32{
 let halfWidth=.5*width;
 let low=max(-halfWidth,distance-.5*span);
 let high=min(halfWidth,distance+.5*span);
 return clamp((high-low)/span,0.,1.);
}
fn paneLayers(f:vec2f,rim:vec2f,pitch:vec2f,foot:vec2f,seed:f32,viewCos:f32)->InsulatingGlass{
 let extent=max(vec2f(.19),pitch*(.5-rim));
 let pos=(f-.5)*pitch;
 let delta=extent-abs(pos);
 let xEdge=delta.x<delta.y;
 let edgeDist=min(delta.x,delta.y);
 let projected=max(.0007,select(foot.y*pitch.y,foot.x*pitch.x,xEdge));
 let detail=1.-smoothstep(.077,.411,max(foot.x,foot.y));
 let metal=glassStrip(edgeDist+${beadWidth * 0.5},projected,${beadWidth})*detail;
 let rubber=glassStrip(edgeDist-${gasketWidth * 0.5},projected,${gasketWidth})*detail;
 // A restrained pane is clamped at all four sides. The gradient of the
 // smooth pressure field is zero on each supporting edge and at centre.
 let p=clamp(pos/extent,vec2f(-1.),vec2f(1.));
 let g=1.-p*p;
 let pressure=.0043*(2.*seed-1.);
 let slope=(4.*pressure)*p*g*g.yx*g.yx/extent;
 let edgePolish=(1.-smoothstep(.014,.084+projected,abs(edgeDist)))*detail;
 let haze=.087*edgePolish+.083*abs(seed-.5)+.031*(1.-detail);
 // Two dielectric interfaces and a mild green iron tint. Only interior
 // light traverses the pane. Reflected buildings keep their own colour.
 let x=1.-clamp(viewCos,0.,1.);
 let reflection=.041+.959*x*x*x*x*x;
 let transmission=1.-2.*reflection/(1.+reflection);
 let tint=mix(vec3f(.986,1.,.993),vec3f(.848,.976,.941),x*x);
 return InsulatingGlass(slope*detail,metal,rubber,haze,tint*transmission);
}
fn sealFrame(raw:Surface,layer:InsulatingGlass,visibility:f32,trim:vec3f)->Surface{
 var s=raw;
 let bead=visibility*layer.bead;
 let seal=visibility*layer.seal;
 let coverage=clamp(bead+seal,.0,1.);
 s.albedo=s.albedo*(1.-coverage)+trim*(.759*bead)+vec3f(.016,.021,.025)*seal;
 s.emission*=1.-coverage;
 s.roughness=mix(s.roughness,.292,bead)+seal*(.746-s.roughness);
 s.metallic=mix(s.metallic,.673,bead)+seal*(.018-s.metallic);
 s.ao*=1.-.293*seal;
 return s;
}
`;
