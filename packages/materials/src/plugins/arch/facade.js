import { glazingWGSL } from './glazing.js';

// Default generic architectural facade profile table (40 entries).
// Columns: [bayWidth, floorPitch, halfJamb, halfSpandrel, frameHex, sillHex, wallHex, glazeHex, transmission, serviceInterval]
export const DEFAULT_PROFILES = Object.freeze([
  [3.18, 3.78, 0.029, 0.079, 0x78949f, 0xb8c4c6, 0x687e8a, 0x80c2e3, 0.93, 15],
  [3.52, 3.74, 0.021, 0.173, 0x313b45, 0x8c9293, 0x30414c, 0x97afc6, 0.52, 12],
  [2.72, 3.86, 0.076, 0.061, 0x304c55, 0x669693, 0x386165, 0x77c4bf, 0.67, 16],
  [2.41, 3.56, 0.152, 0.174, 0xa8937a, 0xe0d8c6, 0xe0c395, 0x9dbece, 0.63, 13],
  [2.88, 3.26, 0.116, 0.148, 0xbab4ac, 0x9c9688, 0xdfcfb2, 0xa0b1bf, 0.51, 16],
  [2.04, 3.31, 0.173, 0.199, 0x844938, 0xd29a6e, 0xbc6640, 0x8eafc2, 0.42, 13],
  [3.63, 3.94, 0.045, 0.118, 0x76614a, 0xc39864, 0x916446, 0xefbc83, 0.68, 17],
  [2.47, 3.71, 0.066, 0.128, 0x29323a, 0x5b737e, 0x384152, 0x8ca6b8, 0.43, 11],
  [3.16, 4.01, 0.029, 0.067, 0x424753, 0x9fa7aa, 0x4e5154, 0x99bbd0, 0.66, 17],
  [2.62, 4.08, 0.078, 0.113, 0xc6b898, 0xe2d8be, 0xd3bd9c, 0xb5cede, 0.67, 16],
  [3.01, 3.48, 0.027, 0.207, 0x889097, 0xe0e2e2, 0xd5d4ce, 0x7ca5c3, 0.49, 13],
  [2.79, 3.58, 0.097, 0.142, 0x48515b, 0x797a74, 0x6a5e58, 0x89b0c1, 0.54, 16],
  [2.38, 3.69, 0.155, 0.103, 0xae785e, 0xdfb586, 0xc7835f, 0xacc1c4, 0.54, 11],
  [3.14, 3.39, 0.054, 0.181, 0x657971, 0xd6d1ba, 0x779990, 0x80d3c0, 0.53, 17],
  [3.49, 3.53, 0.128, 0.178, 0xb89e7b, 0xc6bca5, 0xd2b58d, 0x93a5b6, 0.45, 14],
  [2.83, 4.13, 0.125, 0.046, 0xc3c5be, 0x737975, 0xdfd8c7, 0x8eacc2, 0.54, 18],
  [3.42, 3.86, 0.018, 0.111, 0x367174, 0x90b4b6, 0x407475, 0x57b8b2, 0.87, 12],
  [2.64, 3.27, 0.189, 0.141, 0x9c5339, 0xd59162, 0xc5734d, 0x9fafb3, 0.47, 12],
  [3.23, 3.95, 0.032, 0.086, 0x253346, 0x495365, 0x222d3c, 0x6585ad, 0.35, 15],
  [2.83, 3.61, 0.038, 0.234, 0x84745f, 0xd6c4a1, 0xcaa97c, 0xafb2b3, 0.55, 13],
  [4.09, 4.16, 0.018, 0.052, 0x86acbe, 0xe2f1f2, 0x85acbc, 0x94d8ff, 0.965, 19],
  [3.46, 3.98, 0.032, 0.062, 0x23565f, 0x88d4c6, 0x338780, 0x52d7b4, 0.94, 16],
  [3.85, 4.07, 0.017, 0.038, 0xa79479, 0xffdda1, 0xc4a477, 0xffce94, 0.91, 14],
  [3.27, 3.91, 0.037, 0.092, 0xc1cad5, 0xf1f5ef, 0xc7d2df, 0x75b9d4, 0.817, 17],
  [3.89, 3.85, 0.016, 0.081, 0x293754, 0xa3bce4, 0x33496a, 0x668aca, 0.947, 18],
  [3.08, 3.84, 0.054, 0.071, 0x583f57, 0xd4c4da, 0x8b728d, 0xceaecd, 0.745, 13],
  [3.37, 3.64, 0.061, 0.149, 0xbbbda4, 0xffebc6, 0xe1d8b4, 0x7dc9c4, 0.687, 11],
  [4.21, 4.09, 0.024, 0.042, 0x35485a, 0x7596ae, 0x617483, 0x84b0d3, 0.872, 14],
  [3.98, 3.22, 0.154, 0.183, 0xf0dfc4, 0xffefdc, 0xe6d4b9, 0x759cb3, 0.48, 14],
  [3.52, 3.19, 0.212, 0.191, 0xb26a53, 0xffddb0, 0xf2bd95, 0x7aaeb6, 0.49, 13],
  [2.79, 3.51, 0.192, 0.191, 0x613c36, 0xebc59a, 0xb45a42, 0x7f9fa9, 0.44, 12],
  [2.67, 3.94, 0.239, 0.114, 0xe4c49b, 0xfff0cd, 0xe4be87, 0x91a6bf, 0.55, 16],
  [3.75, 4.14, 0.197, 0.177, 0xe0e5df, 0xf6f8ed, 0xe6e7e2, 0x79a8bc, 0.56, 18],
  [4.27, 4.11, 0.119, 0.243, 0x417476, 0x9dd2c7, 0x5a9c9e, 0x6093a1, 0.52, 14],
  [3.42, 3.66, 0.219, 0.157, 0x834e3b, 0xf8c789, 0xc07452, 0x87a4a9, 0.49, 12],
  [3.76, 3.41, 0.108, 0.164, 0xe6eeed, 0xffedd1, 0xf7f6ee, 0x7cc3c1, 0.55, 14],
  [3.33, 3.29, 0.189, 0.188, 0x6e908c, 0xe4f2e2, 0xb0d1c0, 0x719cb6, 0.46, 14],
  [4.52, 4.32, 0.144, 0.268, 0x405466, 0xe5b467, 0x7e99a6, 0x6688a5, 0.52, 15],
  [4.38, 3.96, 0.076, 0.254, 0x546d85, 0xe6edf1, 0xa3b9cf, 0x77a5c9, 0.54, 13],
  [3.21, 3.45, 0.173, 0.164, 0x807463, 0xf4dfbb, 0xe2d6b4, 0x83a6af, 0.53, 15],
]);

