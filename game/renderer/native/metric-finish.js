import {intersectHeightWGSL} from '@arcforge2/materials'
import {finishes} from '../../pipeline/finish.js'

// The ORMH atlas already contains the exact joints, fasteners and ribs of
// the authored asset. Never overlay a second panel grid or use metalness=1
// (the multiplier for its blue channel) to infer that a timber deck is steel.
const family={quay:1,roof:2,facade:3,patina:4}
export function mappedFinish(m){
 const key=m.userData?.finish
 if(!Object.hasOwn(family,key)||!m.map||!m.roughnessMap||!m.normalMap||m.transparent)return null
 return [finishes[key].relief,family[key]]
}
export const mappedHelpers=/* wgsl */`
fn bxMapHeight(q:vec2f,layer:u32,lod:f32)->f32{
 return textureSampleLevel(tex2,rep,fract(q),lod).a;
}
${intersectHeightWGSL('bxMap')}
// Express a world displacement in the source texture chart. Compute it
// from the UV Jacobian so irregular triangulation, mirrored joins, metres
// and UVs that cover a whole plank all work with the same solver.
fn bxMapOffset(i:SurfaceIn,uv:vec2f,gx:vec2f,gy:vec2f,dx:vec3f,dy:vec3f)->vec2f{
 let ray=frame.eye.xyz-i.world;
 let range=max(.001,length(ray));
 let v=ray/range;
 let n=normalize(i.normal);
 let facing=dot(n,v);
 let a=cross(dy,n);
 let b=cross(n,dx);
 let jac=dot(dx,a);
 let footprint=max(length(dx),length(dy));
 let gain=frame.surfaceFX.x*smoothstep(.086,.256,facing)*
   (1.-smoothstep(.008,.036,footprint))*(1.-smoothstep(5.,19.,range));
 if(abs(jac)<1.e-12||gain<.001){return vec2f(0.);}
 let st=(gx*dot(v,a)+gy*dot(v,b))/jac;
 let span=mat.extra[1].y*gain/max(.23,facing);
 let pixels=f32(textureDimensions(tex2,0).x);
 let rayTex=st*span;
 let projected=length(rayTex)*pixels;
 if(projected<.18){return vec2f(0.);}
 let delta=rayTex*inverseSqrt(1.+dot(rayTex,rayTex)*5642.);
 let m=max(abs(gx.x*gy.y-gx.y*gy.x),.136*max(dot(gx,gx),dot(gy,gy)));
 let level=.5*log2(max(1.,m*pixels*pixels));
 let plane=.5098;
 let h=bxMapIntersect(uv+delta*(1.-plane),delta,0u,level,select(6u,9u,projected>2.7));
 return delta*((h-plane)*smoothstep(.18,.53,projected));
}
`
export const mappedBody=/* wgsl */`
 let gx=dpdx(uv);let gy=dpdy(uv);
 let at=uv+bxMapOffset(i,uv,gx,gy,dpdx(i.world),dpdy(i.world));
 let tile=textureSampleGrad(tex0,rep,at,gx,gy);
 let normal=textureSampleGrad(tex1,rep,at,gx,gy).xyz*2.-1.;
 let relief=textureSampleGrad(tex2,rep,at,gx,gy);
 s.albedo*=tile.rgb;s.alpha*=tile.a;
 s.ao=relief.r;s.roughness*=relief.g;s.metallic*=relief.b;
 var grain=normal.xy*m.yz;
 let profile=i32(mat.extra[1].z);
 let fade=frame.surfaceFX.y*(1.-smoothstep(.018,.079,worldPixel));
 if(fade>.001){
   let cavity=clamp(.34-relief.a+.95*(1.-relief.r),0.,1.);
   let wood=profile==1;
   let scratchScale=select(vec2f(2.36,2.68),vec2f(.745,3.17),wood);
   let detail=textureSampleGrad(tex2,rep,at*scratchScale+vec2f(.19,.34),gx*scratchScale,gy*scratchScale);
   // Exclude fasteners and board joints from the secondary fibre chart.
   let valid=select(1.,smoothstep(.965,.998,detail.r)*(1.-smoothstep(.04,.35,detail.b)),wood);
   let micro=mix(vec2f(.552,.51),detail.ga,valid);
   let scuff=smoothstep(.19,.48,.61*micro.x+.5*(.53-micro.y)+cavity*.289);
   let metal=select(.0,1.,profile==2||profile==4);
   if(wood){
     // Individual plank absorption, anisotropic pores and a worn clear
     // seal. Never sample the nail mask as a second displaced row of nails.
     let row=floor(at.y*16.);
     let panel=vec2f(floor(at.x*2.+fract(.5*row)),row);
     let stain=hashScalar(panel+vec2f(.743,.28))-.5;
     let oil=hashScalar(panel+vec2f(.365,75.1));
     let uvp=fract(at*vec2f(2.,16.)+vec2f(fract(.5*row),.0));
     let edge=min(uvp.y,1.-uvp.y);
     let strandUV=at*scratchScale+vec2f(.19,.34);
     let r=fract(strandUV*vec2f(2.,16.)+vec2f(fract(.5*floor(strandUV.y*16.)),0.));
     let minEdge=min(r,1.-r);
     let clear=smoothstep(.006,.028,min(minEdge.x,minEdge.y*.135));
     let thread=(textureSampleGrad(tex1,rep,strandUV,gx*scratchScale,gy*scratchScale).xy*2.-1.)*valid*clear;
     // A knot deflects the long vessels instead of stamping a dark disk.
     let grainLOD=1.-smoothstep(.14,.59,max(abs(gx.y),abs(gy.y))*16.*16.);
     let position=vec2f((uvp.x-.5-.57*stain)*2.17,uvp.y-.33-.36*oil);
     let bend=1.-smoothstep(.027,.63,length(position));
     let arc=uvp.y+.348*bend*position.y+.022*sin(uvp.x*9.+oil*11.);
     let waves=sin(arc*95.+.53*sin(arc*47.-uvp.x*2.6)+8.1*stain);
     let poreLine=smoothstep(.46,.98,waves)*grainLOD;
     let pores=clamp(.493+2.38*(micro.x-.552)+.592*thread.y+.197*poreLine,.0,1.);
     let polished=clamp(.71+.27*oil-.37*pores-.31*scuff,.0,1.)*
         smoothstep(.0,.137,edge)*(1.-cavity)*(1.-relief.b);
     let varnish=vec3f(1.)+stain*vec3f(.194,.293,.323)+
         vec3f(.053,.027,.009)*(1.-pores)-vec3f(.051,.071,.081)*pores;
     s.albedo*=mix(vec3f(1.),varnish*(1.-.079*poreLine-.067*bend*oil),fade);
     grain=grain*(1.-polished*fade*.288)+vec2f(thread.x*.084,thread.y*.226+.027*grainLOD*waves)*fade;
     s.roughness=clamp(s.roughness+fade*(.083*pores+.146*cavity-.277*polished-.056*oil),.17,.92);
     s.ao=min(s.ao,1.-fade*cavity*.317);
   }else{
     // Powder coat over roof sheet and speckled mortar on fired slips.
     let cap=clamp(.55+1.4*(relief.a-.5)-scuff*.24,0.,1.);
     let powder=fade*(.057+metal*.063);
     s.albedo*=vec3f(1.)+powder*((detail.r-1.)*.49+cap-.51)*vec3f(1.,.914,.781);
     s.roughness=clamp(s.roughness+powder*(scuff-cap+.76*cavity),.115,.967);
     s.metallic=clamp(s.metallic+powder*metal*(cap-.48),0.,1.);
   }
 }
 s.normal=tangentNormal(i,uv,normalize(vec3f(grain,normal.z)));
`
