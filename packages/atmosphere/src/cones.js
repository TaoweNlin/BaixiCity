/**
 * Closed-form elliptic cone scattering integral cut by camera segment and
 * spherical range. No froxel raymarch steps inside analytic headlamp/spot beams.
 */
export const conesWGSL = /* wgsl */ `
fn coneIntegral(offset:vec3f,D:vec3f,axis:vec3f,side:vec3f,shape:vec2f,
                span:vec2f,h:f32,p:f32)->f32{
 let up=cross(axis,side);
 let z=dot(offset,axis);
 let dz=dot(D,axis);
 var lo=span.x;var hi=span.y;
 if(abs(dz)<1.e-6){
   if(z<=0.||z>h){return 0.;}
 }else{
   let a=-z/dz;let b=(h-z)/dz;
   lo=max(lo,min(a,b));hi=min(hi,max(a,b));
 }
 if(hi<=lo){return 0.;}
 let o=vec2f(dot(offset,side),dot(offset,up))/shape;
 let v=vec2f(dot(D,side),dot(D,up))/shape;
 let A=dz*dz-dot(v,v);
 let B=z*dz-dot(o,v);
 let C=z*z-dot(o,o);
 let discriminant=B*B-A*C;
 if(abs(A)<1.e-6){
   if(abs(B)<1.e-7){if(C<0.){return 0.;}}
   else if(B>0.){lo=max(lo,-.5*C/B);}
   else{hi=min(hi,-.5*C/B);}
 }else if(discriminant>0.){
    let root=sqrt(discriminant);
    let q=-B-select(-root,root,B>=0.);
    let a=q/A;let b=C/q;
    if(A<0.){lo=max(lo,min(a,b));hi=min(hi,max(a,b));}
    else if(dz>0.){lo=max(lo,max(a,b));}
    else{hi=min(hi,min(a,b));}
 }else if(A<0.){return 0.;}
 if(hi<=lo){return 0.;}
 let dt=hi-lo;
 let s=sqrt(p);
 let I=atan2(dt*s,p+lo*hi)/s;
 let inv=dt/((p+lo*lo)*(p+hi*hi));
 let J=(I+(p-lo*hi)*inv)*(.5/p);
 let integral=A*I+(C-A*p)*J+B*(lo+hi)*inv;
 return clamp(integral,0.,I);
}
fn lightShaft(l:Light,ray:vec3f,depth:f32)->vec3f{
 let v=frame.eye.xyz-l.sphere.xyz;
 let along=dot(v,ray);
 let offset=v-along*ray;
 let d2=dot(offset,offset);
 let h=l.sphere.w;
 if(d2>=h*h){return vec3f(0.);}
 let reach=sqrt(max(0.,h*h-d2));
 let span=vec2f(max(-reach,along+.032),min(reach,along+depth));
 if(span.x>=span.y){return vec3f(0.);}
 let vehicle=l.lumens.w>1.5;
 let side=normalize(select(vec3f(l.axis.z,0.,-l.axis.x),vec3f(1.,0.,0.),abs(l.axis.y)>.999999));
 let axis=normalize(l.axis.xyz-select(.0,.038,vehicle)*cross(l.axis.xyz,side));
 let width=select(vec2f(1.17,1.26),vec2f(l.profile.z*1.012,l.profile.w*.836),vehicle);
 let p=d2+select(.423,.101,vehicle);
 let sheet=coneIntegral(offset,ray,axis,side,width,span,h,p);
 if(sheet<=0.){return vec3f(0.);}
 let core=coneIntegral(offset,ray,axis,side,width*select(.583,.481,vehicle),span,h,p);
 let x=max(0.,-dot(ray,axis));
 let forward=x*x*x*x;
 let phase=select(.128+.279*forward,.105+.538*forward,vehicle);
 let attenuation=exp2(-.017*max(0.,span.x-along))*(1.-d2/(h*h));
 let haze=(.00172+.00294*frame.weather.x+.00105*frame.weather.z)*
     mix(.365,1.,frame.clock.y)*frame.eye.w;
 let energy=(.472*sheet+.528*core)*haze*phase*attenuation*(-l.profile.y);
 let rgb=energy*l.lumens.rgb;
 return rgb/(1.+max(rgb.r,max(rgb.g,rgb.b))*1.842);
}
`;
