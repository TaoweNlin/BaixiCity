// Forward glass and the deferred shell share each vehicle's state.
// The vertex stream carries finish.x = vehicleKind and uv = vehicleTex. A single
// opaque draw contains paint, tyre rubber, metals, decals and the optics.

const DEFAULT_ATLAS = Object.freeze({ rows: 14, labels: Object.freeze([]) })
const DEFAULT_SKY_STATE = Object.freeze({ night: Object.freeze({ value: 0 }) })

export function buildDefaultPanelProgram(atlas = DEFAULT_ATLAS) {
  const rows = atlas.rows ?? 14
  const labels = atlas.labels ?? []
  const glyph = (key, count, x, y, id) => {
    const i = labels.indexOf(key)
    const idx = i >= 0 ? i : 0
    const u = '(' + (idx % 4) + '.+(' + id + '+.045+.91*' + x + ')/' + count + '.)/4.'
    const w = '1.-(' + Math.floor(idx / 4) + '.+.144+.727*' + y + ')/' + rows + '.'
    return 'textureSampleGrad(tex0,edge,vec2f(' + u + ',' + w + '),dx*.72,dy*1.51).r'
  }
  return /* wgsl */`fn readDashboard(kind:f32,tile:vec2f,dx:vec2f,dy:vec2f,packed:f32,speed:f32,lamps:vec4f)->vec3f{
 let packedDash=packed;
 let P=fract(vec2f(tile.x*4.,(1.-tile.y)*${rows}.))*vec2f(384.,128.);
 let rpm=fract(packedDash/1024.)*1.0009775;
 let gear=floor(fract(packedDash/16384.)*16.);
 let gas=floor(fract(packedDash/1048576.)*64.)/63.;
 let activeView=floor(fract(packedDash/2097152.)*2.);
 let opened=floor(packedDash/2097152.);
 let cyan=vec3f(.089,.886,.969);
 let ice=vec3f(.821,.979,1.);
 let mint=vec3f(.128,1.,.637);
 let amber=vec3f(1.,.46,.049);
 let coral=vec3f(1.,.095,.03);
 let edgeBlur=clamp(max(length(dx),length(dy))*1536.,.68,3.7);
 var outp=textureSampleGrad(tex0,edge,tile,dx,dy).rgb;
 if(kind>43.5){
  let pos=clamp((P.y-69.)/44.,0.,1.);
  if(P.y>69.&&P.y<113.){
   if(abs(P.x-304.)<7.){outp=mix(outp,mint,smoothstep(1.-gas-.02,1.-gas+.02,pos));}
   if(abs(P.x-345.)<7.){outp=mix(outp,coral,smoothstep(1.-lamps.y-.02,1.-lamps.y+.02,pos));}
  }
  let flow=1.-smoothstep(1.4,2.8,abs(P.y-89.));
  if(P.x>96.&&P.x<195.){
   let pulse=smoothstep(.13,.27,fract(P.x/12.+gas*3.));
   outp+=flow*mix(mint,coral,lamps.y)*(.06+.77*gas+.42*lamps.y)*pulse;
  }
  outp+=coral*lamps.y*exp(-length(P-vec2f(47.,82.))*.093);
  outp+=ice*lamps.x*exp(-length(P-vec2f(247.,82.))*.116);
  if(opened>.5&&abs(P.x-150.)<22.&&abs(P.y-69.)<2.){outp=amber;}
 }else{
  var digits=1.;
  if(speed>=10.){digits=2.;}
  if(speed>=100.){digits=3.;}
  let index=(P.x-192.)/38.+.5*digits;
  let height=(P.y-23.)/57.;
  if(index>=.0&&index<digits&&height>=.0&&height<1.){
   var scale=1.;
   if(digits-floor(index)>1.){scale=10.;}
   if(digits-floor(index)>2.){scale=100.;}
   let digit=fract(floor(speed/scale)*.1+.0001)*10.;
   let opacity=${glyph('digitPrint', 10, 'fract(index)', 'height', 'digit')};
   outp=mix(outp,ice,opacity);
  }
  let glyph=(P-vec2f(286.,39.))/vec2f(33.,49.);
  if(all(glyph>=vec2f(.0))&&all(glyph<vec2f(1.))){
   let opacity=${glyph('gearPrint', 12, 'glyph.x', 'glyph.y', 'gear')};
   outp=mix(outp,mix(mint,amber,1.-step(1.01,abs(gear-1.))),opacity);
  }
  if(P.y>49.&&P.y<95.&&P.x>339.&&P.x<354.){
   let row=(95.-P.y)/46.;
   let gap=smoothstep(.066,.184,fract(row*6.));
   let progress=smoothstep(row-.042,row+.042,gas);
   outp+=mix(vec3f(.024,.089,.082),mix(mint,coral,lamps.y),progress)*gap;
  }
  if(kind<42.5){
   let offset=P-vec2f(81.,65.);
   let radius=length(offset);
   let progress=fract(atan2(offset.y,offset.x+.0001)/6.28318531+.625)*1.3333333;
   let hue=mix(mint,coral,smoothstep(.64,.847,progress));
   let band=1.-smoothstep(3.1,3.1+edgeBlur,abs(radius-35.));
   outp+=hue*band*(1.-smoothstep(rpm-.008,rpm+.008,progress));
   let angle=(.75+1.5*rpm)*3.14159265;
   let axis=vec2f(cos(angle),sin(angle));
   let extent=dot(offset,axis);
   if(extent>-.74&&extent<34.){
    let line=1.-smoothstep(.6,.6+edgeBlur,abs(offset.x*axis.y-offset.y*axis.x));
    outp+=line*amber;
   }
  }else if(P.x>24.&&P.x<98.&&P.y>84.&&P.y<93.){
   let bar=(P.x-24.)/74.;
   outp=mix(outp,mint,(1.-step(rpm,bar))*smoothstep(.094,.304,fract(bar*9.)));
  }
  let arrow=vec2f(abs(P.x-192.)-59.,abs(P.y-16.));
  if(arrow.y<8.&&arrow.x>-.7-arrow.y&&arrow.x<7.7-arrow.y){
   var blink=lamps.z;
   if(P.x>192.){blink=lamps.w;}
   outp+=mint*(.104+blink);
  }
  if(abs(P.y-114.)<3.){
   if(abs(P.x-154.)<12.){outp+=cyan*(.097+.964*lamps.x);}
   if(abs(P.x-192.)<12.){outp+=amber*(.093+.887*opened);}
   if(abs(P.x-230.)<12.){outp+=coral*(.074+.989*lamps.y);}
  }
 }
 return outp*(.647+.632*activeView)*(1.-lamps.x*.119);
}`
}

