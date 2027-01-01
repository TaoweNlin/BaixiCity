import * as T from 'three';
import {dataMap} from './surfaces.js';
import {TAU,random,limit} from './field.js';

// A small deterministic renderer for the leaf-clump atlas. RG encodes the
// local lobe normals, B stores depth tint and branch material, A coverage.
// The same atlas is used by the depth pass and by the native surface.
let atlas=null;
export function crownAtlas(){
 if(atlas)return atlas;
 const pitch=256,n=pitch*4,bytes=new Uint8Array(n*n*4);
 for(let id=0;id<16;id++){
   const rand=random(813+211*id),ox=(id%4)*pitch,oy=(id>>2)*pitch;
   function stamp(x,y,w,h,shade,nx=0,ny=0,angle=0,trunk=false){
     const c=Math.cos(angle),s=Math.sin(angle),su=1./w,sv=1./h;
     const a=Math.abs(c*w)+Math.abs(s*h),b=Math.abs(s*w)+Math.abs(c*h);
     const left=Math.max(3,Math.floor(x-a)),right=Math.min(252,Math.ceil(x+a));
     const low=Math.max(3,Math.floor(y-b)),high=Math.min(252,Math.ceil(y+b));
     for(let j=low;j<=high;j++){
       let k=((j+oy)*n+ox+left)*4;
       const dy=j-y;
       for(let i=left;i<=right;i++,k+=4){
         const dx=i-x,u=(c*dx+s*dy)*su,v=(c*dy-s*dx)*sv;
         const g=u*u+v*v;
         if(g>1.)continue;
         const alpha=limit((1.02-g)*Math.min(w,h)*.971);
         if(alpha<.3&&bytes[k+3]>87)continue;
         bytes[k]=255*limit(.5+.374*nx+.087*u);
         bytes[k+1]=255*limit(.5+.373*ny+.087*v);
         bytes[k+2]=trunk?16:255*limit(shade+.079*v-.064*g,.17,.997);
         bytes[k+3]=Math.max(bytes[k+3],255*alpha);
       }
     }
   }
   function limb(x,y,u,v,w){
     const len=Math.hypot(u-x,v-y);
     const a=Math.atan2(v-y,u-x);
     const n=Math.max(1,Math.ceil(len/Math.max(5,w*3)));
     for(let k=0;k<n;k++){
       const t=(k+.5)/n;
       stamp(x+t*(u-x),y+t*(v-y),len/n*.727,w*(1.-.61*t),.1,0,0,a,true);
     }
   }
   function spray(x,y,w,h,value,narrow=false,amount=1){
     stamp(x,y,w*.498,h*.484,value*.743,0,-.07);
     const layers=Math.ceil(4+amount*Math.min(66,w*h*.014));
     for(let j=0;j<layers;j++){
       const a=TAU*rand(),r=Math.sqrt(rand());
       const nx=Math.cos(a)*r,ny=Math.sin(a)*r;
       const u=x+w*nx*.879,v=y+h*ny*.789;
       const size=.079+.251*rand();
       const br=limit(value+ny*.183+(rand()-.59)*.194,.237,.974);
       const tilt=narrow?nx*.23:(rand()-.5)*1.84;
       stamp(u,v,w*size,h*size,br,nx,ny,tilt);
       const count=Math.ceil(2+size*19*amount);
       for(let k=0;k<count;k++){
         const a=TAU*rand(),rx=u+w*size*Math.cos(a),rz=v+h*size*Math.sin(a);
         const l=(narrow?2.71:1.58)+rand()*(narrow?6.2:3.87);
         stamp(rx,rz,l,1.087+1.571*rand(),br+.091*rand(),nx,ny,narrow?tilt+(rand()-.5)*.978:a);
       }
     }
   }
   if(id<4){
     const lean=(rand()-.5)*26;
     limb(128,2,128+lean,242,4.26);
     for(let j=0;j<29;j++){
       const t=j/29,side=j%2===0?-1:1;
       const x=128+lean*t,y=36+t*199;
       const w=(15+77*(1.-t))*(.629+.568*rand());
       const cap=y+9.-18.*rand();
       limb(x,y,x+side*w,cap,2.387-1.362*t);
       for(let k=0;k<3;k++){
         const u=(k+.56)/3,px=x+w*side*u,py=y+(cap-y)*u+rand()*5.72;
         spray(px,py,w*(.241+.209*rand()),13.48-6.*t,.471+.367*t+.051*u,true,.49);
       }
     }
     spray(128+lean,230,8,18,.881,true,.63);
   }else if(id<8){
     const lean=(rand()-.5)*52;
     limb(128,2,128+lean*.4,103,6.18);
     for(let j=0;j<9;j++){
       const side=j%2===0?-1:1;
       const x=128+lean*.69+side*(21+53*rand()),y=93+98*rand();
       limb(128+lean*.27,36+26*rand(),x,y,4.7);
     }
     for(let j=0;j<19;j++){
       const a=TAU*j/19,wx=Math.cos(a),wy=Math.sin(a);
       const x=128+lean*.33+wx*(43+40*rand()),y=155+wy*(29+32*rand());
       spray(x,y,21.+29.*rand(),21.+21.*rand(),.582+.163*wy,false,.858);
     }
     for(let j=0;j<8;j++)spray(128+lean*.46+(rand()-.5)*86,122+j*12,31.+19*rand(),26.+14*rand(),.572+.042*j,false,.981);
   }else if(id<12){
     const slant=(rand()-.5)*46;
     limb(128,3,128-.367*slant,89,6.);
     limb(128-.367*slant,67,128+slant,201,4.55);
     for(let j=0;j<14;j++){
       const t=j/14,a=j%2===0?-1:1;
       const x=128+slant*t,y=84+t*124;
       const dx=a*(.482+.595*rand())*(78.-23.*t);
       limb(x,y-27,x+dx,y,3.);
       spray(x+dx,y,31.+24*rand(),14+10*rand(),.527+.321*t,true,.934);
     }
     spray(128+slant,218,54,24,.847,true,1.43);
   }else{
     const type=id%2===0;
     for(let j=0;j<13;j++){
       const a=TAU*j/13,rx=Math.cos(a)*(41+58*rand()),ry=Math.sin(a)*(49+39*rand());
       const x=128+rx,y=128+ry;
       limb(128,63,x,y,1.51);
       spray(x,y,19+21*rand(),type?29:21,.647+.151*Math.sin(a),type,1.13);
     }
     spray(135,124,58,48,.717,type,1.37);
   }
 }
 atlas=dataMap(bytes,n,'山林 · 松柏、阔叶和岩岸灌丛',T.ClampToEdgeWrapping);
 return atlas;
}

