/**
 * Shared sparse high-water bathymetry chart and WGSL lookup helpers.
 * Each page has a duplicated boundary sample so filtered reads stay continuous
 * across page corners. Domain bounds are fully parameterized; missing pages
 * cleanly fall back to the analytic shelf/bathymetry path.
 */

export const DEFAULT_SURVEY_DOMAINS = Object.freeze([
  Object.freeze({ x: -1024, z: -448, w: 512, h: 320, pitch: 0.25 }),
  Object.freeze({ x: -4096, z: -1024, w: 576, h: 192, pitch: 1 }),
  Object.freeze({ x: -6144, z: 2048, w: 192, h: 48, pitch: 4 }),
]);

/**
 * Build a sparse paged bathymetry atlas layout descriptor.
 * @param {ReadonlyArray<{x:number,z:number,w:number,h:number,pitch:number}>} [domains=DEFAULT_SURVEY_DOMAINS]
 * @param {{ cells?: number, atlasWidth?: number }} [options]
 */
export function createSurveyLayout(domains = DEFAULT_SURVEY_DOMAINS, options = {}) {
  const cells = Number.isInteger(options.cells) && options.cells > 0 ? options.cells : 16;
  const side = cells + 1;
  const atlasWidth = Number.isInteger(options.atlasWidth) && options.atlasWidth > 0 ? options.atlasWidth : 2048;
  let records = 0;
  const resolved = domains.map((d) => {
    const start = records;
    const span = d.pitch * cells;
    records += d.w * d.h;
    return { ...d, start, span };
  });
  const head = Math.max(1, Math.ceil(records / atlasWidth));
  return { domains: resolved, head, cells, side, atlasWidth, records };
}

export const surveyLayout = createSurveyLayout(DEFAULT_SURVEY_DOMAINS);

// Scalar filtering keeps the breaker envelope continuous across tiles.
const breakerBody = /* wgsl */ `
 if(b.weight<=.0001){return legacy;}
 let s=b.gap/b.scale;
 // Two advected film scales. Sample only within the sparse shoreline.
 // A warped coordinate keeps bubbles in phase as the swash moves in.
 let curl=sin(t*2.074+dot(p,vec2f(.729,-1.23))+1.924*u.g);
 let filmUV=p*.319+u.rg*.131+vec2f(.052,-.029)*t+vec2f(.061,.035)*curl;
 let lod=clamp(log2(max(.94,pixel*122.5)),0.,8.);
 let skin=textureSampleLevel(tex0,rep,filmUV,lod);
 let smallUV=vec2f(p.x-p.y,p.y+p.x)*.689+skin.rg*.099-vec2f(.082,.036)*t;
 let fizz=textureSampleLevel(tex0,rep,smallUV,lod+1.61);
 let cells=.24*skin.a+.292*skin.r+.186*skin.g+.139*fizz.a+.143*fizz.g;
 let porous=smoothstep(.314,.632,cells+.127*skin.b+.141*fizz.b);
 let grain=clamp(.331*u.r+.207*v.g+.142*u.a+.183*v.a+.137*r.b,0.,1.);
 let wave=sin(1.811*t+dot(p,vec2f(.235,-.398))+.734*r.a+1.02*u.r);
 let roll=smoothstep(.323,.656,grain+.128*wave+.04*curl);
 let blur=clamp(pixel/b.scale,.011,4.5);
 let spur=(skin.r-.5)*.361+(fizz.a-.453)*.159+.064*curl;
 let width=.093+.086*roll+.048*porous;
 let lead=.114+.139*wave+.257*grain+spur;
 let lace=1.-smoothstep(.02,width+.415*blur,abs(s-lead));
 let lip=1.-smoothstep(.023,.123+.126*blur,abs(b.metres-.124-.07*wave-.372*spur));
 let shallow=1.-smoothstep(.29,.76,b.metres);
 let mass=min(1.,.742/(.153+blur));
 let edgeBand=min(1.,.559/(.153+blur))*lace;
 let waterline=lip*mass*(1.-smoothstep(.34,1.54,s));
 let retreat=1.-smoothstep(.021,.164+.231*blur,abs(s-.748-.213*wave-1.734*spur));
 let film=(.21+.79*porous)*(.39+.61*roll);
 let seams=clamp(.736*skin.b+.512*fizz.b,0.,1.);
 let foam=film*max(1.264*edgeBand,1.034*waterline)
          +(.394*seams+.895*retreat*film)*shallow*mass*(1.-smoothstep(.67,1.699,s));
 let pulse=(1.-smoothstep(.056,.261+.235*blur,abs(s-.111-.071*wave-.772*spur)))*mass;
 let spray=clamp(max(foam,(.189+.312*porous)*legacy),0.,.971);
 let collar=(.267+.554*porous+.117*roll)*pulse+.687*seams*mass*(1.-smoothstep(.113,.626,s));
 return legacy*(1.-b.weight)+spray*(b.reef+b.sand)+min(.824,collar)*b.pier;
`;

