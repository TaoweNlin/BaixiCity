import {BoxGeometry,InstancedMesh,InstancedBufferAttribute,Vector3,FrontSide,
 AdditiveBlending,NormalBlending,DynamicDrawUsage} from 'three'
import {NativeSurface} from '../library/native-surface.js'

// Each instance is an oriented 3D integration domain. Cull the far faces,
// intersect the eye ray with the box and integrate to the first opaque hit.
// The same geometry works from the sights, the side or the front.
const domain=/* wgsl */`
@group(2) @binding(6) var mzDepth:texture_depth_2d;
struct Vapor {
 @builtin(position) clip:vec4f,
 @location(0) p:vec3f,
 @location(1) @interpolate(flat) origin:vec3f,
 @location(2) @interpolate(flat) extent:vec3f,
 @location(3) @interpolate(flat) effect:vec3f,
}
@vertex fn vaporVertex(v:Input)->Vapor{
 let slot=slots[v.slot];
 let item=items[slot.source];
 let parent=models[slot.parent&1048575u].matrix;
 let offset=(parent*vec4f(item.r0.w,item.r1.w,item.r2.w,1.)).xyz;
 let basis=mat3x3f(parent[0].xyz,parent[1].xyz,parent[2].xyz)*
   transpose(mat3x3f(item.r0.xyz,item.r1.xyz,item.r2.xyz));
 let l2=max(vec3f(1e-10),vec3f(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2])));
 let eye=transpose(basis)*(frame.eye.xyz-offset)/l2;
 return Vapor(frame.vp*vec4f(offset+basis*v.p,1.),v.p,eye,sqrt(l2),item.tint.rgb);
}
struct March{ direction:vec3f, extent:f32, distance:f32, }
fn segment(i:Vapor)->March {
 let localRay=i.p-i.origin;
 let view=normalize(localRay);
 let face=(vec3f(1.)-i.p*sign(view))/max(abs(view),vec3f(1.e-6));
 let d=length(localRay*i.extent);
 var span=min(face.x,min(face.y,face.z));
 let pixel=vec2i(i.clip.xy);
 let z=textureLoad(mzDepth,pixel,0);
 if(z>1.e-6){
   let wp=unproject(i.clip.xy*frame.screen.zw,z);
   let free=distance(frame.eye.xyz,wp)-d;
   span=min(span,max(0.,free)/max(1.e-6,length(view*i.extent)));
 }
 return March(view,span,d);
}
fn billow(x:vec3f)->f32{
 let s=floor(x);let t=fract(x);let f=t*t*(3.-2.*t);
 let b=dot(s,vec3f(1.,53.,113.));
 let v=vec4f(b,b+1.,b+53.,b+54.);
 let h=fract(v*.1031);
 let k=fract((v+113.)*.1031);
 let a=h*(h+33.33);
 let c=k*(k+33.33);
 let u=fract((2.*a+2.*h)*(a+h));
 let w=fract((2.*c+2.*k)*(c+k));
 let y=mix(u,w,f.z);
 return mix(mix(y.x,y.y,f.x),mix(y.z,y.w,f.x),f.y);
}
`
const combustion=/* wgsl */`
// A tapered flame column with two advecting scales of breakup. The coloured
// shoulders are cooler than the dense inner jet. Detached sparks are narrow
// 3-axis ellipsoids integrated analytically rather than facing the viewer.
@fragment fn fragment(i:Vapor)->@location(0) vec4f{
 let ray=segment(i);
 if(ray.extent<.001||ray.distance<.19){discard;}
 let flag=floor(i.effect.x);let roll=fract(i.effect.x);
 let life=i.effect.y;let k=i.effect.z;
 let seed=roll*17.;
 if(flag>5.5){
   let t=clamp(-dot(i.p,ray.direction),0.,ray.extent);
   let p=i.p+ray.direction*t;
   let radius=dot(p,p);
   let hot=clamp(.9-.65*life+.22*p.z,0.,1.);
   let rgb=mix(vec3f(1.92,.18,.014),vec3f(3.1,1.53,.27),hot);
   let f=(exp2(-5.*radius)+.13*exp2(-2.*radius))*(1.-smoothstep(.61,.98,radius));
   return vec4f(rgb*(k*f),1.);
 }
 let detail=flag>4.5;
 let n=select(16,9,detail);
 let step=ray.extent/f32(n);
 let du=step*ray.direction;
 var p=i.p+.5*du;
 var density=vec3f(0.);
 let phase=seed+life*4.;
 let split=select(1.,1.24,flag==1.);
 for(var j=0;j<n;j++){
   let z=clamp(.5*(p.z+1.),0.,1.);
   let noise=billow(p*vec3f(1.4,1.4,3.36)+vec3f(seed,phase,-phase));
   let chop=billow(p*vec3f(3.63,3.63,7.8)+vec3f(phase,-seed,-phase*1.31));
   let center=vec2f(noise-.5,chop-.5)*(.035+.41*z);
   let tube=p.xy-center;
   let dist=length(tube);
   let jet=pow(1.-z,.62)*(.35+.54*smoothstep(.0,.24,z));
   let width=jet*(.57+.66*noise+.29*(chop-.5))*(1.-.35*life);
   let r=dist/max(.021,width);
   let mask=(1.-smoothstep(.64,1.02,r))*(1.-smoothstep(.79,.994,z))*smoothstep(.0,.058,z);
   let wave=.5+.5*cos(z*22.-phase*.63);
   let waist=exp2(-r*r*(6.+4.*wave));
   let core=waist*(1.-smoothstep(.11,.84,z))*(1.-life*.62);
   let fume=clamp(.32+.61*noise+.32*(chop-.5),.06,1.);
   let outer=exp2(-2.77*r*r);
   let yellow=mask*(.13+.78*outer)*fume;
   let plasma=exp2(-dist*dist*5.2)*(.5+.5*noise)*smoothstep(.0,.11,z)*(1.-smoothstep(.19,.89,z));
   density+=vec3f(yellow,core*split*mask,plasma)*step;
   p+=du;
 }
 let cool=flag==1.||flag==4.;
 let edge=select(vec3f(2.54,.36,.021),vec3f(1.45,.56,.065),cool);
 let center=select(vec3f(5.7,3.54,.98),vec3f(4.4,4.25,3.14),cool);
 let gas=select(vec3f(.39,.052,.008),vec3f(.062,.36,.59),cool);
 let rgb=density.x*edge+density.y*center+density.z*gas;
 // A long end-on path already integrates the full column. Roll its
 // highlight back so the target survives the first few frames of ADS.
 let axial=abs(normalize(i.extent*ray.direction).z);
 let attenuation=(1.-.26*axial*axial)*(1.-.23*frame.clock.y);
 return vec4f(rgb*(k*attenuation),1.);
}
`
const smoke=/* wgsl */`
@group(2) @binding(2) var mzLit:texture_2d<f32>;
@fragment fn fragment(i:Vapor)->@location(0) vec4f{
 let ray=segment(i);
 if(ray.extent<.001||ray.distance<.26){discard;}
 let ribbon=i.effect.x>=16.;
 let phase=i.effect.x-select(.0,16.,ribbon);let life=i.effect.y;
 let grain=vec3f(phase,phase*2.73,phase*.5);
 let step=ray.extent/9.;
 let du=step*ray.direction;
 var p=i.p+.5*du;
 var fog=0.;var heat=vec2f(0.);
 for(var j=0;j<9;j++){
   let h=billow(p*1.87+grain+vec3f(.41,-1.07,-1.56)*life);
   let c=billow(p*4.46+grain.yzx+vec3f(-1.61,.46,-3.)*life);
   let q=p+vec3f(h-.5,c-.5,h-c)*(.19+.35*life);
   var r=dot(q,q);
   if(ribbon){
     let t=p.z*.5+.5;
     let wave=vec2f(sin(phase+6.8*t+life*3.),cos(phase*2.+5.7*t-life*4.));
     let coil=(q.xy+wave*(.08+.38*t))*(2.35-1.27*t);
     r=dot(coil,coil)+.28*p.z*p.z;
   }
   let envelope=max(0.,1.-dot(p,p));
   let k=smoothstep(.13,.78,h*.8+.6*(c-.13))*(1.-smoothstep(.015,.81,r))*envelope;
   fog+=k*step;
   heat+=vec2f(h-.51,c-.46)*step*envelope;
   p+=du;
 }
 let a=clamp(fog*i.effect.z,0.,.45);
 let strength=pow(max(.0,1.-life),3.);
 let lens=heat*(4.1*strength)*frame.screen.zw;
 let uv=i.clip.xy*frame.screen.zw;
 let bg=textureSampleLevel(mzLit,edge,uv+lens,0.).rgb;
 let shade=mix(vec3f(.355,.389,.447),vec3f(.13,.155,.235),frame.clock.y);
 let ash=shade*(.76+.27*fog)+vec3f(.48,.158,.037)*strength;
 let flow=clamp(length(heat)*strength*1.14,0.,.30);
 let alpha=flow+a*(1.-flow);
 return vec4f(mix(bg,ash,a/max(.0001,alpha)),alpha);
}
`

