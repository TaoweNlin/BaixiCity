import * as T from 'three'
import {bake} from './assembly.js'

// The city enamel pass simulates metre-scale exposure and kerb dirt.
// These pieces live between a counter and a pair of hands. Keep their
// lacquer, chrome, paper and linen in the same batch using the finish ID.
export const paper=[.849,.015,0,9],satin=[.31,.191,0,10],leather=[.543,.068,0,11]
export function keepsake(root,b,name){
 const part=bake(root,b,name)
 const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})
 m.name='Small goods / '+name
 m.userData.bxEstuarySurface={id:'handheld.enamel',wgsl:`
 fn architecture(i:SurfaceIn)->Surface{
   var s=newSurface(i);
   let f=i.finish;
   let kind=i32(floor(f.w+.0001));
   let v=normalize(frame.eye.xyz-i.world);
   let rim=pow(1.-abs(clamp(dot(s.normal,v),-1.,1.)),3.);
   let p=i.local;
   let uv=vec2f(p.x+.76*p.z,p.y+.472*p.z);
   let micro=1.-smoothstep(.0006,.0026,length(fwidth(uv)));
   let grain=.5+.5*sin(3142.*uv.x)*cos(2849.*uv.y);
   s.roughness=fract(abs(f.x));s.metallic=fract(abs(f.y));
   s.albedo*=1.123;
   s.ao=1.;
   s.alpha=1.;
   if(kind==9){
      let leaf=.034*micro*sin(3268.*p.y)+.034*cos(p.y*712.);
      s.albedo*=1.+leaf;
      s.emission=s.albedo*.051;
   }else if(kind==6||kind==11){
      let cloth=sin(uv.x*1799.+.46*cos(uv.y*2158.))*cos(1893.*uv.y);
      let pebble=.5+.5*sin(uv.x*827.+.61*sin(uv.y*354.))*cos(1407.*uv.y+.49*cos(887.*uv.x));
      s.albedo*=1.+micro*(cloth*.118+grain*.087);
      s.roughness+=micro*.07*grain;
      if(kind==11){s.albedo*=1.05+.255*pebble*(1.-smoothstep(.001,.005,length(fwidth(uv))));}
      s.emission=s.albedo*(rim*.17+.024);
   }else if(kind==10){
      s.albedo=mix(s.albedo,vec3f(.277,.876,.755),rim*.523);
      s.emission=s.albedo*.114;
   }else{
      let metallic=smoothstep(.157,.615,s.metallic);
      let edge=mix(.036,.144,metallic);
      s.albedo*=1.+(grain-.5)*micro*.063;
      s.emission=s.albedo*(f.z+.021+edge*rim);
   }
   return s;
 }`}
 part.material=m
 return part
}
