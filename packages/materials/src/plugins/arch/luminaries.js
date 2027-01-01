// A minimum angular footprint integrates the subpixel lamp into the final
// lens. The carrier keeps its depth, so intervening buildings still occlude it.
export const opticalCoreWGSL = /* wgsl */ `
struct LightCentre {
 @builtin(position) position:vec4f,
 @location(0) uv:vec2f,
 @location(1) tint:vec3f,
}
@vertex fn lampVertex(v:Input)->LightCentre{
 let slot=slots[v.slot];
 let centre=(models[slot.parent&1048575u].matrix*itemPoint(items[slot.source],v.p)).xyz;
 let relative=frame.eye.xyz-centre;
 let d=max(.1,length(relative));
 let width=abs(v.uv.y);
 let power=abs(v.uv.x);
 let activation=smoothstep(59.,137.,d)*(1.-smoothstep(2160.,4270.,d));
 let off=sign(v.uv);
 let focal=abs(frame.proj[1].y)*frame.screen.y*.5;
 var p=frame.vp*vec4f(centre+relative*(.884/d),1.);
 let focus=clamp(focal/1110.,.63,1.439);
 let aperture=clamp(1.045*focus+.366*width*focal/max(163.,p.w),1.092,2.284);
 let extent=aperture*(.316+.684*width);
 let shift=off*extent*6.33*frame.screen.zw*p.w;
 p=vec4f(p.xy+shift,p.zw);
 let light=frame.clock.y+.189*frame.clock.z;
 let fog=1./(1.+d*.00054+d*d*.00000039);
 let haze=mix(1.,.54,frame.weather.z);
 let amplitude=select(1.,.497,frame.eye.y<-.9);
 let amp=activation*power*light*fog*haze*amplitude;
 return LightCentre(p,off,v.rgb.rgb*amp);
}
@fragment fn fragment(i:LightCentre)->@location(0) vec4f{
 let r=dot(i.uv,i.uv);
 let cover=1.-smoothstep(.484,1.,r);
 let iris=5.59*exp2(-30.16*r)+.147*exp2(-7.27*r);
 return vec4f(i.tint*iris*cover,1.);
}`;

export const signalMaterial = Object.freeze({
  id: 'metro.light-centre',
  wgsl: opticalCoreWGSL,
  transparent: true,
  customVertex: 'lampVertex',
  mirrorGlow: true,
});
