import { viewHeader } from '@arcforge2/gpu';
import { rate, ring } from './tracks.js';

export const highCount = 108;
export const mediumCount = 64;
export const trafficCount = 32;

export const sprayWGSL = viewHeader + /* wgsl */ `
struct Knot {
  body:vec4f,
  lateral:vec4f,
  ahead:vec4f,
  exposure:vec4f,
}
struct Track {
  axle:vec4f,
  phase:vec4f,
  lamp:vec4f,
  pos:array<Knot,${ring + 1}>,
}
struct Run {
  info:vec4f,
  cars:array<Track>,
}
@group(0) @binding(1) var<storage,read> run:Run;
@group(0) @binding(2) var lighting:texture_2d<f32>;
@group(0) @binding(3) var depth:texture_depth_2d;

struct Contact {
  p:vec3f,
  forward:vec3f,
  side:vec3f,
  up:vec3f,
  speed:f32,
  load:f32,
  amount:f32,
}
struct Water {
  @builtin(position) clip:vec4f,
  @location(0) uv:vec2f,
  @location(1) fluid:vec4f,
  @location(2) mapping:vec3f,
}
fn quad(id:u32)->vec2f {
  let corners=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(1,1),vec2f(-1,-1),vec2f(1,1),vec2f(-1,1));
  return corners[id];
}
fn random(seed:u32)->f32 {
  var h=seed;
  h=(h^(h>>16u))*0x7feb352du;
  h=(h^(h>>15u))*0x846ca68bu;
  return f32(h^(h>>16u))*(1./4294967296.);
}
fn hidden()->Water {
  return Water(vec4f(0.,0.,-2.,1.),vec2f(0.),vec4f(0.),vec3f(0.));
}
fn contact(car:u32,w:u32,age:f32)->Contact {
  let g=run.cars[car].axle;
  let phase=run.cars[car].phase;
  let t=min(age,phase.z)*${rate}.-phase.y;
  let ticks=u32(floor(max(0.,t)));
  let a=(u32(phase.x)-ticks)&${ring - 1}u;
  let start=select(1u+a,0u,t<=0.);
  let end=select(1u+((a-1u)&${ring - 1}u),1u+a,t<=0.);
  let k=select(fract(t),clamp(1.+t/max(.000001,phase.y),0.,1.),t<=0.);
  let p=run.cars[car].pos[start];let q=run.cars[car].pos[end];
  let body=mix(p.body,q.body,k);
  let ax=mix(p.lateral,q.lateral,k);
  let az=mix(p.ahead,q.ahead,k);
  let bike=g.x==0.;
  let front=w>=select(2u,1u,bike);
  let side=select(-1.,1.,(w&1u)!=0u);
  let centre=body.xyz+ax.xyz*(side*g.x)+az.xyz*select(g.y,g.z,front);
  let base=g.z-g.y;let tangent=select(0.,tan(az.w),front);
  let steering=normalize(vec2f(base-side*g.x*tangent,base*tangent));
  let cs=steering.x;let sn=steering.y;
  let right=cs*ax.xyz-sn*az.xyz;
  let travel=(cs*az.xyz+sn*ax.xyz)*select(-1.,1.,body.w>=0.);
  let amount=mix(p.exposure[w],q.exposure[w],k);
  return Contact(centre,travel,right,cross(az.xyz,ax.xyz),abs(body.w),ax.w,amount);
}
fn tailLight(car:u32,p:vec3f)->f32{
  let lamp=run.cars[car].lamp;
  if(lamp.w==0.){return 0.;}
  let pose=run.cars[car].pos[0];
  let d=p-pose.body.xyz;
  let lateral=dot(d,pose.lateral.xyz);
  let dx=select(lateral,abs(lateral),run.cars[car].axle.x>0.)-lamp.x;
  let dy=dot(d,cross(pose.ahead.xyz,pose.lateral.xyz))-lamp.y;
  let dz=dot(d,pose.ahead.xyz)-lamp.z;
  let cone=(1.-smoothstep(-.489,.027,dz))*(1.-smoothstep(.138,1.396,abs(dx)));
  return cone*lamp.w/(.427+dx*dx+dy*dy+dz*dz);
}
fn film(car:u32,w:u32,idx:u32,sections:u32,uv:vec2f,scale:f32)->Water {
  let axle=run.cars[car].axle;
  let phase=run.cars[car].phase;
  let bike=axle.x==0.;
  let width=axle.w*select(1.,.843,bike&&w>0u);
  let speed=abs(run.cars[car].pos[0].body.w);
  let lengthLimit=select(2.094,1.102,bike);
  let span=min(.202,lengthLimit/max(1.,speed));
  let s=(f32(idx)+.5+.5*uv.y)/f32(sections);
  let age=s*min(phase.z,span);
  let c=contact(car,w,age);
  let rim=width*(1.+.671*s+.468*abs(c.load)*s);
  let road=c.p+c.up*.012+c.side*(uv.x*rim-c.load*s*width*.78)-c.forward*width*.576;
  let at=frame.vp*vec4f(road,1.);
  let trail=distance(run.cars[car].pos[0].body.xyz,c.p);
  let rangeFade=1.-smoothstep(.771*lengthLimit,1.156*lengthLimit,trail);
  let amount=c.amount*(1.-smoothstep(.18,1.,s))*scale*rangeFade;
  return Water(at,vec2f(uv.x,s),vec4f(0.,0.,c.load,amount),vec3f(road.xz,tailLight(car,road)));
}
fn shoulder(car:u32,w:u32,idx:u32,n:u32,uv:vec2f,scale:f32)->Water {
  let axle=run.cars[car].axle;
  let bike=axle.x==0.;
  let phase=run.cars[car].phase;
  let outward=select(-1.,1.,idx>=n);
  let x=uv.x*.5+.5;
  let s=(f32(idx%n)+.5+.5*uv.y)/f32(n);
  let width=axle.w*select(1.,.843,bike&&w>0u);
  let speed=abs(run.cars[car].pos[0].body.w);
  let flight=min(.097,select(1.536,.896,bike)/max(speed,1.));
  let age=min(phase.z,flight)*s;
  let c=contact(car,w,age);
  let strength=smoothstep(2.,select(19.,11.,bike),c.speed);
  let pressure=(.41+.59*strength)*clamp(1.-.356*c.load*outward,.573,1.357);
  let turn=abs(c.load);
  let h=4.*s*(1.-s);
  let body=select(.474,1.,bike||outward==select(-1.,1.,(w&1u)!=0u));
  let reach=width*(.792+.225*x+pressure*s*(1.29+1.917*x));
  let lift=width*pressure*(.218+.562*x+.167*turn)*(.251+.749*body);
  let flow=random(u32(phase.w)+w*637u);
  let curl=sin(c.p.x*2.373+c.p.z*4.338+flow*29.791)*.095;
  let rise=(lift*h*(x+.184))*(.97+curl);
  let road=c.p+c.up*(.009+rise)+c.side*(outward*reach)-c.forward*(.252*width);
  let stop=smoothstep(.33,2.4,speed);
  let amount=c.amount*body*scale*min(1.,phase.z*36.)*stop;
  return Water(frame.vp*vec4f(road,1.),vec2f(x,s),vec4f(3.,flow,turn,amount),vec3f(c.p.xz,tailLight(car,road)));
}
fn streak(car:u32,loc:vec3f,delta:vec3f,width:f32,uv:vec2f,fluid:vec4f)->Water {
  let eye=frame.vp*vec4f(loc,1.);
  if(eye.w<.208||any(abs(eye.xy)>vec2f(1.24)*eye.w)){return hidden();}
  let dv=frame.vp*vec4f(delta,0.);
  let axis=(dv.xy*eye.w-eye.xy*dv.w)*frame.screen.xy;
  let n=normalize(vec2f(-axis.y,axis.x)+vec2f(.000001));
  var at=eye+dv*uv.y;
  let pixels=clamp(width*frame.proj[1].y*frame.screen.y*.5/eye.w,.644,72.);
  let offset=2.*pixels*n*frame.screen.zw*uv.x;
  at.x+=offset.x*at.w;
  at.y+=offset.y*at.w;
  return Water(at,uv,fluid,vec3f(0.,0.,tailLight(car,loc)));
}
@vertex fn throwWater(@builtin(vertex_index) v:u32,@builtin(instance_index) id:u32)->Water {
  let uv=quad(v);
  let heroWheels=u32(run.info.x);
  let playerCount=select(${mediumCount}u,${highCount}u,run.info.y>.5);
  let hero=id<heroWheels*playerCount;
  let perWheel=select(${trafficCount}u,playerCount,hero);
  let local=select(id-heroWheels*playerCount,id,hero);
  let car=local/(4u*perWheel)+select(0u,1u,!hero&&heroWheels>0u);
  let w=(local/perWheel)&3u;
  let idx=local%perWheel;
  let axle=run.cars[car].axle;
  let phase=run.cars[car].phase;
  let bike=axle.x==0.;
  let strips=select(4u,8u,hero);
  let wisps=select(4u,12u,hero);
  let ribs=select(3u,6u,hero);
  let dist=distance(frame.eye.xyz,run.cars[car].pos[0].body.xyz);
  let scale=select(.82*(1.-smoothstep(12.,21.,dist)),1.-smoothstep(25.,47.,dist),hero);
  if(scale<.003){return hidden();}
  if(idx<strips){return film(car,w,idx,strips,uv,scale);}
  if(idx<strips+ribs*2u){return shoulder(car,w,idx-strips,ribs,uv,scale);}
  let mist=idx<strips+ribs*2u+wisps;
  let seed=u32(phase.w)+w*2140709u+idx*835781u;
  let spray=!mist&&idx<strips+ribs*2u+wisps+select(4u,16u,hero);
  let cadence=select(select(4u+seed%3u,5u,mist),12u,spray);
  let stagger=select(random(seed),(f32(idx-strips-ribs*2u)+random(seed))/f32(wisps),mist);
  let t=run.info.w*f32(cadence)+stagger;
  let age=fract(t)/f32(cadence);
  if(age>phase.z){return hidden();}
  let cycle=u32(run.info.z)*cadence+u32(floor(t));
  let q=seed+cycle*2750153u;
  let x=random(q+11u);let y=random(q+23u);let z=random(q+41u);let u=random(q+63u);
  let c=contact(car,w,age);
  if(c.amount<.011||c.speed<.85){return hidden();}
  let fast=smoothstep(2.,select(22.,13.,bike),c.speed);
  let tread=axle.w*select(1.,.843,bike&&w>0u);
  let side=select(-1.,1.,(w&1u)!=0u);
  let outside=select(side,select(-1.,1.,random(q+83u)<.5),bike);
  let toward=select(-outside,outside,random(q+137u)>.133||bike||mist||spray);
  let turn=abs(c.load);
  let push=clamp(1.-.609*toward*c.load,.438,1.63);
  let force=.39+.61*fast;
  let kick=select(1.,.889,bike);
  let edge=tread*(.54+.532*u);
  let origin=c.p+c.up*(.014+.023*y)+c.side*(edge*toward)-c.forward*(tread*(.75+.868*x));
  let gravity=9.81;
  let vy=select(.415+1.654*x*x+.237*turn,.824+1.317*x+.279*turn,spray)*(.61+.39*fast)*kick;
  let lateral=select(.34+2.68*y,1.394+3.166*y,spray)*push*force*kick*toward;
  let tangent=c.speed*(.072+z*.224);
  let launch=c.side*lateral+c.forward*tangent+c.up*vy;
  let leading=(w>=select(2u,1u,bike))==(run.cars[car].pos[0].body.w>=0.);
  let lifetime=min(.981/f32(cadence),select(4.953,2.267,leading)/max(1.,c.speed));
  let alpha=c.amount*scale*smoothstep(0.,.012,age)*(1.-smoothstep(.556*lifetime,lifetime,age));
  if(alpha<.004){return hidden();}
  if(mist){
    let fly=age*(1.-1.96*age);
    let rise=(.24+.774*x)*force*kick;
    let origin2=origin+c.up*(.009+rise*fly)+c.side*lateral*fly*.58+c.forward*(tangent*age*.857);
    let axis=c.side*(.065*toward*push)+c.up*(rise*.057)-c.forward*(.073+c.speed*.0134)*(.614+.65*z);
    let halfWidth=(.0061+age*.202+.019*y)*force*kick;
    let k=alpha*(.381+.619*fast)*(.678+.573*turn)*push;
    return streak(car,origin2,axis,halfWidth,uv,vec4f(1.,z,age,k));
  }
  let h=age*(vy-.5*gravity*age);
  if(h<-.006){return hidden();}
  let p=origin+age*launch-c.up*(.5*gravity*age*age);
  let velocity=launch-c.up*(gravity*age);
  let lengthFactor=.00281+.00204*x;
  let width=(.0013+.00294*u)*select(1.,.887,bike)*select(1.,.812,spray);
  let glint=alpha*(.644+.486*z)*(.573+.427*smoothstep(-.004,.025,h));
  return streak(car,p,velocity*lengthFactor,width,uv,vec4f(2.,u,age,glint));
}
fn grains(p:vec2f)->f32{
  let i=vec2u(vec2i(floor(p)));
  let q=i.x*7288829u+i.y*5838611u;
  let f=fract(p);let fade=f*f*(3.-2.*f);
  let a=mix(random(q),random(q+7288829u),fade.x);
  let b=mix(random(q+5838611u),random(q+13127440u),fade.x);
  return mix(a,b,fade.y);
}
@fragment fn wet(i:Water)->@location(0) vec4f {
  let uv=i.uv;let f=i.fluid;
  let pixel=vec2i(i.clip.xy);
  let night=frame.clock.y;
  let light=clamp(textureLoad(lighting,pixel,0).rgb,vec3f(0.),vec3f(2.8));
  let lit=light*vec3f(.49,.48,.456);
  let sky=mix(vec3f(.294,.402,.478),vec3f(.075,.139,.216),night);
  var color=sky;
  var opacity=f.w;
  if(f.x<.5){
    let road=uv.y;
    let wave=grains(i.mapping.xy*13.+vec2f(uv.x*2.,uv.y*6.88));
    let shift=(wave-.5)*(.142+.425*road);
    let dist=abs(uv.x+shift);
    let edge=1.-smoothstep(.007,.227+fwidth(dist)*.4,abs(dist-.721));
    let core=1.-smoothstep(.451,.833,dist);
    let ripple=grains(i.mapping.xy*32.+vec2f(uv.x*4.,road*7.61));
    let foam=edge*(.552+.527*wave)*smoothstep(.093,.865,ripple);
    color=mix(light*vec3f(.623,.711,.797),sky+lit,clamp(foam*1.542,0.,1.));
    opacity*=.126*core+.163*foam;
    opacity*=1.-smoothstep(.847,1.,abs(uv.x));
  }else if(f.x<1.5){
    let age=f.z;
    let t=.5+.5*uv.y;
    let q=vec2f(uv.x*4.217+.84*uv.y,uv.y*2.73)+vec2f(f.y*84.593,-age*9.66);
    let a=grains(q);let b=grains(q*3.674);
    let radius=.335+.51*t+.331*(a-.5);
    let band=1.-smoothstep(.014,radius,abs(uv.x+(a-.5)*.482));
    let tip=smoothstep(0.,.184,t)*(1.-smoothstep(.542,1.,t));
    let body=smoothstep(.143,.788,.64*a+.36*b);
    let depthZ=textureLoad(depth,pixel,0);
    let gap=frame.clip.x*(1./max(.000001,depthZ)-1./max(.000001,i.clip.z));
    let soft=smoothstep(0.,.097,gap);
    color=sky*.612+lit;
    opacity*=.222*band*tip*body*soft;
  }else if(f.x<2.5){
    let d=uv.x*uv.x+uv.y*uv.y;
    let width=1.-smoothstep(.028,1.,d);
    let spark=smoothstep(.57,.968,f.y)*(.5+.5*uv.y);
    color=sky*(1.127+spark*.87)+lit;
    opacity*=width*(.509+.23*spark);
  }else{
    let x=uv.x;let age=uv.y;
    let a=grains(i.mapping.xy*9.638+vec2f(x*.817+f.y*11.,age*2.6+x*2.678));
    let b=grains(i.mapping.xy*27.39+vec2f(x*7.003+age*4.01,f.y*7.229+age*3.13));
    let c=grains(i.mapping.xy*81.321+vec2f(x*23.3-age*5.4,f.y*17.76));
    let edge=.409+.589*a+.151*(b-.5);
    let rim=1.-smoothstep(.021,.113+fwidth(x)*.5,abs(x-edge));
    let filmEdge=1.-smoothstep(edge-.11,edge+.031,x);
    let start=smoothstep(.0,.217,age);
    let fade=1.-smoothstep(.324,.943,age);
    let holes=smoothstep(.196+.302*age,.637+.252*age,b*.522+a*.178+c*.3);
    let activeFilm=filmEdge*smoothstep(.004,.168,x);
    let spark=smoothstep(.441,.837,c*.637+b*.363)*rim;
    color=sky*(.386+.751*spark+.233*x)+lit;
    opacity*=start*fade*holes*(.241*activeFilm+.276*rim+.201*spark);
  }
  let response=select(.149,.523,f.x>1.5&&f.x<2.5)+.323*night;
  color+=vec3f(.419,.027,.013)*i.mapping.z*response;
  return vec4f(color,clamp(opacity,0.,.721));
}
`;
