import {sheet} from './common.js';

// Entries must keep the same order as screenSlots (validated in QA).
export const rectangles=[
 [0,0,1024,1024],[1024,0,512,1024],[1536,0,512,1024],
 [0,1024,1024,384],[1024,1024,1024,384],[0,1408,384,448],[384,1408,384,448],
 [768,1408,256,448],[1024,1408,256,448],[1280,1408,256,448],
 [1536,1408,256,448],[1792,1408,256,448],
 [0,1856,1024,192],[1024,1856,1024,192]
];
const slots=rectangles.map(r=>'vec4f('+r.join(',')+')');

// One pipeline for all real retail atlases. Source rectangles are authored
// in top-left canvas coordinates. The host honours THREE.Texture.flipY.
export const graphics=sheet+/* wgsl */`
fn bxArt(rect:vec4f,uv:vec2f)->vec3f{
  let all=vec2f(textureDimensions(tex0,0));
  let texel=uv*rect.zw;
  let dx=dpdx(texel); let dy=dpdy(texel);
  let apron=min(rect.zw*.329,max(vec2f(3.),1.67*(abs(dx)+abs(dy))));
  let base=vec2f(rect.x,all.y-rect.y-rect.w);
  let coord=base+clamp(texel,apron,rect.zw-apron);
  // Cap the footprint for minified panels. Prevent a busy arcade advert
  // from receiving a neighbouring slot's emission at distant mips.
  let span=max(1.,5.*max(length(dx),length(dy))/min(rect.z,rect.w));
  return textureSampleGrad(tex0,edge,coord/all,dx/(all*span),dy/(all*span)).rgb;
}
fn architecture(i: SurfaceIn)->Surface{
  var s=newSurface(i);
  let axis=bxAxes(i);
  let mode=round(mat.extra[0].x);
  let id=clamp(i32(round(i.instanceColor.r)),0,39);
  let gain=max(i.instanceColor.g,0.);
  let night=frame.clock.y;
  let time=frame.clock.x;
  var uv=i.uv;
  var power=1.;
  var rect=vec4f(0.,0.,256.,256.);
  if(mode<.5){
    if(id<8){
      rect=vec4f(f32(id%2)*1024.,f32(id/2)*256.,1024.,256.);
    }else{
      rect=vec4f(f32(id%8)*256.,1024.+f32((id-8)/8)*256.,256.,256.);
    }
    let focus=select(.793,1.174,id%8==4||id%8==6||id%8==2);
    let quiet=select(.899,.447,id>=24&&id!=34&&id!=37);
    power=.783+gain*.196+night*(focus*(.37+.69*gain)*quiet-.257);
  }else if(mode<1.5){
    let slots=array<vec4f,${slots.length}>(${slots.join(',')});
    rect=slots[min(id,${slots.length-1})];
    let scan=1.-smoothstep(.026,.123,abs(fract(uv.y+time*.112)-.5));
    let pix=uv*vec2f(106.,131.);
    let fw=fwidth(pix);
    let fade=1.-smoothstep(.13,.461,max(fw.x,fw.y));
    let coord=abs(fract(pix)-.5);
    let grid=1.-smoothstep(.355,.487,max(coord.x,coord.y));
    power=.96+gain*(.243+.835*night)+i.instanceColor.b*(.173*scan-.251*fade*(1.-grid));
  }else{
    let market=mode<2.5;
    let game=!market && id>=2;
    let cols=select(2,4,market);
    rect=vec4f(f32(id%cols)*512.,f32(id/cols)*512.,512.,512.);
    let eye=transpose(axis)*(frame.eye.xyz-i.world);
    let direction=clamp(eye.xy/max(.71,abs(eye.z)),vec2f(-1.),vec2f(1.));
    let depth=select(select(.067,0.,game),.071*gain,market);
    uv=i.uv*(1.-2.*depth)+depth*(1.-direction);
    if(market){
      power=(.776+.426*night)*(.813+.181*smoothstep(.0,.14,i.uv.y));
    }else{
      power=.917+.424*night+select(0.,.287+.056*sin(time*3.2+2.*uv.y),game);
    }
  }
  s.emission=bxArt(rect,uv)*power;
  s.albedo=vec3f(0.);
  s.kind=3.;
  s.alpha=1.;
  s.roughness=.776;
  s.metallic=0.;
  return s;
}
`;

export const mascot=/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
  var s=newSurface(i);
  let grazing=pow(1.-clamp(dot(s.normal,normalize(frame.eye.xyz-i.world)),0.,1.),3.);
  s.emission=s.albedo*(.182+.553*frame.clock.y)+grazing*vec3f(.079,.127,.147);
  s.roughness=.226;
  s.metallic=.095;
  s.kind=6.;
  return s;
}
`;