export const groveWGSL=/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
  var s=newSurface(i);
  let packet=textureSample(tex0,edge,i.uv);
  let view=normalize(frame.eye.xyz-i.world);
  let n=normalize(i.normal);
  let front=dot(n,view);
  let face=select(-1.,1.,front>=0.);
  let tangent=normalize(vec3f(n.z,.0001,-n.x));
  let up=normalize(cross(n,tangent));
  // Remove transparent texel contributions from mip-filtered lobe data.
  let channels=min(vec3f(1.),packet.rgb/max(.18,packet.a));
  let knob=(channels.rg-.5)*2.;
  let lobeData=i.finish;
  let peak=clamp(lobeData.x,0.,1.);
  let shell=.216+.612*peak;
  let axis=n*.289+tangent*knob.x*.696+up*knob.y*.542;
  let crown=normalize(axis+vec3f(.0,.813,.0));
  let twig=1.-smoothstep(.065,.172,channels.b);
  let tint=i.vertexColor.rgb;
  let shade=clamp(.253+1.127*channels.b,.39,1.337);
  let value=shade*(.643+.477*peak)*(.828+.284*lobeData.y);
  let transmission=pow(max(0.,dot(-view,frame.sun.xyz)),4.)*(1.-frame.clock.y);
  let pine=tint*value*mix(vec3f(.723,.864,.947),vec3f(1.209,1.117,.917),peak);
  let needle=pine*(1.+transmission*.329);
  s.albedo=clamp(mix(needle,vec3f(.094,.052,.029),twig),vec3f(.006),vec3f(.87));
  s.ao=clamp(.693*shell+.39*channels.b+.207,.378,1.);
  s.roughness=.833-.074*frame.flags.x;
  s.emission=tint*mix(vec3f(.084,.139,.204),vec3f(.162,.201,.115),peak)
      *(.613+.427*transmission)*(1.-frame.clock.y)*(1.-twig);
  s.metallic=.0;
  s.normal=crown*face;
  s.alpha=smoothstep(.066,.47,packet.a)*smoothstep(.039,.221,abs(front));
  s.kind=7.;
  return s;
}
`;
