import {detailBindings,detailVertex,finishCode} from './detail-pass.js'
import {formWGSL} from './form-baker.js'
import {weathering} from './runoff.js'
import {coverageDepthWGSL} from '@arcforge2/materials/opaque-depth'
import {sampleLOD} from './detail.wgsl.js'
import {foliageSight} from '../../pipeline/sight.js'
import {ecologyWind} from '../../actors/research/ecology/shader.js'
import {tiled} from './photometry.js'
import {traceSource} from './trace.wgsl.js'
import {radianceWGSL} from '../../fleet/research/radiance/index.js'
import {viewHeader,surfaceHeader,shelterWGSL} from './abi.js'
import {instancesWGSL} from './geometry.js'
export const vectorTools=/* wgsl */`
fn cameraNormal(encoded:vec2f)->vec3f{
 var v=vec3f(encoded,1.-abs(encoded.x)-abs(encoded.y));
 let w=clamp(-v.z,0.,1.);
 v.x+=select(w,-w,v.x>=0.); v.y+=select(w,-w,v.y>=0.);
 return normalize(v);
}
fn normalOctEncoded(v:vec3f)->vec2f{
 let q=v.xy/max(dot(abs(v),vec3f(1.)),1.e-7);
 return select((1.-abs(q.yx))*select(vec2f(-1.),vec2f(1.),q>=vec2f(0.)),q,v.z>=0.);
}
fn hemiUV(r:vec3f)->vec2f{
 return vec2f(atan2(r.x,-r.z)*.159154943+.5,acos(clamp(r.y,-1.,1.))*.318309886);
}
fn unproject(uv:vec2f,z:f32)->vec3f{
 let pos=frame.invVP*vec4f(uv*vec2f(2.,-2.)+vec2f(-1,1),z,1.);
 return pos.xyz/pos.w;
}
fn clipUV(clip:vec4f)->vec2f{
 return clip.xy/max(clip.w,1.e-6)*vec2f(.5,-.5)+.5;
}
fn hashScalar(p:vec2f)->f32{
 var a=fract(p.xyx*vec3f(.10331,.08923,.13761));
 a+=dot(a,a.yzx+31.715);
 return fract((a.x+a.y)*a.z);
}
`
// Only the opaque hard-shadow path is position-only. Branches and leaves
// keep the exact same per-vertex breeze, UV flutter and alpha-test program.
// Projection order matches shadowVertex, including cascade depth bias.
const sunCasters=/* wgsl */`
override sunLayer:u32=0u;
fn sunClip(w:vec4f)->vec4f{
 if(sunLayer==1u){return frame.shadow1*w;}
 if(sunLayer==2u){return frame.shadow2*w;}
 return frame.shadow0*w;
}
@vertex fn rigidCaster(@location(0) p:vec3f,@builtin(instance_index) slot:u32)->ShadowHit{
 let id=slots[slot];
 let item=items[id.source];
 let m=models[id.parent&1048575u];
 let wp=m.matrix*itemPoint(item,p);
 return ShadowHit(sunClip(wp),vec2f(0.),id.parent>>20u);
}
`
function worldProgram(meta,detail=false,mode='mat.features.w',compact=false){
 const plate=detail&&!compact
 return viewHeader+surfaceHeader+vectorTools+instancesWGSL+weathering+(detail?detailBindings:'')+/* wgsl */`
@group(0) @binding(1) var<storage,read> items:array<Item>;
@group(0) @binding(2) var<storage,read> models:array<Model>;
@group(0) @binding(3) var<storage,read> slots:array<Slot>;
@group(0) @binding(4) var<uniform> lightLayer: vec4u;
@group(0) @binding(5) var roofs:texture_2d<u32>;
${shelterWGSL}
${sampleLOD}
struct Input {
 @location(0) p:vec3f, @location(1) oct:vec2f, @location(2) uv:vec2f,
 @location(3) rgb:vec4f, ${meta===4?'@location(4) aux:vec4f,':meta?'@location(4) aux:f32,':''}
 @builtin(instance_index) slot:u32,
}
struct Hit {
 @builtin(position) @invariant clip: vec4f,
 @location(0) world:vec3f, @location(1) normal:vec3f,
 @location(2) local:vec3f, @location(3) localNormal:vec3f,
 ${compact?'':'@location(4) @interpolate(flat) dim:vec3f,'}
 @location(5) uv:vec2f, @location(6) @interpolate(flat) paint:vec3f,
 @location(7) vertexColor:vec4f, ${compact?'':'@location(8) finish:vec4f,'}
 @location(9) previous:vec4f,
 @location(10) @interpolate(flat) portion:u32,
 ${plate?'@location(11) plate:vec3f, @location(12) tangent:vec4f,':''}
}
fn breeze(p:vec3f,time:f32,height:f32,uv:vec2f)->vec3f{
 let phase=time*1.584+dot(p,vec3f(.55,.153,.32));
 let k=sin(phase)+.416*sin(phase*2.28)+.19*sin(time*3.78+p.x*.214);
 let a=sin(time*4.46+dot(p,vec3f(4.36,1.69,3.51)));
 let r=smoothstep(1.29,6.821,height);
 let flutter=select(0.,fract(uv.y*4.)*a*(.19+.81*smoothstep(.78,1.69,height)),${mode}==1.);
 return vec3f(k*.047+a*.008,a*.011,.024*sin(phase*1.376)+a*.011)*r+vec3f(.009,.014,.008)*flutter;
}
fn itemPoint(o:Item,p:vec3f)->vec4f{
 let b=vec4f(p,1.);
 return vec4f(dot(o.r0,b),dot(o.r1,b),dot(o.r2,b),1.);
}
${ecologyWind}
fn brush(pos:vec3f,headPt:vec4f,tailPt:vec4f,rest:f32)->vec3f{
 let d=tailPt.xz-headPt.xz;
 let t=clamp(dot(pos.xz-headPt.xz,d)/max(dot(d,d),1e-6),0.,1.);
 let q=mix(headPt,tailPt,t);
 let gap=pos.xz-q.xz;
 let dist=sqrt(dot(gap,gap)+.000637);
 let rim=1.-smoothstep(q.w*.26,q.w*1.42,dist);
 let reach=1.-smoothstep(.969,1.731,abs(pos.y-q.y));
 let force=rim*reach*mix(1.,rest,t);
 return vec3f(gap/dist*force,force);
}
fn pressed(w:vec3f,h:f32,slot:u32)->vec3f{
 let a=frame.sweep[slot];
 // No trail across a teleport. The retained tail relaxes after the player
 // passes. Wind, interaction, previous clip and shadow use the same roots.
 if(a.w<.001||dot(w.xz-a.xz,w.xz-a.xz)>121.){return vec3f(0.);}
 let b=frame.sweep[slot+1u];let c=frame.sweep[slot+2u];
 let now=brush(w,a,b,.88);
 let old=brush(w,b,c,.03)*.88;
 let k=select(now,old,old.z>now.z);
 let tip=clamp(h,0.,1.);
 let lateral=min(.353,.49*tip)*(.631+.41*tip);
 let fold=min(1.,.44+a.w*.423);
 return vec3f(k.x*lateral,-tip*fold*k.z*(.714+.221*k.z),k.y*lateral);
}
// Scale the whole clump about its planted base. Subtracting the unscaled
// model-space Y used to leave green horizontal slivers above steep slopes.
fn bladeEnvelope(root:vec3f)->f32{
 let focal=.5*frame.screen.y*frame.proj[1][1];
 let optic=clamp(sqrt(max(.001,focal/802.)),1.,1.32);
 let d=distance(root,frame.eye.xyz)/optic;
 let seed=fract(dot(fract(root.xz*.1031),vec2f(26.83,31.41)));
 return smoothstep(.227,.656,d*optic)*(1.-smoothstep(26.+seed*10.3,48.6+seed*7.2,d));
}
fn deform(v:Input,w:vec4f,t:f32,slot:u32,base:vec4f)->vec4f{
 if(${mode}==4.){
   let bend=ecologyWind(w.xyz,v.uv,t)+pressed(w.xyz,v.p.y,slot);
   let scale=vec3f(sqrt(base.w),base.w,sqrt(base.w));
   return vec4f(base.xyz+(w.xyz-base.xyz+bend)*scale,1.);
 }
 if(${mode}==1.||${mode}==2.){
   return vec4f(w.xyz+breeze(w.xyz,t,v.p.y,v.uv),1.);
 }
 if(${mode}==3.){
   let h=sin(w.z*.821-w.x*.348+t*1.322)+.79*sin(w.z*.55+w.x*.727-t*1.164);
   return vec4f(w.x,w.y+h*mix(.026,.007,mat.extra[0].x),w.z,1.);
 }
 return w;
}
@vertex fn envelopeDepth(v:Input)->@builtin(position) @invariant vec4f{
 let slot=slots[v.slot];
 let model=models[slot.parent&1048575u];
 let base=itemPoint(items[slot.source],v.p);
 return frame.vp*(model.matrix*base);
}
${coverageDepthWGSL}
@vertex fn meshVertex(v:Input${plate?',@builtin(vertex_index) corner:u32':''})->Hit{
 let slot=slots[v.slot];
 let o=items[slot.source];
 let model=models[slot.parent&1048575u];
 let base=itemPoint(o,v.p);
 var seat=vec4f(0.);
 if(${mode}==4.){
    let anchor=(model.matrix*vec4f(o.r0.w,o.r1.w,o.r2.w,1.)).xyz;
    seat=vec4f(anchor,bladeEnvelope(anchor));
 }
 let w=deform(v,model.matrix*base,frame.clock.x,0u,seat);
 var oldPosition=model.matrix*base;
 if(model.extent.z< -.5){
    oldPosition=models[u32(-1.-model.extent.z)].matrix*base;
 }
 let previous=deform(v,oldPosition,frame.clock.x-frame.clip.z,3u,seat);
 let m=transpose(mat3x3f(o.r0.xyz,o.r1.xyz,o.r2.xyz));
 let ax=vec3f(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
 let worldM=mat3x3f(model.matrix[0].xyz,model.matrix[1].xyz,model.matrix[2].xyz);
 let scale=vec3f(dot(worldM[0],worldM[0]),dot(worldM[1],worldM[1]),dot(worldM[2],worldM[2]));
 let localNormal=cameraNormal(v.oct);
 let n=normalize(worldM*((m*(localNormal/max(ax,vec3f(1.e-12))))/max(scale,vec3f(1.e-12))));
 let tint=select(vec4f(1.),v.rgb,mat.features.y>.5);
 ${plate?detailVertex:''}
 return Hit(frame.vp*w,w.xyz,n,v.p,localNormal,${compact?'':'sqrt(ax),'}v.uv,o.tint.rgb,tint,${compact?'':(meta===4?'v.aux':meta?'vec4f(v.aux,0.,0.,0.)':'vec4f(0.)')+','}frame.prevVP*previous,slot.parent>>20u${plate?',plate,tangent':''});
}
struct ShadowHit { @builtin(position) clip:vec4f,@location(0) uv:vec2f,@location(1) @interpolate(flat) portion:u32, }
${!meta&&!detail?sunCasters:''}
@vertex fn shadowVertex(v:Input)->ShadowHit{
 let id=slots[v.slot];
 let item=items[id.source];
 let m=models[id.parent&1048575u];
 var seat=vec4f(0.);
 if(${mode}==4.){
    let anchor=(m.matrix*vec4f(item.r0.w,item.r1.w,item.r2.w,1.)).xyz;
    seat=vec4f(anchor,bladeEnvelope(anchor));
 }
 let wp=deform(v,m.matrix*itemPoint(item,v.p),frame.clock.x,0u,seat);
 var clip=frame.shadow0*wp;
 if(lightLayer.x==1u){clip=frame.shadow1*wp;}
 if(lightLayer.x==2u){clip=frame.shadow2*wp;}
 return ShadowHit(clip,v.uv,id.parent>>20u);
}
// A zero-width transition must never contribute a full solid shadow.
// No colour targets, extra draw or alpha texture are needed for solids.
@fragment fn fadeShadow(v:ShadowHit) {
 if(outsideCoverage(v.clip.xy,v.portion,0u)){discard;}
}
@fragment fn cutShadow(v:ShadowHit) {
 if(textureSample(tex0,edge,v.uv).a<mat.pbr.z||outsideCoverage(v.clip.xy,v.portion,0u)){discard;}
}
fn nativeInput(i:Hit)->SurfaceIn{
 return SurfaceIn(i.world,normalize(i.normal),i.local,normalize(i.localNormal),${compact?'vec3f(0.)':'i.dim'},i.uv,i.paint,i.vertexColor,${compact?'vec4f(0.)':'i.finish'});
}
// Filter a virtual quarter round by projected pixel footprint. No new
// triangles, UV splits, or buffers. Edge axes come from the actual sheet,
// including oblique piers, stepped parapets and mirrored instance transforms.
fn cornerDelta(i:SurfaceIn)->vec3f{
 let f=i.finish;
 let box=f.z<0.&&f.w==0.;
 let side=abs(i.localNormal);
 let dims=select(select(i.dim.xy,i.dim.xz,side.y>.5),i.dim.zy,side.x>.5);
 let uv=select(f.xy,f.xy*dims,box);
 let wh=select(abs(f.zw),dims,box);
 let a=dpdx(uv);let b=dpdy(uv);
 let X=dpdx(i.world);let Y=dpdy(i.world);
 let extent=min(wh.x,wh.y);
 let radius=min(extent*.22,select(.0095,.014,f.z>0.));
 let fw=abs(a)+abs(b);
 let d=min(uv,wh-uv);
 // A curved curtain wall has no hard return at its tessellation lines.
 let skip=f.z>0.&&(wh.x<2.7||abs(i.normal.y)>.26);
 let on=any(d<vec2f(radius)+fw*.38);
 if(!on||extent<.003||skip||any(d<vec2f(-.0001))||min(fw.x,fw.y)>.166){return vec3f(0.);}
 let det=a.x*b.y-a.y*b.x;
 if(abs(det)<1e-13){return vec3f(0.);}
 let U=normalize((X*b.y-Y*a.y)*sign(det));
 let V=normalize((Y*a.x-X*b.x)*sign(det));
 let fade=radius/(radius+.58*fw);
 let t=clamp(1.-d/(vec2f(radius)+.38*fw),vec2f(0.),vec2f(1.));
 let s=t*.70710678;
 let slope=s*inverseSqrt(1.-s*s)*fade*sign(uv-.5*wh);
 return U*slope.x+V*slope.y;
}
fn tangentNormal(i:SurfaceIn,uv:vec2f,ts:vec3f)->vec3f{
 let u=dpdx(uv);let v=dpdy(uv);
 let n=normalize(i.normal);
 let S=cross(dpdy(i.world),n);let T=cross(n,dpdx(i.world));
 let a=S*u.x+T*v.x;
 let b=S*u.y+T*v.y;
 let den=max(dot(a,a),dot(b,b));
 let inv=select(0.,inverseSqrt(max(den,1.e-20)),den>1.e-19);
 let handed=select(-1.,1.,dot(dpdx(i.world),S)>=0.);
 return normalize((a*ts.x+b*ts.y)*inv*handed+n*ts.z);
}
`}
export const worldWGSL={0:worldProgram(0),1:worldProgram(1),4:worldProgram(4)}
export const detailedWorld={0:worldProgram(0,true),1:worldProgram(1,true),4:worldProgram(4,true)}
// Same wind, relief, LOD grain and sightline, but reject transparent
// leaf pixels before running the material library.
export function canopyProgram(channels,code){
 return worldProgram(channels,true,'1.')+code+makeGBuffer(1,true)
}
// Only for uncharted, zero-auxiliary plant meshes. Keep both wind samples,
// cutout, sightline, original PBR gradients and LOD coverage.
export function neutralPlantProgram(leaf,code){
 return worldProgram(0,true,leaf?'1.':'2.',true)+code+makeGBuffer(1,leaf,true)
}
export const gbufferOutput=makeGBuffer(0)
export const detailedGBuffer=makeGBuffer(3)
export const finishGBuffer=[gbufferOutput,makeGBuffer(1),makeGBuffer(2),detailedGBuffer]
function makeGBuffer(detail,canopy=false,compact=false){const mode=canopy?'1.':compact?'2.':'mat.features.w';return (canopy||compact?'':formWGSL)+(detail?finishCode(detail,canopy,compact):'')+/* wgsl */`
${foliageSight}
fn fadePost(p:vec3f,q:vec4f)->f32{
 let d=distance(p.xz,q.xy);
 let t=1.-smoothstep(q.z*.77,q.z*1.43+.0001,d);
 let y=p.y-frame.sweep[0].y;
 return q.w*t*smoothstep(.07,.49,y)*(1.-smoothstep(2.967,4.641,y));
}
struct Packed {
 @location(0) base:vec4f, @location(1) tangent:vec4f,
 @location(2) energy:vec4f, @location(3) flow:vec2f,
}
@fragment fn fragment(i:Hit,@builtin(front_facing) front:bool)->Packed{
 let chart=nativeInput(i);
 var s=architecture(chart);
 ${canopy||compact?'':'if(frame.optics.x>.5){s=bakedForm(chart,s);}'}
 ${detail?'s=bxFinish(i,chart,s);':''}
 if(${canopy?'':'s.alpha<=max(.0001,mat.pbr.z)||'}outOfLOD(i.clip.xy,i.portion)){discard;}
 if(frame.sight.w>0.&&(${mode}==1.||${mode}==2.||${mode}==8.)){
   if(branchInView(i.world,i.clip.xy)){discard;}
 }
 if(frame.posts[0].w+frame.posts[1].w>.01){
   let fade=max(fadePost(i.world,frame.posts[0]),fadePost(i.world,frame.posts[1]));
   let grain=fract(52.982*fract(dot(floor(i.clip.xy),vec2f(.06711,.005838)))) ;
   if(grain<.962*fade){discard;}
 }
 var n=normalize(s.normal);
 if(!front&&s.kind!=1.){n*=-1.;}
 let r=clamp(s.roughness,.048,1.);
 let nv=normalOctEncoded(n)*.5+.5;
 let uv=i.clip.xy*frame.screen.zw;
 let vel=uv-clipUV(i.previous);
 let history=select(vec2f(0.),clamp(vel,vec2f(-1.),vec2f(1.)),frame.clip.w>.5);
 ${compact?'':/* wgsl */`if(mat.pbr.w>.5&&abs(i.finish.x-31.)<.01){
   return Packed(vec4f(.0,.0,.0,1.),vec4f(nv,.1,.055),vec4f(i.uv,0.,8.),history);
 }`}
 return Packed(vec4f(sqrt(max(vec3f(0.),s.albedo)),s.ao),vec4f(nv,r,s.metallic),
   vec4f(max(vec3f(0.),s.emission),s.kind),history);
}
`}
export const clearOutput=tiled+radianceWGSL(2,3)+/* wgsl */`
@group(2) @binding(0) var envMap:texture_2d<f32>;
@group(2) @binding(1) var sunSampler:sampler;
@group(2) @binding(2) var litMap:texture_2d<f32>;
@group(2) @binding(5) var intervals:texture_2d<f32>;
@group(2) @binding(6) var viewportDepth:texture_depth_2d;
@group(2) @binding(7) var opaqueNormal:texture_2d<f32>;
@group(2) @binding(8) var<storage,read> windowLamps:Bundle;
@group(2) @binding(9) var<storage,read> windowTiles:array<Tile>;
fn glazingResponse(p:vec2u,world:vec3f,n:vec3f,v:vec3f,r:f32)->vec3f{
  let bin=binFor(p);
  var tint=vec3f(.0);
  let axis=reflect(-v,n);
  for(var j=0u;j<windowTiles[bin].count;j++){
    let lamp=windowLamps.value[windowTiles[bin].index[j]];
    let dp=lamp.sphere.xyz-world;
    let d2=dot(dp,dp);
    if(d2>=lamp.sphere.w*lamp.sphere.w||dot(dp,n)<=.0){continue;}
    let li=dp*inverseSqrt(max(.00001,d2));
    let energy=bxIntensity(lamp,li,d2);
    let size=max(.004,r*r*.389);
    let c=max(.0,dot(li,axis));
    let g=size/(size+(1.-c));
    tint+=lamp.lumens.rgb*energy*(.0026+.181*g*g);
  }
  return tint/(1.+max(tint.r,max(tint.g,tint.b))*.263);
}
fn readFineDepth(q:vec2i)->f32{return textureLoad(viewportDepth,q,0);}
fn readFineNormal(q:vec2i)->vec3f{return cameraNormal(textureLoad(opaqueNormal,q,0).xy*2.-1.);}
${traceSource}
@fragment fn fragment(i:Hit,@builtin(front_facing) front:bool)->@location(0) vec4f{
 let s=architecture(nativeInput(i));
 let v=frame.eye.xyz-i.world;
 let V=normalize(v);
 if(s.alpha<=max(.00001,mat.pbr.z)||outOfLOD(i.clip.xy,i.portion)){discard;}
 let n=normalize(select(-s.normal,s.normal,front));
 let spec=reflect(-V,n);
 let glassRough=select(s.roughness,max(.229+.032*(1.-abs(dot(n,V))),s.roughness),s.kind==2.);
 let level=glassRough*f32(textureNumLevels(envMap)-1u);
 let refr=textureSampleLevel(envMap,sunSampler,hemiUV(spec),level).rgb;
 let fresnel=pow(1.-clamp(dot(n,V),0.,1.),4.);
 let light=(frame.sky.rgb*.66+frame.key.rgb*max(0.,dot(frame.sun.xyz,n))*.318);
 var rgb=s.emission+s.albedo*light;
 var opacity=s.alpha;
 if(s.kind==2.){
   let dayDim=mix(.598,.892,frame.clock.y);
   let shadedRefr=refr*mix(dayDim,.67,smoothstep(.18,.78,spec.y));
   var bounce=shadedRefr;
   if(frame.post.y>.5){
     let local=localRadiance(i.world,spec,glassRough,shadedRefr,sunSampler);
     let hit=rayTrace(i.world,n,spec,glassRough,.5,55);
     let radiance=textureSampleLevel(litMap,edge,hit.xy,max(.883,lodFromRay(hit.z,glassRough))).rgb;
     bounce=mix(local,radiance,hit.w);
   }
   let energy=mix(.069,.714,fresnel);
   let streak=glazingResponse(vec2u(i.clip.xy),i.world,n,V,glassRough);
   let k=clamp(energy+opacity*(1.-energy),.0,.972);
   rgb=(rgb*opacity*(1.-energy)+bounce*energy+streak*min(.54,k*1.39))/max(k,.001);
   opacity=k;
 }
 let farFog=1.-exp(-.000000112*dot(v,v)-.00037*length(v));
 return vec4f(mix(rgb,frame.haze.rgb,farFog),opacity);
}
`

