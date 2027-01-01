// Stone and asphalt: analytic millimetre bevels in metre coordinates, two
// distinct grain scales and a larger water-retention/tyre field. No per-lot
// bitmaps. The three baked maps are shared across every sidewalk and highway.
import * as T from 'three';
import { matterWGSL, roadRepeat, ringOffsets } from '../../matter.js';

const MODES = Object.freeze({
  aggregate: 1,
  bricks: 2,
  granite: 3,
  sandstone: 4,
  curb: 5,
  fairface: 6,
  concrete: 6,
  guide: 7,
  alert: 8,
  asphalt: 1,
  stone: 3,
  tactile: 8,
  mark: 9,
});

const finishEntry = (label, repeat, tint, baseRough, metal, relief, samples = 512) =>
  Object.freeze({ label, repeat, tint, baseRough, metal, relief, samples });

export const DEFAULT_FINISH_CONFIG = Object.freeze({
  aggregate: finishEntry('basalt asphalt', 2.8, 0x63646e, 0.735, 0.015, 0.0016),
  bricks: finishEntry('interlocking brick', 2.4, 0xc6bcb3, 0.692, 0.013, 0.0078),
  granite: finishEntry('flamed granite', 3.6, 0xbbb9b5, 0.713, 0.014, 0.006),
  facade: finishEntry('facade tile', 1.8, 0xe4e0d9, 0.423, 0.045, 0.0056),
  guide: finishEntry('directional tactile', 0.6, 0xf0be45, 0.59, 0.03, 0.0058, 256),
  alert: finishEntry('warning tactile', 0.6, 0xffbf38, 0.612, 0.03, 0.0059, 256),
  quay: finishEntry('timber deck', 2.16, 0xb57345, 0.552, 0.016, 0.0053),
  fairface: finishEntry('fairface concrete', 3.6, 0xbabdc0, 0.822, 0.016, 0.0045),
  patina: finishEntry('coated steel', 1.45, 0x437568, 0.36, 0.519, 0.00123, 256),
  curb: finishEntry('flamed curb', 1.83, 0xb5aeaa, 0.77, 0.005, 0.0031),
  sandstone: finishEntry('sandstone walkway', 2.88, 0xc0ad94, 0.783, 0.021, 0.0068),
  roof: finishEntry('standing-seam roof', 2.0, 0x4a726d, 0.45, 0.53, 0.017),
});

export const DEFAULT_STREET_LAMP_WGSL = /* wgsl */ `
 if(highway&&road&&i.finish.w>.5){
    let side=i.uv.x*2.;
    let radius=i.finish.w;
    let axis=max(1.,radius-select(1.53,3.134,radius>9.));
    let reach=select(.226,.176,radius>5.9);
    let footprintDelta=vec3f(side+axis,side-axis,abs(side)-3.857)*reach;
    let falloff=exp(-footprintDelta*footprintDelta);
    let beams=dot(i.finish.xyz,falloff);
    let colour=mix(vec3f(1.,.553,.234),vec3f(1.,.704,.426),smoothstep(5.,10.,radius));
    let visibility=smoothstep(37.,123.,d);
    let ink=select(.178,.301,lane)*select(.729,1.,radius>5.84);
    let spill=(ink*beams+.0048)*up*visibility*(1.-.177*film);
    s.emission+=colour*spill*(frame.clock.y+frame.clock.z*.187);
 }`;

