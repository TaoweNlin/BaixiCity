import {sheet} from './common.js';

export const machined=sheet+/* wgsl */`
fn architecture(i: SurfaceIn)->Surface{
  var s=newSurface(i);
  let axis=bxAxes(i);
  let span=bxWidth(i);
  let loc=i.uv*span;
  let uv=loc*.97;
  let baked=textureSample(tex0,rep,uv);
  let coarse=textureSample(tex0,rep,uv*.219);
  let bump=textureSample(tex1,rep,uv).rg*2.-1.;
  let edgeDistance=min(loc,span-loc);
  let dist=min(edgeDistance.x,edgeDistance.y);
  let width=max(.00013,fwidth(dist));
  let lip=1.-smoothstep(.002,.006+width,dist);
  let trim=1.-smoothstep(.009-width,.014+width,dist)-lip;
  let mask=smoothstep(.111,.253,min(span.x,span.y));
  let resolve=1.-smoothstep(.002,.018,width);
  let rust=(1.-smoothstep(.248,.418,baked.b))*mask;
  let under=(1.-smoothstep(.013,.224,i.uv.y))*(.14+1.32*max(.0,coarse.g-.331));
  let bolt=length(edgeDistance-vec2f(.036,.028));
  let surround=1.-smoothstep(.008,.012+width,bolt);
  let head=1.-smoothstep(.004,.007+width,bolt);
  let damp=frame.flags.x;
  let metal=mix(s.albedo,vec3f(.423,.205,.093),.517*rust);
  let wear=1.+.36*(baked.a-.5)-.243*under-.084*damp;
  let crease=1.+mask*resolve*(.192*lip-.213*trim-.561*surround+.769*head);
  s.albedo=clamp(metal*wear*crease,vec3f(.003),vec3f(.969));
  s.roughness=clamp(baked.g*mat.pbr.x+.197*rust+.176*under-.11*lip-.095*damp,.257,.947);
  s.metallic=clamp(baked.b*mat.pbr.y+.091*head*resolve,0.,1.);
  s.ao=baked.r*(1.-.213*trim*resolve);
  s.normal=normalize(axis[2]+(axis[0]*bump.x+axis[1]*bump.y)*.557);
  return s;
}
`;

export const weather=/* wgsl */`
fn architecture(i: SurfaceIn)->Surface{
  var s=newSurface(i);
  let style=round(i.instanceColor.x);
  let p=abs(i.uv*2.-1.);
  let key=i.instanceColor.z;
  let trail=textureSample(tex0,rep,i.uv*vec2f(.381,.033)+vec2f(key,0.));
  let stain=textureSample(tex0,rep,i.uv*vec2f(.117,.091)+vec2f(key,0.));
  let roll=1.-smoothstep(.26,.998,p.x);
  var fade=roll*(1.-smoothstep(.34,.998,p.y));
  var grime=mix(vec3f(.029,.031,.039),vec3f(.018,.026,.041),frame.clock.y);
  if(style==1.){
    let rivet=1.-smoothstep(.017,.112,abs(i.uv.x-.706+.029*(stain.g-.35)));
    let drip=.132+clamp((trail.g-.339)*6.,.0,.63)+.176*stain.a;
    fade=roll*(.216+.973*rivet)*smoothstep(.021,.935,i.uv.y)*drip*(1.-smoothstep(.876,.998,i.uv.y));
    fade*=.736+.379*frame.flags.x;
    grime=vec3f(.092,.053,.028);
  }
  if(style==2.){fade=(1.-smoothstep(.0,.963,i.uv.y))*roll*(.587+.771*trail.a);}
  if(style==3.){fade=(1.-smoothstep(.0,.987,1.-i.uv.y))*roll;}
  s.albedo=grime;
  s.alpha=clamp(fade*i.instanceColor.y,0.,1.);
  s.roughness=.882;
  s.metallic=0.;
  return s;
}
`;
