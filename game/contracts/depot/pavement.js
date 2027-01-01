// Meter-scale concrete panels. A compact contact mask is generated from room
// solids. Oil-darkened trenches and worn markings share the normal field.
import * as T from 'three'
import {wearMap} from '../../actors/streetside/patina.js'
import {shopNormals} from '../../renderer/native/enamel.js'
import {both,ink,steel,iron,orange} from '../craft/assembly.js'
const deck=/* wgsl */`
fn dash19(q:f32,length:f32,width:f32,px:f32)->f32{
 let edge=abs(fract(q/length+.5)-.5)*length;
 return 1.-smoothstep(width-px,width+px,edge);
}
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let p=i.world.xz;let m=abs(p);
 let side=m.x;
 let foot=clamp(length(fwidth(p))*.533,.0004,.14);
 let flow=textureSample(tex0,rep,p*.091+vec2f(.12,.71));
 let dry=textureSample(tex0,rep,p*.338);
 let fine=textureSample(tex0,rep,p*1.517);
 let grains=textureSample(tex1,rep,p*1.517).xy*2.-1.;
 let contacts=textureSample(tex2,edge,(p+vec2f(12.,15.))/vec2f(24.,32.)).r;
 let joint=(fract((p+vec2f(1.62,.36))/3.24+.5)-.5)*3.24;
 let j=min(abs(joint.x),abs(joint.y));
 let seam=1.-smoothstep(.004-foot,.006+foot,j);
 let rim=1.-smoothstep(.007,.03+foot,j);
 let cracks=1.-smoothstep(.067,.205,dry.r);
 let wear=.4*flow.a+.483*dry.a+.171*fine.a+.093*dry.r;
 let block=hashScalar(floor((p+vec2f(1.62,.36))/3.24+.5));
 let speck=1.-smoothstep(.055,.198,fine.r);
 let wash=smoothstep(.574,.733,wear-.064*fine.g);
 let grain=(dry.r-.49)*.081+(fine.r-.49)*.089;
 let chips=clamp(.682*cracks+.71*speck+.13*seam,.0,1.);
 var pigment=vec3f(.201,.201,.202)*(.87+block*.16+grain+.23*(wear-.48)-chips*.22);
 pigment=mix(pigment,pigment*vec3f(.68,.724,.765),wash);
 let rut=dash19(side-1.16,40.,.177,foot)*.257+dash19(side-5.91,40.,.198,foot)*.196;
 let streak=textureSample(tex0,rep,p*vec2f(1.567,.083)).a;
 pigment*=1.-rut*clamp(.87+streak-.451,.1,1.);
 // Drainage channels collect water. The centre strip stays dry and chalky.
 let trench=abs(side-3.605);
 let pool=smoothstep(.476,.662,flow.a*.62+dry.a*.26+.483-.256*trench+fine.r*.061);
 let strip=1.-smoothstep(.042-foot,.046+foot,abs(side-2.733));
 let hazard=dash19(p.y+.13,1.82,.547,foot)*dash19(side-1.852,32.,.084,foot);
 let ledge=dash19(side-8.238,32.,.026,foot);
 let part=max(strip,max(hazard,ledge));
 let pigmentMask=part*clamp(1.06-chips*.897-cracks*.26-.184*rim,.0,1.);
 let yellow=vec3f(.936,.294,.043);
 let track=mix(vec3f(.76,.775,.711),yellow,hazard);
 var high=mix(pigment,track,pigmentMask);
 high*=1.-seam*.62-rim*.06;
 high*=1.-.203*pool;
 let axis=select(vec2f(0.,sign(joint.y)),vec2f(sign(joint.x),0.),abs(joint.x)<abs(joint.y));
 let bump=(axis*rim*.167+grains*1.11)*(.99-.88*pool)*(.92-.42*pigmentMask);
 s.albedo=high*mix(.59,1.,contacts);
 s.normal=normalize(vec3f(bump.x,1.,bump.y));
 s.roughness=clamp(mix(.603-.065*streak-.086*rut+.079*dry.r,.201+.045*dry.a,pool)-.091*pigmentMask,.154,.861);
 s.ao=contacts*(1.-seam*.254);
 s.metallic=.023+.036*pool;
 return s;
}`
function shadowBake(boxes){
  const W=384,H=512
  const image=new Uint8Array(W*H*4)
  image.fill(255)
  for(const box of boxes){
    const width=box.w*.5,depth=box.d*.5
    const pad=Math.min(1.87,.387+box.h*.14)
    const minU=Math.max(0,Math.floor((box.x-width-pad+12)*16)),maxU=Math.min(W,Math.ceil((box.x+width+pad+12)*16))
    const minV=Math.max(0,Math.floor((box.z-depth-pad+15)*16)),maxV=Math.min(H,Math.ceil((box.z+depth+pad+15)*16))
    for(let v=minV;v<maxV;v++)for(let u=minU;u<maxU;u++){
      const dx=Math.max(0,Math.abs((u+.5)/16-12-box.x)-width)
      const dz=Math.max(0,Math.abs((v+.5)/16-15-box.z)-depth)
      const d=Math.sqrt(dx*dx+dz*dz)
      const idx=(v*W+u)*4
      image[idx]=Math.min(image[idx],255*(1-.397*Math.exp(-d*2.9/pad)-.393*Math.exp(-d*10.7)))
    }
  }
  const map=new T.DataTexture(image,W,H,T.RGBAFormat)
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true
  return map
}
export function pavement(scene,b,contacts){
 const mat=new T.MeshStandardMaterial({roughness:.644,color:0xffffff})
 mat.userData.bxEstuarySurface={id:'bay19.concrete',wgsl:deck,textures:[wearMap(),shopNormals(),shadowBake(contacts)]}
 const g=new T.PlaneGeometry(24,32)
 const floor=new T.Mesh(g,mat)
 floor.name='Slab / drained apron'
 floor.rotation.x=-Math.PI*.5
 floor.position.z=1;floor.receiveShadow=true
 scene.add(floor)
 for(const s of both){
   const x=3.605*s
   for(const k of both)b.box(x+k*.227,.017,.42,.046,.035,28.16,steel,'metal',.009)
   b.box(x,.006,.42,.43,.011,28.08,ink,'rubber')
   for(let i=0;i<20;i++){
     const z=-12.89+i*1.39
     b.box(x,.019,z-.684,.422,.032,.044,iron,'metal')
     if(i%3===0)b.box(x,.029,z,.421,.044,1.305,iron,'metal',.016)
     else for(let j=-5;j<=5;j++)b.box(x,.017,z+.116*j,.422,.038,.062,0x414958,'metal')
   }
   // Slotted track for the moving scan head.
   b.box(s*8.918,.015,0,.27,.029,9.383,ink,'metal',.008)
   for(const k of both)b.box(s*8.918+.094*k,.031,0,.044,.031,9.346,steel,'metal')
   for(let i=-11;i<=11;i++)b.box(s*8.563,.008,.396*i,.156,.014,.061,orange,'paint',0,[0,s*.54,0])
 }
}
