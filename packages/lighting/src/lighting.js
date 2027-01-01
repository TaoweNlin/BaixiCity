import * as T from 'three';
import { viewHeader, kernel, set, upload, dispatch } from '@arcforge2/gpu';
import { vectorTools, defaultFoliageLighting, defaultGroundFieldWGSL, buildSunColumnsWGSL } from './wgsl-common.js';
import { tiled as dynamic, maxLights, tile, maxPerTile } from './photometry.js';
import { ltcWGSL, makeLTC } from './ltc.js';
import { aperture } from './penumbra.js';
import { shadowDomain } from './cascade.js';
import { SolarMap, createFarShadeWGSL, resolveSolarProjection } from './solar-map.js';
import { SkyTransfer, createSkyTransferWGSL } from './transfer.js';
import { createReliefWGSL } from './sky-view.js';
import { createUplandLightWGSL } from './landform-light.js';
import { createSkylineLightWGSL } from './skyline-light.js';
import { localShadowFilter } from './local-shadow.js';

const USAGE_BUF = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage : { STORAGE: 0x80 };

export const tileCullingWGSL =
  viewHeader +
  dynamic +
  /* wgsl */ `
@group(0) @binding(1) var<storage,read> lights:Bundle;
@group(0) @binding(2) var<storage,read_write> tiles:array<Tile>;
var<workgroup> pages:array<atomic<u32>,${maxLights / 32}>;
fn intersects(plane:vec3f,c:vec3f,r:f32,beam:vec3f,angular:f32)->bool{
 let d=dot(plane,c);
 if(d< -r){return false;}
 if(angular<=.0||d>.0){return true;}
 let ct=dot(plane,beam);
 let reach=select(ct*angular+sqrt(max(.0,(1.-ct*ct)*(1.-angular*angular))),1.,ct>=angular);
 return d+r*max(.0,reach)>=.0;
}
@compute @workgroup_size(32,1,1)
fn work(@builtin(workgroup_id) g:vec3u,@builtin(local_invocation_index) i:u32){
 let origin=g.xy*edgeSize;
 let bin=binFor(origin);
 let capacity=(lights.n.x+31u)/32u;
 if(i<capacity){atomicStore(&pages[i],0u);}
 workgroupBarrier();
 let size=frame.screen.zw*2.;
 let coeff=vec2f(1./frame.proj[0].x,1./frame.proj[1].y);
 let low=(vec2f(origin)*size-1.)*coeff;
 let high=(vec2f(origin+edgeSize)*size-1.)*coeff;
 let left=normalize(vec3f(1.,0.,low.x));
 let right=normalize(vec3f(-1.,0.,-high.x));
 let top=normalize(vec3f(0.,-1.,low.y));
 let bottom=normalize(vec3f(0.,1.,-high.y));
 for(var j=i;j<lights.n.x;j+=32u){
   let light=lights.value[j];
   let c=(frame.view*vec4f(light.sphere.xyz,1.)).xyz;
   let r=light.sphere.w;
   if(c.z>r){continue;}
   let b=(frame.view*vec4f(light.axis.xyz,0.)).xyz;
   let a=select(light.axis.w,-1.,light.lumens.w>2.5);
   if(!intersects(left,c,r,b,a)||!intersects(right,c,r,b,a)||
      !intersects(top,c,r,b,a)||!intersects(bottom,c,r,b,a)){continue;}
   atomicOr(&pages[j>>5u],1u<<i);
 }
 workgroupBarrier();
 if(i<capacity){
   var at=0u;
   for(var h=0u;h<i;h++){at+=countOneBits(atomicLoad(&pages[h]));}
   var bits=atomicLoad(&pages[i]);
   let end=at+countOneBits(bits);
   if(i+1u==capacity){tiles[bin].count=min(${maxPerTile}u,end);}
   while(bits>0u&&at<${maxPerTile}u){
     tiles[bin].index[at]=i*32u+firstTrailingBit(bits);
     bits=bits&(bits-1u);at++;
   }
 }else if(i==0u){tiles[bin].count=0u;}
}
`;

export const lightFunctions = /* wgsl */ `
const PI_INV=.318309886;
fn sat(n:f32)->f32{return clamp(n,0.,1.);}
fn pow5(x:f32)->f32{let y=x*x;return y*y*x;}
fn waterSpec(mu:f32,rough:f32)->f32{
 let g=clamp(1.-mu,0.,1.);
 let sheen=1.-smoothstep(.128,.264,rough);
 let F=.0201+.9799*pow5(g);
 return clamp(.041+.688*F+(.192+.083*sheen)*g*g*(.67+.33*g),.0,.95);
}
fn schlick(f0:vec3f,lh:f32)->vec3f{return mix(f0,vec3f(1.),pow5(1.-lh));}
fn splitEnv(f0:vec3f,r:f32,ndv:f32)->vec3f{
 let k=r*vec4f(-1.,-.0275,-.572,.022)+vec4f(1.,.0425,1.04,-.04);
 let a=min(k.x*k.x,exp2(-9.28*ndv))*k.x+k.y;
 let bias=vec2f(-1.04,1.04)*a+k.zw;
 return f0*bias.x+bias.y*sat(50.*f0.g);
}
fn shadeDirect(n:vec3f,l:vec3f,v:vec3f,r:f32,f0:vec3f,kd:vec3f,coat:f32)->vec3f{
 let Nl=sat(dot(n,l));
 let Nv=max(.036,dot(n,v));
 let h=normalize(l+v+vec3f(.00001));
 let Nh=sat(dot(n,h));let Lh=sat(dot(l,h));
 let a=max(.06,r*r);let a2=a*a;
 let factor=Nh*Nh*(a2-1.)+1.;
 let D=a2*PI_INV/max(.00001,factor*factor);
 let vis=.5/max(.008,Nl*sqrt(max(.0,Nv*Nv*(1.-a2)+a2))+Nv*sqrt(max(.0,Nl*Nl*(1.-a2)+a2)));
 let F=schlick(f0,Lh);
 let diffuse=(1.-F)*kd*PI_INV;
 let shine=F*min(24.,D*vis);
 let flake=.68*coat*pow(Nh,278.)*(.19+.81*F.x);
 return Nl*(diffuse+shine+flake);
}
`;

