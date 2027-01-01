import * as T from 'three';

export const GFORMATS = Object.freeze(['rgba8unorm', 'rgba8unorm', 'rgba16float', 'rg16float']);

export const alphaBlend = Object.freeze({
  color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' },
  alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
});

export const addBlend = Object.freeze({
  color: { srcFactor: 'src-alpha', dstFactor: 'one' },
  alpha: { srcFactor: 'one', dstFactor: 'one' },
});

/**
 * Core standard PBR surface shader (G-buffer kind 0..6).
 */
export const standardWGSL = /* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
  var s=newSurface(i);
  let rounding=cornerDelta(i);
  let worldPixel=length(fwidth(i.world));
  let options=u32(mat.features.x+.5);
  let code=mat.features.z;
  let m=mat.extra[0];
  let a=abs(i.localNormal);
  var uv=i.uv;
  var metric=i.dim.xy;
  if(a.x>.91){metric=i.dim.zy;}else if(a.y>.91){metric=i.dim.xz;}
  if(m.x>.0){uv=uv*metric/m.x;}
  if(m.x<.0){uv=uv/(-m.x);}
  if(m.w>.5){uv=i.world.xz/abs(m.x);}
  if((options&1u)>0u){
    var tile=vec4f(1.);
    if((options&32u)>0u){tile=textureSample(tex0,rep,uv);}else{tile=textureSample(tex0,edge,uv);}
    s.albedo*=tile.rgb;s.alpha*=tile.a;
  }
  if((options&2u)>0u){
    let tangent=textureSample(tex1,rep,uv).xyz*2.-1.;
    s.normal=tangentNormal(i,uv,vec3f(tangent.xy*m.yz,tangent.z));
  }
  var relief=vec4f(1.);
  if((options&4u)>0u){
    relief=textureSample(tex2,rep,uv);
    s.roughness*=relief.g;
    if((options&8u)>0u){s.ao=relief.r;s.metallic*=relief.b;}
  }
  if((options&16u)>0u){s.emission*=textureSample(tex3,edge,uv).rgb;}
  if(mat.features.w==1.){
    s.kind=1.;
    let over=smoothstep(1.,8.,i.local.y);
    s.ao=.832+.168*over;
    s.normal=normalize(s.normal+vec3f(0.,.151,0.));
    s.roughness=.72;
    return s;
  }
  if(code==3.){
    s.kind=3.;s.emission+=s.albedo;s.albedo=vec3f(0.);
    return s;
  }
  if(code==4.){
    s.kind=4.;s.roughness=.12;s.metallic=.04;
    s.albedo=vec3f(.044,.239,.369);return s;
  }
  s.kind=code;
  if(i.finish.z<0.&&i.finish.w==0.){
    s.normal=normalize(s.normal+rounding);
    if(code==0.&&metric.x>1.36&&metric.y>.721&&abs(i.normal.y)<.4){
      let cap=(1.-i.uv.y)*metric.y;
      let feet=max(.0,i.world.y);
      let jamb=min(i.uv.x,1.-i.uv.x)*metric.x;
      s=rainMarks(i,s,feet,cap,cap,jamb,.71,worldPixel);
    }
  }
  if(mat.extra[1].x>.5){
    let wet=frame.flags.x;
    let broad=sin(i.world.x*.93+i.world.z*.391)+sin(i.world.z*.677-i.world.x*.763);
    let film=wet*smoothstep(-.791,1.33,broad+relief.a*.73)*smoothstep(.29,.85,i.normal.y);
    s.roughness=clamp(s.roughness-film*.356,.113,.974);
    s.albedo*=1.-.143*film;
  }
  return s;
}
`;

/**
 * Emissive neon / signage channel material shader.
 */
export const neonWGSL = /* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
  var s=newSurface(i);
  let head=mat.extra[0].x>.5;
  let front=smoothstep(.625,.931,i.localNormal.z);
  let light=mix(.391,2.411,frame.clock.y)+frame.clock.z*.717;
  let tint=s.albedo;
  let side=vec3f(.026,.034,.044)+.141*tint;
  s.albedo=select(tint*.614,mix(side,tint*.713,front),head);
  s.emission=tint*select(light*1.529+.119,light*front,head);
  s.roughness=.359;s.metallic=select(.128,.415,head);
  return s;
}
`;

/**
 * Laminated walkway glass with metric-filtered anti-slip etching and
 * capsule-following contact darkening.
 */
