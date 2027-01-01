import {atlasRows} from './atlas.js'
import {panelProgram} from './cockpit/screens.js'
import {sprayProgram} from './coastal/tour/splash.js'
import {districtLight} from '../pipeline/sky-state.js'
// Forward glass and the deferred shell share each vehicle's state.
// The vertex stream carries finish.x = partKind and uv = partTex. A single
// opaque draw contains paint, tyre rubber, metals, decals and the optics.
const shell=panelProgram()+/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let car=mat.extra;
 let k=i32(i.finish.x+.5);
 let marine=car[3].y>.5;
 let lamps=select(car[2],vec4f(frame.clock.y,0.,0.,0.),marine);
 let glow=select(car[0].w,.397+.991*frame.clock.y,marine);
 let dx=dpdx(i.uv);let dy=dpdy(i.uv);
 let v=normalize(frame.eye.xyz-i.world);
 let nf=clamp(abs(dot(v,i.normal)),0.,1.);
 let rim=1.-nf;
 let uv=i.local.xy+i.local.z*vec2f(.371,.719);
 let footprint=max(length(dpdx(uv)),length(dpdy(uv)));
 let floorUV=i.local.xz;let floorWidth=max(length(dpdx(floorUV)),length(dpdy(floorUV)));
 let close=1.-smoothstep(.0017,.0127,footprint);
 if(k==1||k==2){
  let top=select(car[0].rgb,car[1].rgb,k==2);
  let flake=(hashScalar(floor(uv*463.))-.5)*close;
  let sheen=rim*rim;
  let up=clamp(.5+.5*i.localNormal.y,0.,1.);
  let facing=clamp(dot(i.normal,frame.sun.xyz),0.,1.);
  let flip=clamp(.514*up+.271*facing+.215*nf,0.,1.);
  let sparkle=pow(max(.0,flake+.5),6.)*close;
  s.albedo=top*(.574+.521*flip+.082*flake)+vec3f(.017,.032,.046)*sheen+sparkle*vec3f(.022,.024,.029);
  s.kind=6.;s.roughness=select(.209,.237,k==2)+.047*flake;
  s.metallic=select(.255,.312,k==2);
 }else if(k>=3&&k<=9){
  let hue=array<vec3f,7>(vec3f(.693,.887,1.),vec3f(1.,.005,.012),
   vec3f(1.,.267,.007),vec3f(1.,.267,.007),vec3f(.036,.946,.799),vec3f(1.,.669,.291),vec3f(.625,.864,1.));
  let lum=array<f32,7>(.173+lamps.x*2.86,.051+lamps.x*.31+lamps.y*1.96,
   lamps.z*3.21,lamps.w*3.21,glow*1.37,glow*.947,glow*.81);
  s.albedo=hue[k-3]*select(.365,.249,k==4);s.emission=hue[k-3]*lum[k-3];
  s.roughness=.197;s.metallic=.146;
 }else if(k>=10&&k<=13){
  var tile=i.uv;var dial=1.;
  if(k==12){tile+=select(car[1].w,car[3].z,tile.y<${1-7.5/atlasRows})*vec2f(-.75,-${1/atlasRows});}
  if(k==13){
   let p=vec2f(tile.x*4.-1.,(1.-tile.y)*${atlasRows}.);let speed=car[3].x;
   if(p.x>.345&&p.x<.633&&p.y>.189&&p.y<.845){
    let count=select(2.,3.,speed>=100.);
    let a=(p.x-.345)*count/.288;
    let divisor=select(select(1.,10.,count-floor(a)>1.),100.,count-floor(a)>2.);
    let digit=floor(speed/divisor)%10.;
    tile=vec2f((2.+.1*(digit+fract(a)))/4.,1.-(5.+(p.y-.189)/.656)/${atlasRows}.);
   }else if(p.y<.192&&p.x>.349&&p.x>.364+.01085*speed){dial=.17;}
  }
  let texel=textureSampleGrad(tex0,edge,tile,dx,dy);
  s.alpha=select(.0,1.,texel.a>.4);s.albedo=texel.rgb*dial;
  s.roughness=.473;s.metallic=.017;
  if(k>10){s.emission=s.albedo*(.41+glow*.89);s.albedo*=.45;}
 }else if(k==14){
  s.albedo=vec3f(.009,.023,.049);s.roughness=.212;s.kind=2.;s.metallic=.19;
 }else if(k==15||k==16){
  let fabric=select(vec3f(.224,.024,.039),vec3f(.016,.104,.139),k==16);
  let warp=sin(dot(uv,vec2f(1323.,411.)))*sin(dot(uv,vec2f(-411.,1323.)));
  s.albedo=fabric*(1.+warp*close*.172);s.roughness=.826;s.metallic=.024;s.kind=5.;
 }else if(k==17){
  s.roughness=.236;s.metallic=.787;
 }else if(k==18||k==20||k==21){
  let grain=hashScalar(floor(uv*618.))-.5;
  s.albedo=select(s.albedo,vec3f(.028,.052,.089),k==21)*(1.+.083*grain*close);
  s.roughness=select(.681,.812,k==18);s.metallic=.015;
 }else if(k==19){
  s.albedo=mix(vec3f(.011,.043,.116),vec3f(.093,.247,.366),rim);
  s.roughness=.122;s.metallic=.282;s.kind=2.;
  s.emission=vec3f(.093,.163,.207)*(.174+lamps.x*1.53);
 }else if(k==22){
  s.albedo=vec3f(.779,.751,.656);s.roughness=.346;s.metallic=.071;
 }else if(k==25||k==31){
  // Silvered reflector bowl and side mirrors use contrasting polishes.
  s.albedo=select(vec3f(.66,.721,.794),vec3f(.232,.309,.364),k==31);
  s.roughness=select(.136,.091,k==31);s.metallic=.929;
 }else if(k==26||k==27){
  let col=select(vec3f(.716,.868,1.),vec3f(.617,.89,1.),k==27);
  let power=select(.041+lamps.x*6.8,.351+lamps.x*1.938,k==27);
  s.albedo=col*select(.334,.726,k==27);
  s.emission=col*power;s.metallic=.116;s.roughness=.126;
 }else if(k==28||k==29){
  let hot=select(.039,.168,k==29);
  s.albedo=vec3f(hot,.002,.005);s.roughness=.142;s.metallic=.265;
  if(k==29){s.emission=vec3f(1.,.003,.008)*(.067+.45*lamps.x+2.86*lamps.y);}
 }else if(k==30){
  s.albedo=vec3f(.024,.039,.059)*(.84+.26*rim);s.roughness=.39;s.metallic=.331;
 }else if(k==32){
  s.albedo=vec3f(.159,.176,.189);s.roughness=.35;s.metallic=.79;
 }else if(k>=33&&k<=39){
  let pigment=array<vec3f,7>(vec3f(.038,.066,.123),vec3f(.039,.123,.117),vec3f(.117,.054,.034),
    vec3f(.871,.477,.318),vec3f(.529,.299,.146),vec3f(.944,.194,.032),vec3f(.741,.76,.719));
  let fibre=sin(dot(uv,vec2f(1438.,811.)))*sin(dot(uv,vec2f(-811.,1438.)));
  let nap=hashScalar(floor(uv*595.))-.5;
  let amount=select(select(1.,.42,k==35),.07,k==36);
  s.albedo=pigment[k-33]*(1.+(fibre*.094+nap*.096)*amount*close);
  s.roughness=select(select(.836,.423,k==35),.673,k==36);s.metallic=.017;
  if(k==36){s.emission+=s.albedo*.065;}
 }else if(k>=42&&k<=44){
  let panel=readDashboard(f32(k),i.uv,dx,dy,car[3].w,car[3].x,lamps);
  s.emission=panel;s.albedo=panel*.084;s.roughness=.396;s.metallic=.029;
 }else if(k==55){
  let p=i.local.xz*vec2f(6.21,.311);
  let k0=floor(p.x);
  let bias=hashScalar(vec2f(k0,32.29));
  let cell=vec2f(p.x,p.y+bias);
  let c=abs(fract(cell)-.5);
  let seam=max(smoothstep(.482,.499,c.x),smoothstep(.498,.4998,c.y));
  let twist=.618*sin(p.y*.7+bias*41.)+.352*sin(p.y*6.64+3.32*p.x);
  let grain=sin(p.x*94.+twist*3.7+sin(p.x*18.+bias));
  let value=.812+hashScalar(floor(cell))*.164+.19*bias+.092*grain*close;
  let joint=1.-smoothstep(.013,.071,floorWidth);
  s.albedo=vec3f(.469,.244,.103)*value*(1.-.73*joint*seam);
  s.roughness=.534+grain*.036*close;s.metallic=.02;
 }else if(k==56){
  s.albedo=vec3f(.734,.447,.187);s.roughness=.257;s.metallic=.812;
 }else if(k==57){
  let jute=sin(dot(i.local,vec3f(217.,451.,291.)));
  s.albedo=vec3f(.551,.491,.376)*(1.+.167*jute*close);s.roughness=.721;s.metallic=.027;
 }else if(k==58||k==59){
  let threads=sin(uv.x*1734.)*cos(uv.y*1637.);
  let weave=1.+threads*.078*close;
  s.albedo=select(vec3f(.848,.896,.831),vec3f(.022,.391,.667),k==59)*weave;
  s.roughness=.824;s.metallic=.013;
  s.emission=s.albedo*mix(.125,.049,frame.clock.y);
 }else if(k==60){
  let grain=hashScalar(floor(uv*517.));
  s.albedo=vec3f(.117,.178,.254)*(.94+.13*grain);s.roughness=.783;s.metallic=.036;
 }else if(k==61){
  s.albedo=vec3f(.881,.669,.34)*.467;s.roughness=.287;s.metallic=.047;
  s.emission=vec3f(1.,.631,.176)*(.039+3.151*lamps.x);
 }else if(k>=51&&k<=54){
  let slot=min(3,i32(floor(fract(car[3].w/16384.)*16.)));
  s.albedo=vec3f(.027,.097,.109);
  s.emission=select(vec3f(0.),vec3f(.061,.851,.939),slot==k-51);
  s.roughness=.252;
 }else if(k>=45&&k<=48){
  let a=vec2f(uv.x+uv.y,uv.y-uv.x);
  let pitch=1.-smoothstep(.0009,.004,footprint);
  let grain=hashScalar(floor(uv*644.))-.5;
  if(k==45){
   let q=a*178.;
   let axis=fract((floor(q.x)+floor(q.y))*.5);
   let tow=select(fract(q.x),fract(q.y),axis>.25);
   let weave=sin(tow*3.14159)*.442-.265;
   s.albedo=vec3f(.032,.046,.067)*(1.+weave*pitch);
   s.roughness=.314-.147*weave*pitch;s.metallic=.267;
  }else if(k==47){
   let hole=1.-smoothstep(.109,.241,length(fract(a*143.)-.5));
   s.albedo=vec3f(.036,.041,.053)*(1.+.154*grain*close-.739*pitch*hole);
   s.roughness=.643+.064*grain*close;s.metallic=.018;
  }else if(k==48){
   let brush=hashScalar(vec2f(floor(i.local.y*2081.),floor(i.local.z*77.)))-.5;
   s.albedo=vec3f(.257,.317,.394)*(1.+.172*brush*close);
   s.roughness=.282+.127*brush*close;s.metallic=.733;
  }else{
   s.albedo=vec3f(.042,.057,.087)*(1.+.239*grain*close);
   s.roughness=.796-.065*grain*close;s.metallic=.023;
  }
  s.emission+=s.albedo*(.151+.384*lamps.x);
 }else if(k==40){
  let grain=hashScalar(floor(floorUV*182.));
  let speckle=smoothstep(.868,.988,grain)*(1.-smoothstep(.002,.011,floorWidth));
  let stud=(1.-smoothstep(.084,.24,length(fract(floorUV*42.)-.5)))*(1.-smoothstep(.003,.016,floorWidth));
  s.albedo=vec3f(.067,.089,.113)*(1.+speckle*.886+stud*.234);
  s.roughness=.852;s.metallic=.009;
 }
 if(k<10||(k>=15&&k<42)||(k>=55&&k<=60)){
  let tint=select(vec3f(1.),vec3f(1.191,.811,.463),marine);
  s.emission+=tint*s.albedo*i.uv.y*(.132+lamps.x*.721);
 }
 return s;
}`
const glass=/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let k=i32(i.finish.x+.5);
 let view=normalize(frame.eye.xyz-i.world);
 let rim=pow(1.-clamp(abs(dot(i.normal,view)),0.,1.),2.52);
 let width=fwidth(i.uv);
 s.kind=2.;s.metallic=.038;
 if(k==49){
  s.albedo=vec3f(.008,.03,.062);s.roughness=.249;s.alpha=.032+.117*rim;
 }else if(k==41){
  s.albedo=vec3f(.019,.066,.093);s.roughness=.218;s.metallic=.067;
  s.alpha=.107+.179*rim+.129*(1.-smoothstep(.016,.347,i.uv.y));
 }else if(k==23||k==24){
  let tail=k==24;
  s.albedo=select(vec3f(.082,.149,.207),vec3f(.321,.001,.007),tail);
  s.alpha=select(.064,.183,tail)+.137*rim;
  s.roughness=select(.129,.166,tail);
 }else{
  let edgeDist=min(i.uv,1.-i.uv);
  let border=min(edgeDist.x,edgeDist.y);
  let dots=1.-smoothstep(.12,.344,length(fract(i.uv*vec2f(114.,63.))-.5));
  let canResolve=1.-smoothstep(.181,.591,max(width.x*114.,width.y*63.));
  let frit=max(1.-smoothstep(.006,.021,border),
    (1.-smoothstep(.015,.048,border))*dots*canResolve);
  let strip=smoothstep(.739,.966,i.uv.y);
  let trim=select(.0,frit,max(i.uv.x,i.uv.y)>.001);
  s.albedo=mix(vec3f(.017,.041,.071),vec3f(.004,.009,.017),trim);
  s.alpha=clamp(.239+.213*rim+.102*strip+.514*trim,.186,.918);
  s.roughness=.236+.053*rim+.044*trim;
  // Anti-reflective inner laminate. From the seat it transmits the road
  // without a second, displaced reflection of the bright dashboard.
  if(k==50&&dot(i.normal,view)<0.){
   s.kind=0.;s.alpha=.046+.082*rim+.051*strip+.612*trim;
   s.albedo=mix(vec3f(.072,.123,.176),vec3f(.009,.014,.028),trim);
  }
 }
 return s;
}`