const VOGEL_DISK = Array.from({ length: 6 }, (_, j) => {
  const r = Math.sqrt((j + 0.5) / 6);
  const a = j * 2.399963229728653;
  return `vec2f(${(Math.cos(a) * r).toFixed(7)},${(Math.sin(a) * r).toFixed(7)})`;
}).join(',');

/**
 * Assemble the direct + hemispheric + local tiled lighting compute shader.
 * Optional foliageLighting, groundFieldWGSL, and sunColumnsWGSL chunks are
 * injected via options so @arcforge2/lighting never imports sibling L3 packages.
 */
export function createDirectLightingWGSL({
  foliageLighting = defaultFoliageLighting,
  groundFieldWGSL = defaultGroundFieldWGSL,
  sunColumnsWGSL = null,
  solarProjection = undefined,
  cloudDomain = undefined,
  sizes = undefined,
  districtWGSL = '',
  localShadowWGSL = '',
} = {}) {
  const proj = resolveSolarProjection(solarProjection);
  const reliefBounds = { originXZ: proj.coarseMinXZ, spanXZ: proj.coarseSpanXZ, maxHeight: proj.altitudeTop };
  const farShadeWGSL = createFarShadeWGSL(proj, sizes);
  const reliefWGSL = createReliefWGSL(reliefBounds);
  const transferWGSL = createSkyTransferWGSL(reliefBounds);
  // Virtual ground is optional. Its register controls the page fade,
  // while the core transfer field works independently without a registry.
  const pageWeight = /var\s*<[^>]+>\s*registry\s*:/.test(groundFieldWGSL) ? 'registry.blend.z' : '1.';
  const uplandWGSL = createUplandLightWGSL(reliefBounds);
  const columns = sunColumnsWGSL ?? buildSunColumnsWGSL(18, 19, 'envSampler', cloudDomain);
  const skylineWGSL = createSkylineLightWGSL({ sunColumnsWGSL: columns });

  return (
    viewHeader +
    vectorTools +
    dynamic +
    lightFunctions +
    ltcWGSL +
    /* wgsl */ `
@group(0) @binding(1) var base:texture_2d<f32>;
@group(0) @binding(2) var material:texture_2d<f32>;
@group(0) @binding(3) var glow:texture_2d<f32>;
@group(0) @binding(4) var depth:texture_depth_2d;
@group(0) @binding(5) var shadowMap:texture_depth_2d_array;
@group(0) @binding(6) var cmp:sampler_comparison;
@group(0) @binding(7) var environment:texture_2d<f32>;
@group(0) @binding(8) var diffuse:texture_2d<f32>;
@group(0) @binding(9) var envSampler:sampler;
@group(0) @binding(10) var dst:texture_storage_2d<rgba16float,write>;
@group(0) @binding(11) var<storage,read> lights:Bundle;
@group(0) @binding(12) var<storage,read> tiles:array<Tile>;
@group(0) @binding(13) var ibl:texture_storage_2d<rgba16float,write>;
${farShadeWGSL}
${reliefWGSL}
${transferWGSL}
${groundFieldWGSL}
${uplandWGSL}
${skylineWGSL}
${shadowDomain}
const vogel=array<vec2f,6>(${VOGEL_DISK});
${aperture}
${districtWGSL}
${localShadowWGSL ? localShadowWGSL + localShadowFilter : ''}
fn occluder(w:vec3f,n:vec3f,pix:vec2u)->f32{
 if(frame.flags.y<.5){return 1.;}
 // A single-layer map shadows the foreground. Blend towards the cached
 // static city in light coordinates, including the edge behind the viewer.
 if(textureNumLayers(shadowMap)==1u){
    let q=shadowUV(w+n*(.029+.019*(1.-abs(dot(n,frame.sun.xyz)))),0);
    let margin=shadowMargin(q);
    if(margin<=.012){return skylineShade(w,n);}
    let shadow=textureSampleCompareLevel(shadowMap,cmp,q.xy,0,q.z-.000013);
    if(margin>=.12){return shadow;}
    return mix(skylineShade(w,n),shadow,smoothstep(.012,.12,margin));
 }
 var k=0;var c=shadowMargin(shadowUV(w,0));
 if(c<.012){k=1;c=shadowMargin(shadowUV(w,1));}
 if(c<.012){k=2;c=shadowMargin(shadowUV(w,2));}
 if(c<=.012){return 1.;}
 let ign=fract(52.9829189*fract(dot(vec2f(pix),vec2f(.06711056,.00583715))));
 let temporal=any(frame.jitter.xy!=vec2f(0.))&&frame.clip.w>.5;
 let phase=select(0.,f32(u32(frame.clock.w)%1024u)*.38196601125,temporal);
 let theta=6.28318531*fract(phase+ign*select(.24,1.,temporal));
 let mainLight=sampleShadow(k,w,n,theta);
 if(c>=.099){return mainLight;}
 let weight=smoothstep(.012,.099,c);
 var result=mainLight*weight;
 var rest=1.-weight;
 for(var i=k+1;i<3;i++){
    let margin=shadowMargin(shadowUV(w,i));
    if(margin<=.012){continue;}
    let take=smoothstep(.012,.099,margin)*rest;
    result+=take*sampleShadow(i,w,n,theta);
    rest-=take;
    if(rest<=0.){break;}
 }
 return result+rest;
}
@compute @workgroup_size(8,8)
fn work(@builtin(global_invocation_id) index:vec3u){
 let res=textureDimensions(depth);let p=index.xy;
 if(any(p>=res)){return;}
 let uv=(vec2f(p)+.5)*frame.screen.zw;
 let z=textureLoad(depth,p,0);
 let w=unproject(uv,z);
 let v=frame.eye.xyz-w;let V=normalize(v);
 if(z<1.e-9){
    let bg=textureSampleLevel(environment,envSampler,hemiUV(-V),0.).rgb;
    let grey=dot(bg,vec3f(.2126,.7152,.0722));
    let storm=mix(frame.haze.xyz,vec3f(.705,.787,.892)*min(grey,1.137),.477);
    let atmos=mix(bg,storm,frame.weather.z*.895);
    let horizon=mix(frame.haze.rgb,vec3f(.021,.029,.076),.958*frame.clock.y);
    let coast=mix(atmos,horizon,smoothstep(-.092,.044,V.y));
    textureStore(ibl,p,vec4f(.0));textureStore(dst,p,vec4f(coast,1.));return;
 }
 let t=textureLoad(base,p,0);
 let prop=textureLoad(material,p,0);
 let e=textureLoad(glow,p,0);
 let packedID=i32(round(e.w));
 let tag=packedID&15;
 let reflectedBuilding=f32(packedID>>4u)/7.;
 let k=select(tag,2,tag==11);
 let elevationSkin=tag==9||tag==10||tag==11||tag==12;
 var N=cameraNormal(prop.xy*2.-1.);
 var albedo=t.rgb*t.rgb;
 let metal=prop.w;
 var rough=max(prop.z,.048);
 let worldDistance=length(v);
 var groundField=Exposure(vec4f(.0),vec4f(.0));
 let hardscape=(k==0||k==7||k==10||k==12)&&metal<.55;
 if(hardscape&&frame.optics.z>.5&&w.y> -1.63&&w.y<5.1&&worldDistance<1440.){
   let deck=1.-smoothstep(.342,1.44,abs(w.y));
   let footing=1.-smoothstep(.0,4.3,w.y);
   let upward=smoothstep(.648,.962,N.y);
   let grounded=max(upward*deck,(1.-abs(N.y))*footing*.51);
   if(grounded>.001){
      let coverage=worldDistance/max(.54,frame.proj[1].y*.788);
      groundField=sampleRanges(w.xz,coverage);
      let b=groundField.grain;
      let film=sat(frame.weather.y+.329*frame.flags.x);
      let damp=film*b.w;
      let tintShift=vec3f(.384,.296,.227)*b.z-vec3f(.213,.188,.153)*damp;
      let nearGrain=1.-smoothstep(33.,327.,worldDistance);
      albedo*=1.+grounded*tintShift;
      rough=clamp(rough+grounded*(.112*b.z-.154*damp),.051,1.);
      N=normalize(N+vec3f(b.x,.0,b.y)*(.236*nearGrain*upward*deck));
   }
 }
 let nv=max(.001,abs(dot(V,N)));let L=frame.sun.xyz;
 let coat=select(.0,1.,k==6);

 var S=occluder(w,N,p);
 if(frame.flags.y>.5&&textureNumLayers(shadowMap)>1u){
   // Inside the cascade-only region the skyline weight is exactly zero.
   // Keep the min clamp even if PCF roundoff exceeds one.
   if(worldDistance<=53.){
     S=min(S,1.);
   }else{
     S=min(S,mix(1.,skylineShade(w,N),smoothstep(53.,152.,worldDistance)));
   }
 }
 let solarVisibility=S;
 let skyBand=(1.-frame.clock.y)*(1.-.896*frame.weather.z)*(1.-.58*frame.clock.z);
 var beamSun=1.;
 if(skyBand>.001&&k!=3){beamSun=mix(1.,skyTransmission(w,L),skyBand);}
 let cloudDark=max(0.,1.-beamSun);
 if(k==4){S=mix(S,1.,.132+.69*frame.clock.y);}
 S*=beamSun;
 let R=reflect(-V,N);
 var transport=vec4f(1.,.0,.0,.0);
 if(k!=3&&k!=4&&frame.flags.w>.5){
   transport=transferAmbient(w,N,worldDistance,${pageWeight});
 }
 let grounding=groundField.contact;
 let baseMask=(1.-smoothstep(.15,1.11,abs(w.y)))*sat(N.y);
 let bent=transport.zw*.673+grounding.xy*.464*baseMask;
 let diffuseNormal=normalize(N+vec3f(bent.x,0.,bent.y));
 let light=textureSampleLevel(diffuse,envSampler,hemiUV(diffuseNormal),0.).rgb;
 ${districtWGSL?'let region=sampleDistrictLight(w,worldDistance,k);':''}
 let ground=frame.bounce.xyz${districtWGSL?'*region.ground':''}*(1.-cloudDark*.207);
 let dayAmt=1.-frame.clock.y;
 let skyColor=mix(frame.sky.xyz,light,.386)${districtWGSL?'*region.sky':''}*mix(1.,.639,frame.clock.y)*
              (1.-vec3f(.28,.139,.026)*cloudDark);
 let hemi=mix(ground,skyColor,sat(N.y*.5+.57));
 let underEave=mix(.617+.272*S,.862+.113*S,frame.clock.y);
 let nearBlock=baseMask*(grounding.z*.545+grounding.w*.438)*frame.flags.z;
 let ambient=vec2f(min(transport.x,1.-nearBlock),transport.y);
 let exposedHigh=select(.0,smoothstep(43.,264.,w.y)*(1.-frame.clock.y),elevationSkin);
 let skyAccess=max(ambient.x,exposedHigh*.467);
 // Only the direct BRDF sees relief shadow. Wet surfaces keep the
 // original positive runoff channel.
 let coating=(e.w-f32(packedID))*(8./3.);
 let runoff=sat(coating);
 let reliefVisibility=1.-sat(-coating);
 let rainImpact=runoff*(.26+.74*skyAccess);
 let pigment=albedo*mix(vec3f(1.),vec3f(.687,.692,.722),rainImpact);
 rough=max(.048,rough-.193*rainImpact*frame.weather.y);
 let f0=mix(vec3f(select(.04,.072,k==2)),pigment,metal);
 let kd=pigment*(1.-metal);
 let canyon=1.-skyAccess;
 let shelter=mix(vec3f(.386,.451,.539),vec3f(1.),pow(skyAccess,.738));
 let warmWall=vec3f(1.,.762,.523)*ambient.y*frame.key.rgb*.116*(1.-.771*S);
 let indirect=kd*(hemi*shelter+warmWall)*t.a*underEave;
 let env=textureSampleLevel(environment,envSampler,hemiUV(R),max(.87,rough*f32(textureNumLevels(environment)-1u))).rgb;
 let f=splitEnv(f0,rough,nv);
 let specular=mix(ground,env,smoothstep(-.17,.16,R.y))*max(f,vec3f(0.))*t.a*(.311+.689*skyAccess);
 let direct=shadeDirect(N,L,V,rough,f0,kd,coat)*frame.key.rgb*S*reliefVisibility${districtWGSL?'*region.direct':''};
 var lit=direct+indirect+specular;
 if(k==9){
    let facing=clamp(dot(N,L),.0,1.);
    let eaves=.236+.764*smoothstep(2.,124.,w.y);
    let facingTint=vec3f(1.,.883,.733)*.187*facing*dayAmt;
    let mirrorSky=vec3f(.491,.731,1.)*.168*(1.-facing)*dayAmt;
    let mid=1.-smoothstep(.263,.61,rough);
    let reflected=mix(mirrorSky,facingTint,smoothstep(-.074,.373,dot(N,L)));
    lit+=reflected*eaves*(.296+.704*S)*(.409+.591*skyAccess)*(.33+.67*mid);
 }
 let separation=smoothstep(15.,88.,length(v))*smoothstep(3.7,22.,w.y);
 let urban=select(.0,separation*dayAmt*(1.-.772*frame.weather.z),elevationSkin);
 if(urban>.002){
   let wallLight=skylineDaylight(w,N,V,R,L,S,solarVisibility,beamSun,skyAccess,rough,tag,pigment,indirect,direct,specular,reflectedBuilding);
   lit=mix(lit,wallLight,urban);
 }
 if(k==1){
  ${foliageLighting}
  lit*=.741+.259*skyAccess;
 }
 var waterSky=vec4f(0.);
 if(k==4){
   let F=waterSpec(nv,rough);
   let attenuation=mix(1.,.179,frame.clock.y);
   let fresnelSky=env*mix(vec3f(1.),vec3f(.703,.833,.956),dayAmt*cloudDark);
   let waterColumn=kd*(.337+.689*S)*attenuation;
   let halfway=normalize(L+V+vec3f(.0,.0001,.0));
   let slopeError=max(.0,1.-dot(halfway,N));
   let radius=.018+.557*rough*rough;
   let core=(radius*radius)/(radius*radius+2.*slopeError);
   let sunF=.0201+.9799*pow5(1.-sat(dot(L,halfway)));
   let peak=52.-19.*smoothstep(.186,.304,rough);
   let skirt=radius*radius/(radius*radius+.061*slopeError);
   let solar=(kd*PI_INV+sunF*(1.76*skirt+peak*core*core))*sat(dot(L,N))*frame.key.rgb*S;
   let beam=mix(solar,direct,frame.clock.y);
   let shine=beam/(1.+dot(beam,vec3f(.011,.021,.009)));
   lit=(mix(waterColumn,fresnelSky,F)+shine*.428)*t.a;
   waterSky=vec4f(fresnelSky,1.)*(F*t.a);
 }
 if(k==7&&rough<.355&&w.y<-.25&&w.y>-.94){
    let wet=(1.-smoothstep(.154,.355,rough))*t.a;
    let film=(.036+.468*pow(1.-clamp(nv,.0,1.),4.75))*wet;
    let horizon=mix(ground,env,smoothstep(-.1,.239,R.y));
    let filtered=mix(horizon,frame.haze.rgb,.286)*vec3f(.892,.842,.697);
    lit=mix(lit-.581*wet*specular,filtered*(.837-.167*cloudDark),film);
 }
 if((k==1||k==7)&&w.y>7.&&length(v)>54.&&frame.clock.y<1.){
   lit*=topography(w,N,L,S,length(v),k==1,albedo);
 }
 if(k!=4){lit*=1.-cloudDark*vec3f(.247,.147,.035);}
 if(k==3){lit=vec3f(0.);}
 if(k!=3){
   let bin=binFor(p);
   let seed=fract(52.982*fract(dot(vec2f(p),vec2f(.06711056,.00583715))));
   let phase=fract(seed+select(0.,f32(u32(frame.clock.w)&255u)*.381966,frame.clip.w>.5&&any(frame.jitter.xy!=vec2f(0.))));
   var budget=2;
   ${localShadowWGSL?'let adaptation=skyBand*sat(dot(lit,vec3f(.2126,.7152,.0722)));':''}
   for(var i=0u;i<tiles[bin].count;i++){
    let emitterID=tiles[bin].index[i];
    let pt=lights.value[emitterID];
    let off=pt.sphere.xyz-w;
    let sq=dot(off,off);
    let rad=pt.sphere.w;
    if(sq>rad*rad){continue;}
    var energy=vec3f(.0);
    if(pt.lumens.w>2.5){
      energy=ltcRect(pt,off,N,V,rough,kd,f0);
    }else{
      let ray=off*inverseSqrt(max(.0001,sq));
      let falloff=evalLightIntensity(pt,ray,sq);
      if(falloff<.000001||dot(N,ray)<.0){continue;}
      energy=shadeDirect(N,ray,V,rough,f0,kd,coat)*pt.lumens.rgb*falloff;
    }
    let amplitude=max(max(energy.x,energy.y),energy.z);
    var transmittance=1.;
    if(textureNumLayers(shadowMap)>1u&&budget>0&&amplitude>.004&&k!=4&&worldDistance<66.){
       let reach=select(.127,max(.051,min(pt.axis.w,pt.profile.w)),pt.lumens.w>2.5);
       let open=localVisibility(w,N,off,reach,worldDistance,phase);
       transmittance=mix(1.,open,smoothstep(.004,.036,amplitude));
       budget--;
    }
    ${localShadowWGSL?`if(amplitude>.001&&k!=4&&worldDistance<42.&&frame.surfaceFX.z>.5){
       let slot=localViews.byLight[emitterID];
       if(slot!=0u){
         // Keep the more occluded estimate. The same wheel or prop can be
         // present in the screen trace and in a lamp's depth map.
         // Fade sub-percent changes on sunlit materials, not on dark
         // indoor receivers under the same daytime light.
         let response=smoothstep(.001+.002*adaptation,.006+.007*adaptation,amplitude);
         if(response>0.){
           let open=projectedLocalLight(slot-1u,w,N,worldDistance);
           transmittance=min(transmittance,mix(1.,open,response));
         }
       }
    }`:''}
    energy*=transmittance;
    lit+=energy${districtWGSL?'*region.local':''};
   }
 }
 let interior=mix(.873,1.,S)*(.663+.337*skyAccess);
 let side=smoothstep(-.043,.49,dot(N,L))*S;
 let roomReturn=mix(.617,1.048,side)*(.569+.431*skyAccess);
 let interiorGain=mix(select(1.,mix(interior,1.,frame.clock.y),k==9),roomReturn,urban);
 lit+=e.rgb*interiorGain*select(1.,beamSun,k==4);
 let distance=length(v);
 let canyonDepth=(1.-smoothstep(26.,151.,w.y))*(1.-smoothstep(.128,.913,skyAccess));
 let lowStreet=select(.0,dayAmt*smoothstep(41.,348.,distance),k==0||k==6||elevationSkin);
 lit*=mix(vec3f(1.),vec3f(.359,.481,.671),canyonDepth*lowStreet);
 let farLayer=smoothstep(4.08,25.45,distance);
 let background=smoothstep(.27,1.,abs(N.z)+abs(N.x));
 let paint=select(select(.123,.013,elevationSkin),.247,k==3);
 let chroma=frame.sky.w*(farLayer*(paint+.058*background)+select(.013,.059,k==3))*mix(1.,.556,frame.clock.y);
 let y709=dot(lit,vec3f(.2126,.7152,.0722));
 lit=mix(lit,vec3f(y709),chroma);
 if(k==3&&frame.clock.y<.5){lit*=1.-.148*farLayer;}
 let thin=smoothstep(31.,361.,max(frame.eye.y,w.y));
 let eyeBand=1.-smoothstep(6.,213.,min(w.y,frame.eye.y));
 let flat=smoothstep(.073,.65,abs(V.y));
 let depthTerm=distance*.000218+.147*(1.-exp(-distance*.00286))*(1.-thin*.731);
 let lowAir=.131*eyeBand*(1.-flat)*smoothstep(175.,1767.,distance);
 let grey=frame.weather.z;
 let density=.583+.203*frame.clock.z+.409*frame.clock.y+grey*.864;
 let optical=(depthTerm*mix(.987,.718,thin)+lowAir)*density;
 let clearAir=urban*smoothstep(25.,192.,w.y)*(1.-smoothstep(3170.,5710.,distance));
 let massAir=select(0.,smoothstep(49.,196.,w.y),k==1||k==7)*skyBand*
             (1.-smoothstep(3142.,5608.,distance));
 let gas=optical*(1.-.381*clearAir-.073*massAir);
 let skyFog=1.-exp(-gas*gas-.223*gas);
 let eyeLevel=max(0.,frame.eye.y)*.0191;
 let surfaceLevel=max(0.,w.y)*.0191;
 let delta=abs(eyeLevel-surfaceLevel);
 let layer=exp(-min(eyeLevel,surfaceLevel))*(1.-exp(-max(.001,delta)))/max(.001,delta);
 let lower=1.-smoothstep(.0,99.,w.y);
 let plunge=smoothstep(.31,.781,abs(V.y));
 let seaAir=skyBand*(1.-.713*frame.clock.z)*(1.-.591*plunge);
 let onset=smoothstep(174.,1873.,distance);
 let boundary=clamp((.224*layer+.087*lower)*onset*seaAir,0.,.335);
 let fog=skyFog+(1.-skyFog)*boundary;
 let tintHaze=mix(frame.haze.rgb,frame.haze.rgb*vec3f(.718,.839,1.017),.197+thin*.626);
 let sunForward=pow(max(0.,dot(-V,L)),8.);
 let sunsetFog=mix(tintHaze*.842,vec3f(1.64,.712,.271),.171+.737*sunForward);
 let skyPort=mix(tintHaze,sunsetFog,frame.clock.z);
 let twilit=vec3f(.019,.043,.081);
 let lightDome=vec3f(.035,.024,.019)*exp(-max(.0,w.y)*.0089)*smoothstep(438.,1756.,distance);
 let skylineHaze=mix(skyPort,twilit+lightDome,.969*frame.clock.y);
 let coastMist=vec3f(.196,.378,.569)*(.871+.13*beamSun)+vec3f(.158,.12,.064)*sunForward;
 lit=mix(mix(lit,skylineHaze,skyFog),coastMist,boundary);
 let woodland=select(0.,smoothstep(31.,183.,w.y),k==1||k==7);
 let horizon=min(frame.clip.y*.985,8400.+3120.*woodland);
 let rangeFade=smoothstep(horizon*.53346,horizon,distance);
 let beyond=mix(frame.haze.rgb,vec3f(.021,.029,.076),.958*frame.clock.y);
 lit=mix(lit,beyond,rangeFade);
 if(k==4){
    let fres=1.-smoothstep(.002,.174,V.y);
    let coastBand=smoothstep(2900.,6800.,distance);
    let veil=max(.839*fres,coastBand);
    lit=mix(lit,beyond,veil);
    waterSky=waterSky*(1.-fog)*(1.-rangeFade)*(1.-veil)
             +vec4f(beyond,1.)*(.662*veil*t.a*(1.-coastBand));
 }
 textureStore(ibl,p,select(vec4f(select(indirect*(1.-fog),vec3f(0.),k==3),fog),waterSky,k==4));
 textureStore(dst,p,vec4f(max(lit,vec3f(0.)),min(1.,S)));
}
`
  );
}