export const defaultSprayWGSL = /* wgsl */`
fn foamRipple(p:vec2f)->f32{
 let a=floor(p);let b=fract(p);let c=b*b*(3.-2.*b);
 return mix(mix(hashScalar(a),hashScalar(a+vec2f(1.,0.)),c.x),
   mix(hashScalar(a+vec2f(0.,1.)),hashScalar(a+vec2f(1.)),c.x),c.y);
}
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let intensity=mat.extra[0].y;
 let time=mat.extra[0].z;
 let id=i.finish.x;
 let u=i.uv.x;let v=i.uv.y;
 let side=i.finish.y;
 let pos=vec2f(side*i.local.x*1.917,i.local.z+3.114*time);
 let slope=foamRipple(pos*vec2f(1.106,.983)+.881*side);
 let crest=foamRipple(pos*vec2f(3.116,2.167)+.911*slope);
 let fine=foamRipple(pos*vec2f(7.366,5.68)+.446*crest);
 let foam=smoothstep(.326,.718,.466*slope+.314*crest+.223*fine);
 let bubbles=foamRipple(pos*vec2f(15.9,9.734)+crest);
 let froth=.711*foam+.289*bubbles;
 var white=smoothstep(.164,.773,froth);
 var density=.0;
 if(id<.5){
  let edge=v+.32*(slope-.52)+.21*(crest-.5);
  let lip=exp(-27.*(edge-.316)*(edge-.316));
  let span=smoothstep(.012,.094,u)*(1.-smoothstep(.471,.997,u));
  density=(.132+.736*white+.564*lip)*span*(1.-smoothstep(.596,.968,edge));
  white=clamp(white+.369*lip,0.,1.);
 }else if(id<1.5){
  let strip=v+.163*(crest-.5)+.34*(slope-.5);
  density=(.019+.486*white)*smoothstep(.0,.083,u)*(1.-smoothstep(.498,1.,u))
   *smoothstep(.013,.39,strip)*(1.-smoothstep(.671,.981,strip));
 }else if(id<2.5){
  let edge=abs(v-.433+.153*(crest-.5));
  density=(.21+.694*white)*(1.-smoothstep(.071,.948,u))*(1.-smoothstep(.233,.487,edge))*smoothstep(.011,.065,u);
 }else if(id>3.5){
  let flicker=foamRipple(pos*vec2f(5.318,6.478)-vec2f(v*1.47,time*1.727));
  let span=smoothstep(.011,.139,u)*(1.-smoothstep(.478,.961,u));
  let level=.361+.837*froth+.216*(flicker-.7);
  density=.721*span*smoothstep(.03,.29,v)*(1.-smoothstep(level-.398,level,v));
  white=clamp(.621+flicker*.482,.0,1.);
 }else{
  white=.943;density=.891;
 }
 let pigment=mix(vec3f(.142,.544,.678),vec3f(1.,1.171,1.13),.184+.816*white);
 s.emission=pigment*mix(vec3f(1.),vec3f(1.,.783,.581),frame.clock.z)
   *mix(vec3f(1.),vec3f(.118,.207,.338),frame.clock.y);
 s.alpha=clamp(density*intensity,.0,.949);s.kind=3.;s.roughness=.97;s.metallic=.0;
 s.albedo=vec3f(0.);
 return s;
}`

