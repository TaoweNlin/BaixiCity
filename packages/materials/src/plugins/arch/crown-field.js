// A periodic top-down canopy. Two populations of overlapping ellipsoids
// give the same stand round crowns and individual clumps. XY stores a
// lighting direction, Z the sunken gaps, W a stable per-tree dye.
export const crowns = /* wgsl */ `
@group(0) @binding(0) var canopy:texture_storage_2d<rgba8unorm,write>;
fn dome(p:vec2f,n:i32,salt:u32)->vec4f{
 let cell=vec2i(floor(p*f32(n)));
 var best=vec4f(0.,0.,-.3,.5);
 for(var z=-1;z<=1;z++){
   for(var x=-1;x<=1;x++){
     let b=cell+vec2i(x,z);
     let t=noiseU(b,n,salt+7u);
     let scale=.621+.401*noiseU(b,n,salt+13u);
     let offset=.084+.832*vec2f(noiseU(b,n,salt+3u),noiseU(b,n,salt+1u));
     let v=(p*f32(n)-vec2f(b)-offset)*vec2f(.98+.246*t,1.067-.294*t)/scale;
     let h=sqrt(max(0.,1.-dot(v,v)))*(.569+.274*scale)+.341*(noiseU(b,n,salt+11u)-.5);
     if(h>best.z&&dot(v,v)<1.){best=vec4f(v,h,t);}
   }
 }
 return best;
}
@compute @workgroup_size(8,8)
fn prefilterWood(@builtin(global_invocation_id) id:vec3u){
 let size=textureDimensions(canopy);
 if(any(id.xy>=size)){return;}
 let uv=(vec2f(id.xy)+.5)/vec2f(size);
 let p=uv+.00398*vec2f(cloud(uv,43,237u),cloud(uv,71,289u));
 let oak=dome(p,31,1007u);
 let clump=dome(p,93,119u);
 let dust=cloud(uv,288,516u)-.5;
 // The same canopy envelope determines dye, self-shadow and normal.
 // Round the lobes before mip filtering instead of saturating XY at a
 // single boundary. Widely spaced crowns leave cooler, darker pockets.
 let cover=smoothstep(-.16,.28,oak.z);
 let tip=smoothstep(.31,.91,clump.z);
 let pocket=(1.-tip)*(1.-smoothstep(.13,.592,oak.z));
 let rawSlope=(oak.xy*.826+clump.xy*.474)*(.844+.26*tip);
 let slope=rawSlope*inverseSqrt(1.+.387*dot(rawSlope,rawSlope));
 let upper=clamp(.727*oak.z+.316*clump.z+.112*dust-.044*pocket+.018*tip,0.,1.);
 let dye=mix(.362,oak.w,.41+.59*cover)*.721+clump.w*.279+.072*dust+.025*(tip-pocket);
 textureStore(canopy,vec2i(id.xy),vec4f(.5+.5*slope,upper,dye));
}`;
