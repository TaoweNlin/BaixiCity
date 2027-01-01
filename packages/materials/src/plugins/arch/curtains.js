import { DEFAULT_FITTINGS, createLuminaireTable } from './facade.js';
import { glazingWGSL } from './glazing.js';

// The bay window field is anchored to a facade chart, not projected from
// screen space. Generate one recessed room behind each panel with a finite
// ray / box exit, including the ceiling, side walls, mullions and sunshades.
export function createCurtainWGSL(options = {}) {
  const fittings = options.windowLight?.fittings ?? options.fittings ?? DEFAULT_FITTINGS;
  const luminaireFn =
    options.windowLight?.luminaireTable ??
    options.luminaireTable ??
    ((type) => createLuminaireTable(type, fittings));

  return /* wgsl */ `
${glazingWGSL}
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let chart=i.uv*vec2f(8.,5.);
 let cell=floor(chart);
 let address=round(i.dim.xz*vec2f(11.,14.)+i.instanceColor.rg*111.);
 let key=hashScalar(address+round(i.dim.y*13.));
 let id=hashScalar(cell+address);
 let tenant=hashScalar(vec2f(floor(cell.x*.3333),cell.y+2.41)+address);
 let shadeKey=hashScalar(cell*.736+address+19.811);
 let f=fract(chart);
 let footprint=clamp(fwidth(chart),vec2f(.001),vec2f(1.));
 let fade=1.-smoothstep(.31,.843,max(footprint.x,footprint.y));
 let n=normalize(i.normal);
 let v=normalize(frame.eye.xyz-i.world);
 let side=normalize(cross(vec3f(0.,1.,0.),n)+vec3f(0.,.000001,.0));
 let slope=vec2f(-dot(v,side),-v.y)/max(.204,abs(dot(n,v)));
 let rim=min(f,1.-f);
 let steel=vec2f(.019,.049);
 let pitch=vec2f(clamp((i.dim.x+i.dim.z)/28.,1.24,4.43),3.54);
 let glazing=paneLayers(f,steel,pitch,footprint,id,abs(dot(n,v)));
 let face=smoothstep(steel-.61*footprint,steel+.61*footprint,rim);
 let pane=mix(.782,face.x*face.y,fade);
 let sideSplit=abs(f.x-.5);
 let sash=(1.-smoothstep(.007,.017+footprint.x,sideSplit))*fade;
 let step=select(vec2f(0.),vec2f(1.),slope>vec2f(.0));
 let hit=abs(step-f)/max(abs(slope),vec2f(.0001));
 let t=min(.765,min(hit.x,hit.y));
 let coord=f+slope*t;
 let roofPlane=step.y*select(0.,1.,t==hit.y);
 let high=1.-smoothstep(.013,.041+footprint.y,abs(coord.x-.54));
 let slat=mix(.41,.94,smoothstep(.074,.599,id));
 let lowered=select(.0,smoothstep(slat-.016,slat+.034,f.y),tenant>.41);
 let slatFilter=1.-smoothstep(.016,.054,footprint.y);
 let curtain=mix(.496,.822,.5+.5*cos(f.y*86.)*slatFilter)*lowered;
 let access=1.-clamp(curtain+.819*sash,.0,1.);
 let inside=vec3f(.023,.041,.073)*(1.+tenant)*(.62+t*.496);
 let panel=mix(s.albedo*.519,inside*glazing.through,.343+.219*id);
 let shadow=.819+.153*smoothstep(.0,.152,min(rim.x,rim.y));
 let tint=vec3f(.49,.513,.492)*(.619+.151*id);
 let plate=mix(vec3f(.125,.149,.157),mix(panel,tint,curtain*.283),pane);
 s.albedo=mix(plate,vec3f(.103,.125,.138),sash*.788)*shadow;
 s.ao=mix(.739,.97,pane);
 s.roughness=mix(.445,.141+.067*tenant+glazing.haze,pane*(1.-.516*sash));
 s.metallic=mix(.452,.094,pane);
 let service=select(0.,1.,(u32(cell.y)+u32(key*9.))%13u==0u);
 let nightFloor=hashScalar(address+vec2f(cell.y*7.61,.085));
 let lit=smoothstep(.539+.123*nightFloor,.681+.104*nightFloor,.374*tenant+.626*id)*(1.-service*.978);
 let on=mix(.038,.238,frame.clock.z)+.997*frame.clock.y;
 let fittings=array<vec3f,${fittings.length}>(${luminaireFn('vec3f')});
 let bulbs=fittings[u32(floor(${(fittings.length - 0.001).toFixed(3)}*key))];
 let alternate=mix(vec3f(.422,.742,1.097),vec3f(1.34,.783,.341),smoothstep(.254,.718,shadeKey));
 let fixture=mix(bulbs,alternate,.277+.519*smoothstep(.369,.864,shadeKey));
 let radiance=mix(fixture,vec3f(1.02,.933,.816),.079+.226*tenant);
 let strip=smoothstep(.149,.296,t)*(1.-smoothstep(.47,.67,t));
 let assembly=mix(.366,.928,access)*(.381+.314*coord.y+.314*t);
 let aperture=smoothstep(vec2f(.101,.192)-.53*footprint,vec2f(.101,.192)+.53*footprint,rim);
 let filtered=mix(.49,aperture.x*aperture.y,fade);
 let slit=mix(1.,filtered,smoothstep(34.,173.,length(frame.eye.xyz-i.world)));
 let variation=.635+id*.196+.337*shadeKey;
 let emission=radiance*(assembly+roofPlane*high*strip*2.91*access)*lit*on*pane*(1.-.951*sash)*slit*variation;
 // Shared UV charts also have horizontal end caps. Those are solid slabs.
 let cap=smoothstep(.58,.831,abs(n.y));
 let solid=1.-cap;
 s.normal=normalize(n+solid*pane*(side*glazing.slope.x+vec3f(0.,glazing.slope.y,0.)));
 s.emission=emission*solid*glazing.through;
 s.albedo=mix(s.albedo,vec3f(.093,.129,.151),cap);
 s.roughness=mix(s.roughness,.758,cap);
 s.metallic=mix(s.metallic,.074,cap);
 s.kind=select(11.,0.,cap>.5);
 return sealFrame(s,glazing,solid,vec3f(.289,.339,.374));
}`;
}

export const curtainWGSL = createCurtainWGSL();

export function selectTower(m, options) {
  if (!m?.userData?.curtain) return null;
  const wgsl =
    options?.windowLight || options?.fittings || options?.luminaireTable
      ? createCurtainWGSL(options)
      : curtainWGSL;
  return { id: 'arch.office', wgsl, shade: 2 };
}
