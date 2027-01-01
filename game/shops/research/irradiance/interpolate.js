import {regional} from './regional.js'

// Kept outside the near-field query shared with the forward actor pass.
// A probe born on a just-scrolled slice fades in over six submissions.
export const interpolate=regional+/* wgsl */`
@group(0) @binding(6) var<uniform> scope:Scope;
@group(0) @binding(7) var<storage,read> cells:array<Regional>;
@group(0) @binding(8) var materialID:texture_2d<f32>;
struct Estimate { value:vec4f, weight:f32, }
fn regionalAt(surface:vec3f,n:vec3f,level:i32)->Estimate{
 let blank=Estimate(vec4f(0.,0.,0.,1.),0.);
 let domain=scope.layers[level];
 let pitch=domain.pitch.xyz;
 let city=level==2;
 let bias=select(.34,1.185,level>0);
 let at=surface+n*bias;
 let y=max(0.,at.y-1.);
 let elevation=select(y,log2(1.+.1*y),city);
 let local=vec3f(at.x+4096.,elevation,at.z+5376.)/pitch-vec3f(.5,0.,.5);
 let low=local-vec3f(domain.first.xyz);
 let high=vec3f(domain.size.xyz)-1.-low;
 let rim=min(low,high);
 var side=min(rim.x,rim.z);
 var up=select(rim.y,high.y,domain.first.y==0);
 if(!city){
   // The valid slots scroll in whole cells. Fade their influence against
   // the continuous eye coordinate so an ascent cannot expose a band.
   let span=vec3f(domain.size.xyz);
   let edge=span.xz*.5-1.5-abs(at.xz-frame.eye.xz)/pitch.xz;
   side=min(edge.x,edge.y);
   let lower=(frame.eye.y-1.)/pitch.y-floor(span.y*.5);
   up=min(local.y-lower,max(0.,lower)+span.y-2.-local.y);
 }
 if(min(side,up)<=0.){return blank;}
 let taper=smoothstep(.0,2.79,side)*smoothstep(.0,1.64,up);
 let home=vec3i(floor(local));
 let f=fract(local);
 let hi=max(f.x,max(f.y,f.z));
 let lo=min(f.x,min(f.y,f.z));
 let mid=f.x+f.y+f.z-hi-lo;
 let a=select(select(4u,2u,f.y>=f.z),1u,f.x>=hi);
 let b=select(select(1u,2u,f.y<=f.x),4u,f.z<=lo);
 let index=vec4u(0u,a,7u-b,7u);
 let weight=vec4f(1.-hi,hi-mid,mid-lo,lo);
 var sum=vec4f(.0);
 var mass=.0;
 var rejected=.0;
 for(var j=0;j<4;j++){
   if(weight[j]<.0001){continue;}
   let k=index[j];
   let q=home+vec3i(i32(k&1u),i32((k>>1u)&1u),i32(k>>2u));
   let cell=cells[slotIn(q,domain)];
   if(!sameCell(cell.key,address(q,domain))){continue;}
   let shape=cell.reach.w;
   let shift=relocation(shape,pitch.x);
   let centre=site(q,domain,city)+vec3f(shift.x,0.,shift.y);
   let delta=at-centre;
   let x=unpack2x16float(cell.reach.x);
   let z=unpack2x16float(cell.reach.y);
   let ySpan=unpack2x16float(cell.reach.z);
   let clipX=abs(delta.x)-select(x.y,x.x,delta.x>0.);
   let clipZ=abs(delta.z)-select(z.y,z.x,delta.z>0.);
   let clipY=abs(delta.y)-select(ySpan.x,ySpan.y,delta.y>0.);
   let margin=.09+.031*pitch.x;
   var wall=1.-smoothstep(-.18*margin,margin,max(max(clipX,clipZ),clipY));
   if(shape>7u){
     if((shape&8u)!=0u){wall*=1.-smoothstep(-.027,.031,clipY);}
     let distance=f32(shape>>20u)/128.;
     if(distance>.0){
       let normal=cameraNormal(unpack4x8snorm(shape>>4u).xy);
       wall*=1.-smoothstep(-.031,.051,dot(normal,delta)-distance);
     }
     // An explicit wall/ceiling veto must not expose a less precise
     // layer that assumes this pixel faces the outdoor environment.
     rejected+=weight[j]*(1.-wall);
   }
   let facing=smoothstep(-.092*pitch.x,.139*pitch.x,dot(centre-surface,n));
   if(wall*facing<.0001){continue;}
   let lower=vec4f(unpack2x16float(cell.light.x),unpack2x16float(cell.light.y));
   let lateral=vec4f(unpack2x16float(cell.light.z),unpack2x16float(cell.light.w));
   let age=smoothstep(.0,6.,f32(scope.state.y-cell.key.w+1));
   let scale=weight[j]*wall*facing*age*lateral.w;
   // A nearby facade subtends more of the normal's hemisphere than its
   // opposite. Open terrain receives little of its own reflected light.
   let screenX=1./(1.+x/pitch.x);
   let screenZ=1./(1.+z/pitch.z);
   let horizon=vec2f(screenX.x-screenX.y,screenZ.x-screenZ.y);
   let sideGain=clamp(.928+.566*dot(horizon,n.xz),.416,1.571);
   let skyLoss=(1.-lower.w)*sideGain;
   let vertical=clamp(.51-.49*n.y,.0,1.);
   let wallLight=lateral.rgb*sideGain*(.712+.386*vertical);
   let groundLight=lower.rgb*vertical*(.87+.213*skyLoss);
   let open=1.-min(.381,skyLoss*select(.316,.193,city));
   let gain=weatherShift(cell.key);
   let rgb=(wallLight*gain.y+groundLight*gain.x)*conf.params.z;
   sum+=scale*vec4f(rgb,open);
   mass+=scale;
 }
 let visible=smoothstep(.018,.487,mass);
 let veto=(1.-visible)*smoothstep(.02,.61,rejected);
 let alpha=visible+veto;
 if(alpha<.0001){return blank;}
 return Estimate(mix(blank.value,sum/max(.0001,mass),visible/alpha),taper*alpha);
}
fn extendedSample(pos:vec3f,n:vec3f,local:vec4f)->vec4f{
 let uvw=(pos+n*conf.blend.y-vec3f(0.,conf.pitch.w,0.))/conf.pitch.xyz-vec3f(.5,0.,.5);
 let start=uvw-vec3f(conf.first.xyz);
 let rim=min(start,vec3f(conf.dims.xyz)-1.-start);
 // Local blocker rejection is authoritative even where an enclosed room
 // has no valid nearby neighbour. Never fill a wall shadow with a far lamp.
 let raw=smoothstep(.0,conf.blend.z,min(rim.x,rim.z))*smoothstep(.0,min(1.073,conf.blend.z),rim.y);
 // The near field also scrolls by a whole row at a time. Reweight its
 // existing answer inside the overlap of the two possible grid origins.
 let travel=(frame.eye.xyz-vec3f(0.,.37,0.))/conf.pitch.xyz;
 let phase=fract(travel);
 let edge=min(start-phase,vec3f(conf.dims.xyz)-2.-start+phase);
 let cover=smoothstep(0.,max(.3,conf.blend.z-1.),min(edge.x,edge.z))*
   smoothstep(0.,select(.74,.364,conf.dims.y<=5u),edge.y);
 var left=1.-cover;
 let empty=vec4f(0.,0.,0.,1.);
 var result=empty+(local-empty)*(cover/max(.0001,raw));
 if(left<.001||pos.y< -1.){return result;}
 for(var k=0;k<3;k++){
   let estimate=regionalAt(pos,n,k);
   let alpha=estimate.weight*left;
   result+=(estimate.value-empty)*alpha;
   left-=alpha;
   if(left<.001){break;}
 }
 return clamp(result,vec4f(.0),vec4f(4.,4.,4.,1.));
}
`