export function createPavementWGSL(options = {}) {
  const streetLampWGSL =
    options.roadBeams?.streetLampWGSL ??
    options.streetLampWGSL ??
    (typeof options.roadBeams === 'string' ? options.roadBeams : DEFAULT_STREET_LAMP_WGSL);

  return /* wgsl */ `
${matterWGSL}
fn slabRandom(pos:vec2i,seed:u32)->f32{
 let p=vec2u(pos+vec2i(300000));
 var h=p.x*132163783u+p.y*1942223311u+seed;
 h=(h^(h>>16u))*1768276531u;
 return f32(h^(h>>15u))/4294967296.;
}
fn rainRing(g:vec2f,stepT:f32,seed:u32)->vec2f{
  let id=vec2i(floor(g));
  let p=fract(g)-.5;
  let area=p+(vec2f(slabRandom(id,seed),slabRandom(id,seed+61u))-.5)*.27;
  let age=fract(stepT+slabRandom(id,seed+53u));
  let radius=length(area);
  let q=(radius-age*.301);
  let ripple=sin(113.*q)*exp(-254.*q*q);
  return ripple*area/max(.016,radius)*smoothstep(0.,.07,age)*(1.-smoothstep(.03,1.,age));
}
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let id=i32(mat.extra[0].w+.5);
 let asphalt=id==1;
 let lane=id==9;
 let granite=id==3;
 let wall=id==6;
 let ribs=id==7||id==8;
 let highway=mat.extra[1].w>.5;
 let n=i.normal;
 let ax=abs(n);
 let up=smoothstep(.575,.974,n.y);
 var coord=vec2f(i.world.x,-i.world.z);
 if(ax.x>.71){coord=vec2f(-i.world.z,i.world.y);}
 else if(ax.z>.71){coord=vec2f(i.world.x,i.world.y);}
 if(ribs||mat.extra[1].z>.5){
  let dim=select(i.dim.xy,i.dim.xz,abs(i.localNormal.y)>.89);
  coord=i.uv*dim;
 }
 let d=distance(frame.eye.xyz,i.world);
 let close=1.-smoothstep(6.,33.,d);
 let span=max(fwidth(coord),vec2f(.0001));
 let px=max(span.x,span.y);
 let gritVisible=1.-smoothstep(.0023,.014,px);
 let sandVisible=1.-smoothstep(.00053,.0042,px);
 let warm=mat.extra[0].rgb;
 s.albedo*=warm;
 let road=asphalt||lane;
 // A stationary field in world space holds water even as paving rotates.
 let scaleA=mat2x2f(vec2f(.835,.550),vec2f(-.550,.835));
 let macroUV=scaleA*vec2f(i.world.x+.217*i.world.y,i.world.z)*.05184;
 let stain=textureSample(tex2,rep,macroUV);
 let local=textureSample(tex2,rep,coord*.16791+stain.gb*.007);
 let q=textureSample(tex2,rep,coord*.03916+vec2f(.14,.57));
 // Use the same gently warped chart for colour, height and slope.
 // Keep the UV continuous across the slab grid and sector boundaries.
 let baseCoord=coord+.061*(q.rg-.5)+.021*(stain.gr-.5);
 let basic=baseCoord*select(.9519,${roadRepeat.coarse},road);
 let a=textureSample(tex0,rep,basic);
 let nA=textureSample(tex1,rep,basic);
 let tight=scaleA*baseCoord*${roadRepeat.fine}+vec2f(.731,.219);
 let fine=textureSample(tex0,rep,tight);
 let nB=textureSample(tex1,rep,tight);
 var ao=nA.b*mix(1.,nB.b,.43*sandVisible);
 let coarseSlope=(nA.rg*2.-1.)*select(.226,.889,road);
 let fineSlope=transpose(scaleA)*(nB.rg*2.-1.)*select(.194,.483,road);
 var slope=coarseSlope*(.47+.53*gritVisible)+fineSlope*(.29+.71*sandVisible);
 let value=(a.g-.434);let micro=fine.g-.434;
 let tone=stain.x-.48;
 let marks=.673*(local.g-.512)+.328*(stain.g-.495);
 let pores=(1.-smoothstep(.219,.366,fine.x))*sandVisible;
 var basin=.0;
 var rutNormal=vec3f(0.);
 var grain=vec3f(1.);
 if(road){
   let lateral=select(coord.x,abs(i.uv.x*2.),highway);
   let along=select(coord.y,i.uv.y*2.,highway);
   let parallel=textureSample(tex2,rep,vec2f(lateral*.222,along*.021)).b;
   let band=select(${ringOffsets[0]},${ringOffsets[1]},lateral>${(ringOffsets[0] + ringOffsets[1]) / 2});
   let laneX=i.uv.x*2.-sign(i.uv.x)*band;
   let track=tireProfile(laneX,parallel,fwidth(i.uv.x)*2.)*select(.0,up,highway);
   let tire=(.42*track.x+.58*track.y)*(.631+.718*stain.y);
   let binder=.453*marks+.367*tone+.166*(parallel-.529)+.137*(q.x-.5);
   let crack=max(stain.a*(.46+.454*q.x),local.a*smoothstep(.497,.651,q.x));
   let stoneFace=smoothstep(.446,.671,a.r)*gritVisible;
   let quartz=stoneFace*smoothstep(.516,.682,a.g);
   let pebbleTone=(.18+.176*stoneFace)*(a.w-.52);
   let oxidized=.961+.187*marks+.074*(q.x-.49);
   let variation=clamp(1.+value*1.371+micro*.57+binder-tire*.16-crack*.301-.17*pores+.151*quartz,.382,1.756);
   grain=vec3f(1.+pebbleTone,1.,1.-pebbleTone)*variation;
   // The metre chart is world anchored. A tyre rut has to turn with the
   // road instead. Its shallow cross slope is applied after tangentNormal.
   slope*=1.-.312*tire;
   if(lane){
     let wear=smoothstep(.68,.923,.467*(1.-a.g)+.533*local.y);
     let grey=vec3f(.081,.079,.092);
     s.albedo=mix(s.albedo,grey,wear*.823);
     grain=vec3f(.958+.398*value+.133*marks);
     slope*=.669;
   }
   // Sun bleaches the crown of coastal roads. Tyre contact polishes
   // paired tracks through the fine, salt-grey basalt aggregate.
   if(mat.extra[1].x>.5&&asphalt){
      let shoulder=smoothstep(10.715,11.68,lateral);
      let roll=track.y;
      let median=1.-smoothstep(1.211,1.73,lateral);
      let zNoise=textureSample(tex2,rep,vec2f(lateral*.047,along*.0069)).r;
      let closeGrain=1.-smoothstep(5.,19.,d);
      let seam=abs(fract((along+zNoise*.447)/18.47)-.5)*18.47;
      let saw=1.-smoothstep(.01,.052+min(.319,d*.00171),seam);
      let stone=clamp(1.+.51*value+.66*micro+.727*(stain.g-.51)+.599*(q.r-.5)+.256*(zNoise-.5),.68,1.391);
      let bleached=vec3f(1.077,1.014,.944)*stone;
      grain*=bleached*(1.-.144*roll-.193*median-.29*shoulder-.077*saw);
      grain+=vec3f(.066)*closeGrain*smoothstep(.613,.864,fine.r);
      slope*=1.129;
   }
   s.albedo*=grain*oxidized;
   s.roughness=clamp(a.b+.034+marks*.144+tone*.176+.117*micro-.097*tire-.055*track.x-.051*quartz+.092*crack-.061*fine.r,.355,.956);
   basin=(.5-a.r)*.231+.084*track.y+.083*crack;
   ao*=1.-.165*crack;
   // Positive gradient points across the ribbon even in a hairpin.
   if(highway){
     let lateralDir=tangentNormal(i,i.uv,vec3f(1.,0.,.0001));
     rutNormal=lateralDir*(track.z*.035);
   }
 }else{
   // Every paving unit has a slight shade and finish variation. No
   // repeated image of a whole tiled pavement, even at high camera angles.
   var size=vec2f(.6,.45);
   if(id==2){size=vec2f(.312,.156);}
   if(id==4){size=vec2f(.634,.321);}
   if(id==5){size=vec2f(.914,.179);}
   if(wall){size=select(vec2f(.9,1.8),vec2f(2.4,3.6),up>.59);}
   if(ribs){size=vec2f(.302);}
   let shift=select(.0,.5,((id==2||id==4)&&i32(floor(coord.y/size.y))%2!=0));
   let UV=coord/size+vec2f(shift,0.);
   let index=vec2i(floor(UV));
   let tileShade=slabRandom(index,723u)-.5;
   let alloy=slabRandom(index,923u)-.5;
   let t=fract(UV);
   let aa=max(.00027,.43*px);
   let edges=min(t,1.-t)*size;
   let nick=(a.r-.444)*.0036+(local.y-.47)*.0014;
   let gap=max(.0006,select(select(.0026,.00175,granite),.0016,wall)+nick*gritVisible);
   let chamfer=select(.0039,.0027,granite||wall);
   let fade=1.-smoothstep(.007,.041,aa);
   let coverage=paverGap(edges,gap,size,span);
   let shaped=paverSlope(edges,gap,chamfer,t,span);
   let cut=select(1.,.0,id==5);
   let seam=(coverage.x+coverage.y-coverage.x*coverage.y)*cut;
   let bevel=min(1.,length(shaped))*cut;
   slope+=shaped*cut*.653;
   let distinct=1.-smoothstep(.129,.94,max(span.x/size.x,span.y/size.y));
   let mottling=.241*tone+.183*marks+.107*(q.y-.5);
   let dust=.086*pores+.129*stain.a;
   let pits=smoothstep(.348,.494,.593-a.r);
   let erosion=1.-.29*pits;
   let pigment=vec3f(1.)+select(.058,.125,id==2)*alloy*vec3f(1.,-.22,-.986)*distinct;
   let v=max(.26,1.+.757*value+.544*micro+mottling-dust+.154*tileShade*distinct);
   grain=vec3f(v*erosion)*pigment;
   s.roughness=clamp(.7+.166*marks+.159*value+.231*micro+.165*tileShade*distinct+.059*seam,.417,.921);
   if(granite){
     // Honed grey stone. Pale feldspar has a smooth cut face, while
     // mica inclusions break the sheen and sit just below the surface.
     let crystal=smoothstep(.463,.612,a.r)*gritVisible;
     let mica=(1.-smoothstep(.392,.485,a.w))*crystal;
     let quartz=smoothstep(.508,.683,a.g)*crystal;
     let polish=clamp(.55+.46*tileShade*distinct+.36*marks,0.,1.);
     let mineral=quartz*.264-mica*.471;
     grain=grain*vec3f(.999,1.002,1.019)*(1.+mineral+.034*(q.g-.5));
     s.roughness=clamp(.658-.244*polish+.105*mica-.079*quartz+.174*seam+.094*pores,.293,.889);
     slope*=1.-.433*polish+.169*mica;
     ao*=1.-.083*mica;
   }
   let joint=vec3f(.118,.115,.111)*(1.+.67*local.g-.31);
   s.albedo=mix(s.albedo*grain,joint,seam*.722);
   s.albedo*=1.+.077*bevel;
   basin=seam*.118-.114*tileShade*distinct+.073*pores;
   ao*=1.-.461*seam;
   if(wall){
    // Tie sockets are present on formed vertical faces only. The lip,
    // core and shallow relief share one metric distance and one filter.
    let off=(fract(coord/.45)-.5)*.45;
    let holes=length(off);
    let mask=fade*(1.-smoothstep(.32,.74,ax.y));
    let tie=(1.-smoothstep(.009-aa,.013+aa,holes))*mask;
    let rim=(1.-smoothstep(.001,.0036+aa,abs(holes-.012)))*mask;
    let bughole=(1.-smoothstep(.258,.337,a.r))*gritVisible;
    let board=(local.b-.5)*(.113+.083*distinct);
    s.albedo*=1.+board-.432*tie-.235*bughole+.079*rim;
    s.roughness=clamp(.786+.122*marks+.083*bughole+.08*seam+.083*tie-.06*rim,.51,.961);
    ao*=1.-.292*tie-.144*bughole;
    slope-=off/max(.001,holes)*rim*.372;
   }
   if(ribs){
    let unit=fract(t*6.)-.5;
    let pad=abs(unit.y)-.163;
    let end=(abs(t.x-.5)-.389)*6.;
    let d0=select(length(unit)-.24,max(pad,end),id==7)*.0503;
    let bump=1.-smoothstep(-.0011-aa,.0027+aa,d0);
    let edgeRim=(1.-smoothstep(.0,aa+.0034,abs(d0)))*(1.-smoothstep(.004,.022,aa));
    let normalPad=select(vec2f(0.,sign(unit.y)),vec2f(sign(t.x-.5),.0),end>pad);
    let gradient=select(unit/max(.003,length(unit)),normalPad,id==7);
    slope+=gradient*edgeRim*.784;
    s.albedo*=vec3f(.925+.113*bump+.038*bevel);
    s.roughness-=bump*.175;basin-=.126*bump;
   }
 }
 // Capillary film collects in the joints first. Water smooths the finest
 // normals but leaves larger-scale changes intact. A dried surface retains
 // porosity and the distinct reflective shape of the original aggregate.
 let exposed=select(1.,.097,frame.weather.y>.001&&shelterHeight(i.world.xz)>i.world.y+.887);
 let wet=frame.flags.x*exposed;
 let puddleField=stain.x*.738+q.x*.539+local.g*.182- .763+basin;
 let pool=smoothstep(.18,.52,puddleField+wet*.596-.109)*up;
 let film=clamp(up*(wet*.529+pool*.692),.0,1.);
 let fresnel=film*film;
 let specWet=select(.174,.113,asphalt||lane)*(1.-.396*frame.weather.y);
 s.albedo*=mix(vec3f(1.),vec3f(.482,.533,.586),film);
 // Preserve part of the unresolved normal variance in the specular lobe.
 let variance=select(.007,.017,road)*(1.-gritVisible)+.004*(1.-sandVisible);
 s.roughness=mix(sqrt(min(1.,s.roughness*s.roughness+variance)),specWet+.086*local.y,fresnel);
 s.ao=ao;
 s.metallic=.012;
 let bumpy=vec3f(slope*mix(1.,.125,fresnel)*(.351+.649*close),1.);
 s.normal=normalize(tangentNormal(i,coord,normalize(bumpy))+rutNormal*(1.-.691*fresnel));
 if(frame.weather.x>.001&&up>.71&&exposed>.5){
   let flick=rainRing(i.world.xz*1.467,frame.clock.x*1.509,1487u)+
     .719*rainRing(i.world.xz*2.876+17.861,frame.clock.x*2.013,35269u);
   let amp=(1.-smoothstep(6.,18.,distance(i.world,frame.eye.xyz)))*min(1.,film*1.371);
   s.normal=normalize(s.normal+vec3f(flick.x,.0,flick.y)*frame.weather.x*amp*.128);
 }
 ${streetLampWGSL}
 if(film>.711){s.kind=6.;}
 return s;
}`;
}

