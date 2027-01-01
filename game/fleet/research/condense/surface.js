import * as T from 'three'
import {leaseAtlas} from '../../atlas.js'

// One immutable material for every colour and vehicle tier. A nibble in
// the instance red channel stores head / stop / port / starboard switches.
// Instance storage remains normalized and HDR light energy is reconstructed
// after interpolation. No per-car uniforms or CPU material churn.
const roadSurface=/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let packed=fract(i.instanceColor.x)*16.;
 let flags=u32(packed);
 let lamp=f32(flags&1u);
 let brake=f32((flags>>1u)&1u);
 let turnL=f32((flags>>2u)&1u);
 let turnR=f32((flags>>3u)&1u);
 let paint=vec3f(fract(packed)/.9375,i.instanceColor.yz);
 let k=i32(i.finish.x+.5);
 let dx=dpdx(i.uv);let dy=dpdy(i.uv);
 let v=normalize(frame.eye.xyz-i.world);
 let rim=1.-clamp(abs(dot(v,i.normal)),0.,1.);
 s.albedo=i.vertexColor.rgb;s.roughness=.586;s.metallic=.018;
 if(k==1||k==2){
  s.albedo=select(paint,i.vertexColor.rgb,k==2)+vec3f(.021,.039,.056)*rim*rim;
  s.kind=6.;s.roughness=select(.242,.273,k==2);s.metallic=select(.209,.267,k==2);
 }else if(k>=3&&k<=9){
  let hue=array<vec3f,7>(vec3f(.693,.887,1.),vec3f(1.,.005,.012),vec3f(1.,.267,.007),
     vec3f(1.,.267,.007),vec3f(.036,.946,.799),vec3f(1.,.669,.291),vec3f(.625,.864,1.));
  let glow=.409+.73*lamp;
  let lum=array<f32,7>(.173+lamp*2.86,.051+lamp*.31+brake*1.96,turnL*3.21,turnR*3.21,glow*1.37,glow*.947,glow*.81);
  s.albedo=hue[k-3]*select(.365,.249,k==4);s.emission=hue[k-3]*lum[k-3];
  s.roughness=.197;s.metallic=.146;
 }else if(k>=10&&k<=13){
  let texel=textureSampleGrad(tex0,edge,i.uv,dx,dy);
  s.albedo=texel.rgb;s.alpha=select(.0,1.,texel.a>.4);
  if(k>10){s.emission=s.albedo*(.766+lamp*.646);s.albedo*=.45;}
 }else if(k==14){
  s.albedo=vec3f(.009,.023,.049);s.roughness=.219;s.kind=2.;s.metallic=.19;
 }else if(k==17){
  s.roughness=.234;s.metallic=.784;
 }else if(k==18||k==20){
  s.roughness=.791;
 }else if(k==29){
  s.roughness=.141;s.metallic=.269;
  s.albedo=vec3f(.159,.002,.005);s.emission=vec3f(1.,.003,.008)*(.067+.45*lamp+2.86*brake);
 }else if(k==30){
  s.albedo=vec3f(.024,.039,.059)*(.84+.26*rim);s.roughness=.39;s.metallic=.331;
 }
 return s;
}`

export function roadMaterial(){
 const map=leaseAtlas()
 const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.1,roughness:.467})
 m.name='BX / district traffic'
 m.bxTraffic={id:'fleet.district',wgsl:roadSurface,textures:[map.image]}
 return {m,release(){m.dispose();map.release()}}
}
