// Large panes resolve real sky direction and continuously varying normals.
// Room positions, depth, blind state and interior light schedules are shared
// with every other commercial facade in the survey.
import {MeshStandardMaterial} from 'three'
import {bay} from '../../shops/research/windows.js'
const crystal=bay+/* wgsl */`
fn bxSailCloud(p:vec2f) -> f32{
 let k=vec2u(vec2i(floor(p))+vec2i(1024));
 let a=fract(p);
 let t=a*a*(3.-2.*a);
 let v=mix(bxHash(k).x,bxHash(k+vec2u(1u,0u)).x,t.x);
 let w=mix(bxHash(k+vec2u(0u,1u)).x,bxHash(k+vec2u(1u,1u)).x,t.x);
 return mix(v,w,t.y);
}
fn architecture(i:SurfaceIn)->Surface{
 var skin=newSurface(i);
 let v=normalize(frame.eye.xyz-i.world);
 let n=normalize(i.normal);
 let axis=bxAxes(i);
 let pane=fract(i.uv);
 let id=vec2u(max(floor(i.uv),vec2f(0.)));
 let flake=bxHash(id+vec2u(904u,81u));
 let major=bxHash(vec2u(id.x/4u,21u)).x;
 let fw=max(fwidth(i.uv),vec2f(.0001));
 let resolve=1.-smoothstep(.11,.8,max(fw.x,fw.y));
 let r=reflect(-v,n);
 let day=(1.-frame.clock.y)*(1.-.26*frame.clock.z);
 let horizon=smoothstep(-.14,.591,r.y);
 let skylight=.457+.373*horizon+.073*sin(r.x*2.-r.z*3.);
 let hotel=mat.extra[0].x;
 let dye=mix(vec3f(.019,.214,.54),vec3f(.035,.333,.499),hotel);
 let sky=mix(vec3f(.014,.081,.23),dye*vec3f(1.19,1.28,1.45),horizon);
 let band=bxPeriodic(i.uv.x,.036,.026,fw.x)+bxPeriodic(i.uv.y,.006,.038,fw.y);
 let shade=bxPeriodic(i.uv.y,.836,.114,fw.y);
 let join=bxPeriodic(i.uv.y,.034,.012,fw.y);
 let corner=bxPeriodic(i.uv.x,.076,.012,fw.x);
 let framed=clamp(band+.21*shade,0.,1.)*resolve;
 let open=clamp(.977-framed,0.,1.);
 let delta=clamp(abs(dot(n,v)),0.,1.);
 let glaze=.483+.692*pow(1.-delta,3.);
 let spec=pow(max(0.,dot(frame.sun.xyz,r)),144.);
 let streak=pow(max(0.,dot(frame.sun.xyz,r)),15.);
 let cl=vec2f(r.x*6.183+r.z*3.43,r.y*10.62)+vec2f(frame.clock.x*.032,21.26);
 let cumulus=bxSailCloud(cl)*.72+bxSailCloud(cl*2.71)*.21+bxSailCloud(cl*6.3)*.07;
 let haze=smoothstep(.564,.73,cumulus)*smoothstep(.013,.279,r.y);
 let silhouette=.73+.27*smoothstep(-.2,.119,r.y-.149*bxSailCloud(cl*5.));
 let skyTint=mix(sky*silhouette,vec3f(.519,.818,.986),haze*.687);
 let height=clamp(i.world.y/112.,0.,1.);
 let prism=vec3f(.681,1.019,1.295)+.25*height;
 let tone=.881+.081*flake.g+.147*major;
 let room=bxRoom(i,axis,pane,vec2f(2.531,3.844),fw,id,1.-.43*hotel,dye);
 skin.albedo=vec3f(.134,.247,.38);
 skin.metallic=.619;
 skin.roughness=.273;
 var s=bxGlaze(skin,room,open);
 let env=skyTint*(.812+.236*glaze+.261*height)*tone;
 let gleam=vec3f(1.252,1.139,.87)*(spec*1.39+streak*.104);
 s.emission+=open*day*(env+gleam+vec3f(.069,.098,.091)*skylight*corner);
 s.emission+=(join+.518*corner)*resolve*vec3f(.106,.33,.474)*(.069+.52*day);
 s.emission+=open*frame.clock.y*vec3f(.009,.038,.103);
 s.albedo*=mix(vec3f(1.),prism,open*day);
 s.roughness=mix(.212,.118,open);
 return s;
}`
const catalog=[]
export function panel(hotel){
 const k=hotel?1:0
 if(!catalog[k]){
   const m=new MeshStandardMaterial({name:'双帆 · 转角夹层玻璃'})
   m.userData.bxEstuarySurface={id:'estuary.cerulean',wgsl:crystal,textures:[],params:[k,0,0,0]}
   catalog[k]=m
 }
 return catalog[k]
}
