import {sheet,hash} from './common.js';

// Original baked shop geometry. The finish vector is per vertex; its last
// channel selects the material family, not an atlas UV.
export const retail=sheet+/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
  var s=newSurface(i);
  let n=abs(i.localNormal);
  let local=i.local;
  let p=select(select(local.xy,local.zy,n.x>.7),local.xz,n.y>.7);
  let grit=textureSample(tex0,rep,p/1.55);
  let grain=textureSample(tex0,rep,p*.198);
  let wear=textureSample(tex0,rep,mat2x2f(.56,.19,-.19,.56)*p);
  let grid=p/.52;
  let dw=max(fwidth(grid),vec2f(.00003));
  let seamX=bxPeriodic(grid.x,0.,.011,dw.x);
  let seamY=bxPeriodic(grid.y,0.,.011,dw.y);
  let seam=max(seamX,seamY);
  let mode=i32(round(i.finish.w));
  let shade=grit.r-.5;
  let ridges=grit.g-.5;
  let stitch=mat2x2f(1.,.37,-.24,1.)*p*164.;
  let freq=fwidth(stitch);
  let weaveFade=1.-smoothstep(.12,.56,max(freq.x,freq.y));
  let weave=abs(fract(stitch)-.5);
  var relief=.067*shade;
  var gloss=0.;
  var soil=(1.-smoothstep(.03,.58,local.y))*(.12+.23*grain.a)*step(n.y,.5);
  if(mode==1){relief+=ridges*.23+(.5-grain.a)*.14;}
  if(mode==2){relief+=.043*(grain.a-.45)-seam*.29;}
  if(mode==3){relief+=.25*(grain.a-.44)+shade*.17;}
  if(mode==4){relief+=(grit.b-.56)*.38+.19*(grain.b-.5);}
  if(mode==5){relief+=shade*.14+sin(p.x*81.)*.017*weaveFade;}
  if(mode==7){relief+=shade*.27+.31*(i.uv.y-.47)-.19*smoothstep(.9,.98,i.uv.y);}
  if(mode==8){
    let stitchMask=1.-smoothstep(.029,.113,dot(weave,weave));
    relief+=.24*shade+.11*(grain.a-.5)+(.121-.319*stitchMask)*weaveFade;
  }
  if(mode>=2 && mode<=4 && local.y<.035 && n.y>.9){
    let edge=vec2f(abs(p.x)*.42,abs(p.y+.092)*.38);
    let zone=1.-smoothstep(.26,1.32,length(edge));
    let path=1.-smoothstep(.13,.59,abs(p.x-.46*p.y-.396));
    let scuff=smoothstep(.593,.756,wear.g)*smoothstep(.31,.66,grain.a);
    soil+=(zone+.582*path)*(.124*wear.a+.108*wear.r+.21*scuff);
    relief+=.055*(wear.a-.5)+.047*(grain.b-.5);
    gloss=zone*(.27*scuff+.094*wear.a)+seam*.22;
  }
  // Derive a bounded height gradient in world space so baked rotations,
  // nonuniform scaling and door movement never rotate the bump incorrectly.
  let bump=relief*.0027;
  let a=dpdx(i.world);let b=dpdy(i.world);
  let u=cross(b,s.normal);let v=cross(s.normal,a);
  let det=dot(a,u);
  let delta=sign(det)*(dpdx(bump)*u+dpdy(bump)*v)/max(.00000001,abs(det));
  s.normal=normalize(s.normal-clamp(delta,vec3f(-.18),vec3f(.18)));
  s.albedo=clamp(s.albedo*max(.43,1.+relief-soil),vec3f(0.),vec3f(1.));
  s.roughness=clamp(i.finish.x+shade*.07-relief*.13+gloss,.158,.92);
  s.metallic=clamp(i.finish.y,0.,1.);
  s.kind=select(0.,5.,mode==5||mode==8);

  // Only local bounced fill and emitting surfaces live in the G-buffer.
  // Highlights and sky reflection come from the common lighting pass.
  let night=frame.clock.y;
  let room=smoothstep(.08,1.42,-local.z)*step(0.,local.y);
  let lamps=abs(fract((local.z+.32)*.47)-.5)*2.;
  let falloff=1.-smoothstep(.27,1.28,lamps);
  let corner=1.-.24*smoothstep(4.94,5.89,abs(local.x))-.24*smoothstep(7.81,8.9,-local.z);
  let down=1.-smoothstep(.11,.72,local.y);
  let side=abs(dot(i.localNormal,normalize(vec3f(.46,.73,.62))));
  let fill=(.017+.047*night)+room*(.171+.31*night)*corner;
  let bounce=vec3f(1.13,1.,.83)*fill*(.719+.259*side+.19*falloff)*(1.-s.metallic*.58);
  // Extruded glyphs retain geometry-space UVs (outside [0,1]). Their
  // front diffusor is backlit; side returns and bevels stay substantially
  // darker so narrow character counters remain readable from below.
  let glyph=local.z>.041&&i.finish.z>.01&&max(abs(i.uv.x),abs(i.uv.y))>1.01;
  let facing=smoothstep(.327,.986,i.localNormal.z);
  let diffuser=select(1.,mix(.079,1.,facing),glyph);
  s.albedo*=select(1.,mix(.279,1.,facing),glyph);
  s.emission=s.albedo*(bounce+i.finish.z*mix(.42,.91,night)*diffuser);
  s.ao=clamp((1.-room*down*.12)*mix(1.,corner,room)*(.983-.219*soil),.4,1.);
  s.alpha=1.;
  return s;
}
`;

// Because the old cards are double-sided, reflect only the X coordinate
// inside that card's own atlas interval when viewed from behind.
export const print=/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
  var s=newSurface(i);
  let back=dot(i.normal,frame.eye.xyz-i.world)<0.;
  let uv=vec2f(select(i.uv.x,i.finish.x-i.uv.x,back),i.uv.y);
  let ink=textureSample(tex0,edge,uv);
  let sweep=abs(fract(uv.y*15.+frame.clock.x*.296)-.5);
  let pulse=.034+.045*sin(frame.clock.x*2.02)+.172*(1.-smoothstep(.012,.078,sweep));
  let boost=.91+i.finish.z*mix(.36,.857,frame.clock.y);
  s.emission=s.albedo*ink.rgb*boost*(1.+i.finish.y*pulse);
  s.albedo=vec3f(0.);
  s.roughness=.76;
  s.metallic=0.;
  s.kind=3.;
  s.alpha=select(0.,ink.a,ink.a>.31);
  return s;
}
`;

