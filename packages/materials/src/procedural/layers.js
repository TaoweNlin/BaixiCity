/**
 * Shared finish library. Each entry controls open aggregate, settled patina,
 * warmth and polish. Geometry, albedo and metalness belong to the host asset.
 * Only the world surface pass opts in; skinned faces, eyes, cloth, decals,
 * vegetation and transparent windows keep their own shading models.
 */
export const finishProfiles = Object.freeze([
  [1.00, .74, .21, .26], // bitumen
  [ .82, .96, .60, .43], // stoneware
  [ .68, .94, .67, .23], // cast concrete
  [ .29, .54, .32, .52], // panels
  [ .39, .26, .12, .89], // brushed or painted metal
].map(row=>Object.freeze(row)));

export const layerWGSL = (sampler = 'rep') => {
  if(!/^[a-zA-Z_]\w*$/.test(sampler)) throw Error('Invalid surface sampler');
  return /* wgsl */`
const afFinishProfile=array<vec4f,5>(
  ${finishProfiles.map(row=>'vec4f('+row.map(v=>v.toFixed(4)).join(',')+')').join(',\n  ')}
);

// Reorient two unit tangent-space normals. The detail axes rotate with
// the base, so the grooves remain steep and a flat detail layer is neutral.
fn afRnm(n:vec3f,xy:vec2f)->vec3f{
  let t=vec3f(n.xy,n.z+1.);
  let u=vec3f(-xy,sqrt(max(.001,1.-dot(xy,xy))));
  return normalize(t*(dot(t,u)/max(.001,t.z))-u);
}

fn afPbrLayers(base:AfPbr,recipe:u32,p:vec2f,dx:vec2f,dy:vec2f,distanceM:f32,strength:f32)->AfPbr{
  if(recipe<1u||recipe>5u||strength<=0.){return base;}
  // Projected area keeps oblique surfaces stable. Fade deposits over a
  // much longer interval than individual grains, without changing tiling.
  let footprint=sqrt(max(abs(dx.x*dy.y-dx.y*dy.x),.0625*max(dot(dx,dx),dot(dy,dy))));
  let strengthM=strength*(1.-smoothstep(18.,62.,distanceM))*(1.-smoothstep(.037,.174,footprint));
  if(strengthM<.001){return base;}
  let paint=recipe==5u;
  let ceramic=recipe==2u;
  let plate=recipe>=4u;
  let style=afFinishProfile[recipe-1u];
  let unit=128./255.;
  let rot=mat2x2f(vec2f(.82037,.57183),vec2f(-.57183,.82037));
  let stretch=select(vec2f(1.),vec2f(1.27,.594),plate);
  let scale=stretch/afPbrMetric[11].xy;
  // Blend two incommensurate world charts. The large field drives
  // coverage, the normal and colour both follow the smaller one.
  let field=textureSampleGrad(afDetail,${sampler},fract((rot*p)*.0877+vec2f(.31,.77)),11u,
    rot*dx*.0877,rot*dy*.0877).a-.5;
  let uv=p*scale+vec2f(.071,-.047)*field;
  let grime=textureSampleGrad(afTone,${sampler},fract(uv),11u,dx*scale,dy*scale);
  let dust=textureSampleGrad(afDetail,${sampler},fract(uv),11u,dx*scale,dy*scale);
  let recess=clamp((.52-base.height)*1.644+.63*(1.-base.ao),-.27,.77);
  // Compare the two material heights at a soft, anti-aliased layer
  // interface. Exposed bevels polish, hollows retain the dry matrix.
  let thickness=dust.a-.677+.47*field+(grime.a-unit)*.547+recess*.661-base.wear*.27;
  let cover=smoothstep(-.189,.22,thickness)*style.y;
  let fleck=clamp(base.wear+.27*max(0.,base.height-.5),0.,1.);
  let glaze=style.w*fleck*(1.-cover);
  let body=vec3f(1.)+style.y*((grime.r-unit)*.79+field*.126)+
    (grime.g-unit)*vec3f(.37,.039,-.346)*style.z;
  let tone=vec3f(.94,.854,.744)+vec3f((grime.r-unit)*.76);
  let coat=mix(body,tone,cover*.75);
  let lightEdge=vec3f(.104,.094,.074)*glaze;
  var f=base;
  let rainFade=1.-.64*clamp(frame.weather.y,0.,1.);
  let slopeGain=strengthM*rainFade;
  var slope=(dust.xy*255.-128.)*(slopeGain/127.)*(.68+cover);
  var relief=(grime.a-unit)*.127*cover;
  var detailTint=vec3f(0.);
  var gloss=0.;
  var cavities=1.-dust.b;
  let near=(1.-smoothstep(.0028,.0184,footprint))*(1.-smoothstep(5.7,17.3,distanceM));
  if(near>.001){
    // Mineral inclusions use their own metre chart. Enamel instead gets
    // a brushed undercoat, sampled in asset space even on moving vehicles.
    let lid=select(10u,4u,paint);
    let repeat=select(1.,1.43,paint)/afPbrMetric[lid].x;
    let orientation=select(.0,1.,paint);
    let matRot=mat2x2f(mix(rot[0],vec2f(1.,0.),orientation),mix(rot[1],vec2f(0.,1.),orientation));
    let chart=matRot*(p*repeat)+vec2f(.527,.349)*field;
    let gx=matRot*dx*repeat;
    let gy=matRot*dy*repeat;
    let grain=textureSampleGrad(afTone,${sampler},fract(chart),lid,gx,gy);
    let cut=textureSampleGrad(afDetail,${sampler},fract(chart),lid,gx,gy);
    let exposed=smoothstep(-.218,.297,(grain.a-unit)*1.24+.611*(.55-dust.a)+.348*base.wear);
    let inclusion=style.x*near*(.385+.683*exposed)*(1.-.68*cover);
    let sediment=select(.947,1.3,ceramic);
    detailTint=inclusion*(vec3f((grain.r-unit)*sediment)+
       vec3f(.291,.058,-.247)*(grain.g-unit)*style.z);
    let xy=transpose(matRot)*(cut.xy*255.-128.)/127.;
    slope+=xy*(slopeGain*inclusion*1.25);
    relief+=(grain.a-unit)*inclusion*.29;
    gloss=(grain.b-unit)*inclusion*.627;
    cavities=max(cavities,(1.-cut.b)*inclusion);
  }
  f.normal=afRnm(base.normal,slope);
  f.height=clamp(base.height+strengthM*relief,0.,1.);
  f.tint=base.tint*max(vec3f(.47),mix(vec3f(1.),coat+lightEdge+detailTint,strengthM));
  // Blend slope variance, not gamma-encoded gloss. The wet film, if any,
  // already belongs to the main surface shading pass.
  let dry=clamp(base.roughness+gloss+(grime.b-unit)*.43-.169*glaze,.094,.975);
  let bound=clamp(.657+(grime.b-unit)*.711,.47,.94);
  let effective=sqrt(mix(dry*dry,bound*bound,cover*.788));
  f.roughness=mix(base.roughness,effective,slopeGain);
  f.ao=min(base.ao,1.-clamp((cavities*.81+.13*cover*max(recess,.0))*strengthM,0.,.54));
  f.wear=clamp(base.wear+strengthM*(glaze*.16-base.wear*cover*.73),0.,1.);
  return f;
}
`;
};