const specs={
 // axial size, opening, burn time, vent count, vent bias, sparks, palette
 '02':[.217,.052,.068,5,1.14,9,0],
 '08':[.181,.042,.056,4,.94,8,1],
 '09':[.274,.063,.079,6,1.34,12,2],
 '36':[.327,.056,.081,4,1.72,15,3],
 '41':[.132,.039,.052,3,1.03,6,4]
}
const V=()=>new Vector3(),tau=Math.PI*2
function random(i){const x=Math.sin(i*21.27493)*7456.089;return x-Math.floor(x)}
export function layer(root,geometry,hot,cap,custom){
 const m=new NativeSurface({transparent:true,depthWrite:false,depthTest:true,side:FrontSide,
   blending:hot?AdditiveBlending:NormalBlending})
 const mesh=new InstancedMesh(geometry,m,cap)
 mesh.instanceMatrix.setUsage(DynamicDrawUsage)
 mesh.instanceColor=new InstancedBufferAttribute(new Float32Array(cap*3),3).setUsage(DynamicDrawUsage)
 mesh.frustumCulled=false;mesh.visible=false;mesh.count=0;mesh.castShadow=false
 mesh.name=m.name=custom?.title||(hot?'青岚 · 膛焰与飞星':'青岚 · 火药气流')
 m.userData.skipTide=mesh.userData.skipTide=true
 m.userData.zxLayer=hot?4:3
 m.userData.zxProgram={id:custom?.id||(hot?'qinglan.muzzle.volume':'qinglan.muzzle.vapor'),
   customVertex:'vaporVertex',transparent:true,wgsl:domain+(custom?.wgsl||(hot?combustion:smoke))}
 root.add(mesh)
 const mtx=mesh.instanceMatrix.array,tint=mesh.instanceColor.array
 const u=V(),v=V()
 let count=0
 function write(p,d,w,h,len,type,age,power){
   if(count>=cap||power<.001||w<.00005||h<.00005||len<.00005)return
   if(Math.abs(d.y)<.94)u.set(d.z,0,-d.x).normalize()
   else u.set(0,-d.z,d.y).normalize()
   v.crossVectors(d,u)
   const k=16*count,j=3*count++
   mtx[k]=u.x*w;mtx[k+1]=u.y*w;mtx[k+2]=u.z*w
   mtx[k+4]=v.x*h;mtx[k+5]=v.y*h;mtx[k+6]=v.z*h
   mtx[k+8]=d.x*len;mtx[k+9]=d.y*len;mtx[k+10]=d.z*len
   mtx[k+12]=p.x;mtx[k+13]=p.y;mtx[k+14]=p.z;mtx[k+15]=1
   tint[j]=type;tint[j+1]=age;tint[j+2]=power
 }
 function finish(){
   mesh.count=count;mesh.visible=count>0
   if(count){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
   count=0
 }
 return {write,finish}
}

export function makeMuzzle({scene,cam}){
 const cube=new BoxGeometry(2,2,2)
 cube.computeBoundingSphere()
 const fire=layer(scene,cube,true,68),mist=layer(scene,cube,false,28)
 const pool=Array.from({length:9},()=>({tip:V(),axis:V(),u:V(),v:V(),age:10}))
 const p=V(),d=V(),r=V(),pivot=V(),dir=V(),tip=V(),u=V(),v=V()
 let state=null,serial=0,active=0
 function draw(b){
   const t=b.age,[L,W,duration,vents,angle,sparks,palette]=b.spec
   const key=b.key,life=Math.min(1,t/duration)
   const vapor=b===pool[serial%pool.length]&&t<.34
   if(life<1||vapor){
     tip.copy(b.tip);dir.copy(b.axis)
     // Keep the hot gas attached during recoil. Cooler air and sparks leave
     // the weapon trajectory and persist in world coordinates.
     if(state?.prop?.root&&state.id===b.id&&state.draw>.89){
       const root=state.prop.root
       root.updateWorldMatrix(true,false)
       pivot.copy(state.prop.muzzle).applyMatrix4(root.matrixWorld)
       if(tip.distanceToSquared(pivot)<.14){
         tip.copy(pivot)
         dir.setFromMatrixColumn(root.matrixWorld,2).normalize()
       }
     }
   }
   if(life<1){
     u.copy(b.u).addScaledVector(dir,-dir.dot(b.u)).normalize()
     v.crossVectors(dir,u)
     const decay=(1-life)*(1-.73*life)
     const surge=(1+.25*Math.sin(life*6.28))*(1-.59*life)
     const length=L*b.size*surge,width=W*b.size*(1+.43*life)*b.aperture
     const shift=-.001+life*.004
     p.copy(tip).addScaledVector(dir,length*.5+shift)
     fire.write(p,dir,width,width*.94,length*.5,palette+random(key)*.86,life,decay*b.strength)
     for(let j=0;j<vents;j++){
       const k=key+32*j
       // Opposed ports on the long brake, a short top vent on the pistol,
       // and radial port patterns for the three rifle receivers.
       const phi=palette===3?Math.PI*(j%2)+(j<2?-.158:.158)+.053*random(k+5):
          palette===4?Math.PI*(.25+j*.25)+.058*random(k+5):
          tau*(j+.35*random(k+5))/vents+b.roll
       r.copy(u).multiplyScalar(Math.cos(phi)).addScaledVector(v,Math.sin(phi))
       const arm=angle*(palette===3?1.16:.32+.82*random(k+6))
       d.copy(dir).addScaledVector(r,arm).normalize()
       const reach=length*b.aperture*(.27+.44*random(k+1)),thick=width*(.21+.19*random(k+2))
       p.copy(tip).addScaledVector(dir,.009+.019*random(k+3)).addScaledVector(r,.0035).addScaledVector(d,reach*.46)
       fire.write(p,d,thick,thick*.85,reach*.5,5+random(k+4)*.47,life,.82*decay*b.strength)
     }
   }
   if(t<.195){
     for(let j=0;j<sparks;j++){
       const k=key+j*13,alive=t/(.067+.127*random(k+11))
       if(alive>=1)continue
       const phi=tau*(j+.9*random(k+1))/sparks+b.roll
       r.copy(b.u).multiplyScalar(Math.cos(phi)).addScaledVector(b.v,Math.sin(phi))
       const lean=.24+2.78*random(k+3)
       d.copy(b.axis).multiplyScalar(1.12-.85*random(k+8)).addScaledVector(r,lean).normalize()
       const speed=(1.23+3.97*random(k+9))*b.size
       const drag=(1-Math.exp(-8.3*t))/8.3
       const width=(.0022+.0027*random(k+5))*(1-.56*alive)*b.aperture
       p.copy(b.tip).addScaledVector(b.axis,.019).addScaledVector(d,(.007+.017*random(k+7)+drag)*speed)
       p.y-=t*t*3.73
       d.multiplyScalar(speed*Math.exp(-8.3*t));d.y-=t*7.46
       const length=Math.max(width*1.41,d.length()*(.0041+.0026*random(k+4)))
       d.normalize()
       fire.write(p,d,width,width,length,6,alive,1.67*(1-alive))
     }
   }
   // A thin stream of residual gas separates from the last burst as the
   // muzzle cools. It feeds the drifting, independent billows below.
   if(vapor&&t>.016){
     const f=t/.34,half=.054+.074*f
     d.copy(dir).multiplyScalar(1-.83*f)
     d.y+=.091+f*f*1.23;d.normalize()
     p.copy(tip).addScaledVector(d,half)
     const width=(.026+.038*f)*b.aperture
     mist.write(p,d,width,width,half,16+random(key)*9,f,.62*(1-f)*Math.min(1,f*6.3))
   }
   if(t>=.52)return
   for(let j=0;j<3;j++){
     const k=key+j*51,life=(t-j*.025)/(.27+.17*random(k+1))
     if(life<=0||life>=1)continue
     const phi=tau*random(k+11)+2.74*life
     r.copy(b.u).multiplyScalar(Math.cos(phi)).addScaledVector(b.v,Math.sin(phi))
     const drift=(.08+.09*random(k+3))*Math.sin(life*2.6)
     p.copy(b.tip).addScaledVector(b.axis,.022+(.125+.044*j)*(1-Math.exp(-life*6.2))).addScaledVector(r,drift*.54)
     p.y+=life*(.083+.061*j)+.086*life*life
     d.copy(b.axis).addScaledVector(r,life*.86);d.y+=2.4*life;d.normalize()
     const size=b.size*(.043+.116*life)*(.73+.41*random(k+7))*b.aperture
     const amount=.44*(1-life)**1.77*Math.min(1,life*7)
     mist.write(p,d,size,size*1.14,size*1.4,random(k+21)*11,life,amount)
   }
 }
 function refresh(){
   for(const b of pool)if(b.age<.52)draw(b)
   fire.finish();mist.finish()
 }
 function clear(){
   active=0
   for(const b of pool)b.age=10
   fire.finish();mist.finish()
 }
 function step(s){
   state=s
   if(!active)return
   if(!s.active||s.scope){clear();return}
   active=0
   for(const b of pool)if(b.age<.52){
     b.age+=s.dt
     if(b.age<.52)active++
   }
   refresh()
 }
 function shot(info){
   if(state?.scope||!info?.muzzle||!info.dir)return
   const b=pool[++serial%pool.length]
   b.tip.copy(info.muzzle);b.axis.copy(info.dir).normalize()
   b.id=info.id;b.spec=specs[b.id]||specs['02'];b.age=0;b.key=serial*157
   const pixel=cam?Math.tan(cam.fov*Math.PI/360)*cam.position.distanceTo(b.tip)/405:.01
   b.aperture=Math.max(.43,Math.min(1,pixel*16/b.spec[1]))
   b.strength=(.86+.16*(info.impulse?.flash??1))*(1-.18*(state?.aim||0))
   b.size=(.9+.2*random(b.key+17))*(state?.aim>.8?.94:1)
   b.roll=random(b.key+43)*tau
   if(state?.prop?.root&&state.id===b.id)b.axis.setFromMatrixColumn(state.prop.root.matrixWorld,2).normalize()
   if(Math.abs(b.axis.y)<.94)b.u.set(b.axis.z,0,-b.axis.x).normalize()
   else b.u.set(0,-b.axis.z,b.axis.y).normalize()
   b.v.crossVectors(b.axis,b.u)
   active++;refresh()
 }
 return {step,shot,clear}
}