export const walkGlassWGSL = /* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
  var s=newSurface(i);
  let xz=i.local.xz*i.dim.xz;
  let gap=i.dim.xz*.5-abs(xz);
  let edge=min(gap.x,gap.y);
  let V=normalize(frame.eye.xyz-i.world);
  let facing=abs(dot(V,normalize(i.normal)));
  let ink=1.-smoothstep(.0,.054,edge);
  let dotCell=xz/.051;
  let px=length(fwidth(dotCell));
  let etching=(1.-smoothstep(.049,.104+min(.36,.211*px),length(fract(dotCell)-.5)))*(1.-smoothstep(.16,.85,px));
  let width=abs(fract(xz.x/3.447+.5)-.5);
  let joint=1.-smoothstep(.0,.0019+.021*min(.13,px),abs(width-.5));
  let seam=clamp(ink+joint*.38,.0,1.);
  let wear=frame.sweep[0];
  let ground=i.world.xz-wear.xz;
  let shade=exp(-dot(ground,ground)*6.97)*(1.-smoothstep(.057,.623,abs(i.world.y-wear.y)));
  let slip=etching*(.175+.171*smoothstep(2.6,3.3,abs(xz.x)))*smoothstep(.04,.51,facing);
  let alpha=.045+.098*(1.-facing)+.211*seam+slip;
  s.alpha=clamp(alpha+.449*shade,.0,.881);
  s.albedo=mix(vec3f(.052,.132,.157)+vec3f(.226,.298,.352)*etching,vec3f(.009,.017,.026),shade);
  s.emission=vec3f(.068,.111,.128)*seam*(.623+.378*frame.clock.y);
  s.roughness=.214+.254*etching;
  s.kind=2.;
  return s;
}
`;

/**
 * Pure generic fallback material descriptor matching standard PBR, unlit,
 * laminated glass, neon signage, and base water classes.
 * Zero domain/locale names: plugins override specialized materials via priority.
 *
 * @param {any} m
 * @returns {import('@arcforge2/types').MaterialDescriptor}
 */
export function resolveBasicMaterial(m) {
  const mat = m || {};
  const ud = mat.userData || {};

  if (ud.walkGlass || ud.skyWalk || ud.surface === 'walk-glass') {
    return { id: 'glass.walk', wgsl: walkGlassWGSL, transparent: true, shade: 2 };
  }
  if (mat.name === 'signage.channel' || mat.name === 'signage.neon' || ud.surface === 'neon') {
    return {
      id: 'neon',
      wgsl: neonWGSL,
      shade: 3,
      params: [+(mat.name === 'signage.channel' || ud.neonChannel === true)],
    };
  }

  let shade = 0;
  let mode = 0;
  const finish = ud.finish;
  const surface = ud.surface;
  const isGlass =
    surface === 'glass' ||
    mat.name === 'glass' ||
    mat.name === 'glass.laminated' ||
    ud.glass === true;

  if (isGlass) shade = 2;
  if (mat.isMeshBasicMaterial || surface === 'unlit') shade = 3;
  if (ud.foliage || surface === 'foliage') mode = 1;
  if (mat.name === 'arbor/sapwood' || surface === 'sapwood') mode = 2;
  if (ud.grove) mode = 8;
  if (mat.name === 'water/coast' || mat.name === 'water/river' || surface === 'water') {
    mode = 3;
    shade = 4;
  }
  if (mat.name === 'coat' || surface === 'coat') shade = 6;

  const scale = ud.repeat ?? (surface ? 2 : 0);
  const masks =
    (mat.map ? 1 : 0) |
    (mat.normalMap ? 2 : 0) |
    (mat.roughnessMap ? 4 : 0) |
    (finish ? 8 : 0) |
    (mat.emissiveMap ? 16 : 0) |
    (mat.map?.wrapS === T.RepeatWrapping ? 32 : 0);
  const params = [
    scale,
    mat.normalScale?.x ?? 1,
    mat.normalScale?.y ?? 1,
    0,
    +(!!finish || surface === 'asphalt' || surface === 'stone'),
  ];
  if (shade === 4) {
    params[0] = mat.name === 'water/river' || ud.waterKind === 'river' ? 1 : 0;
  }

  return {
    id: shade === 3 ? 'unlit' : shade === 2 ? 'glass' : shade === 4 ? 'water' : 'standard',
    wgsl: standardWGSL,
    shade,
    mode,
    masks,
    params,
    textures: [mat.map, mat.normalMap, mat.roughnessMap, mat.emissiveMap],
    transparent: !!mat.transparent,
  };
}

/**
 * Create the built-in core `MaterialPlugin` (lowest priority fallback).
 * @returns {import('@arcforge2/types').MaterialPlugin}
 */
export function createStandardPlugin() {
  return {
    id: 'core.standard',
    priority: -1000,
    match(_object, material) {
      return resolveBasicMaterial(material);
    },
  };
}