// Default linear radiance table for interior window luminaires (16 entries).
export const DEFAULT_FITTINGS = Object.freeze([
  [1.93, 0.482, 0.088],
  [1.65, 0.738, 0.237],
  [1.51, 0.907, 0.544],
  [1.92, 0.624, 0.351],
  [1.73, 0.994, 0.353],
  [1.14, 0.994, 0.807],
  [0.622, 0.911, 1.236],
  [0.271, 0.716, 1.593],
  [0.197, 1.063, 1.147],
  [0.445, 1.073, 0.832],
  [0.684, 0.554, 1.481],
  [1.339, 0.546, 0.746],
  [1.857, 0.349, 0.147],
  [0.231, 0.445, 1.714],
  [0.258, 0.898, 1.433],
  [1.602, 0.755, 0.487],
]);

export const DEFAULT_ECHO_BOUNDS = Object.freeze({
  originX: 4096,
  originZ: 5376,
  sizeX: 9216,
  sizeZ: 6912,
  maxHeight: 637.5,
});

const linearRGB = (v) =>
  [16, 8, 0].map((s) => {
    const u = ((v >>> s) & 255) / 255;
    return u < 0.04045 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4;
  });

export function createLuminaireTable(type = 'vec3f', fittings = DEFAULT_FITTINGS) {
  return fittings.map((c) => `${type}(${c.map((v) => v.toFixed(3)).join(',')})`).join(',');
}

/**
 * Generate the GPU uniform Float32Array for the architectural cladding table.
 * Accepts either an options object (`{ profileTable, sectionData }`) or a raw
 * profile array. Zero-arg calls use `DEFAULT_PROFILES`.
 * @param {object | ReadonlyArray<ReadonlyArray<number>>} [options]
 * @returns {Float32Array}
 */
export function curtainData(options) {
  const table = Array.isArray(options)
    ? options
    : options?.profileTable ?? options?.sectionData ?? DEFAULT_PROFILES;
  const rows = [
    (p) => [p[2], p[3], p[8], p[9]],
    (p) => [p[0], p[1], 0, 0],
    (p) => [...linearRGB(p[6]), 1],
    (p) => [...linearRGB(p[7]), 1],
    (p) => [...linearRGB(p[4]), 1],
    (p) => [...linearRGB(p[5]), 1],
  ];
  return new Float32Array(rows.flatMap((row) => table.flatMap(row)));
}