// The wake shares the mesh wave deformation (mode 3) with its basin.
// The basin uses metre-scale triangles. The crest bias avoids intersections
// between the fine wake chart and the coarse linearly interpolated water.
const wake=/* wgsl */`
fn tideFoam(p:vec2f)->f32{
 let c=floor(p);let q=fract(p);let t=q*q*(3.-2.*q);
 return mix(mix(hashScalar(c),hashScalar(c+vec2f(1.,0.)),t.x),
            mix(hashScalar(c+vec2f(0.,1.)),hashScalar(c+1.),t.x),t.y);
}
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let stream=i.finish.xy;let distance=i.uv.y;
 let speed=mat.extra[0].y;let flow=mat.extra[0].z;
 let phase=mat.extra[0].w;
 let bend=stream.y*(.089*sin(i.local.z*1.259+phase)+.192*sin(i.local.z*.589+phase*1.32))*smoothstep(0.,.37,distance);
 let p=vec2f(i.local.x*.979+bend,i.local.z+flow);
 let detail=tideFoam(p*vec2f(5.26,2.83));
 let roll=tideFoam(p*vec2f(1.43,.821)+detail*.42);
 let bubbles=tideFoam(p*vec2f(17.,9.12));
 let white=smoothstep(.312,.778,.427*detail+.312*roll+.349*bubbles);
 let width=abs(i.uv.x+.217*(roll-.48)+.167*bend);
 let fade=(1.-smoothstep(.32,.97,width))*smoothstep(.002,.11,distance)*
   (1.-smoothstep(.174+.315*speed,mix(.587,1.,speed),distance));
 let peak=1.-smoothstep(.034,.293,width);
 let froth=select(.144+.767*white,.171+.782*white+.493*peak,stream.x<1.5);
 let pigment=mix(vec3f(.137,.578,.798),vec3f(.917,1.086,1.027),.82*white+.118);
 let warm=mix(vec3f(1.),vec3f(1.,.778,.636),frame.clock.z);
 s.emission=pigment*warm*mix(vec3f(1.),vec3f(.129,.218,.416),frame.clock.y);
 s.alpha=clamp(froth*fade*min(1.,speed*1.439)*select(.817,.417,stream.x>2.5),0.,.949);
 s.albedo=vec3f(0.);s.kind=3.;s.roughness=.921;s.metallic=0.;
 return s;
}`
const sailcloth=/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let u=i.uv.x;let v=i.uv.y;let panel=i.finish.x;
 let milk=vec3f(.914,.944,.877);let navy=vec3f(.014,.126,.276);
 let azure=vec3f(.026,.415,.759);let amber=vec3f(.994,.313,.038);
 let teal=vec3f(.031,.662,.797);
 var colour=milk;
 if(panel>1.5){
  colour=select(amber,navy,u>.5);
  if(abs(v-.497)<.094||abs(u-.51)<.046){colour=milk;}
 }else{
  let a=v+.132*u+.033*sin(u*3.141593);
  if(panel>.5){
   colour=select(milk,teal,v+.111*u>.787);
   if(a<.227){colour=azure;}if(a<.096){colour=navy;}
  }else{
   colour=mix(azure,vec3f(.067,.521,.842),u*.76);
   if(a>.558){colour=milk;}if(a<.123){colour=navy;}
   if(a>.927){colour=teal;}if(a>.844&&a<.863){colour=amber;}
   let logo=u-.29-1.79*(v-.393);
   if((abs(logo)<.071||abs(logo-.185)<.061)&&v>.371&&v<.482){colour=milk;}
  }
  let hem=min(min(u,1.-u)*2.,min(v,1.-v));
  let seam=1.-smoothstep(.002,.005,abs(a-.267));
  let woven=abs(fract(i.uv*vec2f(4.,11.))-.5);
  let thin=1.-smoothstep(.474,.499,max(woven.x,woven.y));
  let spec=sin(u*1783.)*sin(v*2779.)*(1.-smoothstep(4.,19.,distance(frame.eye.xyz,i.world)));
  colour=mix(colour,milk,seam*.79)*(.847+.146*thin-.24*(1.-smoothstep(.003,.012,hem))+.043*spec);
 }
 s.albedo=colour;s.emission=colour*.076;s.kind=5.;s.roughness=.814;s.metallic=.013;
 return s;
}`

// One 4 x 4 atlas for all port plates. The red instance channel holds the
// cell centre, not a tint. Limit the mip footprint to the selected cell.
const harborPlate=/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let id=clamp(i32(floor(i.instanceColor.r*16.)),0,15);
 let cell=vec2f(f32(id%4),3.-f32(id/4));
 let guard=vec2f(.01,.022);
 let uv=(cell+guard+i.uv*(1.-2.*guard))*.25;
 let dx=dpdx(uv);let dy=dpdy(uv);
 let extent=min(vec2f(.08),1.67*(abs(dx)+abs(dy)));
 let point=clamp(uv,cell*.25+extent,(cell+1.)*.25-extent);
 let span=max(1.,20.*max(length(dx),length(dy)));
 s.albedo=textureSampleGrad(tex0,edge,point,dx/span,dy/span).rgb;
 return s;
}`
const cache=new WeakMap()
export function selectVehicle(mesh,material){
 if(!material)return null
 if(material.name==='BX / district traffic'&&material.bxTraffic)return material.bxTraffic
 const prior=cache.get(material)
 if(prior)return prior
 const name=material.name
 if(name==='harbor/lettering'){
  const descriptor={id:'harbor.plate',wgsl:harborPlate,textures:[material.map]}
  cache.set(material,descriptor)
  return descriptor
 }
 if(name==='Coastal / aerated bow spray'){
  const u=material.uniforms
  const descriptor={id:'marine.aeration',wgsl:sprayProgram,transparent:true,mode:3,shade:3,dynamic:dst=>{
   dst[16]=0;dst[17]=u.motion.value;dst[18]=u.phase.value
  }}
  cache.set(material,descriptor)
  return descriptor
 }
 if(name==='Coastal / prop wash'){
  const u=material.uniforms
  const descriptor={id:'marine.wash',wgsl:wake,transparent:true,mode:3,shade:3,dynamic:dst=>{
   dst[16]=u.river.value;dst[17]=u.motion.value;dst[18]=u.flow.value;dst[19]=u.drift.value
  }}
  cache.set(material,descriptor)
  return descriptor
 }
 if(name==='Coastal / woven wind panels'){
  const descriptor={id:'marine.canvas',wgsl:sailcloth,transparent:false,mode:2,shade:5}
  cache.set(material,descriptor)
  return descriptor
 }
 const marine=name==='BX / marine enamel'
 const transparent=name==='Baixi · laminated glass'||(name==='glass'&&!!material.bxVehicle)
 if(!transparent&&!marine&&name!=='Baixi · porcelain shell')return null
 const data=material.bxVehicle
 if(!data?.body||!data.lamps)return null
 const {fleetAtlas,body,inset,glow,lamps,fleetGoingB,fleetKph}=data
 const descriptor={id:transparent?'vehicle.glazing':'vehicle.finish',
   wgsl:transparent?glass:shell,transparent,textures:transparent?[]:[fleetAtlas.value]}
 if(!transparent)descriptor.dynamic=dst=>{
  body.value.toArray(dst,16);dst[19]=glow.value;inset.value.toArray(dst,20)
  dst[23]=fleetGoingB.value;lamps.value.toArray(dst,24);dst[28]=fleetKph.value;dst[29]=+marine;dst[30]=data.fleetRoute?.value??0;dst[31]=data.fleetCluster?.value??0
  if(marine){const dark=districtLight.night.value;dst[19]=.397+.991*dark;dst[24]=dark}
 }
 cache.set(material,descriptor)
 return descriptor
}
