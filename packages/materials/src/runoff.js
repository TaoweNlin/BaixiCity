/**
 * Analytic vertical runoff & splash weathering shader helpers.
 * Evaluates two anisotropic octaves along gravity and a short isotropic octave
 * at the base using integer grid hashes stable across negative coordinates.
 */
export const weathering = /* wgsl */`
fn runoffHash(k:vec4u)->vec4f{
  var h=k^(k>>vec4u(16u));
  h*=0x7feb352du;h^=h>>vec4u(15u);h*=0x846ca68bu;
  return vec4f(h^(h>>vec4u(16u)))*(1./4294967296.);
}
fn runoffNoise(p:vec3f)->f32{
  let cell=bitcast<vec3u>(vec3i(floor(p)));
  let f=fract(p);let w=f*f*(3.-2.*f);
  let key=cell.x*19349663u+cell.y*83492791u+cell.z*73856093u;
  let xy=vec4u(key)+vec4u(0u,19349663u,83492791u,102842454u);
  let v=mix(runoffHash(xy),runoffHash(xy+73856093u),w.z);
  return mix(mix(v.x,v.y,w.x),mix(v.z,v.w,w.x),w.y);
}
fn rainMarks(i:SurfaceIn,original:Surface,base:f32,eave:f32,drop:f32,jamb:f32,porous:f32,px:f32)->Surface{
  var s=original;
  let resolve=1.-smoothstep(.029,.124,px);
  if(porous<=.011||resolve<=0.||abs(i.normal.y)>.63||distance(i.world,frame.eye.xyz)>161.){return s;}
  let splash=1.-smoothstep(.011,.405,base);
  let fall=1.-smoothstep(.079,1.474,min(drop,eave));
  if(splash+fall<.001){return s;}
  let world=i.world;
  let wash=runoffNoise(world*vec3f(4.09,.613,4.09));
  let stream=runoffNoise(world*vec3f(19.31,1.074,19.31)+wash*.527);
  let grain=runoffNoise(world*vec3f(58.237,33.458,58.237));
  let fine=1.-smoothstep(.009,.039,px);
  let fBm=.501*wash+.392*stream+.107*mix(.5,grain,fine);
  // A sill releases water at its returns. An eave drips at the coping.
  let throwLength=.061+.96*wash+.274*stream;
  let streak=1.-smoothstep(.043,throwLength,drop);
  let corner=1.-smoothstep(.012,.113+.16*wash,jamb);
  let sill=streak*(.156+.844*corner);
  let lip=1.-smoothstep(.032,.91*throwLength,eave);
  let drum=1.-smoothstep(.024,.097,abs(eave-.157));
  let bias=1.-smoothstep(.007,.081,drop);
  let streaks=smoothstep(.391,.777,fBm);
  let veils=(.25+.75*streaks)*max(sill,.829*lip)+.209*drum+.116*bias;
  let mount=splash*(.359+.561*fBm+.31*smoothstep(.57,.83,grain)*fine);
  let quality=porous*resolve;
  let sludge=mount*quality;
  let wet=clamp(veils*quality,.0,1.);
  s.albedo*=mix(vec3f(1.),vec3f(.719,.666,.626),sludge);
  s.roughness=clamp(s.roughness+sludge*.171+.047*wet,.061,.973);
  s.ao*=1.-.134*sludge-.045*wet;
  // Preserve the integer material ID; the low fraction carries wetness in
  // the existing rgba16float emission channel without an extra render target.
  s.kind+=min(.375,.375*(wet+.233*sludge));
  return s;
}
`;