export function buildVehicleShellWGSL(options = {}) {
  const atlas = options.atlas ?? DEFAULT_ATLAS
  const atlasRows = atlas.rows ?? 14
  const panelWGSL = typeof options.screens?.panelProgram === 'function'
    ? options.screens.panelProgram()
    : typeof options.panelProgram === 'string'
      ? options.panelProgram
      : buildDefaultPanelProgram(atlas)
  return panelWGSL + /* wgsl */`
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
  if(k==12){tile+=select(car[1].w,car[3].z,tile.y<${1 - 7.5 / atlasRows})*vec2f(-.75,-${1 / atlasRows});}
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
}

export const vehicleGlassWGSL = /* wgsl */`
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
  if(k==50&&dot(i.normal,view)<0.){
   s.kind=0.;s.alpha=.046+.082*rim+.051*strip+.612*trim;
   s.albedo=mix(vec3f(.072,.123,.176),vec3f(.009,.014,.028),trim);
  }
 }
 return s;
}`

export const vehicleWakeWGSL = /* wgsl */`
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

export const vehicleSailclothWGSL = /* wgsl */`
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

export const vehiclePlateWGSL = /* wgsl */`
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

export function createVehiclePlugin(options = {}) {
  const skyState = options.skyState ?? DEFAULT_SKY_STATE
  const shellWGSL = buildVehicleShellWGSL(options)
  const sprayWGSL = options.splash?.sprayProgram ?? defaultSprayWGSL
  const cache = new WeakMap()

  function selectVehicle(mesh, material) {
    if (!material) return null
    const traffic = material.userData?.traffic ?? material.trafficDescriptor
    if (material.name === 'vehicle.traffic' && traffic) return traffic
    const prior = cache.get(material)
    if (prior) return prior
    const name = material.name
    const tag = material.userData?.vehicle
    if (name === 'vehicle.plate' || tag === 'plate') {
      const descriptor = { id: 'vehicle.plate', wgsl: vehiclePlateWGSL, textures: material.map ? [material.map] : [] }
      cache.set(material, descriptor)
      return descriptor
    }
    if (name === 'vehicle.spray' || tag === 'spray') {
      const u = material.uniforms ?? {}
      const descriptor = {
        id: 'vehicle.spray',
        wgsl: sprayWGSL,
        transparent: true,
        mode: 3,
        shade: 3,
        dynamic: (dst) => {
          dst[16] = 0
          dst[17] = u.motion?.value ?? 0
          dst[18] = u.phase?.value ?? 0
        }
      }
      cache.set(material, descriptor)
      return descriptor
    }
    if (name === 'vehicle.wake' || tag === 'wake') {
      const u = material.uniforms ?? {}
      const descriptor = {
        id: 'vehicle.wake',
        wgsl: vehicleWakeWGSL,
        transparent: true,
        mode: 3,
        shade: 3,
        dynamic: (dst) => {
          dst[16] = u.river?.value ?? 0
          dst[17] = u.motion?.value ?? 0
          dst[18] = u.flow?.value ?? 0
          dst[19] = u.drift?.value ?? 0
        }
      }
      cache.set(material, descriptor)
      return descriptor
    }
    if (name === 'vehicle.canvas' || tag === 'canvas') {
      const descriptor = { id: 'vehicle.canvas', wgsl: vehicleSailclothWGSL, transparent: false, mode: 2, shade: 5 }
      cache.set(material, descriptor)
      return descriptor
    }
    const marine = name === 'vehicle.marine' || tag === 'marine'
    const transparent = name === 'vehicle.glazing' || tag === 'glazing' || (name === 'glass' && !!(material.userData?.vehicleData ?? material.vehicleData))
    const finish = name === 'vehicle.finish' || tag === 'finish'
    if (!transparent && !marine && !finish) return null
    const data = material.userData?.vehicleData ?? material.vehicleData
    if (!data?.body || !data.lamps) return null
    const { fleetAtlas, body, inset, glow, lamps, fleetGoingB, fleetKph } = data
    const descriptor = {
      id: transparent ? 'vehicle.glazing' : 'vehicle.finish',
      wgsl: transparent ? vehicleGlassWGSL : shellWGSL,
      transparent,
      textures: transparent ? [] : fleetAtlas?.value ? [fleetAtlas.value] : []
    }
    if (!transparent) {
      descriptor.dynamic = (dst) => {
        body.value.toArray(dst, 16)
        dst[19] = glow?.value ?? 0
        if (inset?.value) inset.value.toArray(dst, 20)
        dst[23] = fleetGoingB?.value ?? 0
        lamps.value.toArray(dst, 24)
        dst[28] = fleetKph?.value ?? 0
        dst[29] = +marine
        dst[30] = data.fleetRoute?.value ?? 0
        dst[31] = data.fleetCluster?.value ?? 0
        if (marine) {
          const dark = skyState?.night?.value ?? 0
          dst[19] = 0.397 + 0.991 * dark
          dst[24] = dark
        }
      }
    }
    cache.set(material, descriptor)
    return descriptor
  }

  return {
    id: options.id ?? 'vehicle',
    priority: options.priority ?? 65,
    wgslChunks: {
      'surface.vehicle.finish': shellWGSL,
      'surface.vehicle.glazing': vehicleGlassWGSL,
      'surface.vehicle.wake': vehicleWakeWGSL,
      'surface.vehicle.canvas': vehicleSailclothWGSL,
      'surface.vehicle.plate': vehiclePlateWGSL,
      'surface.vehicle.spray': sprayWGSL
    },
    match(object, material) {
      return selectVehicle(object, material ?? object?.material)
    },
    selectVehicle,
    dispose() {}
  }
}

export function selectVehicle(mesh, material, options = {}) {
  return createVehiclePlugin(options).match(mesh, material)
}
