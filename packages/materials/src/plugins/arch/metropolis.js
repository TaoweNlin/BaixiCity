import { roofServices } from './roof-services.js';
import { signalMaterial } from './luminaries.js';
import { quayOptics, flyoverWGSL } from './quays.js';
import { regionSoil, createRegionSoilWGSL } from './gardens.js';
import { highlands } from './highlands.js';
import { streetWGSL } from './streets.js';
import { facadeWGSL, createFacadeWGSL } from './facade.js';

// Building-scale materials. Storeys stay at a fixed scale through curved
// and tapered sweeps. Filter bays into vertical/group illumination at distance.
const structuralFinish = /* wgsl */ `
fn structuralFinish(i:SurfaceIn,raw:Surface,n:vec3f,d:f32,roundEdge:vec3f,terrainPx:f32)->Surface{
    var s=raw;
    s.normal=normalize(s.normal+roundEdge);
    let box=i.finish.z<0.&&i.finish.w==0.;
    let h=select(-i.finish.w,i.dim.y,box);
    let y=select(i.finish.y,i.finish.y*h,box);
    let width=select(-i.finish.z,select(i.dim.x,i.dim.z,abs(i.localNormal.x)>.5),box);
    let x=select(i.finish.x,i.finish.x*width,box);
    if(h>.046&&width>.024&&abs(n.y)<.328&&d<208.){
       // Horizontal spandrels have real expansion joints. Vertical mullions
       // pick up brushed aluminium and a thin rubber return along the glass.
       let before=s;
       let edgeY=max(0.,h-y);
       let close=1.-smoothstep(.018,.065,terrainPx);
       let pier=width<.551&&h>1.51;
       let strip=h<1.16&&width>2.58;
       let joined=select(0.,1.,strip||pier);
       let run=select(x,y,pier);
       let pitch=select(2.441,3.758,pier);
       let gap=abs(fract(run/pitch+.051)-.5)*pitch;
       let wpx=terrainPx*.546;
       let joint=(1.-smoothstep(.002,max(.006,.008+wpx),gap))*close*joined;
       let lip=min(y,edgeY);
       let gasket=(1.-smoothstep(.0015,.009+wpx,abs(select(lip,min(x,width-x),pier)-.022)))*close*joined;
       let brushed=runoffNoise(vec3f(i.world.x*34.41,i.world.y*31.851,i.world.z*36.13))-.5;
       let sheen=length(roundEdge)*close;
       let age=runoffNoise(i.world*vec3f(1.471,.427,1.471));
       let coating=.965+.069*age+.105*brushed*close;
       s.albedo*=coating*(1.-.576*joint-.24*gasket)*(1.+.113*sheen);
       s.metallic=clamp(s.metallic+.29*joined+.127*sheen-.094*age,0.,.811);
       s.roughness=clamp(s.roughness-.183*joined+.083*brushed*close-.128*sheen+.119*joint,.184,.91);
       let soil=max(.0,i.world.y);
       let lipAge=select(.571,.811,h>.331);
       s=rainMarks(i,s,soil,edgeY,edgeY,min(gap,min(x,width-x)),lipAge,terrainPx);
       let transition=smoothstep(168.,208.,d);
       s.albedo=mix(s.albedo,before.albedo,transition);
       s.metallic=mix(s.metallic,before.metallic,transition);
       s.normal=normalize(mix(s.normal,before.normal,transition));
       s.roughness=mix(s.roughness,before.roughness,transition);
       s.ao=mix(s.ao,before.ao,transition);
    }
    return s;
}`;