export const lighting = createDirectLightingWGSL();

const beamVolume = new T.Sphere();
const acrossTail = new T.Vector3();
const tmpColor = new T.Color();
const tmpPos = new T.Vector3();
const tmpDir = new T.Vector3();
const byDistance = (a, b) => a.order - b.order;

/**
 * Direct + tiled local lighting + GGX LTC + SolarMap + SkyTransfer coordinator.
 * All GPU allocations are routed through ResourceTracker when supplied.
 */
export class DirectLight {
  /**
   * @param {GPUDevice} device
   * @param {'high'|'medium'|'low'} [quality='medium']
   * @param {{
   *   resources?: import('@arcforge2/gpu').ResourceTracker | null,
   *   scope?: string,
   *   world?: import('@arcforge2/types').WorldDataProvider,
   *   solarProjection?: import('@arcforge2/types').SolarProjectionSpec,
   *   foliageLighting?: string,
   *   groundFieldWGSL?: string,
   *   sunColumnsWGSL?: string,
   *   groundPages?: { view: any, tags: any, encode?: Function, dispose?: Function } | null,
   *   cloudDomain?: { originXZ: [number, number], spanXZ: [number, number] },
   * }} [opts]
   */
  constructor(device, quality = 'medium', opts = {}) {
    this.d = device;
    this.quality = quality;
    this.resources = opts.resources ?? null;
    this.scope = opts.scope ?? 'lighting-direct';
    this.disposed = false;

    const proj = resolveSolarProjection(
      opts.solarProjection ?? (typeof opts.world?.getSolarProjection === 'function' ? opts.world.getSolarProjection() : undefined)
    );
    this.projection = proj;

    this.ltc = makeLTC(device, this.resources, this.scope);
    this.solar = new SolarMap(device, quality, {
      projection: proj,
      resources: this.resources,
      scope: this.scope,
    });
    const filter = device.createSampler({ magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear' });
    this.transfer = new SkyTransfer(device, this.solar.heightView, filter, quality, {
      bounds: { originXZ: proj.coarseMinXZ, spanXZ: proj.coarseSpanXZ },
      resources: this.resources,
      scope: this.scope,
    });
    this.pages = opts.groundPages ?? null;

    this.data = new Float32Array(4 + 16 * maxLights);
    this.n = new Uint32Array(this.data.buffer, 0, 4);
    this.lights = upload(device, 'lighting/local-lights', this.data.byteLength, USAGE_BUF.STORAGE);
    if (this.resources) {
      this.resources.track('buffer', this.lights, this.data.byteLength, this.scope, 'lighting/local-lights');
    }

    const directWGSL = createDirectLightingWGSL({
      foliageLighting: typeof opts.foliageLighting === 'function' ? opts.foliageLighting() : opts.foliageLighting,
      groundFieldWGSL: opts.groundFieldWGSL,
      sunColumnsWGSL: opts.sunColumnsWGSL,
      solarProjection: proj,
      cloudDomain: opts.cloudDomain,
    });
    this.program = kernel(device, 'lighting/direct-deferred', directWGSL);
    this.tile = kernel(device, 'lighting/tiled-cull', tileCullingWGSL);
    this.grid = null;
    this.tileGroup = null;
    this.main = null;
    this.active = [];
    this.pool = [];
    this.cones = [];
    this.summary = {
      count: 0,
      projectors: 0,
      lanterns: 0,
      neon: 0,
      rectangles: 0,
      tailbars: 0,
      analyticCones: 0,
      dropped: 0,
    };
  }

  /**
   * Pack lights from a WorldDataProvider (getDynamicLights()) or legacy anchors array.
   */
  update(frame, world, pairs = []) {
    if (this.disposed) return this.summary;
    const d = this.data;
    const eye = frame.eye ?? {
      x: frame.cameraPosition?.[0] ?? 0,
      y: frame.cameraPosition?.[1] ?? 0,
      z: frame.cameraPosition?.[2] ?? 0,
    };
    const active = this.active;
    const pool = this.pool;
    const cones = this.cones;
    cones.length = 0;

    let n = 0;
    let spots = 0;
    let roads = 0;
    let neons = 0;
    let panels = 0;
    let ribbons = 0;

    const add = (
      x, y, z, range, r, g, b,
      type = 0, lx = 0, ly = -1, lz = 0,
      outer = 0, inner = 1, scatter = 1, across = 0, below = 0
    ) => {
      const dx = x - eye.x;
      const dy = y - eye.y;
      const dz = z - eye.z;
      const sq = dx * dx + dy * dy + dz * dz;
      if (sq > (104 + range) * (104 + range)) return;
      const item = pool[n] || (pool[n] = { v: new Float32Array(16), order: 0 });
      active[n++] = item;
      const t = item.v;
      t[0] = x; t[1] = y; t[2] = z; t[3] = range;
      t[4] = r; t[5] = g; t[6] = b; t[7] = type;
      t[8] = lx; t[9] = ly; t[10] = lz; t[11] = outer;
      t[12] = inner; t[13] = scatter; t[14] = across; t[15] = below;
      item.order = sq / (range * range + 4);
      if (type === 1 || type === 2) {
        beamVolume.center.set(x, y, z);
        beamVolume.radius = range;
        if (!frame.frustum || frame.frustum.intersectsSphere(beamVolume)) {
          item.distance = sq;
          cones.push(item);
        }
      } else if (type === 3) panels++;
      else if (type === 4) ribbons++;
      if (type === 2) spots++;
      if (type === 1) roads++;
    };

    const panel = (l, c, power, w, h, down) => {
      const yaw = l.yaw || 0;
      const x = Math.sin(yaw);
      const z = Math.cos(yaw);
      const y = Math.sin(down);
      const out = Math.cos(down);
      const energy = power / Math.max(0.172, w * h);
      add(l.x, l.y, l.z, l.reach, c.r * energy, c.g * energy, c.b * energy, 3, x * out, -y, z * out, w * 0.5, z, 0, -x, h * 0.5);
    };

    // Standardized WorldDataProvider.getDynamicLights() path
    if (typeof world?.getDynamicLights === 'function') {
      for (const l of world.getDynamicLights() || []) {
        if (!l || l.kind === 'directional' || !(l.intensity > 0)) continue;
        const [x, y, z] = l.position ?? [0, 0, 0];
        const [cr, cg, cb] = l.color ?? [1, 1, 1];
        const range = l.range ?? 16;
        const p = l.intensity;
        if (l.kind === 'area') {
          const [w, h] = l.size ?? [2, 1];
          const [dx, dy, dz] = l.direction ?? [0, -1, 0];
          const len = Math.hypot(dx, dy, dz) || 1;
          const nx = dx / len, ny = dy / len, nz = dz / len;
          const tx = Math.abs(ny) > 0.9 ? 1 : -nz;
          const tz = Math.abs(ny) > 0.9 ? 0 : nx;
          const tl = Math.hypot(tx, tz) || 1;
          const energy = p / Math.max(0.172, w * h);
          add(x, y, z, range, cr * energy, cg * energy, cb * energy, 3, nx, ny, nz, w * 0.5, tx / tl, 0, tz / tl, h * 0.5);
        } else if (l.kind === 'spot') {
          const [dx, dy, dz] = l.direction ?? [0, -1, 0];
          const len = Math.hypot(dx, dy, dz) || 1;
          const outer = Math.cos(l.angle ?? Math.PI * 0.25);
          const inner = Math.cos((l.angle ?? Math.PI * 0.25) * 0.65);
          add(x, y, z, range, cr * p, cg * p, cb * p, 1, dx / len, dy / len, dz / len, outer, inner, 1.5);
        } else {
          add(x, y, z, range, cr * p, cg * p, cb * p, 0, 0, -1, 0, 0, 1, 0.627);
        }
      }
    }

    // Legacy anchor descriptors support
    for (const lamp of world?.anchors || []) {
      if (lamp.name !== 'light' || !lamp.power || !lamp.reach) continue;
      const fx = lamp.fixture;
      const road = fx === 'street' || fx === 'arterial';
      const cloud = frame.weather?.cloudCover ?? frame.weather?.cloud ?? 0;
      const dt = frame.night
        ? 1
        : Math.max(cloud * (road ? 0.19 : 0.45), frame.evening ? 0.378 : road || fx === 'neon' ? 0 : 0.119);
      if (!dt) continue;
      let power = lamp.power * dt;
      const c = tmpColor.set(lamp.color);
      if (road) {
        const tilt = lamp.tilt ?? 0.12;
        const yaw = lamp.yaw || 0;
        const axis = Math.sin(tilt);
        power *= fx === 'arterial' ? 5.75 : 5.443;
        add(
          lamp.x, lamp.y, lamp.z, lamp.reach,
          c.r * power, c.g * power, c.b * power,
          1, axis * Math.sin(yaw), -Math.cos(tilt), axis * Math.cos(yaw),
          0.501, 0.866, 2.475
        );
      } else {
        if (fx === 'neon') {
          power *= lamp.secondary ? 1.257 : 1.748;
          if ((lamp.x - eye.x) ** 2 + (lamp.y - eye.y) ** 2 + (lamp.z - eye.z) ** 2 <= (104 + lamp.reach) ** 2) neons++;
        }
        if (fx === 'neon' || fx === 'showcase') {
          const glass = fx === 'showcase';
          panel(lamp, c, power * (glass ? 1.93 : 2.29), lamp.width || (glass ? 2.722 : 1.39), lamp.height || (glass ? 1.18 : 0.486), glass ? 0.497 : 0.309);
        } else if (fx === 'canopy') {
          panel(lamp, c, power * 1.31, lamp.width || 1.753, 0.639, 1.357);
        } else {
          add(lamp.x, lamp.y, lamp.z, lamp.reach, c.r * power, c.g * power, c.b * power, 0, 0, -1, 0, 0, 1, 0.627);
        }
      }
    }

    // Optional vehicle headlight / tailbar socket descriptors
    for (const sockets of pairs) {
      if (sockets.tail && sockets.width > 0.052 && (sockets.enabled || sockets.brake)) {
        const m = sockets.tail.matrixWorld;
        tmpPos.setFromMatrixPosition(m);
        tmpDir.set(0, -0.206, -1).transformDirection(m);
        acrossTail.set(1, 0, 0).transformDirection(m);
        const value = (sockets.enabled ? 6.71 : 0) + (sockets.brake || 0) * 19.87;
        add(tmpPos.x, tmpPos.y, tmpPos.z, 6.219, value, 0.012 * value, 0.0061 * value, 4,
          tmpDir.x, tmpDir.y, tmpDir.z, sockets.width * 0.5, acrossTail.x, acrossTail.y, acrossTail.z, 0.063);
      }
      if (!sockets.enabled) continue;
      const power = frame.night ? 243 : frame.evening ? 173 : 64;
      for (let k = 0; k < 2; k++) {
        const socket = k ? sockets.left : sockets.right;
        if (!socket) continue;
        tmpPos.setFromMatrixPosition(socket.matrixWorld);
        tmpDir.set(0, 0, 1).transformDirection(socket.matrixWorld);
        tmpPos.addScaledVector(tmpDir, 0.04);
        add(tmpPos.x, tmpPos.y, tmpPos.z, 20.39, power * 0.694, power * 0.887, power, 2,
          tmpDir.x, tmpDir.y, tmpDir.z, 0.794, 0.968, 1.741, 0.301, 0.147);
      }
    }

    cones.sort((a, b) => a.distance - b.distance);
    const analytic = Math.min(20, cones.length);
    for (let i = 0; i < analytic; i++) cones[i].v[13] *= -1;
    active.length = n;
    active.sort(byDistance);
    const used = Math.min(maxLights, n);
    this.n[0] = used;
    for (let j = 0; j < used; j++) d.set(active[j].v, 4 + j * 16);
    this.d.queue.writeBuffer(this.lights, 0, d, 0, 4 + 16 * used);
    this.summary = {
      count: used,
      projectors: spots,
      lanterns: roads,
      neon: neons,
      rectangles: panels,
      tailbars: ribbons,
      analyticCones: analytic,
      dropped: Math.max(n - used, 0),
    };
    return this.summary;
  }

  resize(t, frame, sky) {
    if (this.disposed) return;
    if (this.grid) {
      if (this.resources) this.resources.release(this.grid);
      else this.grid.destroy();
    }
    const gridBytes = Math.ceil(t.w / tile) * Math.ceil(t.h / tile) * (1 + maxPerTile) * 4;
    this.grid = upload(this.d, 'lighting/tile-grid', gridBytes, USAGE_BUF.STORAGE);
    if (this.resources) {
      this.resources.track('buffer', this.grid, gridBytes, this.scope, 'lighting/tile-grid');
    }
    this.tileGroup = set(this.d, this.tile.getBindGroupLayout(0), [frame.uniform, this.lights, this.grid]);

    const entries = [
      frame.uniform,
      t.base,
      t.normal,
      t.emission,
      t.depth,
      frame.shadowMap?.createView?.({ dimension: '2d-array' }),
      frame.shadowSampler,
      sky?.view,
      sky?.irradianceView,
      sky?.sampler,
      t.direct,
      this.lights,
      this.grid,
      t.indirect,
      this.solar.view,
      this.solar.cacheView,
      this.solar.heightView,
      this.ltc.createView({ dimension: '2d-array' }),
      sky?.sunView,
      sky?.cloudMotion,
      this.solar.slopeView,
      this.transfer.view,
    ];
    if (this.pages) {
      entries.push(this.pages.view, this.pages.tags);
    }
    this.main = set(this.d, this.program.getBindGroupLayout(0), entries);
  }

  bake(e, frame, timer, world) {
    if (this.disposed) return;
    const last = timer?.samples?.at(-1);
    const busy = last?.total > 17 || (frame.dt ?? 0) > 0.035 || Boolean(frame.flags?.busy);
    this.transfer.encode(e, frame, timer, this.solar.counters.reliefUpdates, busy);
    this.pages?.encode?.(e, frame, timer, world, this.transfer, busy);
  }

  encode(e, t, tm) {
    if (this.disposed || !this.tileGroup || !this.main) return;
    const bin = e.beginComputePass({ label: 'lighting/tile-cull', timestampWrites: tm?.stamp?.('lighting') });
    bin.setPipeline(this.tile);
    bin.setBindGroup(0, this.tileGroup);
    dispatch(bin, t.w, t.h, tile);
    bin.end();

    const light = e.beginComputePass({ label: 'lighting/direct-deferred', timestampWrites: tm?.stamp?.('lighting') });
    light.setPipeline(this.program);
    light.setBindGroup(0, this.main);
    dispatch(light, t.w, t.h);
    light.end();
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    const release = (r) => {
      if (!r) return;
      if (this.resources) this.resources.release(r);
      else r.destroy();
    };
    this.pages?.dispose?.();
    this.transfer.dispose();
    release(this.ltc);
    this.solar.dispose();
    release(this.lights);
    release(this.grid);
    this.grid = null;
    this.tileGroup = null;
    this.main = null;
  }
}
