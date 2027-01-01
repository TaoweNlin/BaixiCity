import * as T from 'three'
import {cloudMaterial,film,moteSeeds,mount,twinkle} from '../craft/optics.js'

// Integrate illuminated air along the camera ray clipped to the actual depth
// and to each skylight. In roof coordinates an oblique shaft is axis-aligned.
// A single pass handles the long windows, with no full-resolution history.
const shader=/* wgsl */`
@group(2) @binding(6) var solidDepth:texture_depth_2d;
@vertex fn sheet19(v:Input)->@builtin(position) vec4f {
 return vec4f(v.p.xy,.99998,1.);
}
fn shaft19(o:vec3f,rd:vec3f,cap:f32,c:vec2f,width:vec2f)->f32{
 let p=o-vec3f(c.x,5.527,c.y);
 let inv=select(vec3f(-1.),vec3f(1.),rd>=vec3f(0.))/max(vec3f(.000013),abs(rd));
 let a=inv*p;let b=abs(inv)*vec3f(width.x,5.41,width.y);
 let start=-a-b;let end=-a+b;
 let lo=max(.03,max(start.x,max(start.y,start.z)));
 let hi=min(cap,min(end.x,min(end.y,end.z)));
 let distanceLit=max(.0,hi-lo);
 let mid=p+rd*(lo+hi)*.5;
 let rel=abs(mid.xz)/width;
 let w=1.-smoothstep(.361,1.,max(rel.x,rel.y));
 let dense=mix(.47,1.312,smoothstep(-5.4,5.4,mid.y));
 return distanceLit*dense*(.131+w*.869);
}
@fragment fn fragment(@builtin(position) pos:vec4f)->@location(0) vec4f{
 let z=textureLoad(solidDepth,vec2i(pos.xy),0);
 let uv=pos.xy*frame.screen.zw;
 let at=unproject(uv,max(z,.000002));
 let ray=normalize(at-frame.eye.xyz);
 let dist=min(48.,distance(frame.eye.xyz,at));
 let sun=frame.sun.xyz;
 let slope=sun.xz/max(sun.y,.191);
 let s=frame.eye.xz+(10.619-frame.eye.y)*slope;
 let d=ray.xz-ray.y*slope;
 let o=vec3f(s.x,frame.eye.y,s.y);
 let rd=vec3f(d.x,ray.y,d.y);
 var l=0.;
 for(var j=0u;j<4u;j++){
   let x=-10.357+2.762*f32(j);
   l+=shaft19(o,rd,dist,vec2f(x,.371),vec2f(.896,11.63));
 }
 // Two narrower breaks in the truss produce distinct sweeping highlights.
 l+=shaft19(o,rd,dist,vec2f(-6.63,5.34),vec2f(4.817,.512))*1.25;
 l+=shaft19(o,rd,dist,vec2f(-6.63,8.938),vec2f(4.817,.355))*.91;
 let phase=.692+1.36*pow(max(.0,dot(ray,sun)),4.);
 let density=min(.445,(1.-exp(-l*.029))*phase);
 let night=frame.clock.y;let late=frame.clock.z;
 let scatter=mix(vec3f(.945,.748,.486),vec3f(.23,.43,.86),night);
 let power=density*mix(.418,.112,night)*(1.-late*.833);
 return vec4f(scatter,power);
}`
export function skylight(scene){
  const m=film('skylight',shader,{vertex:'sheet19',add:true,layer:1})
  const quad=mount(scene,new T.PlaneGeometry(2,2),m)
  quad.scale.setScalar(56)
  const dust=mount(scene,moteSeeds(812,11451),cloudMaterial('ceiling',`
    let drift=fract(r.y+.017*t+sin(t*.36+8.*r.x)*.037);
    let pos=vec3f(r.x*1.9-.95+.018*cos(11.*r.y+t*.53),drift*.848-.387,r.z*2.-1.);
    centre=pos;
    let py=drift*10.;
    let box=pos.x*11.76+(10.62-py)*frame.sun.x/max(.24,frame.sun.y);
    let inSun=smoothstep(-12.,-10.936,box)*(1.-smoothstep(-1.04,-.44,box));
    extent=vec2f(.008+.021*pow(r.x,2.)+.009*r.y);
    hue=mix(vec3f(3.813,2.732,1.644),vec3f(.647,1.08,2.9),frame.clock.y);
    opacity=(.118+.612*inSun)*sin(drift*3.14159)*(.671+.329*sin(r.z*189.+t*1.42));
  `,twinkle),0,4.62,0)
  dust.scale.set(11.76,11.848,13.737)
}
