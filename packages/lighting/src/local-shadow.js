// Optional perspective shadow atlas for local sources. The host provides
// localViews and localDepth so the producer and consumer share one layout.
// Each lens stores x/y divided by tan(half FOV), a near distance, a tile
// centre/half-extent/texel pitch in UV and projected emitter half-extents.
export const localShadowFilter = /* wgsl */ `
// Paired samples in light space. The outer ring reaches beyond the
// largest filter lobe, so it cannot disappear at a caster's last texel.
const blockerDisk=array<vec2f,9>(vec2f(0.),
 vec2f(.278,.332),vec2f(-.278,-.332),vec2f(.322,-.314),vec2f(-.322,.314),
 vec2f(.934,.108),vec2f(-.934,-.108),vec2f(.102,-.935),vec2f(-.102,.935));
fn projectedLocalLight(id:u32,w:vec3f,n:vec3f,distanceToEye:f32)->f32{
 let lens=localViews.lens[id];
 let rel=w-lens.origin.xyz;
 let axisZ=dot(rel,lens.forward.xyz);
 let nearZ=lens.forward.w;
 if(axisZ<=nearZ){return 1.;}
 let q=vec2f(dot(rel,lens.right.xyz),-dot(rel,lens.up.xyz))/axisZ;
 let border=1.-max(abs(q.x),abs(q.y));
 if(border<=.002){return 1.;}
 let center=lens.tile.xy+q*lens.tile.z;
 let pitch=lens.tile.w;
 let edge=lens.tile.z-pitch*.75;
 let lo=lens.tile.xy-edge;
 let hi=lens.tile.xy+edge;
 let invDepth=1./axisZ;
 // Perspective depth is linear in reciprocal range. Correct taps along
 // the receiving plane, limiting the slope at normal-map discontinuities.
 let plane=min(-.19*axisZ,dot(n,rel))*lens.tile.z;
 let dx=dot(n,lens.right.xyz)/dot(lens.right.xyz,lens.right.xyz);
 let dy=-dot(n,lens.up.xyz)/dot(lens.up.xyz,lens.up.xyz);
 let gradient=vec2f(dx,dy)/plane;
 let bias=(.007+.0027*axisZ)*invDepth*invDepth;
 let apertureUV=vec2f(lens.right.w,lens.up.w)*lens.tile.z;
 let search=clamp(1.12*apertureUV*invDepth,vec2f(1.84*pitch),vec2f(10.95*pitch));
 let radiusLimit=min(search*.88,vec2f(9.5*pitch))-vec2f(.72*pitch);
 var blockers=0.;
 var separation=vec2f(0.);
 let planeStep=vec4f(gradient.y,gradient.x+gradient.y,gradient.x,0.)*pitch;
 for(var j=0u;j<9u;j++){
   let uv=clamp(center+blockerDisk[j]*search,lo,hi);
   // Compare each depth independently, then interpolate the clipped
   // blocker moments. Filtering raw depth would invent a surface between
   // the silhouette and its background. Gather order is 01, 11, 10, 00.
   let z=textureGather(localDepth,localPoint,uv);
   let f=fract(uv/pitch-.5);
   let bilinear=vec4f(1.-f.x,f.x,f.x,1.-f.x)*vec4f(f.y,f.y,1.-f.y,1.-f.y);
   let planeZ=invDepth+dot(gradient,uv-center-f*pitch);
   let gap=(1.-z)/nearZ-planeZ-planeStep;
   let hit=bilinear*smoothstep(vec4f(bias),vec4f(3.*bias),gap);
   let x=dot(hit,min(vec4f(radiusLimit.x),apertureUV.x*gap));
   let y=dot(hit,min(vec4f(radiusLimit.y),apertureUV.y*gap));
   separation+=vec2f(x,y);
   blockers+=dot(hit,vec4f(1.));
 }
 if(blockers<=.0001){return 1.;}
 // Similar triangles: sourceRadius * (1 / blockerZ - 1 / receiverZ).
 // Keep penumbrae elliptical for shop windows and brake bars. Fixed taps
 // in light space prevent swimming even with TAA and camera jitter off.
 let spread=vec2f(.72*pitch)+separation/max(1.65,blockers);
 let extra=smoothstep(1.26,3.73,max(spread.x,spread.y)/pitch);
 let rays=select(6u,18u,extra>0.);
 var light=0.;
 for(var j=0u;j<rays;j++){
   var tap=vogel[j%6u];
   // Interleave the same radial strata in thirds. Use the inexpensive
   // six-point kernel at contact and blend in both rings continuously.
   if(j>=6u){
     tap=-.5*tap+select(.8660254,-.8660254,j>=12u)*vec2f(-tap.y,tap.x);
   }
   let uv=clamp(center+tap*spread,lo,hi);
   let slope=clamp(dot(gradient,uv-center),-.27*invDepth,.27*invDepth);
   let z=1.-nearZ*(invDepth+bias+slope);
   light+=textureSampleCompareLevel(localDepth,cmp,uv,z)*select(1.,extra,j>=6u);
 }
 let confidence=lens.origin.w*smoothstep(.002,.126,border)*
    smoothstep(nearZ,nearZ*2.5,axisZ)*(1.-smoothstep(27.,42.,distanceToEye));
 return 1.-confidence*(1.-light/(6.+12.*extra));
}
`;
