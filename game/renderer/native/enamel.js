import * as T from 'three'
import {wearMap} from '../../actors/streetside/patina.js'
// Micro-relief normals are baked once from physically scaled wrapped height
// fields. RG = pits and rolled metal, BA = wood pore directions. Unlike a
// derivative of colour they remain valid when distant mip levels are sampled.
let relief
export function shopNormals(){
 if(relief)return relief
 const {data:p,width:n}=wearMap().image
 const q=new Uint8Array(n*n*4)
 const pos=(x,y)=>(((y+n)%n)*n+(x+n)%n)*4
 function encode(a,b,c){
   const r=1/Math.sqrt(1+a*a+b*b)
   q[c]=Math.round(127.5*(1+r*a));q[c+1]=Math.round(127.5*(1+r*b))
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const c=pos(x,y),l=pos(x-1,y),r=pos(x+1,y),u=pos(x,y+1),b=pos(x,y-1)
   encode((p[l]-p[r])*.000939,(p[b]-p[u])*.000962+(p[b+1]-p[u+1])*.00116,c)
   encode((p[l+2]-p[r+2])*.000895,(p[b+2]-p[u+2])*.00257,c+2)
 }
 relief=new T.DataTexture(q,n,n,T.RGBAFormat,T.UnsignedByteType)
 relief.name='street.relief.xy-zw';relief.wrapS=relief.wrapT=T.RepeatWrapping
 relief.minFilter=T.LinearMipmapLinearFilter;relief.magFilter=T.LinearFilter
 relief.generateMipmaps=true;relief.needsUpdate=true
 return relief
}
const layers=/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let f=i.finish;
 let span=floor(abs(f.xy))*.001;
 let which=i32(floor(f.w+.001));
 let phase=fract(f.w)*4.;
 let face=span.y>.0001;
 let data=fract(abs(f.xy));
 s.roughness=max(.085,data.x);
 s.metallic=data.y;
 let incident=i.vertexColor.a;
 s.ao=incident;
 s.alpha=1.;
 if(which==0){
   let printing=textureSample(tex0,edge,i.uv);
   s.albedo*=printing.rgb;
   s.emission=s.albedo*f.z*mix(.59,1.12,frame.clock.y);
   return s;
 }
 let st=(i.uv-.5)*span;
 let local=i.local;
 let flatUV=vec2f(local.x+.438*local.z,local.y-.749*local.z);
 let planar=select(flatUV,st,face);
 let uv=planar+vec2f(.541,.713)*phase;
 let gap=max(vec2f(.0),span*.5-abs(st));
 let border=select(.5,min(select(.5,gap.x,f.x>=.0),gap.y),face);
 let size=smoothstep(.012,.084,min(span.x,span.y));
 let edgeRoll=1.-smoothstep(.0003,.0053,border);
 let crease=(1.-smoothstep(.001,.027,border))*(1.-.72*edgeRoll)*size;
 let detail=textureSample(tex1,rep,uv*1.391);
 let wide=textureSample(tex1,rep,uv*.537+vec2f(.904,.327));
 let fine=textureSample(tex1,rep,uv*5.347+vec2f(.451,.127));
 let dust=clamp(.72*wide.a+.42*detail.a+.28*fine.a-.239,.0,1.);
 let scuff=1.-smoothstep(.027,.293,detail.r);
 let grain=textureSample(tex2,rep,uv*1.391).xy*2.-1.;
 let rough=1.-smoothstep(.15,.7,local.y);
 let detailAmount=1.-smoothstep(4.,27.,distance(frame.eye.xyz,i.world));
 var n=grain*.75;
 var k=.157*(detail.r-.48)+.128*(dust-.51);
 var mapUV=uv;
 if(which==1||which==2){
   let rolled=select(.0,1.,which==2);
   let worn=smoothstep(.435,.862,fine.r+.61*dust+.322*detail.r-.532);
   let scratch=step(.744,detail.g)*smoothstep(.561,.874,fine.a)*.37;
   let bare=clamp((1.16*edgeRoll+.367*crease+scratch+.127*rough)*worn,.0,1.);
   let brush=(detail.g-.5)*.319+(wide.g-.5)*.147;
   k+=rolled*brush+.341*edgeRoll-.393*crease-.192*scuff;
   s.albedo=mix(s.albedo,vec3f(.335,.378,.401),bare*.59);
   s.albedo=mix(s.albedo,vec3f(.243,.104,.041),crease*.26*smoothstep(.516,.818,dust));
   s.roughness=clamp(s.roughness+.17*(.5-detail.r)+.196*(dust-.48)+.07*crease-.16*edgeRoll,.132,.842);
   s.metallic=mix(s.metallic,.67,bare);
   s.kind=select(.0,6.,which==1);
   n*=.785+.176*rolled;
 }else if(which==3){
   k+=.258*edgeRoll-.465*crease+.083*(fine.r-.5);
   n*=1.347;s.roughness=clamp(.859+.277*(fine.a-.47),.562,.976);
 }else if(which==4){
   mapUV=select(uv,uv.yx,span.x*1.8<span.y)*vec2f(.72,2.421);
   let tree=textureSample(tex1,rep,mapUV);
   let wood=tree.b-.471;
   k+=.79*wood+.172*(tree.g-.5)+.267*edgeRoll-.41*crease;
   n=textureSample(tex2,rep,mapUV).zw*2.-1.;
   s.albedo*=vec3f(1.-.112*wood,1.+.096*wood,1.+.319*wood);
   s.roughness=clamp(.547-.211*wood-.143*edgeRoll,.289,.843);
 }else if(which==5){
   k+=.284*(detail.r-.51)+.139*(fine.a-.48)-.60*scuff-.387*crease;
   s.albedo=mix(s.albedo,vec3f(.287,.229,.196),.164*dust+.139*scuff);
   n*=2.26;
   s.roughness=.771+.165*dust;
 }else if(which==6){
   let thread=uv*vec2f(266.,312.);
   let weave=sin(thread*6.28318)*(1.-smoothstep(vec2f(.134),vec2f(.61),fwidth(thread)));
   let band=(1.-smoothstep(.0006,.0031,abs(border-.009)))*size;
   let along=select(st.x,st.y,gap.x<gap.y);
   let stitch=band*smoothstep(-.13,.19,sin(along*540.));
   k+=.091*(weave.x+weave.y)+.167*stitch+.15*edgeRoll-.383*crease;
   s.kind=5.;n+=.197*weave;
 }else if(which==7){
   s.roughness=.724-.113*fine.g;
   k+=.133*(wide.a-.49);
   s.albedo*=1.+.046*smoothstep(-.1,.57,i.normal.y);
 }
 s.ao*=1.-.227*crease-.043*dust;
 s.albedo*=max(.27,1.+k*detailAmount-.127*dust*rough);
 let film=frame.flags.x*smoothstep(.12,.87,i.normal.y);
 s.roughness=max(.123,s.roughness-film*.227);
 n*=detailAmount;
 s.normal=tangentNormal(i,mapUV,vec3f(n,sqrt(max(.0,1.-dot(n,n)))));
 return s;
}
`
const vitreous=/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 if(i.finish.w>7.5){
  let q=abs(i.uv-.5)*2.;
  let dist=mix(max(q.x,q.y),length(q),i.finish.y);
  s.albedo=vec3f(.014,.018,.025);
  s.alpha=(1.-smoothstep(.94-i.finish.x,1.,dist))*i.finish.z;
  return s;
 }
 let uv=i.local.xy+vec2f(.711,.196)*i.local.z;
 let roll=textureSample(tex1,rep,uv*vec2f(.853,2.191));
 s.albedo=vec3f(.026,.064,.097);
 s.kind=2.;s.alpha=.212+.096*(roll.a-.51);s.roughness=.271+.089*(roll.g-.51);
 return s;
}
`
export function selectEnamel(o,m){
 if(!o.geometry.attributes.faceFinish)return
 const sheet=m.name==='glass'||m.transparent
 return {id:sheet?'street.glass':'street.enamel',wgsl:sheet?vitreous:layers,
  textures:[m.map,wearMap(),shopNormals()],transparent:sheet}
}
