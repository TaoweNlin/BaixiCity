import {BoxGeometry} from 'three'
import {V,seed,tau} from '../fleet/zhuxi/rays.js'
import {layer} from './muzzle.js'

// Sparse ellipsoids bound each puff in world space. Only integrate density
// up to the actual G-buffer surface, including at a grazing camera angle.
const matter=/* wgsl */`
@group(2) @binding(2) var impactBG:texture_2d<f32>;
@fragment fn fragment(i:Vapor)->@location(0) vec4f{
 let ray=segment(i);
 if(ray.extent<.001||ray.distance<.16){discard;}
 let kind=floor(i.effect.x);
 let life=i.effect.y;
 let rank=fract(i.effect.x)*17.13;
 let power=i.effect.z;
 let age=life*2.9;
 let step=ray.extent*.1;
 let walk=step*ray.direction;
 var p=i.p+walk*.5;
 var fog=0.;
 var heat=0.;
 var crest=0.;
 let surf=kind==3.;
 if(kind>5.5){
   // Solve each liquid bead as a stretched three-dimensional drop. Its
   // thin lens samples the current scene instead of a stored background.
   let center=clamp(-dot(i.p,ray.direction),0.,ray.extent);
   let local=i.p+ray.direction*center;
   let rho=dot(local,local);
   if(rho>.991){discard;}
   let front=sqrt(max(.001,1.-rho));
   let hit=local-ray.direction*min(front,center);
   let norm=normalize(hit/i.extent);
   let edgeLight=1.-clamp(dot(norm,-normalize(ray.direction*i.extent)),0.,1.);
   let distortion=vec2f(norm.x,norm.y)*2.2*frame.screen.zw;
   let sky=textureSampleLevel(impactBG,edge,i.clip.xy*frame.screen.zw+distortion,0.).rgb;
   let tint=mix(vec3f(.095,.43,.67),vec3f(.739,.965,1.),.46+.41*norm.y);
   let spec=pow(max(0.,dot(norm,normalize(vec3f(.2,.7,-.63)))),15.);
   let rim=vec3f(.42,.82,1.)*pow(edgeLight,2.1);
   return vec4f(mix(sky,tint,.55)+rim+spec*1.15,power*(1.-smoothstep(.73,1.,rho)));
 }
 let fine=select(3.43,5.74,surf);
 for(var j=0;j<10;j++){
   let s=p*vec3f(1.29,1.29,1.58)+vec3f(rank,age,-age);
   let flow=billow(s);
   let split=billow(p*fine+vec3f(age,rank+flow,rank-age*1.63));
   let curl=p+vec3f(split-.5,flow-.5,split+flow-1.)*.248;
   let radius=dot(curl,curl);
   let edgeMask=1.-smoothstep(.42,1.,dot(p,p));
   let body=1.-smoothstep(.041,.981,radius);
   let soft=body*edgeMask*smoothstep(.16,.72,.65*flow+.35*split);
   let density=soft*step;
   heat+=density*(.33+split)*max(.0,1.-radius*2.);
   fog+=density;
   crest+=density*(.38+.54*flow+.21*p.y);
   p+=walk;
 }
 let lit=clamp(crest/max(.00001,fog),.18,1.3);
 let shade=1.-.57*frame.clock.y;
 var tint=vec3f(.228,.26,.32);
 if(kind==2.){tint=vec3f(.557,.507,.445);}
 if(kind==3.){tint=mix(vec3f(.166,.435,.699),vec3f(.84,.963,1.05),lit);}
 if(kind==4.){tint=vec3f(.56,.361,.179);}
 if(kind==5.){tint=vec3f(.5,.723,.86);}
 let cool=clamp(1.-life*2.7,0.,1.);
 let energy=select(select(vec3f(5.8,1.19,.078),vec3f(.29,2.21,5.4),kind==1.),vec3f(0.),kind>1.5);
 let glow=energy*heat*cool;
 let a=1.-exp(-fog*power*1.31);
 let light=tint*shade*(.44+.67*lit);
 return vec4f(light+glow,clamp(a,.0,.9));
}`
export function makePlume(scene){
 const mesh=new BoxGeometry(2,2,2)
 mesh.computeBoundingSphere()
 const vapour=layer(scene,mesh,false,260,{id:'qinglan.impact.cloud',wgsl:matter,title:'碰撞 · 蒸汽与尘埃'})
 const at=V(),dir=V(),across=V()
 function emit(s){
  if(s.kind==='none')return
  const sea=s.kind==='sea',beam=s.kind==='drone',spark=s.kind==='metal',chip=s.kind==='glass'
  const count=sea?5:s.broken?8:beam?2:4
  const kind=sea?3:beam||spark?s.critical||spark?0:1:s.kind==='wood'?4:chip?5:2
  for(let j=0;j<count;j++){
    const i=s.key+17*j
    const life=s.age/((sea?.385:s.broken?.39:beam?.14:spark?.19:.53)*(.92+.32*seed(i+9)))
    if(life>=1)continue
    const phase=tau*(j+seed(i+7)*.48)/count
    const e=1-Math.exp(-3.6*life)
    const size=(.053+e*(s.broken?.33:beam?.091:spark?.124:sea?.174:.221))*(.72+.44*seed(i+11))*s.width
    across.copy(s.u).multiplyScalar(Math.cos(phase)).addScaledVector(s.v,Math.sin(phase))
    const rise=sea?3.47:beam?.32:1.17
    dir.copy(s.n).multiplyScalar(rise).addScaledVector(across,.75+.61*seed(i+2)).normalize()
    at.copy(s.point).addScaledVector(s.n,size*.76)
    at.addScaledVector(dir,(s.broken?.409:beam?.15:.253)*e)
    at.y+=life*life*(sea?-.26:.15)
    if(sea)at.y+=s.width*(.169+.203*seed(i+9))*e
    const density=(1-life)**1.76*(s.broken?1.34:sea?1.12:spark?.52:beam?.74:.76)
    vapour.write(at,dir,size*.94,size*.78,size*(sea?1.97:1.4),kind+.971*seed(i+32),life,density)
  }
 }
 function drop(a,d,w,h,v,f){vapour.write(a,d,w,w*.93,h,6.,v,f)}
 return {emit,drop,flush:vapour.finish}
}
