import * as T from 'three'
import {soft} from './forge.js'
// A moving, chassis-space induction front on the real metal and painted
// surfaces. It shares the depth and shading normals of the moving parts.
const curve=/* wgsl */`
let x:f32=dot(p,ax.xyz);
let y:f32=dot(p,cross(az.xyz,ax.xyz));
let z:f32=dot(p,az.xyz);
let phase:f32=az.w;
let reflectance:f32=pow(1.-min(1.,abs(cosine)),2.);
let lane:f32=abs(x)+.213*sin(y*4.)+.117*cos(z*4.);
let sweep:f32=1.64-3.88*phase;
let offset:f32=z-lane*.413-sweep;
let field:f32=exp(-abs(offset)*5.);
let hot:f32=exp(-abs(offset)*46.);
let trace:f32=exp(-abs(offset-.145)*99.);
let pos:vec2f=vec2f(z+.2*lane,y*.914+.31*abs(x))*9.67;
let h:vec2f=vec2f(1.73205,1.);
let av:vec2f=(fract(pos/h+.5)-vec2f(.5))*h;
let bv:vec2f=(fract(pos/h)-vec2f(.5))*h;
let lattice:vec2f=abs(select(bv,av,dot(av,av)<dot(bv,bv)));
let line:f32=1.-smoothstep(.001,.05,abs(max(lattice.y,dot(lattice,vec2f(.866025,.5)))-.498));
let shell:f32=(.153+reflectance*.72)*field;
let border:vec3f=vec3f(.006,.576,1.)*(shell+field*line*.473);
let flare:vec3f=vec3f(.164,1.486,2.8)*(hot+reflectance*field*.803);
let edgeLight:vec3f=vec3f(2.09,.471,.026)*(trace+.143*hot);
let aft:f32=smoothstep(.428,1.33,-z)*(.17+.72*reflectance);
let booster:vec3f=vec3f(.005,.436,.799)*(aft*ax.w*(.21+smoothstep(.1,.69,abs(x))*.31));
let pulseLight:vec3f=(border+flare+edgeLight)*origin.w+booster;
`
export function induction(model){
 const origin=new T.Vector4(0,0,0,0),ax=new T.Vector4(1,0,0,0),az=new T.Vector4(0,0,1,0)
 const managed=new Set()
 model.root.traverse(o=>{
    const m=o.material
    if(!m||m.transparent||!m.isMeshStandardMaterial||managed.has(m)||!m.userData.zx)return
    if(['black','line','bulb','seal'].includes(m.userData.zx))return
    managed.add(m)
    m.userData.zxFrame=basic=>{
       const wgsl=basic.wgsl.replace('fn architecture(','fn zxBase(')
         .replace('if(mat.extra[1].x>.5)','if(false)')+`
fn architecture(i:SurfaceIn)->Surface{
 var s=zxBase(i);
 let origin=mat.extra[1];
 let ax=mat.extra[2];
 if(origin.w+ax.w>.0001){
   let az=mat.extra[3];
   let p=i.world-origin.xyz;
   let cosine=dot(s.normal,normalize(frame.eye.xyz-i.world));
   ${curve}
   s.emission+=pulseLight;
 }
 return s;
}`
       return {...basic,id:'zx02.shell',wgsl,dynamic(dst){origin.toArray(dst,20);ax.toArray(dst,24);az.toArray(dst,28)}}
    }
 })
 function clear(){origin.w=ax.w=0}
 function sample(f,F){
    const k=F.t
    const hot=soft(0,.127,k)*(1-soft(.93,1.054,k))
    const fromBack=F.seq.target===0
    origin.set(f.o.x,f.o.y,f.o.z,hot*(.81+.234*Math.sin(k*Math.PI))*(.917+.233*F.burn)*F.level)
    ax.set(f.X.x,f.X.y,f.X.z,F.q.air*(F.burn*.71+.31*F.thrust))
    const t=soft(.018,.91,k)
    az.set(f.Z.x,f.Z.y,f.Z.z,fromBack?1-t:t)
 }
 return {clear,sample}
}