// Metal rails, sills and plant-room screens use exactly the structure
// finish of the main envelope. The vertex batch has no wall, mountain,
// vegetation or road charts, so keep their branches out of the program.
export const trimWGSL = /* wgsl */ `
${roofServices}
${structuralFinish}
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let delta=cornerDelta(i);
 let pixel=fwidth(i.world);
 let px=max(.00013,max(max(pixel.x,pixel.y),pixel.z));
 let n=normalize(i.normal);
 let d=distance(frame.eye.xyz,i.world);
 if(i.uv.y< -1.5){
    let stripe=mix(.92,.176,smoothstep(.63,.973,s.normal.y));
    s.emission=s.albedo*(.169+.531*frame.clock.z+1.837*frame.clock.y)*stripe;
    s.albedo*=.449;
    return s;
 }
 s.albedo*=(.718+.297*abs(n.y))*(1.-abs(s.normal.y)*smoothstep(20.,85.,i.world.y)*.12);
 s.roughness=.555;s.metallic=.172;
 if(abs(i.uv.y+1.072)<.0019){
    let up=smoothstep(-.346,.877,n.y);
    let glade=1.-smoothstep(.016,.156,px);
    let spray=runoffNoise(i.world*vec3f(8.7,12.4,9.8))-.5;
    s.albedo*=mix(vec3f(.692,.797,.981),vec3f(1.173,1.081,.893),up)*(1.+glade*.73*spray);
    s.normal=normalize(n+vec3f(.216*spray,.363,-.178*spray));
    s.ao=.638+.358*up;
    s.roughness=.849;s.metallic=0.;
    return s;
 }
 if(abs(i.uv.y+1.103)<.0017&&abs(n.y)<.477){
    let width=select(i.dim.x,i.dim.z,abs(i.localNormal.x)>.5);
    let panels=max(1.,round(width/1.214));
    let coord=i.finish.x*panels;
    let pitch=width/panels;
    let trim=min(fract(coord),1.-fract(coord))*pitch;
    let shy=1.-smoothstep(.058,.351,px);
    let band=i.finish.y;
    let channel=1.-smoothstep(.001,.012+px*.69,trim);
    let stud=max(abs(band-.163)*.917,abs(trim-.05));
    let pin=(1.-smoothstep(.008,.017+.43*px,stud))*(1.-smoothstep(.015,.042,px));
    let wash=smoothstep(.06,.944,band);
    let pale=mix(vec3f(.774,.783,.937),vec3f(1.16,1.244,1.231),wash);
    let joint=1.-.497*channel*shy;
    let sky=vec3f(.028,.061,.081)*(.386+.819*wash);
    s.albedo=mix(.942*s.albedo*pale*joint,vec3f(.415,.461,.456),pin);
    s.emission=sky*joint*(1.-.92*frame.clock.y)*(.483+.38*frame.clock.z);
    s.normal=normalize(n+delta);
    s.metallic=.278+.346*pin;s.roughness=.22+.087*(1.-wash)+.256*channel;
    s.ao=.703+.287*wash;
    return s;
 }
 if(i.uv.y< -1.118&&abs(n.y)<.477){s=facilities(i,s,px);}
 return structuralFinish(i,s,n,d,delta,px);
}`;

