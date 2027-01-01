// The renderer calls this in deform() for mode 4, after instance and
// parent matrices. It is also used for previous positions and shadows.
// UV.y is the non-negative distance along a stem, always zero at the soil.
export const ecologyWind=/* wgsl */`
fn ecologyWind(pos:vec3f,uv:vec2f,time:f32)->vec3f{
 let h=clamp(uv.y,0.,1.);
 let root=h*h*(1.74-.74*h);
 let sea=dot(pos.xz,vec2f(.446,.221))-time*1.683;
 let gust=.5+.5*sin(dot(pos.xz,vec2f(.139,.256))-time*.94);
 let wave=sin(sea)+.36*sin(2.1*sea+.93*pos.z);
 let tip=sin(dot(pos,vec3f(3.83,1.27,4.51))-4.67*time);
 let bend=(.022+.031*gust)*wave+.007*h*tip;
 return vec3f(bend,-.022*abs(bend)*h,bend*.461+.009*sin(sea*1.217))*root;
}
`
export const ecologySurface=/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let tx=textureSample(tex0,edge,i.uv);
 let mapped=select(vec4f(1.),tx,mat.features.x>.5);
 let tip=clamp(i.uv.y,0.,1.);
 let coverage=max(.303,mapped.a);
 let green=1.-smoothstep(.03,.142,s.albedo.r-s.albedo.g);
 let ink=min(vec3f(1.08),mapped.rgb/mix(1.,coverage,.712));
 let grain=step(.739,i.uv.x)*(1.-step(.867,i.uv.x));
 let sheen=vec3f(.981,.964,.913)+vec3f(.06,.069,.084)*tip;
 s.albedo*=ink*mix(vec3f(1.),sheen,green*.784);
 s.albedo*=mix(vec3f(1.),vec3f(.852,1.013,1.091),grain);
 // Do not expose a high-contrast cross where grass cards are viewed
  // almost end-on. Tilted spray geometry converges to the ground cover.
  let sight=frame.eye.xyz-i.world;
  let distanceToCamera=length(sight);
  let slope=abs(sight.y)/max(.001,distanceToCamera);
  let blend=smoothstep(7.,37.,distanceToCamera)*smoothstep(.343,.948,slope);
  let moss=mix(vec3f(.057,.128,.072),vec3f(.123,.239,.108),tip);
  let subsample=smoothstep(11.,29.,distanceToCamera)*smoothstep(.312,.916,slope)*green;
  s.albedo=mix(s.albedo,moss,.552*blend*green)*(1.-.241*subsample);
  s.alpha*=mapped.a;
 let rising=smoothstep(.13,.853,tip);
 // The basal sheath is dense and shadowed. The tapering blades carry
 // the same roughness-encoded optical thickness as the tree canopy.
 let sheath=1.-smoothstep(.024,.337,tip);
 let fibre=1.-smoothstep(.24,.736,ink.g);
 let thickness=clamp(.721+.142*sheath+.091*fibre-.269*rising-.117*(1.-coverage),.268,.962);
 s.normal=normalize(i.normal+vec3f(0.,.297+.196*rising,0.));
 s.ao=clamp(.889+.111*tip-.089*sheath-.026*fibre,.673,1.);
 s.roughness=.61+.256*thickness;
 s.kind=1.;
 return s;
}
`
export const soilWGSL=/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let p=i.world.xz;
 let diagonal=mat2x2f(vec2f(.791,-.612),vec2f(.612,.791))*p;
 let gr1=textureSample(tex0,rep,p*.451).rgb;
 let gr2=textureSample(tex0,rep,diagonal*.163+vec2f(.315,.136)).rgb;
 let gr3=textureSample(tex0,rep,diagonal*1.339).rgb;
 let grain=(gr1*.594+gr2*.292+gr3*.114);
 let gap=1.-smoothstep(.603,.792,grain.g);
 s.albedo*=mix(vec3f(.94,1.014,1.029),vec3f(1.096,.987,.93),smoothstep(.631,.856,gr2.r))*grain*1.314;
 s.ao=.988-.111*gap;
 s.emission=s.albedo*mix(vec3f(.057,.098,.089),vec3f(.046,.059,.074),frame.clock.y);
 let moss=smoothstep(.009,.089,s.albedo.g-s.albedo.r);
 s.roughness=.857+.091*gap;
 s.kind=select(0.,1.,moss>.778);
 s.albedo*=mix(vec3f(1.),vec3f(.781,.778,.803),moss);
 return s;
}
`
import {gardens} from '../../../renderer/native/gardens.js'
export function selectEcology(o,m=o?.material){
 if(m?.name==='ecology.block'&&m.map)
   return {id:'baixi.ecology.imprint',wgsl:gardens,mode:0,shade:7,masks:1,params:[+!!m.bxSlab],streetMaps:true,textures:[m.map,m.bxRegional],transparent:false}
 if(m?.name==='ecology.soil'&&m.map){
   return {id:'baixi.ecology.turf',wgsl:soilWGSL,mode:0,shade:0,masks:1,textures:[m.map],transparent:false}
 }
 if(m?.name!=='ecology.grass')return null
 return {id:'baixi.ecology.blade',wgsl:ecologySurface,mode:4,shade:1,
   masks:m.map?1:0,textures:m.map?[m.map]:[],transparent:false}
}
