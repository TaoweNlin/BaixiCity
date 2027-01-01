import {Vector4} from 'three'
// A tapered volume from the chase lens to the animated subject. Cut the
// primary foliage pass only. Depth, shadow and reflection views keep trees.
export function foliageFocus(cam,a,visible,photo){
 const q=cam.userData.sight??=new Vector4(0,0,0,0)
 if(!visible||photo||(a.status!=='free'&&a.status!=='air')){q.w=0;return}
 const tilt=cam.userData.flying||0
 const fly=a.status==='air'
 q.set(a.x,a.y+.946+tilt*.153,a.z,.72+.26*tilt+(fly?.22*(a.air?.wind?.pressure||0):0))
}
export const foliageSight=/* wgsl */`
fn branchInView(p:vec3f,frag:vec2f)->bool{
 let ray=frame.sight.xyz-frame.eye.xyz;
 let pos=p-frame.eye.xyz;
 let len=max(.5,length(ray));
 let t=dot(pos,ray)/(len*len);
 if(t>1.+.6/len){return false;}
 let side=(pos-ray*clamp(t,0.,1.))*vec3f(1.,.667,1.);
 let r=.48+clamp(t,0.,1.)*frame.sight.w*.574;
 let edge=1.-smoothstep(.762*r,1.519*r,length(side));
 let nearLens=1.-smoothstep(.31,1.48,length(pos));
 let fade=max(nearLens,edge)*(1.-smoothstep(.14,.6,(t-1.)*len));
 let grain=fract(52.982*fract(dot(floor(frag),vec2f(.06711,.005838))));
 return fade>grain;
}
`