/**
 * Generate the bathymetry lookup WGSL chunk for a given survey layout.
 * @param {ReturnType<typeof createSurveyLayout>} [layout=surveyLayout]
 * @returns {string}
 */
export function createBedWGSL(layout = surveyLayout) {
  const { domains, head, cells, side, atlasWidth } = layout;
  const table = domains
    .map(
      (d, k) => `
 ${k ? 'else ' : ''}if(p.x>=${d.x}.&&p.y>=${d.z}.&&p.x<${d.x + d.w * d.span}.&&p.y<${d.z + d.h * d.span}.){
   cell=(p-vec2f(${d.x}.,${d.z}.))*(1./${d.span}.);
   ix=${d.start}+i32(cell.x)+i32(cell.y)*${d.w};
   metre=${Math.max(1, d.pitch)}.;
 }`
    )
    .join('');

  return /* wgsl */ `
struct TideSurvey {
  reef:f32, sand:f32, pier:f32, weight:f32,
  gap:f32, metres:f32, scale:f32, dir:vec2f,
}
fn tideBed(p:vec2f,river:f32,y:f32,pixel:f32)->TideSurvey{
 var cell=vec2f(0.);var ix=-1;var metre=1.;
 ${table}
 let size=textureDimensions(tex3);
 var value=vec4f(255.,255.,0.,0.);
 var rise=0.;
 if(ix>=0&&size.x==${atlasWidth}u&&pixel<9.*metre){
   let key=textureLoad(tex3,vec2i(ix%${atlasWidth},ix/${atlasWidth}),0);
   if(abs(key.b*255.-(1.+river))<.35){
      let tile=round(key.rg*255.)*${side}.+vec2f(.5,${head}.5);
      let coord=(tile+${cells}.*fract(cell))/vec2f(size);
      value=textureSampleLevel(tex3,edge,coord,0.)*255.;
      rise=clamp(y+key.a*5.1,-.08,.08);
   }
 }
 let signedGap=(value.g-64.)*(1./48.);
 // Use screen derivatives only after reconvergence. Reconstruct a true
 // XZ normal so swash turns around a headland instead of pointing south.
 let dx=dpdx(p);let dz=dpdy(p);
 let gx=dpdx(signedGap);let gz=dpdy(signedGap);
 let grad=vec2f(gx*dz.y-gz*dx.y,dx.x*gz-dz.x*gx);
 let dir=grad*select(-1.,1.,dx.x*dz.y<dx.y*dz.x)*inverseSqrt(max(1e-12,dot(grad,grad)));
 let mask=(1.-smoothstep(.936,2.083,signedGap/mix(1.,1.69,step(2.,metre))))*(1.-smoothstep(2.1,9.,pixel/metre));
 let pier=value.a*(1./255.);
 let reef=value.b*(1./255.);
 let depth=max(0.,(value.r-32.)*(1./64.)+rise);
 let gap=max(0.,signedGap*metre+rise*(1.-pier));
 return TideSurvey(mask*reef,mask*max(0.,1.-reef-pier),mask*pier,mask,gap,depth,metre,dir);
}
fn tideContact(legacy:vec3f,b:TideSurvey)->vec3f{
 let v=select(b.dir,legacy.xy,dot(b.dir,b.dir)<.01);
 return mix(legacy,vec3f(v,b.gap),b.weight);
}
fn tideDepth(baseline:f32,b:TideSurvey)->f32{
 // A vertical piling has no beach. Its underwater footing interrupts the
 // bed and darkens the water, leaving a short capillary collar at the wall.
 let depth=mix(baseline,b.metres,b.reef+b.sand);
 return mix(depth,min(depth,b.metres),b.pier*(1.-smoothstep(2.917,3.396,b.metres)));
}
fn tideBreak(legacy:f32,b:TideSurvey,u:vec4f,v:vec4f,r:vec4f,pixel:f32,p:vec2f,t:f32)->f32{
 ${breakerBody}
}
`;
}

export const bedWGSL = createBedWGSL(surveyLayout);