// Reflection target is linear HDR. Empty pixels stay transparent so the
// higher resolution, prefiltered sky remains continuous at the horizon.
export const tideOutput=/* wgsl */`
@fragment fn reflectedFragment(i:Hit,@builtin(front_facing) front:bool)->@location(0) vec4f{
 let s=architecture(nativeInput(i));
 if(s.kind==4.||i.world.y<frame.eye.w-.012||s.alpha<=max(.0001,mat.pbr.z)||outOfLOD(i.clip.xy,i.portion)){discard;}
 let n=normalize(select(-s.normal,s.normal,front||s.kind==1.));
 let dist=distance(frame.eye.xyz,i.world);
 let albedo=s.albedo*mix(1.,.694,s.metallic);
 let l=clamp(dot(n,frame.sun.xyz)+select(.0,.167,s.kind==1.),0.,1.);
 let sky=frame.sky.rgb*mix(.873,.39,frame.clock.y);
 let indirect=mix(frame.bounce.rgb,sky,clamp(n.y*.5+.546,.0,1.));
 let direct=frame.key.rgb*(.309*l);
 var lit=albedo*(direct+indirect*s.ao)+s.emission;
 // The driver's rear view shares this pipeline, but only the reflected
 // eye lies below the optical plane. Preserve the rear camera's grade.
 if(frame.eye.y>=frame.eye.w){
    let fog=1.-exp(-pow(.00039*dist,2.)-.00032*dist);
    return vec4f(mix(lit,frame.haze.rgb,fog),1.);
 }
 let night=frame.clock.y;let dusk=frame.clock.z;
 let eyeRay=(frame.eye.xyz-i.world)/max(.001,dist);
 let height=max(.0,i.world.y-frame.eye.w);
 let facing=dot(eyeRay,frame.sun.xyz);
 let bits=i32(round(s.kind));
 let tag=bits&15;
 // Island leaf clusters and their solid cores are authored in the
 // terrain pass. Never apply leaf transmission to cliffs or wet sand.
 let spray=tag==7&&mat.extra[0].w==62.;
 let core=tag==7&&mat.extra[0].w==61.&&abs(i.finish.z-3.)<.25;
 if(spray||core||tag==1){
    let level=select(select(s.ao,i.finish.y,core),i.finish.x,spray);
    let open=clamp(.61*s.ao+.39*level,.0,1.);
    let face=smoothstep(-.71,.53,facing);
    let sunward=smoothstep(.018,.857,l)*(.39+.61*face);
    let green=smoothstep(.002,.118,albedo.g-.5*(albedo.r+albedo.b));
    // From the water we mostly see shaded undersides, even when the
    // cluster normal points skyward. Keep the lit outer sprays warm.
    let tint=mix(vec3f(.772,.812,1.054),vec3f(1.029,.984,.924),sunward);
    let keyGain=(.702+.298*open)*(.551+.449*face);
    let leaf=albedo*(direct*keyGain+indirect*(.936*s.ao))*tint+s.emission*.84;
    let pearl=dot(leaf,vec3f(.213,.715,.072))*vec3f(.865,1.004,1.174);
    let crown=mix(leaf,pearl,(.245-.112*sunward)*green);
    lit=mix(lit,crown,(.428+.572*green)*(1.-.43*night-.161*dusk));
 }else if(tag>=9&&tag<=12){
    // Keep room lighting independent of window reflectivity. The same
    // survey bits as skylineDaylight reduce sky return behind a neighbour.
    let clear=1.-clamp(f32(bits>>4u)/7.,.0,1.);
    let band=smoothstep(2.,108.,height);
    let pane=(1.-smoothstep(.15,.49,s.roughness))*select(1.,.44,tag==12);
    let grazing=1.-abs(dot(n,eyeRay));
    let open=(.132+.868*clear)*(.263+.737*band);
    let skyTint=mix(frame.sky.rgb,frame.haze.rgb,.277+.378*dusk);
    let rim=skyTint*pane*open*(.085+.069*band+.11*grazing*grazing);
    let side=smoothstep(.031,.618,l);
    let tint=mix(vec3f(.628,.807,1.126),vec3f(1.061,1.021,.946),side);
    let wall=albedo*(direct+indirect*s.ao*(.782+.218*band))*tint+rim;
    lit=mix(wall+s.emission,lit,night);
 }
 // The deferred sea term already includes air from the eye to the wave.
 // Only integrate the remaining segment: tau(d) - tau(d - path), for
 // tau(d) = a*d + b*d^2. A grazing view keeps the lower shoreline clear.
 let path=dist*height/max(.001,i.world.y-frame.eye.y);
 let tau=path*(.000169+.000000066*(2.*dist-path));
 let fog=1.-exp(-tau*(1.+.278*night+.174*dusk+.767*frame.weather.z));
 let glow=clamp(-facing,.0,1.);
 let haze=frame.haze.rgb*mix(vec3f(.98,1.,1.013),vec3f(.623,.731,.543),night);
 let mist=mix(haze,vec3f(1.271,.659,.329),dusk*(.04+.234*glow*glow*glow*glow));
 return vec4f(mix(lit,mist,fog),1.);
}`
