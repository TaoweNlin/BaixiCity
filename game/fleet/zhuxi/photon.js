import * as T from 'three'
import {NativeSurface} from '../../library/native-surface.js'

// Linear HDR ribbons use x for flow and y for the signed edge distance.
const shapes=/* wgsl */`
var band:f32=floor(q.y*.25);
var v:f32=q.y-4.*band-2.;
var d:f32=abs(v);
var u:f32=q.x;
var w:f32=max(0.,1.-d);
var rho:f32=sqrt(u*u+v*v);
var f:f32=max(0.,1.-rho);
var a:f32=c.a;
var k:vec3f=c.rgb;
var warm:vec3f=vec3f(.97,1.,1.);
if(band<.5){
 a=a*w*w;
}else if(band<1.5){
 var t:f32=exp(-d*d*18.);
 var core:f32=1.-smoothstep(.028,.143,d);
 k=k*(.38*w*w+1.38*t+1.4*core)+core*warm*.71;
 a=a*(1.-smoothstep(.77,1.,d));
}else if(band<2.5){
 var drift:f32=.08*sin(u*1.9)+.031*sin(u*5.9-.32);
 var r:f32=abs(v-drift);
 var edge:f32=abs(abs(v+.049*sin(u*3.1))-.537-.072*sin(u));
 var filament:f32=1.-smoothstep(.0,.063,edge);
 var core:f32=1.-smoothstep(.0,.169,r);
 var fringe:f32=max(0.,1.-r);
 var cell:f32=.68+.19*sin(u*4.3+v*4.)+.13*cos(u*6.5-v);
 k=k*(fringe*fringe*.312+filament*.38*cell+exp(-r*r*12.)*.82+core*1.26)+warm*core*core*.39;
 a=a*(1.-smoothstep(.7,1.,d));
}else if(band<3.5){
 var throat:f32=.249+.151*cos(u*6.2832+.35)+.062*cos(u*11.-v*3.6);
 var shock:f32=1.-smoothstep(.0,.133,abs(d-throat));
 var spine:f32=1.-smoothstep(.08,.287,d);
 var cell:f32=.58+.42*cos(u*6.2832);
 k=k*(.31*w*w+1.42*exp(-d*d*7.)+shock*(.88+.8*cell)+spine*1.64)+warm*(.31*shock+spine*(.52+.93*cell));
 a=a*(1.-smoothstep(.61,1.,d));
}else if(band<4.5){
 a=a*f*f*(.47+1.34*f*f);
}else if(band<5.5){
 var x:f32=abs(u);
 var b:f32=min(x,d);var j:f32=max(x,d);
 var rays:f32=max(0.,1.-b*(6.+116.*j));
 var star:f32=pow(rays,2.)*max(0.,1.-j);
 var b2:f32=max(0.,1.-abs(x-d)*29.-1.57*(x+d));
 k=k*(star*2.3+b2*b2*.5+.21*f*f)+warm*(.78*star+2.5*pow(f,9.));
 a=a*f;
}else if(band<6.5){
 var h:f32=max(0.,1.-abs(u));
 var m:f32=1.-smoothstep(.09,.95,d/max(h,.0001));
 a=a*m*(.356+.64*h);
 k=k*(1.+.95*h)+warm*.58*h*h;
}else if(band<7.5){
 var h:f32=abs(.5+v*.5);
 var rim:f32=1.-smoothstep(.01,.113,h);
 var cut:f32=pow(max(0.,1.-h),1.77);
 k=k*(.41*cut+1.56*rim+.27*exp(-58.*(h-.228)*(h-.228)))+warm*.33*rim;
 a=a*(.405+cut*.625)*(1.-smoothstep(.96,1.,d));
}else if(band<8.5){
 a=a*(1.-smoothstep(.44,1.,d));
}else if(band<9.5){
 var tooth:f32=1.-smoothstep(.039,.158,abs(fract(u)-.5));
 var key:f32=1.-smoothstep(.085,.15,abs(fract((u-.5)/5.+.5)-.5));
 var power:f32=1.-smoothstep(.01+.67*key,.16+.73*key,v);
 var bar:f32=1.-smoothstep(.01,.08,abs(v+.83));
 a=a*(tooth*power+.822*bar)*(1.-smoothstep(.86,1.,d));
}else if(band<10.5){
 a=a*(f*f*(.36+f*.67));
}else if(band<11.5){
 var h:f32=abs(v+sin(u)*.073);
 a=a*max(0.,1.-h*h)*(1.-smoothstep(.331,.972,h));
}else{
 var h:f32=abs(u)+d;
 a=a*(1.-smoothstep(.63,.98,h));
}
`
export function lightShader(additive,mirror=false){
 const end=additive?'k=k*max(0.,a);a=1.;':'a=clamp(a,0.,1.);'
 const mat=new NativeSurface({vertexColors:true,side:T.DoubleSide,
  blending:additive?T.AdditiveBlending:T.NormalBlending,transparent:true,depthWrite:false,depthTest:true,toneMapped:false})
 mat.name=additive?'逐汐 · 辉光':'逐汐 · 色带'
 mat.forceSinglePass=true
 mat.userData.zxLayer=additive?2:1
 const native=`
 @fragment fn fragment(i:Hit)->@location(0) vec4f{
   let q=i.uv;
   let c=i.vertexColor;
   ${shapes}
   a=a*smoothstep(.64,2.46,distance(i.world,frame.eye.xyz));
   ${end}
   return vec4f(k,a);
 }`
 mat.userData.zxProgram={id:'zx02.'+(additive?'radiance':'tint'),wgsl:native,transparent:true,mirrorGlow:!!mirror,customVertex:'meshVertex'}
 return mat
}