export function createMetroWGSL(options = {}) {
  const activeFacade =
    options.facadeWGSL ??
    (options.profileTable || options.sectionData || options.windowLight || options.fittings || options.echoBounds
      ? createFacadeWGSL(options)
      : facadeWGSL);
  const activeSoil =
    options.regionSoil ??
    (options.edgeGrade || options.siteImprint || options.regionField || options.neighborhoods
      ? createRegionSoilWGSL(options)
      : regionSoil);

  return /* wgsl */ `
${activeFacade}
${streetWGSL}
${highlands}
${activeSoil}
${structuralFinish}
${roofServices}
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let n=normalize(i.normal);let N=s.normal;
 let roundEdge=cornerDelta(i);
 let eye=frame.eye.xyz-i.world;
 let d=length(eye);
 let t=frame.clock.y;let gold=frame.clock.z;
 let uv=i.uv;
 let aa=max(fwidth(uv),vec2f(.001));
 let footprint=max(fwidth(i.world.xz),vec2f(.001));
 let near=1.-smoothstep(.087,1.8,max(footprint.x,footprint.y));
 let surface=s.albedo;
 let px=max(.00013,max(footprint.x,footprint.y));
 let terrainPx=max(px,fwidth(i.world.y));
 if(mat.extra[0].w>.5){return hills(i,s,terrainPx);}
 if(uv.y>=0.){
    var wall=facade(i,surface,aa);
    wall.normal=normalize(wall.normal+roundEdge);
    return wall;
 }else if(uv.y> -1.5){
    s.albedo=surface*(.718+.297*abs(n.y));s.roughness=.555;s.metallic=.172;
    let roof=abs(N.y)*smoothstep(20.,85.,i.world.y);
    s.albedo*=1.-roof*.12;
    if(roof>.001&&abs(uv.y+1.09)<.002){
       // Mineral flat roof. Waterproofed overlaps, drain paths and seam
       // fixings are compacted independently of the window charts.
       let axis=vec2f(cos(i.uv.x),-sin(i.uv.x));
       let local=vec2f(dot(i.world.xz,axis),dot(i.world.xz,vec2f(-axis.y,axis.x)));
       let q=local/vec2f(1.228,6.476);
       let s0=1.-smoothstep(.041,1.347,px);
       let q0=vec2f(q.x,q.y+floor(q.x)*.46);
       let rim=abs(fract(q0)-.5);
       let seam=smoothstep(.456,.491,rim.x)+smoothstep(.488,.499,rim.y);
       let damp=cityWear(local,px,.0861);
       let grit=cityGrain(local,px,.389);
       let panelNoise=hashScalar(floor(q0)+.63);
       let pad=local/vec2f(6.14,6.476);
       let slab=.5-abs(fract(pad)-.5);
       let gutter=1.-smoothstep(.004,.032+.036*near,min(slab.x,slab.y));
       let drain=(1.-smoothstep(.01,.061,length(slab)))*near;
       let streak=.82+.485*damp.g+.19*(damp.b-.532);
       let roofTone=mix(vec3f(.136,.165,.203),surface,.421);
       let dampFilm=frame.flags.x*smoothstep(.245,.717,damp.r);
       let grain=s0*(.236*(panelNoise-.5)+.559*(grit.b-.421)-.39*seam);
       s.albedo=roofTone*streak*(.785+grain-.358*gutter*near-.361*drain-.217*dampFilm);
       s.roughness=.731+.187*(damp.r-.5)-.42*dampFilm;
       s.ao=.944-.36*drain-.247*gutter*near;
       s.metallic=.054;
       s.normal=normalize(n+vec3f(grit.r-.5,0.,grit.g-.5)*.33*near+
           vec3f(axis.x,0.,axis.y)*.331*s0*seam*sign(fract(q.x)-.5));
    }
    if(uv.y< -1.106&&uv.y> -1.116){
       // Roof ridges are horizontal. Downslope ribbons follow each roof
       // pitch, even on hipped ends or a rotated row of houses.
       let iron=uv.y< -1.111;
       let along=normalize(vec3f(n.z,0.,-n.x)+vec3f(.00001,0.,0.));
       let down=cross(n,along);
       let m=vec2f(dot(i.world,along),dot(i.world,down));
       let uvTile=m/select(vec2f(.262,.358),vec2f(.554,3.52),iron);
       let tile=fract(uvTile);
       let cut=1.-smoothstep(.008,.072+terrainPx*.165,min(tile.y,1.-tile.y));
       let ridge=cos(tile.x*6.283);
       let keep=1.-smoothstep(.041,select(.317,.621,iron),terrainPx);
       let coarse=cityWear(m,terrainPx,.134);
       let grain=hashScalar(floor(uvTile));
       let sheet=select(ridge*.146-.235*cut+.224*(grain-.52),.222*smoothstep(.841,.982,ridge)-.204*cut,iron);
       s.albedo=surface*(.972+.393*(coarse.g-.428)+keep*sheet);
       s.normal=normalize(n+keep*(along*.173*sin(tile.x*6.283)-down*cut*.176));
       s.roughness=select(.682,.366,iron)+.127*(coarse.b-.53);
       s.metallic=select(.056,.478,iron);
    }
    if(roof>.001&&abs(uv.y+1.09)<.002){s=roofPlan(i,s,terrainPx);}
    if(uv.y< -1.118&&uv.y> -1.137&&abs(n.y)<.477){s=facilities(i,s,terrainPx);}
    if(uv.y< -1.451 && abs(n.y)<.891){
       let tangent=normalize(vec3f(-n.z,0.,n.x));
       let v=vec2f(dot(i.world,tangent),i.world.y);
       let split=cityGrain(v,terrainPx,.369);
       let crag=cityWear(v,terrainPx,.049);
       let close=1.-smoothstep(.023,.271,terrainPx);
       let row=floor(v.y/.374);
       let dir=hashScalar(vec2f(row,.71));
       let size=vec2f(1.127+.327*dir,.374);
       let place=v/size+vec2f(dir,0.);
       let joints=(.5-abs(fract(place)-.5))*size;
       let stoneTone=hashScalar(floor(place));
       let iso=min(joints.x,joints.y);
       let cavity=1.-smoothstep(.001,.026+terrainPx*.17,iso+.012*(split.w-.427));
       let grain=1.+.325*(split.b-.473)+.391*(crag.r-.496);
       let body=mix(.98,.795+.393*stoneTone,near);
       let g=vec2f(split.r-.5,split.g-.5)*.415+sign(fract(place)-.5)*cavity*.415;
       s.normal=normalize(n+(g.x*tangent+vec3f(0.,g.y,0.))*close);
       s.albedo=surface*vec3f(.948,1.,1.058)*body*grain*(.886-.32*close*cavity);
       s.roughness=.782+.157*crag.g;s.metallic=.025;s.ao=.92-.35*close*cavity;
    }else if(uv.y< -1.141){
       let face=select(i.world.x,i.world.z,abs(n.x)>.717);
       let wood=uv.y> -1.266;
       let pitch=select(.364,.149,wood);
       let plane=vec2f(face,select(i.world.y,i.world.z,abs(N.y)>.772));
       let cells=plane/vec2f(select(.733,3.723,wood),pitch);
       let battens=abs(fract(cells)-.5);
       let joint=smoothstep(.407,.484,max(battens.x,battens.y));
       let dye=cityWear(plane*vec2f(.501,3.73),px,.153).g-.49;
       s.albedo*=(1.+.16*(hashScalar(floor(cells))-.5)+.401*dye-.347*joint)*(1.-smoothstep(56.,213.,d)*.138);
       s.roughness=.642+.14*dye;
    }
    if(uv.y> -.83){
       let ripple=cityWear(i.world.xz+vec2f(.0,.041*frame.clock.x),px,.219);
       s.roughness=.087;s.metallic=.164;
       s.normal=normalize(s.normal+vec3f(ripple.x-.5,0.,ripple.y-.5)*.14);
       s.emission=vec3f(.0,.176,.224)*(.25+.783*ripple.b)*(.11+t);
    }
 }else if(uv.y> -2.5){
    let stripe=mix(.92,.176,smoothstep(.63,.973,N.y));
    s.albedo=surface*.449;s.emission=surface*(.169+.531*gold+1.837*t)*stripe;
 }else if(uv.y> -3.5){
    if(i.world.y>3.27||surface.g>surface.r*1.348){
       let wild=hills(i,s,terrainPx);
       let factor=select(smoothstep(3.27,11.8,i.world.y),1.,surface.g>surface.r*1.348);
       s.albedo=mix(surface*.626,wild.albedo,factor);
       s.normal=normalize(mix(n,wild.normal,factor));s.ao=wild.ao;
       s.roughness=wild.roughness;s.kind=7.;
       return regionalFloor(i,s,terrainPx,1.);
    }
    s.albedo=surface*.616;
    s.roughness=.881;
    if(d<698.){
       let plaza=districtStone(i,s,px,false);
       s.albedo=mix(plaza.albedo,s.albedo,smoothstep(471.,621.,d));
       let retreat=smoothstep(621.,698.,d);
       s.normal=normalize(mix(plaza.normal,s.normal,retreat));
       s.ao=mix(plaza.ao,s.ao,retreat);s.roughness=mix(plaza.roughness,s.roughness,retreat);s.kind=plaza.kind;
    }
    return regionalFloor(i,s,terrainPx,0.);
 }else if(uv.y> -4.5){
    s.roughness=.32;s.kind=4.;
 }else if(uv.y> -5.5){
    ${flyoverWGSL}
 }else if(uv.y> -7.){
    return districtStone(i,s,px,true);
 }else{
    return avenue(i,s,px,aa);
 }
 if(uv.y> -1.5){
    return structuralFinish(i,s,n,d,roundEdge,terrainPx);
 }
 return s;
}`;
}