export function createFacadeWGSL(options = {}) {
  const profileTable = options.profileTable ?? options.sectionData ?? DEFAULT_PROFILES;
  const count = profileTable.length;
  const fittings = options.windowLight?.fittings ?? options.fittings ?? DEFAULT_FITTINGS;
  const luminaireFn =
    options.windowLight?.luminaireTable ??
    options.luminaireTable ??
    ((type) => createLuminaireTable(type, fittings));
  const echo = { ...DEFAULT_ECHO_BOUNDS, ...(options.echoBounds || options.surveyBounds || {}) };

  return /* wgsl */ `
${glazingWGSL}
struct FacadeTable {
 grid:array<vec4f,${count}>,
 dimensions:array<vec4f,${count}>,
 wall:array<vec4f,${count}>,
 glaze:array<vec4f,${count}>,
 frame:array<vec4f,${count}>,
 lintel:array<vec4f,${count}>,
}
@group(1) @binding(10) var<uniform> cladding:FacadeTable;
// Exact footprint integration of an infinite run of bays. A far masonry
// block retains its original window area even when a single sample spans
// multiple floors.
fn bayArea(x:vec2f,d:vec2f)->vec2f{
 let duty=1.-2.*d;
 return floor(x)*duty+clamp(fract(x)-d,vec2f(.0),duty);
}
fn bayCoverage(p:vec2f,halfFrame:vec2f,foot:vec2f)->vec2f{
 return clamp((bayArea(p+.5*foot,halfFrame)-bayArea(p-.5*foot,halfFrame))/foot,vec2f(.0),vec2f(1.));
}
fn grillePulse(t:f32,foot:f32,b:f32)->f32{
 let w=1.-smoothstep(b-foot*.51,b+foot*.51,t);
 return mix(w,2.*b,smoothstep(.262,.84,foot));
}
// Ray-box intersection in local bay coordinates. Side returns, shelf
// displays, office lighting, floor tiles and lowered blinds have different
// projected depth. All vary by the cell beneath the glass, not by the eye.
fn bayInterior(f:vec2f,look:vec2f,slot:vec2f,lod:f32,aa:vec2f,seed:f32,blind:f32,store:bool,flat:bool)->vec3f{
 let uv=.5+(f-.5)*vec2f(.932,.959);
 let deep=select(.388,.497,store);
 let ray=-look*vec2f(deep,deep*.937);
 let span=select(uv,1.-uv,ray>vec2f(.0));
 let ts=span/max(abs(ray),vec2f(.0001));
 let depth=min(1.,min(ts.x,ts.y));
 let hit=clamp(uv+ray*depth,vec2f(.0),vec2f(1.));
 let corner=1.-smoothstep(.91,1.,depth);
 let side=corner*smoothstep(-.08,.08,ts.y-ts.x);
 let lid=corner-side;
 let top=lid*step(.5,hit.y);
 let low=lid-top;
 let direction=select(.0,1.,ray.x>.0);
 let wall=mix(1.-depth,depth,direction);
 let localX=mix(hit.x,wall,side);
 let backUV=clamp(vec2f(.079+.84*localX,.879-.753*hit.y),vec2f(.013),vec2f(.987));
 let texel=textureSampleLevel(tex0,edge,(slot+backUV)*.125,lod).rgb;
 let interior=mix(texel,texel.bgr*.368+vec3f(.048,.044,.039),side*.89);
 let cornerFade=.639+.361*smoothstep(.0,.127,min(min(hit.x,1.-hit.x)+side,min(hit.y,1.-hit.y)+lid));
 let shelf=(.712+.427*seed)*cornerFade;
 let pitch=vec2f(3.,2.);
 let cell=fract(vec2f(hit.x,depth)*pitch);
 let brick=abs(cell-.5);
 let glow=1.-smoothstep(.126,.393,brick.x*1.69+brick.y*.934);
 let grid=max(brick.x,brick.y);
 let width=max(aa.x,aa.y);
 let line=(1.-smoothstep(.033,.146,width))*smoothstep(.473,.490,grid);
 let strip=(1.-smoothstep(.031,.078,brick.y))*(1.-smoothstep(.276,.357,brick.x));
 let downlight=(strip*1.437+glow*.639)*(1.-smoothstep(.064,.214,width));
 let ceiling=vec3f(.215+.078*seed-line*.091)+vec3f(1.,.953,.819)*downlight*select(1.,.409,flat);
 let slab=vec3f(.115,.092,.074)*(.618+.639*depth-.32*line);
 let room=interior*(1.-lid)*shelf+ceiling*top+slab*low;
 let height=select(1.,.901-.667*blind,blind>.499&&!store);
 let roller=smoothstep(height-.037,height+.019,f.y);
 let grain=grillePulse(abs(fract((f.y-look.y*.016)*23.)-.5),aa.y*23.,.136);
 let shade=vec3f(.497,.491,.456)*(.586+.379*seed+.232*grain);
 return mix(room,shade,roller*.784);
}
// The world-height buffer keeps reflections beyond the screen edge.
// Distance to the hit controls the amount of detail that can return.
fn cityEcho(p:vec3f,N:vec3f,R:vec3f,dd:f32,tower:f32)->vec4f{
 let axis=R.xz*inverseSqrt(max(.002,dot(R.xz,R.xz)));
 let rise=R.y*inverseSqrt(max(.035,dot(R.xz,R.xz)));
 let root=p.xz+N.xz*2.66;
 var sample=vec4f(0.);
 var span=3.41;
 var previous=0.;
 var haze=0.;
 var h=p.y;
 var pt=root;
 let origin=vec2f(${echo.originX}.,${echo.originZ}.);
 let citySize=vec2f(${echo.sizeX}.,${echo.sizeZ}.);
 // Sample behind the current face for its own address. A ray can
 // then leave a setback without mistaking its own podium for a tower.
 var owner=vec2f(0.);
 if(tower>.1){
   let behind=textureSampleLevel(tex1,edge,(p.xz-N.xz*3.98+origin)/citySize,0.);
   if(behind.a>.121){owner=behind.gb/behind.a;}
 }
 for(var j=0;j<13;j++){
    h=p.y+rise*span;
    if(h< -3.||h>641.){break;}
    pt=root+axis*span;
    let info=textureSampleLevel(tex1,edge,(pt+origin)/citySize,0.);
    let height=info.x*${echo.maxHeight}/max(.712,info.a);
    let own=tower>.1&&span<83.&&distance(info.gb/max(.001,info.a),owner)<.00253;
    if(height>h+2.5&&height>4.&&!own){
       sample=info;
       haze=(1.-smoothstep(197.,534.,span))*smoothstep(.45,6.3+.011*span,height-h)*smoothstep(.052,.541,info.a);
       break;
    }
    previous=span;
    span=span*1.341+3.285;
 }
 let base=vec3f(.024,.037,.048);
 let sky=mix(vec3f(.339,.427,.503),vec3f(.126,.286,.499),smoothstep(.0,.68,R.y));
 let ground=smoothstep(-.18,.08,R.y);
 var env=mix(base,sky,ground);
 env=mix(env,mix(vec3f(.057,.037,.025),vec3f(.717,.368,.135),ground),frame.clock.z);
 let night=mix(vec3f(.002,.005,.013),vec3f(.004,.012,.032),ground);
 let visible=mix(env,night,frame.clock.y);
 if(haze<.003){return vec4f(visible,.0);}
 // Refine only the visible, nearby hit. Avoid dark rings at coarse LOD
 // boundaries, and derive a stable adjacent floor from the reflected point.
 if(dd>.07||tower>.1){
    for(var i=0;i<2;i++){
      let t=(previous+span)*.5;
      let testHeight=p.y+rise*t;
      let q=root+axis*t;
      let next=textureSampleLevel(tex1,edge,(q+origin)/citySize,0.);
      let same=tower>.1&&t<83.&&distance(next.gb/max(.001,next.a),owner)<.00253;
      if(!same&&next.x*${echo.maxHeight}>max(.715,next.a)*(testHeight+2.5)&&next.x>.0063){span=t;}else{previous=t;}
    }
    pt=root+axis*span;
    h=p.y+rise*span;
 }
 let key=sample.g/max(.001,sample.a);
 let tint=sample.b/max(.001,sample.a);
 let y=max(.0,h);
 let cap=smoothstep(.55,.956,y/max(2.,sample.x*${echo.maxHeight}));
 let facing=max(.0,dot(-axis,frame.sun.xz));
 let gloss=key*.43+.57*tint;
 let wall=mix(vec3f(.071,.121,.193),vec3f(.343,.311,.257),smoothstep(.47,.811,gloss));
 let lit=mix(vec3f(.613,.817,1.118),vec3f(1.476,1.216,.953),min(1.,cap+.462*facing));
 let az=round(tint*255.)*.0490873852;
 let horizontal=vec2f(cos(az),-sin(az));
 let across=vec2f(-horizontal.y,horizontal.x);
 let verticalWall=select(horizontal,across,abs(dot(axis,across))>abs(dot(axis,horizontal)));
 let tangent=vec2f(verticalWall.y,-verticalWall.x);
 let window=vec2f(dot(pt,tangent)*.298+key*8.,y*.2749);
 let suite=hashScalar(floor(window)+floor(key*39.));
 let room=hashScalar(vec2f(floor(window.y),floor(key*178.)));
 let returnEdge=abs(fract(window)-.5);
 let bar=1.-smoothstep(.29,.439,max(returnEdge.x,returnEdge.y));
 let mask=dd*(1.-smoothstep(38.,178.,span));
 let light=clamp(.698+.342*room+.194*suite,.27,1.43);
 let neighbour=wall*lit*(.287+.387*tint)*mix(.811,light*(.397+.77*bar),mask);
 // Sample the azimuthal gradient of the reflected silhouette so the two
 // walls of the same neighbouring tower return different amounts of sun.
 var city=neighbour;
 if(tower>.005){
    let uvCity=(pt+origin)/citySize;
    let ds=vec2f(3.531)/citySize;
    let gx=textureSampleLevel(tex1,edge,uvCity-vec2f(ds.x,0.),0.).r-textureSampleLevel(tex1,edge,uvCity+vec2f(ds.x,0.),0.).r;
    let gz=textureSampleLevel(tex1,edge,uvCity-vec2f(0.,ds.y),0.).r-textureSampleLevel(tex1,edge,uvCity+vec2f(0.,ds.y),0.).r;
    let g=vec2f(gx,gz);
    let outward=g*inverseSqrt(max(.000079,dot(g,g)));
    let day=smoothstep(-.032,.471,dot(outward,frame.sun.xz));
    let cut=smoothstep(.014,.163,length(g));
    let shadow=vec3f(.019,.046,.088)*(.48+.81*cap);
    let pale=vec3f(.33,.395,.434)*frame.key.rgb*.32;
    let outlined=mix(shadow,pale,day*(.47+.54*cap));
    city=mix(city,outlined*(.734+.295*gloss),tower*cut);
 }
 if(tower>.001){
    // Each hit retains the opposing tower's own bearing and glazing family.
    // A continuous bank of suites moves across even disconnected panes.
    let matID=floor(tint*255./32.);
    let hue=fract(matID*.617+.13*key);
    let cool=mix(vec3f(.031,.084,.153),vec3f(.187,.373,.433),smoothstep(.005,.84,key));
    let coat=mix(cool,vec3f(.364,.287,.194),smoothstep(.784,.936,hue));
    let side=dot(verticalWall,frame.sun.xz)*select(1.,-1.,dot(verticalWall,axis)>.0);
    let scatterLight=mix(vec3f(.571,.694,.982),vec3f(1.41,1.153,.926),smoothstep(-.076,.53,side));
    let aperture=.56+.573*bar+.231*room;
    let veil=mix(.948,aperture,smoothstep(.01,.77,dd)*(1.-smoothstep(81.,258.,span)));
    let silhouette=coat*scatterLight*(.342+.566*cap)*veil;
    city=mix(city,silhouette,.812*tower);
 }
 let skyBand=vec3f(.018,.039,.059)*smoothstep(24.,199.,y);
 let reflectedLamp=mix(vec3f(.351,.724,1.435),vec3f(1.806,.663,.213),smoothstep(.315,.656,key));
 let lamp=reflectedLamp*smoothstep(.683,.953,.72*room+.28*suite)*bar;
 let cold=city*.033+lamp*mask*.207;
 let reflection=mix(city+skyBand,cold,frame.clock.y);
 return vec4f(mix(visible,reflection,haze),haze);
}
fn facade(i:SurfaceIn,surface:vec3f,aa:vec2f)->Surface{
 var s=newSurface(i);
 let n=normalize(i.normal);
 let eye=frame.eye.xyz-i.world;
 let d=length(eye);let v=eye/max(.001,d);
 let dusk=frame.clock.z;let t=frame.clock.y;
 let uv=i.uv;
 let c=floor(uv);let f=fract(uv);let rim=min(f,1.-f);
 let styleIndex=floor(uv.x/1536.);
 let code=u32(clamp(styleIndex,0.,${Math.max(0, count - 1)}.));
 let family=floor(uv.x/512.)-3.*styleIndex;
 let home=family==1.;let shop=family==2.;
 let high=round(i.finish.w*8.)*.125;
 let height=max(.0,i.finish.y);
 let top=max(0.,high-height);
 let width=i.finish.z;
 let sides=min(i.finish.x,width-i.finish.x);
 let lot=fract(dot(round(surface*255.)/255.,vec3f(16.78,9.227,25.302)));
 let variant=fract(1.976*lot+.081*high);
 let office=select(1.,0.,home);
 let tall=smoothstep(37.,110.,high);
 let footprint=max(aa.x,aa.y);
 let near=1.-smoothstep(198.,684.,d);
 let broad=1.-smoothstep(.29,.86,footprint);
 let retail=i32(round((i.finish.w-high)*80.))-1;
 let lobby=(shop||retail>=0)&&height<5.991;
 let shape=cladding.grid[code];
 let slit=shape.y;
 let w=shape.x;
 let transparency=shape.z;
 let stone=code==3u||code==5u||code==9u||code==12u||code==15u||code==17u;
 let fins=code==2u||code==6u||code==7u||code==15u;
 let housing=code==28u||code==29u||code==35u||code==36u||code==4u;
 let masonry=code==31u||code==32u||code==39u||code==26u||stone;
 let clay=code==30u||code==34u||code==5u||code==17u;
 let zinc=code==33u||code==37u||code==38u;
 let punched=housing||masonry||clay||zinc||home||code==10u||code==11u||code==13u||code==14u||code==19u;
 let facing=clamp(dot(frame.sun.xyz,n),0.,1.);
 let fa=clamp(aa,vec2f(.001),vec2f(5.));
 let mask=bayCoverage(f,shape.xy,fa);
 let centre=grillePulse(abs(f.x-.5),fa.x,.012);
 let divider=select(.67,.354,home);
 // The mullion begins to disappear before a whole window does. Treat
 // narrow bars and full-height spandrels independently. Preserve the
 // integrated opening area, real silhouettes and occupied night suites.
 let daylight=(1.-t)*(1.-.71*dusk);
 let wallRange=smoothstep(188.,1116.,d)*daylight;
 let mergeX=wallRange*(.186+.733*smoothstep(.065,.598,fa.x));
 let mergeY=wallRange*(.116+.638*smoothstep(.115,.829,fa.y));
 let paneX=mix(max(0.,mask.x-centre*divider),max(0.,1.-2.*w-.024*divider),mergeX);
 let paneY=mix(mask.y,1.-2.*slit,mergeY);
 let aperture=paneX*paneY;
 let axis=vec3f(n.z,0.,-n.x);
 let wingStep=select(4.,3.,code==14u||code==7u);
 let moduleWidth=cladding.dimensions[code].x;
 let motion=i.finish.x*max(1.,round(i.finish.z/moduleWidth))/max(.001,i.finish.z);
 let score=abs(fract(motion/wingStep)-.5);
 let pier=grillePulse(.5-score,fa.x/wingStep,.0345);
 let vertical=select(0.,pier,stone||code==11u||code==14u);
 let gusset=1.-smoothstep(.146,.398,sides);
 let pierWall=clamp(vertical*(1.-mergeX*.779)+gusset*(.629-.329*mergeX),0.,1.);
 let plantPhase=fract((uv.y-3.)/shape.w);
 let startService=smoothstep(.166,1.216,uv.y-3.);
 let plant=grillePulse(abs(plantPhase-.5/shape.w),fa.y/shape.w,.493/shape.w)*startService;
 let service=plant*select(.0,1.,!shop&&high>63.);
 let grille=grillePulse(abs(fract(f.y*9.)-.5),fa.y*9.,.174);
 let bay=cladding.dimensions[code];
 let widthFraction=clamp(i.finish.x/max(.01,width),0.,1.);
 let serviceSide=select(widthFraction,1.-widthFraction,variant>.562);
 let endwall=select(.0,1.-smoothstep(.036,.142,serviceSide),punched);
 let shaftLine=1.-smoothstep(.025,.078,abs(serviceSide-.679));
 let stair=select(.0,shaftLine*smoothstep(11.,19.,width),housing||code==34u||code==39u);
 let glazingCut=1.-clamp(endwall*.98+.8*stair,0.,1.);
 let glass=aperture*(1.-.946*service*(1.-mergeY*.68))*(1.-pierWall*.965)*glazingCut;
 let groupSize=select(1.+floor(variant*3.632),1.,home);
 let suite=vec2f(floor(c.x/groupSize),c.y);
 let roomKey=hashScalar(suite+floor(lot*27.));
 let fixture=hashScalar(c+vec2f(5.,floor(lot*121.)));
 let floorKey=hashScalar(vec2f(c.y,floor(61.*lot+high)));
 let cluster=hashScalar(floor(uv*vec2f(.114,.578)));
 let scatter=hashScalar(vec2f(floor(uv.x*.39),floor(uv.y*.25)));
 let curtain=.15+.68*fixture;
 let bleached=step(.722,roomKey);
 // A fixed electrical fit-out per address, a second one per tenant.
 // Keep the domestic fixtures mixed, but coherent over an office suite.
 s.alpha=1.;
 let address=max(0.,round(i.vertexColor.a*2048.)-1.);
 let fittings=array<vec3f,${fittings.length}>(${luminaireFn('vec3f')});
 let primary=fittings[u32(address)%${fittings.length}u];
 let key=floor(address/${fittings.length}.);
 let nightShift=hashScalar(vec2f(key,.414));
 let houseLight=hashScalar(vec2f(19.1,key));
 let zone=vec2f(floor((c.x+key)*select(.133,.43,home)),floor((c.y+key)*select(.321,.67,home)));
 let tenant=hashScalar(zone+vec2f(.126,key));
 let floorUse=hashScalar(vec2f(c.y,key+6.41));
 let bulb=hashScalar(suite+vec2f(key,.331));
 let accent=select(vec3f(1.81,.666,.191),vec3f(.417,.807,1.352),bulb>.648);
 let ceiling=hashScalar(vec2f(key+81.7,c.y*.573));
 let contrastBulb=select(vec3f(1.553,.834,.381),vec3f(.482,.818,1.319),ceiling>.469);
 let mixed=select(contrastBulb,accent,home);
 let lease=.34*tenant+.46*ceiling+.2*bulb;
 let alternate=select(smoothstep(.56,.83,lease)*.911,smoothstep(.464,.836,bulb)*.937,home);
 // Glass is rarely luminous all the way to the mullions. Opaque floor
 // edges, desks and a recessed ceiling grid occlude most of a distant room.
 let far=smoothstep(193.,1153.,d);
 let neutral=vec3f(.821,.891,1.012);
 let tintMix=mix(.13,.474,smoothstep(.17,.691,nightShift))*(1.-.387*smoothstep(182.,288.,high));
 let lamp=mix(mix(primary,neutral,tintMix),mixed,alternate+.033);
 let shade=vec3f(.881+.214*bulb,1.,1.121-.253*bulb);
 let tone=lamp*shade;
 let schedule=mix(.714,.566,nightShift)-select(0.,.095,home);
 let suiteOcc=select(.165*floorUse+.162*tenant+.427*roomKey+.246*fixture,
                     .061*floorUse+.122*tenant+.483*roomKey+.334*fixture,home);
 let live=smoothstep(schedule-.027,schedule+.048,suiteOcc);
 let usage=hashScalar(c+vec2f(key+31.72,52.648));
 let cleaning=step(.948,usage)*.52*step(.157,floorUse);
 let blinds=hashScalar(c+vec2f(11.382,key));
 let desk=select(.0,.038,home);
 let frost=smoothstep(.603,.959,blinds);
 let closeShade=smoothstep(.273,.892,roomKey);
 let twin=select(1.,2.,!home&&shape.x>.063&&shape.z>.43);
 let jambWidth=clamp(max(w+.038,.102+.043*tenant)+desk,.114,.262);
 let sillWidth=clamp(max(slit+.057,.195+.037*ceiling)+.098*frost,.185,.366);
 let centerY=.052-.112*frost;
 let gap=bayCoverage(f-vec2f(.0,centerY),vec2f(jambWidth,sillWidth),fa);
 let innerPost=grillePulse(abs(f.x-.5),fa.x,.032);
 let lampWidth=mix(.211,.373,fixture)-.037*frost;
 let gleamX=select(.5,mix(.371,.634,blinds),fixture>.403);
 let row=bayCoverage(f-vec2f(gleamX-.5,.174-.176*frost),vec2f(.5-lampWidth,.409+.026*frost),fa);
 let farHalf=bayCoverage(vec2f(fract(f.x*twin),f.y),vec2f(.101,.195),vec2f(fa.x*twin,fa.y));
 let lattice=(1.-.48*innerPost)*mix(1.,farHalf.x,.52*step(1.5,twin));
 let luminous=min(gap.x*gap.y*lattice,glass);
 let fixtureLight=min(row.x*row.y,glass)*(.721+.479*usage);
 let partial=step(.768,usage)*(.159+.213*tenant);
 let door=select(0.,.57,lobby);
 let occupiedMask=max(max(live,cleaning),door);
 let grouped=max(occupiedMask,partial);
 let dimmer=mix(.581,1.161,houseLight);
 let brightness=(.537+.277*ceiling+.37*usage+.178*bulb)*dimmer;
 let front=select(fixture,hashScalar(c+vec2f(11.269,.774)),lobby);
 let apt=select(0.,32.,home);
 let room=select(floor(front*15.99),f32(retail)*4.+(c.x+floor(lot*13.))%4.,retail>=0);
 let k=select(apt+floor(front*select(31.99,15.99,home)),48.+room,lobby);
 let slot=vec2f(k-floor(k*.125)*8.,floor(k*.125));
 let inv=1./max(.209,abs(dot(v,n)));
 let look=vec2f(dot(v,axis),v.y)*inv;
 let lod=clamp(log2(max(.01,footprint*155.)),0.,5.91);
 var inner=vec3f((.277+.139*fixture)*(.682+.572*curtain));
 if(near>.001&&glass>.001){
    let depthRoom=bayInterior(f,look,slot,lod,fa,fixture,roomKey,lobby,home);
    inner=mix(inner,depthRoom,near);
 }
 let hood=select(.064,.13,stone||fins);
 let castX=select(f.x,1.-f.x,dot(axis,frame.sun.xyz)>.0)-w;
 let lap=mix(.116,.223,select(0.,1.,stone));
 let capShadow=1.-smoothstep(-.017,lap,1.-slit-f.y);
 let sideShadow=mix(1.-smoothstep(-.013,hood,castX),.219,mergeX);
 let longRange=tall*(1.-t)*(1.-.826*frame.weather.z)*smoothstep(12.,86.,d);
 let depthLoss=(.154+.122*select(.0,1.,stone||fins))*smoothstep(.046,.871,frame.sun.y)*(.41+.59*facing);
 let returns=mix(1.-.387*max(sideShadow,capShadow)*(.512+facing*.731),.974-longRange*depthLoss,1.-broad);
 let angle=pow(max(0.,1.-abs(dot(n,v))),3.);
 let laminate=paneLayers(f,shape.xy,bay.xy,fa,fixture,abs(dot(n,v)));
 let bowed=axis*laminate.slope.x+vec3f(0.,laminate.slope.y,0.);
 let twist=vec3f(.0042*(fixture-.5),.006*(roomKey-.5),.004*(scatter-.5));
 let panelBend=sin((i.finish.x/max(.1,width)-.5)*3.55);
 let glassTower=longRange*select(1.,.117,punched);
 let lensOffset=glassTower*smoothstep(.21,.63,transparency);
 let reflectionNormal=normalize(n+bowed+twist*(.317+.521*broad)+
                   (axis*.047*panelBend+vec3f(.0,.059*(height/max(high,1.)-.37),.0))*lensOffset);
 let R=reflect(-v,reflectionNormal);
 var bld=vec4f(0.);
 // A solid wall casts a shadow but has no visible glass ray. The small
 // footprint margin keeps the transition continuous at a window opening.
 if(glass>.0001){bld=cityEcho(i.world,n,R,near,longRange);}
 let coating=cladding.glaze[code].rgb;
 let depth=clamp(.593+.347*smoothstep(6.,84.,height)-bld.w*.131,0.,1.);
 let polish=.694+.138*floorKey+.132*fixture+.16*roomKey;
 let material=surface*(.496+variant*.507);
 let coatingHue=mix(sqrt(coating),coating,.383);
 let opaque=mix(material,cladding.wall[code].rgb,.672);
 let brightFrame=mix(vec3f(.129,.176,.227),vec3f(.739,.806,.814),smoothstep(.132,.861,variant));
 let structural=select(mix(opaque,brightFrame,longRange*.297),mix(opaque,cladding.wall[code].rgb,.39),punched);
 let darkBacking=coating*(.026+.081*transparency)*(.794+.314*grouped);
 let glazed=darkBacking*polish+inner*laminate.through*mix(.024,.133,grouped);
 let bars=mix(vec3f(.137,.161,.183),opaque,select(.377,.846,stone));
 let variation=1.+(.057+.167*select(.0,1.,stone))*(scatter-.5)+.072*(floorKey-.5);
 let ribbon=.5-abs(fract((uv.y-3.)/5.)-.5);
 let belt=grillePulse(ribbon,fa.y*.2,.035);
 let style=select(.938,.522,home);
 let jamb=paneY*mix(1.-mask.x,2.*w,mergeX);
 let jambLoss=1.-(.226+.178*select(.0,1.,fins))*jamb;
 let solid=structural*variation*jambLoss*(1.+.369*pierWall-.207*belt);
 let louvre=mix(vec3f(.016,.024,.031),opaque*.461,grille);
 let finishPanel=mix(solid,louvre,service*(1.-pierWall*.845));
 let sill=1.-smoothstep(.008,.024,abs(rim.y-slit-.005));
 let ridge=1.-smoothstep(.008,.023,abs(rim.x-w-.005));
 let trim=min(1.,(sill+ridge)*broad*near*.613+gusset*.246*(1.-.67*mergeX));
 let panels=mix(finishPanel,glazed,glass);
 s.albedo=mix(panels,bars,trim)*mix(1.,returns,glass)*depth;
 s.albedo*=1.-belt*.127*style-.147*(1.-smoothstep(.05,.92,height));
 s.ao=(.786+.18*smoothstep(0.,18.,height))*mix(.831,1.,returns)*(1.-.238*service);
 s.roughness=mix(.523+.191*variant,.113+.078*scatter+.078*bleached,glass);
 s.metallic=mix(select(.182,.025,stone),.261+.154*variant,glass);
 if(d<278.){
    // Fade joints in metre coordinates. A stone pier and a reflective
    // mullion should not share a single, perfectly smooth normal.
    let coord=vec2f(dot(axis,i.world),height);
    let wearLod=clamp(log2(.01+footprint*243.),.0,9.);
    let wear=textureSampleLevel(tex3,rep,coord*vec2f(.115,.049),wearLod);
    let grain=textureSampleLevel(tex2,rep,coord*.588,wearLod).rg-.5;
    let mineral=select(.39,1.,stone||home);
    let taper=(1.-smoothstep(143.,278.,d))*(1.-glass);
    let patina=.298*(wear.r-.5)+.174*(wear.b-.49)-.206*wear.w;
    let shadowLine=(1.-smoothstep(.1,.316,abs(f.y-slit)))*.117;
    s.albedo*=1.+taper*mineral*(patina-shadowLine);
    s.roughness+=taper*mineral*.167*(wear.g-.5);
    s.normal=normalize(n+twist*glass+taper*(axis*grain.x+vec3f(.0,grain.y,.0))*mineral*.489);
 }
 // Stable panel groups, not a single averaged swatch. Clusters dissolve
 // as soon as the footprint exceeds the width of their own facade module.
 let lean=smoothstep(1.,high*.913+1.,height);
 if(longRange>.001){
    let lookThrough=smoothstep(.2,.72,transparency);
    let bayChart=vec2f(motion,uv.y);
    let addressPhase=vec2f(.217*key,houseLight*67.8);
    let column=hashScalar(vec2f(floor(bayChart.x*.276),key));
    let blind=hashScalar(floor((bayChart+addressPhase)*vec2f(.276,.151)));
    let fit=(1.-smoothstep(.891,3.421,footprint))*(1.-.61*mergeX);
    let wing=panelBend;
    let tilt=axis*(wing*.052+(column-.5)*fit*.019);
    let lip=vec3f(0.,.063*(lean-.37)+fit*(blind-.5)*.014,0.);
    s.normal=normalize(s.normal+longRange*glass*lookThrough*(tilt+lip));
    let pitch=mix(.82,1.19,houseLight);
    let blue=mix(vec3f(.663,.921,1.177),vec3f(1.114,.937,.739),smoothstep(.417,.794,nightShift));
    let wash=blue*(.784+.358*lean)*pitch*(1.+((blind-.5)*.211+(column-.5)*.196)*fit);
    s.albedo*=mix(vec3f(1.),wash,longRange*(.314+.655*glass));
    s.roughness=clamp(s.roughness+longRange*glass*(.083*bld.w+.117*(blind-.5)*fit+.064*(1.-houseLight)),.063,.917);
 }
 let slotTint=mix(.211,.945,lean)*(.911+.164*floorKey);
 let ink=select(.162,.374,office>.71);
 let strength=(.351+.791*transparency)*select(1.,.651,lobby);
 let echoGain=mix(1.,mix(.26,1.327,bld.a),longRange);
 let reflected=bld.rgb*coatingHue*(ink+.263*angle+.084*tall)*strength*polish*(.547+slotTint)*echoGain;
 let sun=max(0.,dot(R,frame.sun.xyz));
 let focus=clamp(1.18-3.31*laminate.haze-.182*scatter,.53,1.09);
 let shaft=pow(sun,124.*focus)*(1.412*focus)+pow(sun,28.)*.227;
 let glint=shaft*frame.key.rgb*vec3f(1.,.873,.74)*(.297+transparency*.813)*(1.-.924*t)*(1.-.917*bld.a);
 let midnight=vec3f(.0013,.0049,.0076);
 let ambient=midnight*(.613+1.02*roomKey)+coatingHue*vec3f(.019,.028,.046)*(.16+.354*floorUse+.173*tenant);
 let business=select(1.,.851,home);
 let open=mix(.827,1.237,office)*(.081+.944*brightness)*business;
 let occupied=tone*inner*open*grouped;
 let towerSpeed=.779+.387*smoothstep(.033,.923,variant);
 let contrast=1.-.144*far+.102*tall;
 let shadeOpen=1.-.663*frost;
 let unitArea=select(.106+.71*closeShade,.683,home);
 let gleam=fixtureLight*(1.173+.747*blinds)*select(1.,.337,home);
 let energy=(luminous*unitArea+gleam*(.636+.364*far))*shadeOpen;
 let closeGlass=glass*mix(.094,.069,desk)*(.65+.5*ceiling);
 let paneLight=mix(glass,energy+closeGlass,smoothstep(28.,116.,d));
 let nightLight=occupied*(1.57*contrast*towerSpeed)*paneLight;
 let sunsetLight=occupied*vec3f(1.,.839,.574)*.564*dusk*(1.-.671*far);
 let dayLight=inner*(.019+.118*grouped)*(1.-t);
 let baseLum=select(.0,.966,lobby);
 let entry=mix(vec3f(1.097,.688,.434),vec3f(.631,.863,.988),smoothstep(.457,.687,lot));
 let neighbourTint=mix(vec3f(.748,.896,1.),coatingHue,.368);
 let skylineReturn=bld.rgb*neighbourTint*(.278+.514*lean+.145*angle)*bld.w*(.864+.147*floorKey);
 let buildingReturn=mix(reflected+glint,skylineReturn,longRange);
 s.emission=(buildingReturn*glass+((ambient*t+sunsetLight+dayLight)*glass+nightLight*t)*laminate.through)*returns;
 s.emission+=inner*laminate.through*mix(entry,primary,t*.77)*(.244+dusk*.212+t*.777)*baseLum*glass*returns;
 // A different silhouette at dusk: steer a few downward lamps off the
 // coping onto the facade instead of lighting every office to its edges.
 let spread=1.+top*.136;
 let cone=abs(fract(i.finish.x*.104+.17)-.5)*9.616;
 let wash=smoothstep(.1,1.37,top)*(1.-smoothstep(2.,10.,top))*exp(-cone*cone/(spread*spread));
 let landmark=step(54.,high)*step(.607,houseLight);
 s.emission+=primary*wash*landmark*(.042+.143*(1.-glass))*(t+.357*dusk);
 // A sunlit return on a chamfer should survive a one-pixel footprint
 // without turning the whole tower into a vertical lamp.
 let rimSide=select(i.finish.x,width-i.finish.x,dot(axis,frame.sun.xyz)>.0);
 let coverage=clamp(.226+fa.x*moduleWidth*.542,.226,3.657);
 let sideFlash=(1.-smoothstep(.0,coverage,rimSide))*min(1.,.748/coverage)*smoothstep(5.,19.,width);
 let crownFlash=(1.-smoothstep(.06,1.1+.74*fa.y,top))*.671;
 let rimLight=smoothstep(.079,.462,abs(dot(axis,frame.sun.xyz)))*(.441+.651*houseLight);
 let cornerLight=max(sideFlash*rimLight,crownFlash)*(.092+.235*transparency)*longRange;
 s.emission+=frame.key.rgb*cornerLight*(.417+.583*lean)*(.386+.614*glass);
 // Group small panes by facade exposure. The blue carried over from
 // the sky is a reflection, not an emissive replacement for the sun.
 let unity=wallRange*(.354+.539*max(mergeX,mergeY));
 let bayMean=clamp((1.-w*2.)*(1.-slit*2.),.197,.918);
 let tintMean=mix(opaque,coating*vec3f(.106,.139,.185)+.027,bayMean)*depth;
 s.albedo=mix(s.albedo,tintMean,unity*(.234+.261*tall));
 s.roughness=mix(s.roughness,.477-.216*bayMean,.42*unity);
 s.metallic=mix(s.metallic,.146+.137*bayMean,.38*unity);
 let architectural=longRange*glass;
 s.roughness=mix(s.roughness,.088+.041*scatter+.047*(1.-transparency),architectural*.732);
 s.albedo*=mix(vec3f(1.),vec3f(.421,.594,.679),architectural*.678);
 s.ao*=1.-.213*longRange*(1.-lean);
 if(punched){
   // Recessed openings, not a full sheet of sky on a wall. The main
   // colour reads across the opaque floor plate even from a distant hill.
   let trimColour=cladding.lintel[code].rgb;
   let upright=cladding.frame[code].rgb;
   let columnWidth=1.-smoothstep(.081,.193,min(f.x,1.-f.x));
   let cadence=fract((uv.y-3.)*.25);
   let ledge=1.-smoothstep(.011,.044+min(.043,fa.y*.109),min(cadence,1.-cadence));
   let handrail=grillePulse(abs(f.y-.295),fa.y,.034);
   let airShaft=mix(upright,trimColour,.451+.346*lean);
   let board=mix(1.,.72+.348*smoothstep(.03,.349,f.x),select(.0,1.,code==31u||code==34u));
   let capTone=.88+.226*floorKey+.086*(houseLight-.5);
   let dry=mix(structural,trimColour,select(.047,.141,housing));
   var infill=dry*mix(1.,board*(1.-.189*capShadow)*capTone,broad*.718)*(.847+.153*lean);
   let roomDepth=select(.814,.667,housing||code==34u);
   infill=mix(infill,airShaft,max(stair,endwall)*.832);
   let columnEdge=smoothstep(.04,.88,columnWidth)*broad*(1.-mergeX);
   if(zinc){
      let panel=grillePulse(abs(f.y-.109),fa.y,.017);
      let bead=grillePulse(abs(f.x-.499),fa.x,.011);
      infill=mix(infill,upright,(.311*panel+.18*bead+.135*ledge)*broad);
   }
   if(clay){
      let scale=vec2f(moduleWidth,.91*bay.y);
      let coursing=(vec2f(motion,uv.y)*scale)/vec2f(.318,.112);
      let brick=fract(coursing+vec2f(floor(coursing.y)*.5,.0));
      let joint=1.-smoothstep(.016,.085,min(brick.x,brick.y));
      let fineStone=1.-smoothstep(.011,.044,footprint);
      infill*=1.+fineStone*(.218*(hashScalar(floor(coursing))-.5)+.302*joint-.036);
   }
   if(masonry||code==34u){infill=mix(infill,trimColour,.326*columnEdge+.265*ledge);}
   if(housing){
      let gallery=grillePulse(abs(f.y-.176),fa.y,.106);
      infill=mix(infill,trimColour,clamp(.829*gallery+.39*handrail,0.,1.)*broad);
      infill*=1.-.174*capShadow*broad;
   }
   let panelArea=clamp(glass*(1.-.15*stair),.0,1.);
   let recess=mix(glazed*vec3f(.428,.512,.687),coating*vec3f(.037,.063,.091),.383);
   let casing=mix(infill,recess*roomDepth,panelArea);
   s.albedo=mix(casing,louvre,service*.668)*(.754+.235*lean);
   s.roughness=mix(select(.693,.498,zinc),.169+.072*scatter,panelArea);
   s.metallic=mix(select(.037,.405,zinc),.207,panelArea);
   s.ao=clamp((.778+.176*lean)*(.993-.346*panelArea-.211*service),.252,1.);
   s.emission*=mix(.37,1.,max(t,.832*dusk));
   // Double-track curtains sit behind the sash and travel in opposite
   // directions. Rooms keep their own pull and colour, day and night.
   if((housing||clay||home||code==39u)&&near>.001&&panelArea>.0001){
     let margin=shape.x+.024;
     let shutterWidth=max(.18,1.-2.*margin);
     let du=fa.x/shutterWidth;
     let windowX=(f.x-margin-look.x*.041)/shutterWidth;
     let reveal=.733*step(.287,fixture)*smoothstep(.036,.86,roomKey);
     let drape=abs(windowX-.478-.067*(floorKey-.5));
     let offset=.472-reveal*.532+.044*pow(1.-f.y,2.);
     let voile=smoothstep(offset-du,offset+du+.011,drape)*smoothstep(.06,.161,fixture);
     let repeat=fract((windowX-.017*look.x)*16.3);
     let ridges=(1.-smoothstep(.014,.069,du))*(sin(repeat*6.2832)-.344*cos(12.566*repeat));
     let lining=mix(vec3f(.733,.786,.815),vec3f(.915,.719,.517),smoothstep(.268,.841,houseLight));
     let weave=lining*(.773+.159*ridges+.187*f.y);
     let hot=.547*t+.352*dusk;
     let frameX=grillePulse(abs(f.x-mix(.455,.536,lot)),fa.x,.008);
     let topRail=grillePulse(abs(f.y-(.81-slit)),fa.y,.009)*step(.64,blinds);
     let seal=1.-smoothstep(.006,.019+fa.x,min(abs(rim.x-w),abs(rim.y-slit)));
     let metal=max(seal,max(topRail,frameX));
     let curtainMix=near*panelArea;
     let light=inner*(.087+.076*floorUse);
     let backing=mix(s.albedo,light+.393*s.albedo,.489);
     let reflectedPane=backing*returns+.073*weave;
     let insert=mix(backing,reflectedPane,voile)*(.782+.273*roomKey);
     let reveals=mix(insert,mix(upright,trimColour,.21)*.326,metal);
     s.albedo=mix(s.albedo,reveals,curtainMix*.952);
     let transmission=1.-.337*voile-.593*metal;
     let radiance=weave*(.014+.024*tenant+.183*brightness*hot)*voile*(1.-metal);
     s.emission=mix(s.emission,s.emission*transmission+radiance,curtainMix);
     s.roughness+=curtainMix*(.117*metal+.037*voile);
     s.ao=clamp(s.ao+curtainMix*(.133+.081*voile-.144*seal),.216,1.);
   }
 }
 let paneFit=glazingCut*(1.-service)*(1.-pierWall);
 s.normal=normalize(s.normal+glass*bowed);
 s.roughness=clamp(s.roughness+glass*(laminate.haze-.019),.077,.972);
 s.metallic=mix(s.metallic,.098,glass*transparency*.472);
 s=sealFrame(s,laminate,paneFit,cladding.frame[code].rgb);
 let towerMask=round(7.*bld.a*longRange*clamp(glass*1.72,.0,1.));
 s.kind=select(select(10.,9.,transparency>.576||lobby),12.,punched)+16.*towerMask;
 let storey=cladding.dimensions[code].y;
 let fall=fract(slit-f.y)*storey;
 let wick=abs(rim.x-w)*moduleWidth;
 return rainMarks(i,s,height,top,fall,wick,select(.71,1.,stone||home)*(1.-glass),footprint*storey);
}
`;
}

export function createFacadeModule(options = {}) {
  const profiles = options.profileTable ?? options.sectionData ?? DEFAULT_PROFILES;
  const fittings = options.windowLight?.fittings ?? options.fittings ?? DEFAULT_FITTINGS;
  const luminaireTable = (type = 'vec3f') =>
    options.windowLight?.luminaireTable
      ? options.windowLight.luminaireTable(type)
      : createLuminaireTable(type, fittings);
  const data = () => curtainData({ profileTable: profiles });
  const wgsl = createFacadeWGSL({ ...options, profileTable: profiles, fittings });
  return {
    profiles,
    fittings,
    curtainData: data,
    luminaireTable,
    facadeWGSL: wgsl,
  };
}

export const facadeWGSL = createFacadeWGSL();