export const paveWGSL = createPavementWGSL();

const defaultCache = new WeakMap();

export function createMineralSelector(options = {}) {
  const finishes = options.finishConfig?.finishes ?? options.finishConfig ?? DEFAULT_FINISH_CONFIG;
  const wgsl =
    options.roadBeams || options.streetLampWGSL ? createPavementWGSL(options) : paveWGSL;
  const registered = new WeakMap();

  return function selectMineralConfigured(m) {
    if (!m) return null;
    if (registered.has(m)) return registered.get(m);
    const name = m.userData?.finish || m.userData?.surface || m.name || '';
    const mode = MODES[name] ?? (name === 'road / stripe' ? 9 : 0);
    if (!mode) {
      registered.set(m, null);
      return null;
    }
    const highway = typeof m.name === 'string' && m.name.startsWith('road / ');
    const finishKey = m.userData?.finish;
    const tintHex = finishKey && finishes[finishKey] ? finishes[finishKey].tint : 0xffffff;
    const tint = new T.Color(tintHex);
    if (mode === 1) tint.multiplyScalar(0.874);
    if (mode === 2) tint.lerp(new T.Color(0xaba7a1), 0.286);
    if (mode === 3 && finishKey) tint.multiplyScalar(0.91);
    const result = {
      id: 'arch.mineral',
      wgsl,
      mineral: true,
      params: [...tint.toArray(), mode, +(!!m.userData?.seaside), 0, 0, +highway],
    };
    registered.set(m, result);
    return result;
  };
}

export function selectMineral(m, options) {
  if (options) return createMineralSelector(options)(m);
  if (!m) return null;
  if (defaultCache.has(m)) return defaultCache.get(m);
  const name = m.userData?.finish || m.userData?.surface || m.name || '';
  const mode = MODES[name] ?? (name === 'road / stripe' ? 9 : 0);
  if (!mode) {
    defaultCache.set(m, null);
    return null;
  }
  const highway = typeof m.name === 'string' && m.name.startsWith('road / ');
  const finishKey = m.userData?.finish;
  const tintHex =
    finishKey && DEFAULT_FINISH_CONFIG[finishKey] ? DEFAULT_FINISH_CONFIG[finishKey].tint : 0xffffff;
  const tint = new T.Color(tintHex);
  if (mode === 1) tint.multiplyScalar(0.874);
  if (mode === 2) tint.lerp(new T.Color(0xaba7a1), 0.286);
  if (mode === 3 && finishKey) tint.multiplyScalar(0.91);
  const result = {
    id: 'arch.mineral',
    wgsl: paveWGSL,
    mineral: true,
    params: [...tint.toArray(), mode, +(!!m.userData?.seaside), 0, 0, +highway],
  };
  defaultCache.set(m, result);
  return result;
}