export const pool=/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
  var s=newSurface(i);
  let a=abs(i.uv*2.-1.);
  let r=1.-smoothstep(.01,.994,length(a));
  let box=(1.-smoothstep(.13,1.,a.x))*(1.-smoothstep(.21,1.,a.y));
  let alpha=i.finish.x*mix(r*r,box,i.finish.w);
  s.alpha=clamp(alpha*mix(1.,.36+.64*frame.clock.y,i.finish.y),0.,1.);
  s.kind=3.;
  s.emission=i.vertexColor.rgb*step(.5,i.finish.y);
  s.albedo=vec3f(0.);
  s.metallic=0.;
  s.roughness=1.;
  return s;
}
`;

export const wood=sheet+hash+/* wgsl */`
fn bxFiber(p:vec2f)->f32{
  let k=vec2u(vec2i(floor(p))+vec2i(65536));
  let a=fract(p);
  let f=a*a*(3.-2.*a);
  return mix(mix(bxHash(k).r,bxHash(k+vec2u(1,0)).r,f.x),
             mix(bxHash(k+vec2u(0,1)).r,bxHash(k+vec2u(1,1)).r,f.x),f.y);
}
fn architecture(i:SurfaceIn)->Surface{
  var s=newSurface(i);
  let off=min(i.uv,1.-i.uv)*i.finish.xy;
  let p=i.local.xz;
  let chip=bxFiber(5.1*p);
  let coarse=bxFiber(p*vec2f(1.4,12.21));
  let fw=fwidth(p);
  let fade=1.-smoothstep(.009,.04,max(fw.x,fw.y));
  let grain=bxFiber(vec2f(p.x*.78,p.y*143.+chip*.46+coarse*2.71));
  let dist=min(off.x,off.y);
  let w=max(.00037,fwidth(dist));
  let cut=(1.-smoothstep(.001,.004+w,dist))*fade;
  let bevel=(1.-smoothstep(.005,.009+w,dist))*fade-cut;
  let rim=length(off-vec2f(.063,.049));
  let bolt=fade*(1.-smoothstep(.008,.012+w,rim));
  let head=fade*(1.-smoothstep(.005,.008+w,rim));
  let scuff=bxFiber(p*vec2f(1.8,79.34)+13.*coarse);
  let area=smoothstep(10.8,14.3,p.y)+.46*smoothstep(8.7,11.99,abs(p.x));
  let wet=clamp(.312*area+.38*coarse-.221+.26*frame.flags.x,.0,.7);
  let scratches=smoothstep(.736,.877,scuff)*(.126+.433*area)*fade;
  let knot=vec2f(fract(p.x*.344+i.finish.z)-.5,i.uv.y-.5)*vec2f(2.8,.27);
  let swirls=(.3+.7*sin(length(knot)*403.+chip))*(1.-smoothstep(.009,.073,length(knot)))*fade;
  let c=s.albedo*(.755+mix(.5,grain,fade)*.343+coarse*.145+chip*.088
                 +bevel*.2-cut*.443-swirls*.23-wet*.23);
  let mark=mix(c,vec3f(.66,.543,.315),scratches);
  s.albedo=clamp(mix(mark,vec3f(.092,.071,.063),bolt)+vec3f(.21,.24,.29)*head,vec3f(.002),vec3f(.999));
  s.metallic=.024+.508*head;
  s.roughness=clamp(.67-wet*.61-bolt*.177,.28,.85);
  s.ao=1.-.23*cut;
  s.alpha=1.;
  return s;
}
`;