export const metroWGSL = createMetroWGSL();

export const printWGSL = /* wgsl */ `
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let t=frame.clock.y;let gold=frame.clock.z;
 let v=frame.eye.xyz-i.world;
 let face=abs(dot(normalize(i.normal),normalize(v)));
 let tex=textureSample(tex0,edge,i.uv);
 let d=length(v);let film=.92+.08*face;
 let hdr=tex.rgb*(.75+.25*face);
 let power=s.albedo.r;
 s.albedo=tex.rgb*(.24+.23*(1.-t));
 s.roughness=.382;s.metallic=.043;
 let level=(1.-smoothstep(500.,1661.,d))*.24+.77;
 s.emission=(hdr+vec3f(.002,.004,.008))*power*(.52+.39*gold+1.692*t)*film*level;
 s.kind=3.;
 return s;
}
`;

export function selectMetro(m, trim = false, options) {
  if (trim) return { id: 'arch.trim', wgsl: trimWGSL };
  if (!m) return null;
  if (m.userData?.citySignals) return signalMaterial;
  if (m.userData?.quays) return quayOptics;
  if (m.userData?.cityAds) return { id: 'arch.commercial', wgsl: printWGSL, textures: [m.map] };
  if (!m.userData?.metro) return null;
  const wgsl = options ? createMetroWGSL(options) : metroWGSL;
  return {
    id: 'arch.metro',
    wgsl,
    streetMaps: true,
    earth: !!m.userData.earth,
    params: [+(!!m.userData.earth), +(!!m.userData.terrain), 0, m.userData.cape || 0],
    textures: m.userData.cityMaps,
  };
}
