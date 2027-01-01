import {sheet} from '../common.js';

// Geometry is baked in shop-local metres. finish = roughness, metallic,
// luminous radiance and material family. Atlas UVs never enter the metric
// finish controls. The host's ordinary deferred lights and SSR stay active.
const enamel=sheet+/* wgsl */`
fn bxCourse(p:vec2f,w:vec2f,fw:vec2f)->f32{
 return max(bxPeriodic(p.x,0.,w.x,fw.x),bxPeriodic(p.y,0.,w.y,fw.y));
}
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let local=i.local;
 let axis=abs(i.localNormal);
 let p=select(select(local.xy,local.zy,axis.x>.72),local.xz,axis.y>.72);
 let grain=textureSample(tex1,rep,p*.782);
 let low=textureSample(tex1,rep,p*.179);
 let lines=textureSample(tex1,rep,mat2x2f(.704,.007,-.013,.72)*p);
 let kind=i32(round(i.finish.w));
 let m=mat.extra[0];let tone=mat.extra[1].rgb;
 let night=frame.clock.y;
 let matUV=vec2f(local.x/12.+.5,-local.z/9.);
 let bounce=textureSample(tex2,edge,matUV);
 let footprint=max(fwidth(p),vec2f(.000001));
 let close=1.-smoothstep(.0022,.022,max(footprint.x,footprint.y));
 let grainR=grain.r-.5;
 var coverage=grainR*.047;
 var bump=coverage*.00121;
 var roughDelta=grainR*.056;
 var coat=vec3f(1.);
 let floorPlate=1.-smoothstep(.021,.348,local.y);
 let interior=smoothstep(.15,1.051,-local.z);
 let scuff=grain.a*.068+(1.-low.b)*.063;
 let dirt=floorPlate*step(axis.y,.51)*scuff;
 if(kind==1){
   coverage+=.23*(low.a-.5)+.073*(grain.a-.5);
   bump+=.00211*coverage+.00012*grainR;
 }
 if(kind==2||kind==14||kind==17){
   let span=select(select(vec2f(.166,.089),vec2f(.618,.618),kind==14),vec2f(.232,.079),kind==17);
   let grid=p/span;
   let shift=select(.0,.5*floor(fract(.5*floor(grid.y))*2.),kind!=14);
   let q=grid+vec2f(shift,0.);
   let seam=bxCourse(q,select(vec2f(.0036),vec2f(.0087),kind==17)/span,footprint/span);
   let roll=bxCourse(q,select(vec2f(.0082),vec2f(.014),kind==17)/span,footprint/span);
   let patina=bxWave(floor(q.y)+13.,.063);
   let variation=fract(sin(dot(floor(q),vec2f(14.547,53.573))+patina)*319.73)-.5;
   let fade=1.-smoothstep(.13,.61,max(footprint.x/span.x,footprint.y/span.y));
   coverage+=variation*fade*select(.074,.184,kind==17)-.31*seam-.064*roll;
   roughDelta+=.23*seam+variation*.046*fade;
   bump+=-.00142*seam-.00079*roll+grainR*select(.000076,.00029,kind==17);
   if(kind==17){coat=mix(vec3f(1.),vec3f(1.04,1.134,1.269),seam);}
 }
 if(kind==3||kind==15){
   let floorBoard=kind==15;
   let q=select(p,p.yx,floorBoard);
   let row=floor(q.y/.196);
   let scale=vec2f(1.486,.196);
   let panel=(q+vec2f(fract(row*.391)*1.23,0.))/scale;
   let fw=select(footprint,footprint.yx,floorBoard)/scale;
   let gap=bxCourse(panel,vec2f(.0035)/scale,fw);
   let wood=textureSample(tex1,rep,q*vec2f(.483,.744));
   coverage+=(wood.b-.5)*.39+(wood.g-.5)*.089+(low.b-.5)*.198;
   if(floorBoard){coverage+=.065*(fract(row*.713)-.5)-gap*.336;bump-=gap*.00102;}
   bump+=.00035*(wood.b-.5);roughDelta+=(wood.b-.5)*.123;
   coat=vec3f(1.017,1.,.982);
 }
 if(kind==4){coverage+=(lines.g-.5)*.231;roughDelta+=.088*(lines.g-.5);bump+=.000048*(lines.g-.5);}
 if(kind==5||kind==7||kind==11){
   let q=mat2x2f(1.,.352,-.352,1.)*p*173.;
   let weave=bxCourse(q,vec2f(.376),fwidth(q));
   coverage+=.137*grainR+.136*(low.a-.5)-.107*weave*close;
   bump+=(grainR-.38*weave*close)*.00023;
   s.kind=5.;
 }
 if(kind==8||kind==19){
   let speck=textureSample(tex1,rep,i.uv*vec2f(.45,.398));
   let toast=smoothstep(.23,.941,i.uv.y);
   coat=select(mix(vec3f(1.07,.669,.356),vec3f(1.,.896,.734),toast),vec3f(1.),kind==19);
   coverage+=.176*grainR+.31*(speck.a-.5)+.129*(low.a-.5);
   bump+=.00068*(grainR+.7*(speck.a-.5));
 }
 if(kind==9){
   let r=length(i.uv-.5)*117.;
   let track=bxPeriodic(r,0.,.567,fwidth(r));
   roughDelta+=(track-.5)*.176;coverage+=.251*(track-.5);
   bump+=.000036*track;
 }
 if(kind==10||kind==24){
   let scale=select(vec2f(162.,164.),vec2f(51.,.0),kind==24);
   let q=p*scale;
   let grooves=select(bxCourse(q,vec2f(.53),footprint*scale),bxPeriodic(q.x,.5,.214,footprint.x*scale.x),kind==24);
   coverage+=select(.096,.332,kind==24)*(grooves-.5);
   bump+=select(.000185,.00186,kind==24)*grooves;
   roughDelta+=.087*grooves;
 }
 if(kind==13||kind==18||kind==22||kind==23){
   s.kind=6.;bump*=.238;
   if(kind==22){coverage-=.18*smoothstep(.347,.49,length(i.uv-.5));}
 }
 if(kind==16){
   let fine=textureSample(tex1,rep,p*.447);
   let fleck=smoothstep(.71,.852,fine.r)*close;
   coverage+=.211*(fine.a-.5)-fleck*.301+grainR*.081;
   bump+=.00066*(fine.a-.5);roughDelta+=fleck*.137;
 }
 if(kind==25){
   // Animated 18-band VU display. All bars share a single front face.
   let grid=i.uv*vec2f(18.,9.);
   let band=floor(grid.x);
   let crest=sin(band*3.452+frame.clock.x*2.619)*.21+.66+.173*sin(band*.434-frame.clock.x*4.06);
   let cell=bxRect(fract(grid),vec2f(.5),vec2f(.773,.68),fwidth(grid));
   let meter=cell*step(floor(grid.y)+.5,crest*8.84);
   let signal=mix(vec3f(.343,.91,.132),vec3f(.976,.132,.256),smoothstep(.569,.916,i.uv.y));
   coat=mix(vec3f(.019,.026,.056),signal,meter);
 }
 if(kind==20||kind==21){
   let ink=textureSample(tex0,edge,i.uv);
   coat*=ink.rgb;coverage*=.216;bump*=.26;
 }
 let a=dpdx(i.world);let b=dpdy(i.world);
 let u=cross(b,s.normal);let v=cross(s.normal,a);
 let jac=dot(a,u);
 let grad=sign(jac)*(dpdx(bump)*u+dpdy(bump)*v)/max(1.e-8,abs(jac));
 s.normal=normalize(i.normal-clamp(grad,vec3f(-.236),vec3f(.236)));
 let opening=1.-smoothstep(.025,.721,abs(local.z));
 let wet=frame.flags.x*opening*step(.854,i.normal.y);
 let occlusion=mix(1.,bounce.r,interior*floorPlate);
 s.albedo=clamp(s.albedo*coat*max(.319,1.+coverage-dirt)*mix(.816,1.,occlusion),vec3f(.0),vec3f(1.));
 s.roughness=clamp(i.finish.x+roughDelta-.134*wet,.092,.94);
 s.metallic=clamp(i.finish.y,0.,1.);
 let edgeDist=min(min(6.-abs(local.x),local.z+9.),3.86-local.y);
 let cove=1.-smoothstep(.007,.57,max(.0,edgeDist));
 s.ao=clamp(occlusion*(1.-.173*cove*interior)-dirt,.257,1.);
 // Art-directed first bounce from static shelves, concealed light strips
 // and warm/cool ceiling paint. Point lights themselves remain in the host.
 let cone=bounce.g*(.299+.701*smoothstep(-.7,1.,i.localNormal.y));
 let indirect=(m.w+cone*.094+.098*night)*interior*(.81+.19*bounce.a);
 let wash=interior*bounce.b*(.106+.231*night)*(.822+.178*i.localNormal.y);
 let localFill=m.rgb*indirect+tone*wash;
 let front=smoothstep(.65,.978,length(i.localNormal*vec3f(1.,.1,1.)));
 let strength=select(1.,mix(.203,1.,front),kind==12);
 let heat=i.finish.z*mix(.721,1.211,night)*strength;
 s.emission=s.albedo*(heat+localFill*s.ao*(1.-.691*s.metallic));
 s.alpha=1.;
 return s;
}
`;
const coating=sheet+/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let v=bxUnit(frame.eye.xyz-i.world,i.normal);
 let rim=pow(1.-clamp(abs(dot(i.normal,v)),0.,1.),3.);
 let q=abs(i.uv-.5)*2.;
 let a=mix(length(q),max(q.x,q.y),i.finish.z);
 if(i.finish.w>.5){
   let edge=1.-smoothstep(select(.152,.577,i.finish.z>.4),1.,a);
   s.alpha=i.finish.x*edge*edge;
   if(i.finish.w>1.5){
     s.emission=s.albedo*(.96+.716*frame.clock.y);
     s.albedo=vec3f(.0);
   }
   s.roughness=.98;return s;
 }
 let wear=textureSample(tex1,rep,i.local.xy*vec2f(.188,.724));
 let dust=(1.-smoothstep(.004,.126,i.uv.y))*wear.a;
 let line=smoothstep(.973,.998,a);
 s.albedo*=.235;s.roughness=clamp(i.finish.y+.076*dust+.06*line,.071,.523);
 s.alpha=clamp(i.finish.x*(1.-.221*frame.clock.y)+.074*line+.245*rim+.072*dust,.027,.586);
 s.kind=2.;s.metallic=.047;
 return s;
}
`;

export function interiorSurface(m){
 const profile=m.userData?.bxInterior;
 if(!profile)return null;
 const transparent=profile.sheet;
 return {id:transparent?'architecture.interior.glass':'architecture.interior.enamel',
  wgsl:transparent?coating:enamel,transparent,textures:profile.maps,params:profile.params};
}

