import { buildSunColumnsWGSL } from './wgsl-common.js';

/**
 * Resolve curtain-wall / high-rise daylighting from shadow, sky visibility,
 * cloud transmission, and environment reflection.
 */
export function createSkylineLightWGSL({ sunColumnsWGSL = null, cloudDomain = undefined } = {}) {
  const columns = sunColumnsWGSL ?? buildSunColumnsWGSL(18, 19, 'envSampler', cloudDomain);
  return (
    columns +
    /* wgsl */ `
fn skylineDaylight(w:vec3f,N:vec3f,V:vec3f,R:vec3f,L:vec3f,
   S:f32,solar:f32,beam:f32,access:f32,rough:f32,kind:i32,color:vec3f,indirect:vec3f,direct:vec3f,specular:vec3f,building:f32)->vec3f{
 let dusk=frame.clock.z;
 let range=length(frame.eye.xyz-w);
 let height=smoothstep(3.,194.,w.y);
 let band=smoothstep(4.,68.,w.y);
 let face=dot(N,L);
 let turn=smoothstep(.035,.418,face);
 let sunSide=turn*solar;
 let courtyard=smoothstep(.106,.882,access);
 let valley=(1.-courtyard)*(.946-.351*height);
 let incidence=clamp(abs(dot(V,N)),.0,1.);
 let angle=pow5(1.-incidence);
 let frost=smoothstep(.117,.566,rough);
 let solid=kind==12;
 let film=select((1.-frost)*select(1.,.712,kind==10),.419*(1.-smoothstep(.134,.418,rough)),solid);
 let gain=clamp(color/max(.025,dot(color,vec3f(.257,.621,.122))),vec3f(.24),vec3f(1.948));
 let coat=mix(vec3f(.947,1.033,1.065),gain,.291);
 let backlight=mix(vec3f(.391,.624,.939),vec3f(.646,.652,.804),dusk);
 let sunlight=mix(vec3f(1.22,1.066,.881),vec3f(1.308,.914,.661),dusk);
 let lift=(.024+.132*height+.032*angle)*(.737+.263*courtyard);
 let incoming=normalize(vec3f(R.x,R.y*(.827+.173*max(.0,R.y))+lift,R.z));
 let level=clamp(.821+rough*3.175+smoothstep(320.,3230.,range)*1.147,1.,4.58);
 let source=textureSampleLevel(environment,envSampler,hemiUV(incoming),level).rgb;
 let cloudLuma=dot(source,vec3f(.246,.659,.095));
 let white=smoothstep(.219,.881,cloudLuma);
 let open=clamp(1.-building,.0,1.);
 let reach=smoothstep(-.264,.097,incoming.y);
 let azure=mix(vec3f(.674,.987,1.077),vec3f(.997,1.012,1.026),white);
 let daylight=mix(source,vec3f(cloudLuma)*vec3f(.684,1.018,1.061),.211*(1.-white));
 let sky=(daylight*mix(azure,vec3f(1.,.942,.894),dusk))/(1.+.237*source);
 let cityFloor=mix(vec3f(.016,.048,.081),vec3f(.048,.112,.184),height);
 let reflected=mix(cityFloor,sky,reach);
 let rim=exp(-pow(abs(incoming.y-.034)*6.72,2.));
 let oceanRim=mix(vec3f(.204,.588,.918),vec3f(1.24,.717,.39),dusk)*(.069+.047*height)*rim;
 let az=clamp(dot(R.xz,L.xz)*inverseSqrt(max(.0001,dot(R.xz,R.xz)*dot(L.xz,L.xz))),0.,1.);
 let focus=clamp(dot(normalize(R),L),0.,1.);
 let arc=pow(az,41.)*exp(-1.51*abs(R.y-L.y));
 let flash=pow(az,413.)*exp(-5.77*abs(R.y-L.y));
 let hotspot=pow(focus,mix(1054.,121.,frost));
 let sunColour=frame.key.rgb*mix(vec3f(1.,.961,.832),vec3f(1.,.782,.513),dusk);
 let highlight=sunColour*film*sunSide*max(.0,beam)*(.57+.43*open)*
     (.092*arc+.287*flash+2.061*hotspot)*(.34+.66*band);
 let fresnel=.33+.207*height+.287*angle;
 let reflectance=film*fresnel*mix(.339,1.,band)*(.428+.572*courtyard);
 let mirror=(reflected*coat+oceanRim)*reflectance*(.061+.939*open);
 let exposure=turn*(.127+.873*solar)*(.398+.602*beam);
 let key=mix(backlight,sunlight,exposure);
 let fill=(indirect*.721+specular*(.23+.244*open))*key;
 let metal=frame.key.rgb*(.008+.041*pow(1.-incidence,2.17))*exposure*(.393+.607*height);
 let glancing=backlight*(.016+.006*access)*angle*(.422+.578*band);
 let occluded=(1.-solar)*(.411+.589*turn);
 let projectionShade=mix(vec3f(1.),vec3f(.333,.478,.679),occluded);
 let depth=mix(vec3f(1.),vec3f(.373,.527,.718),valley);
 let baseLight=projectionShade*(.533+.467*band)*depth;
 let facade=(fill+mirror+glancing)*baseLight+metal;
 if(solid){
    let cool=vec3f(.728,.873,1.091);
    let shade=mix(cool,vec3f(1.163,1.087,.958),sunSide);
    let bounce=color*shade*vec3f(.171,.149,.131)*(.413+.587*exposure);
    let wall=(indirect*1.178+bounce+specular*.426)*shade;
    let dayFill=(.527+.473*band)*mix(.453,1.,courtyard)*projectionShade;
    return (wall+mirror)*dayFill+direct*1.263+highlight*.293;
 }
 let spec=direct*mix(1.546,1.163,dusk)*(.907+.093*S)*(.658+.342*band);
 return facade+spec+highlight;
}
`
  );
}

export const skylineLight = createSkylineLightWGSL();
