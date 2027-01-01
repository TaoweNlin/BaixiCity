import {lightData} from '../../renderer/native/photometry.js'
import {sunColumns} from '../../renderer/native/solar-disc.js'
export const light=lightData+sunColumns(10,11,'fibreSampler')+`
@group(0) @binding(7) var<storage,read> actorLights:Bundle;
@group(0) @binding(8) var<storage,read> actorGrid:array<Tile>;
// First directional moment of the existing lamp query. Opposing lights
// cancel smoothly. Never swap a highlight between two equally bright lamps.
struct LampField { colour:vec3f, moment:vec3f }
const eyeResponse=vec3f(.27,.61,.12);
fn bounceFromLamps(screen:vec2f,world:vec3f,n:vec3f,v:vec3f,face:bool)->LampField{
 if(actorLights.n.x==0u){return LampField(vec3f(0.),vec3f(0.));}
 let index=vec2u(screen)/edgeSize;
 let bin=index.y*((u32(f.sky.w)+edgeSize-1u)/edgeSize)+index.x;
 var result=vec3f(.0);var moment=vec3f(.0);
 for(var j=0u;j<actorGrid[bin].count;j++){
   let lamp=actorLights.value[actorGrid[bin].index[j]];
   let dp=lamp.sphere.xyz-world;
   let d2=dot(dp,dp);
   if(d2>=lamp.sphere.w*lamp.sphere.w){continue;}
   let to=dp*inverseSqrt(max(.00001,d2));
   let energy=bxIntensity(lamp,to,d2);
   let lightWrap=smoothstep(-.45,.89,dot(n,to));
   let edge=1.-smoothstep(.085,.393,abs(dot(n,v)));
   let response=select(.032+.151*lightWrap+.087*edge*lightWrap,.039+.083*lightWrap,face);
   let flux=lamp.lumens.rgb*energy*response;
   result+=flux;
   moment+=to*dot(flux,eyeResponse);
 }
 let peak=max(max(result.r,result.g),result.b);
 return LampField(result/(1.+peak*select(.637,1.74,face)),moment/(.062+dot(result,eyeResponse)));
}

struct Lighting {
 n:vec3f,v:vec3f,key:vec3f,sun:vec3f,fill:vec3f,
 nl:f32, nv:f32, bounce:f32, rim:f32, visibility:f32,
 incident:vec4f, dye:vec3f, local:vec3f, lamp:vec3f,
}
fn shadowProject(p:vec3f,i:u32)->vec3f{
 let q=f.lit[i]*vec4f(p,1.);
 let c=q.xyz/q.w;
 return vec3f(c.xy*vec2f(.5,-.5)+vec2f(.5),c.z);
}
fn interior(uv:vec3f)->f32{
 let b=min(uv,vec3f(1.)-uv);
 return min(min(b.x,b.y),2.25*b.z);
}
fn compareTap(p:vec3f,i:u32,off:vec2f)->f32{
 return textureSampleCompareLevel(shadowTex,shadowFilter,p.xy+off,i,p.z);
}
fn shadowPCF(uv:vec3f,i:u32,radius:f32)->f32{
 let delta=f.shadow.yz*radius;
 let depth=uv-vec3f(.0,.0,f.tune.y*array<f32,3>(1.,3.5,12.1667)[i]);
 let a=vec2f(.782,.323)*delta;
 let b=vec2f(-.313,.816)*delta;
 let sum=compareTap(depth,i,a)+compareTap(depth,i,b)+compareTap(depth,i,-a)+compareTap(depth,i,-b);
 return .25*sum;
}
fn daylight(world:vec3f,soft:f32)->f32{
 if(f.shadow.x<.5){return 1.;}
 let layers=min(3u,textureNumLayers(shadowTex));
 for(var i=0u;i<layers;i++){
  let uv=shadowProject(world,i);
  let margin=interior(uv);
  if(margin>.0026&&uv.z>.0&&uv.z<1.){
   var sun=shadowPCF(uv,i,soft);
   if(margin<.036){
    var next=1.;
    if(i+1u<layers){
     let farUV=shadowProject(world,i+1u);
     if(interior(farUV)>.0026&&farUV.z>.0&&farUV.z<1.){next=shadowPCF(farUV,i+1u,soft);}
    }
    sun=mix(next,sun,smoothstep(.0026,.036,margin));
   }
   return mix(1.,sun,f.shadow.w);
  }
 }
 return 1.;
}
fn cameraRight()->vec3f{return unit(vec3f(f.vp[0].x,f.vp[1].x,f.vp[2].x));}
fn cameraUp()->vec3f{return unit(vec3f(f.vp[0].y,f.vp[1].y,f.vp[2].y));}
fn cameraVector(d:vec3f)->vec3f{
 let right=cameraRight();let up=cameraUp();
 return vec3f(dot(d,right),dot(d,up),dot(d,cross(right,up)));
}
fn lightFor(i:Vertex,portrait:bool)->Lighting{
 let n=unit(i.n);
 let v=unit(f.eye.xyz-i.world);
 let sun=f.sun.xyz;
 let right=cameraRight();
 let up=cameraUp();
 let key=unit(.716*sun-.218*right+.492*up+.467*cross(right,up));
 let rimLight=unit(vec3f(.68,.54,-.47));
 let nv=sat(dot(n,v));
 let fill=smoothstep(.21,.93,dot(n,rimLight));
 let graze=1.-smoothstep(.09,.42,nv);
 // Sculptural shadows follow the surface; portrait shadow is one irradiance
 // sample in front of the WHOLE head. It must never redraw a nostril or lid.
 let corrected=select(-n,n,dot(n,sun)>=.0);
 let probe=select(i.world+corrected*.012+sun*.017,i.head.xyz+sun*.203,portrait);
 // The same clouds reach the city and its residents. Preserve a soft
 // illustrative fill on the face, even under the densest column.
 let through=mix(1.,skyTransmission(probe,sun),windSlip.z*select(.855,.613,portrait));
 let exposure=min(1.,daylight(probe,select(1.15,2.9,portrait))*through);
 let probeN=select(n,i.d.xyz,portrait);
 let probeP=select(i.world,i.head.xyz+i.d.xyz*.056,portrait);
 let incident=actorProbe(probeP,probeN);
 let lamps=bounceFromLamps(i.clip.xy,probeP,probeN,v,portrait);
 return Lighting(n,v,key,sun,rimLight,dot(n,key),nv,fill,graze,exposure,incident,i.color,lamps.colour,lamps.moment);
}
// Keep pigmented highlights below the white painted accents. Ambient
// irradiance, direct sun and local lights remain separate contributions.
fn actorPeak(c:vec3f)->f32{return max(c.r,max(c.g,c.b));}
fn litEdge(l:Lighting)->vec3f{
 let grazing=l.rim*smoothstep(.011,.128,l.nv);
 let sunward=smoothstep(-.17,.58,dot(l.sun,l.n));
 let dawn=f.key.xyz/max(1.,actorPeak(f.key.xyz));
 let side=smoothstep(-.21,.51,dot(l.lamp,l.n));
 let direct=dawn*(.35+.65*sunward)*l.visibility*(.8+.2*f.key.w);
 let reflected=l.incident.xyz/(1.+actorPeak(l.incident.xyz));
 let local=l.local*(.5+side)*(1.+.62*f.sun.w);
 return grazing*(direct+reflected*.54+local);
}
fn irradiance(l:Lighting,skin:f32)->vec3f{
 let sunColor=f.key.xyz;
 let blueHour=f.sun.w;
 let facing=smoothstep(-.36,.414,dot(l.n,l.sun));
 let up=mix(smoothstep(-.76,.85,l.n.y),.72,skin);
 let diffuse=mix(vec3f(.365,.349,.372),vec3f(.24,.266,.327),blueHour);
 let sky=f.sky.xyz*(.184+.071*up)*l.incident.w;
 let bounce=f.bounce.xyz*(.497-.193*up);
 let lit=diffuse+sky+bounce;
 let day=vec3f(.10,.094,.092)+min(vec3f(.548),sunColor*vec3f(.097,.092,.083));
 let shade=mix(.713+.287*facing,1.,skin);
 let direct=day*l.visibility*shade;
 let flux=lit+direct;
 let gentle=mix(flux,vec3f(dot(flux,vec3f(.313,.522,.165))),.281*skin);
 let shadeMix=1.-l.visibility;
 // Keep the key/fill ratio under a canopy. Directional sky wrap and the
 // opposite pavement return brighten dark values without washing out ink.
 let hemisphere=smoothstep(-.825,.93,l.n.y+.17*dot(l.n,l.fill));
 let brush=mix(.317+.683*hemisphere,.738,skin);
 let fill=(f.sky.xyz*(.075+.098*brush)*l.incident.w+f.bounce.xyz*(.226-.084*brush));
 let warmth=mix(vec3f(.029,.024,.017),vec3f(.16,.076,.027),skin);
 let floorLight=fill*(.691+.637*shadeMix)+warmth*(.16+.84*shadeMix);
 return gentle+floorLight+skin*vec3f(.024,.009,.0);
}
fn materialFinish(c:vec3f,l:Lighting,skin:f32,baseColor:vec3f,metal:f32)->vec4f{
 let base=max(vec3f(.0),c*irradiance(l,skin));
 let luma=dot(c,vec3f(.2126,.7152,.0722));
 let dark=smoothstep(.006,.063,luma)*(1.-smoothstep(.175,.47,luma));
 let skyReturn=(.36+.64*smoothstep(-.48,.92,l.n.y))*(.11+.28*l.rim);
 let indirect=(f.sky.xyz*skyReturn*l.incident.w+f.bounce.xyz*(.25-.102*l.n.y))*.111;
 let sheen=(1.-skin)*dark*indirect;
 // E/pi from actual hit surfaces. Preserve the hue of the reflected
 // spectrum and roll off only extreme emissive returns. The visibility
 // channel attenuates diffuse skylight alone. It cannot dim a specular
 // highlight, the directional key, local lighting or the new bounce.
 let flux=l.incident.xyz;
 let peak=max(flux.r,max(flux.g,flux.b));
 let energy=flux/(1.+.596*peak);
 let warmth=mix(energy,vec3f(dot(energy,vec3f(.284,.557,.159))),.293*skin);
 let receiver=min(baseColor,max(vec3f(0.),c)*1.315);
 let returnLight=receiver*warmth*(1.-sat(metal))*(1.+.173*(1.-l.visibility))*(1.-.428*skin);
 let trim=l.rim*mix(.011,.116,metal)*(1.-skin);
 let tint=mix(l.local,vec3f(dot(l.local,eyeResponse)),.187*skin);
 let incident=tint*(trim+receiver*(1.-sat(metal)*.283));
 return vec4f((base+sheen+returnLight+incident)*f.tune.z,1.);
}
fn finish(c:vec3f,l:Lighting,skin:f32)->vec4f{
 return materialFinish(c,l,skin,l.dye,.0);
}
fn rimColour()->vec3f{
 return mix(mix(vec3f(.938,.732,.451),vec3f(1.546,.693,.276),f.key.w),vec3f(.396,.736,1.159),f.sun.w);
}
fn shadeTint()->vec3f{
 return mix(mix(vec3f(1.17,1.16,1.14),vec3f(1.,.95,1.131),f.key.w),vec3f(.99,1.04,1.19),f.sun.w);
}
@fragment fn trimPixel(i:Vertex)->@location(0) vec4f{
 let l=lightFor(i,true);
 let radiance=finish(i.color,l,1.);
 // The high-value corneal marks are separate, eyelid-morphed geometry.
 // Light only that existing pigment. A moving eyelid occludes it naturally.
 let fleck=smoothstep(.966,.983,i.color.g)*smoothstep(.941,.961,i.color.b);
 let orbit=smoothstep(.019,.032,abs(i.local.x))*(1.-smoothstep(.056,.071,abs(i.local.x)));
 let front=smoothstep(.17,.72,dot(l.v,i.d.xyz))*smoothstep(.034,.067,i.local.z);
 let arclight=f.sky.xyz*.123+l.local*.32;
 let glint=fleck*orbit*front*(.54+.46*l.visibility);
 let boost=(vec3f(.048)+arclight)/(1.+1.7*actorPeak(radiance.rgb));
 return vec4f(radiance.rgb+glint*boost*f.tune.z,1.);
}
@fragment fn ledPixel(i:Vertex)->@location(0) vec4f{
 return vec4f(i.color*(1.04+.476*f.sun.w),1.);
}
@fragment fn crowdPixel(i:Vertex)->@location(0) vec4f{
 let l=lightFor(i,false);
 let n=l.n;let dye=i.color;let id=i.a.x;
 let nd=smoothstep(-.17,-.012,l.nl+.12*l.nv);
 let tint=.10*smoothstep(.62,.74,l.nl)+.03*n.y;
 let rim=smoothstep(.46,.9,1.-l.nv)*(.18+.55*max(0.,n.y+.2));
 var col=dye*(mix(vec3f(.55,.61,.75),vec3f(.975,.984,1.),nd)+vec3f(tint));
 var skin=.0;
 if(id>.5&&id<1.5){
   col=dye*mix(vec3f(.91,.79,.805),vec3f(1.04,1.,.99),smoothstep(-.4,.04,l.nl+.23));
   skin=1.;
 }else if(id>1.5&&id<2.5){
   let edge=smoothstep(.25,.8,dot(n-l.key*.52,cameraRight()));
   col*=.96+edge*.295;
   col+=(vec3f(.075,.067,.08)+dye*.53)*i.a.y*(.46+nd*.42);
   col+=vec3f(.081,.154,.21)*rim;
 }else if(id>2.5&&id<3.5){col=dye;}
 else if(id>3.5&&id<4.5){
   let spec=dot(n,unit(l.key+l.v));
   col+=vec3f(.67,.75,.85)*smoothstep(.87,.94,spec);
 }else {col+=vec3f(.08,.115,.18)*rim;}
 return materialFinish(col,l,skin,i.color,select(.0,.812,id>3.5&&id<4.5));
}
`
