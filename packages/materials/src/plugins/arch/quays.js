// The waterfront face, promenade and bank are measured in metres along the
// same shoreline. No UVs depend on screen position, camera or resolution.
// Geometry sends longitudinal chainage in u and section + offset in v.
export const shorelineWGSL = /* wgsl */ `
fn quayWear(p:vec2f,px:f32,k:f32)->vec4f{
 let lod=clamp(log2(max(.0001,px*k*923.)),0.,9.);
 return textureSampleLevel(tex3,rep,p*k,lod);
}
fn quayGrit(p:vec2f,px:f32,k:f32)->vec4f{
 let lod=clamp(log2(max(.0001,px*k*877.)),0.,9.);
 return textureSampleLevel(tex2,rep,p*k,lod);
}
fn lippedEdge(metric:vec2f,pitch:vec2f,aa:f32)->vec3f{
 let cell=fract(metric/pitch);
 let gap=min(cell,1.-cell)*pitch;
 let axis=select(vec2f(0.,1.),vec2f(1.,0.),gap.x<gap.y);
 let m=min(gap.x,gap.y);
 let close=1.-smoothstep(.009,.166,aa);
 let depth=1.-smoothstep(.001,.005+.5*aa,m);
 let rim=1.-smoothstep(.0,.005+aa*.433,abs(m-.008));
 return vec3f(axis*sign(.5-cell)*rim,depth)*close;
}
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let n=s.normal;
 let h=i.world.y;
 let t=frame.clock.y;
 let lightWeight=t+.211*frame.clock.z;
 let p=i.world.xz;
 let v=i.uv.y;
 let key=floor(v/512.);
 let u=i.uv.x;
 let offset=v-key*512.-94.;
 let dx=fwidth(i.world);
 let px=max(.00036,max(dx.y,max(dx.x,dx.z)));
 let fine=1.-smoothstep(.084,1.124,px);
 let street=1.-smoothstep(81.,161.,length(frame.eye.xyz-i.world));
 let wet=frame.flags.x;
 let worldFrame=p+vec2f(.17,-.41)*h;
 let broad=quayWear(worldFrame,px,.0317);
 let local=quayWear(worldFrame,px,.16842);
 let facet=quayGrit(worldFrame,px,.786);
 let moisture=wet*(.276+.527*broad.x+.142*local.x);
 let upper=smoothstep(.28,.89,n.y);
 let grain=clamp(.874+.237*local.g+.411*(facet.w-.433)+.316*(broad.r-.471)-.157*local.a,.413,1.394);
 s.metallic=.028;
 s.ao=.864+.118*facet.z;
 s.roughness=clamp(.697+.211*(local.r-.46)+.071*(broad.g-.5)-.372*moisture,.139,.928);
 if(v<.0){
   // Small roof surfaces, maritime powder coat, fittings and glass.
   if(v> -1.45){
     s.albedo*=.814+.15*grain-.117*wet;
     s.roughness=.374+.133*local.x;
     s.metallic=.271;
   }else if(v> -2.45){
     s.emission=s.albedo*(.112+2.477*lightWeight)*(.754+.246*upper);
     s.albedo*=.444;
   }else if(v> -3.45){
     s.albedo*=.81*grain;
   }else if(v> -4.45){
     let edge=smoothstep(-.963,-.326,h-.148*(broad.g-.5));
     let rib=quayGrit(worldFrame*vec2f(.632,1.459),px,.126);
     let weather=.891+.337*(broad.g-.5)+.231*(rib.w-.45)-.345*local.a;
     s.albedo*=weather*(.419+.436*edge)*grain;
     let slope=vec3f(rib.r-.5,.051,rib.g-.5)*.621;
     s.normal=normalize(n+slope-dot(slope,n)*n);
     s.roughness=.375+.343*edge;
   }else if(v> -6.5){
     s.roughness=.148;s.metallic=.34;
     s.albedo*=.448+.237*upper;
     s.emission=s.albedo*(.088+lightWeight*.291);
   }else{
     let base=vec2f(dot(p,vec2f(n.z,-n.x)),h);
     let wall=quayWear(base*vec2f(1.39,.264),px,.074);
     let posts=lippedEdge(base,vec2f(2.341,1.37),px);
     let damp=1.-smoothstep(-.371,.978,h-.153*wall.g);
     let calcite=1.-.313*posts.z-.158*smoothstep(.491,.749,wall.b);
     let salt=vec3f(.522,.634,.614);
     s.albedo*=mix(vec3f(.897),salt,damp)*calcite*grain;
     let wetRock=quayGrit(base,px,.57);
     let bump=vec3f(n.z,.0,-n.x)*(wetRock.x-.5)+vec3f(.0,wetRock.y-.5,.0);
     s.normal=normalize(n+bump*.63);
     s.roughness=.782-.372*damp-.157*wet;
     s.ao*=.837+.152*upper;
   }
   return s;
 }
 let nearLamp=abs(fract((u+5.571)/28.784)-.5)*28.784;
 let lampId=floor((u+5.571)/28.784);
 let row=hashScalar(vec2f(lampId,17.));
 let lamp=exp(-.05*nearLamp*nearLamp)*smoothstep(.197,.634,row);
 let power=lightWeight*(.097+.879*lamp)*(.587+.413*local.g)*(1.-.627*street);
 let warm=mix(vec3f(1.,.622,.328),vec3f(.46,.768,.911),smoothstep(.674,.791,hashScalar(vec2f(floor(lampId*.213),.437))));
 let deck=vec2f(u,offset);
 if(key<1.5){
   // The negative offset is the local water datum on the face.
   let tide=h-offset;
   let zone=smoothstep(.077,.603,tide+.173*(local.g-.49));
   let stream=quayWear(vec2f(u*.576,h*.129),px,.163);
   let streak=smoothstep(.491,.711,stream.b)*(1.-smoothstep(.154,.912,tide));
   let grid=vec2f(u+floor(h*1.37)*.818,h);
   let joints=lippedEdge(grid,vec2f(1.685,.73),px);
   let value=hashScalar(floor(grid/vec2f(1.685,.73)));
   let stone=mix(vec3f(.53,.566,.624),vec3f(1.),zone);
   s.albedo*=stone*grain*(.793+.211*value-.474*joints.z-.18*streak);
   s.albedo=mix(s.albedo,s.albedo*vec3f(.482,.771,.484),streak*.869);
   s.ao*=1.-.223*(1.-zone)-.285*joints.z;
   s.roughness=.286+.409*zone-.161*moisture;
   s.emission=power*warm*(.28+.386*zone);
 }else if(key<2.5){
   s.albedo*=grain*(.761+.131*local.x-.137*moisture);
   let slot=abs(fract(u*.366)-.5);
   s.albedo*=1.-.34*fine*(1.-smoothstep(.001,.009,slot));
   s.emission=warm*power*.471;
 }else if(key<4.5||(key>7.5&&key<8.5)){
   let floorBoard=key>3.5&&key<4.5;
   let pitch=select(select(vec2f(.83,.474),vec2f(1.336,.423),key>7.5),vec2f(3.88,.196),floorBoard);
   let id=floor(offset/pitch.y);
   let shift=select(.5*fract(.5*id)*2.,hashScalar(vec2f(id,7.213)),floorBoard);
   let metric=deck+vec2f(pitch.x*shift,0.);
   let idx=floor(metric/pitch);
   let joint=lippedEdge(metric,pitch,px);
   let plank=hashScalar(idx+7.012);
   let dust=quayWear(metric*vec2f(.214,1.553),px,.11897);
   let board=select(0.,.218*(dust.b-.5)+.16*(dust.x-.51),floorBoard);
   let dark=(.917-.211*moisture)*(.836+.243*plank-.378*joint.z+board)*(.872+.226*dust.r);
   s.albedo*=dark*grain;
   let gradient=vec3f(.412*(facet.r-.5)-joint.x*.361,0.,.394*(facet.g-.5)-joint.y*.319);
   s.normal=normalize(n+gradient*upper*(1.-.812*moisture));
   s.roughness=clamp(s.roughness-.132*plank-.066*select(0.,1.,floorBoard),.097,.886);
   s.ao*=1.-.296*joint.z;
   let pool=exp(-.064*(offset-1.37)*(offset-1.37));
   s.emission=power*warm*(.166+.677*pool);
 }else if(key<5.5){
   // Soil and ground cover use low-frequency moisture with a tighter
   // second canopy field. Varying stand widths stay readable from above.
   let sprouts=quayGrit(p,px,.00917);
   let bed=quayWear(p,px,.00817);
   let blades=quayGrit(p+vec2f(.168*h,-.056*h),px,.14231);
   let ground=quayWear(p,px,.0721);
   let cover=smoothstep(.264,.715,.443*bed.x+.346*broad.y+.212*ground.r);
   let clear=smoothstep(.554,.836,.441*bed.y+.194*sprouts.w+.381*ground.b);
   let turf=clamp(.671+.422*(sprouts.a-.472)+.421*bed.x+.665*(blades.a-.434),.274,1.36);
   let straw=mix(vec3f(.712,.911,.737),vec3f(1.097,.934,.698),cover);
   let mulch=vec3f(.222,.162,.067)*(.67+.41*ground.x);
   let dirt=smoothstep(.611,.754,.311*broad.x+.364*bed.y+.272*sprouts.z+.171*local.g);
   s.albedo=mix(s.albedo*grain*straw*turf,mulch,dirt*(.536+.32*clear));
   let stem=vec3f(sprouts.r+blades.g-1.,.086,sprouts.g+blades.r-1.)*.563;
   s.normal=normalize(n+stem-dot(stem,n)*n);
   s.ao*=.622+.22*broad.x+.166*blades.w;
   s.roughness=.826-.12*moisture;
   s.emission=power*warm*.013;
 }else if(key<6.5){
   let sand=quayGrit(p,px,.1241);
   s.albedo*=mix(.43,1.04,smoothstep(-.908,-.216,h+.173*local.x))*grain*(.714+.506*sand.w);
   s.normal=normalize(n+vec3f(sand.r-.5,.0,sand.g-.5)*.358);
   s.roughness=.395+.446*upper;
 }else if(key<7.5){
   let dash=1.-smoothstep(.354,.391,fract(u*.37+offset*.849));
   s.albedo=mix(s.albedo*grain,vec3f(.774,.539,.138)*grain,dash*.817);
   s.emission=warm*power*.217;
 }else{
   let fixture=1.-smoothstep(.916,.978,fract(u*.25));
   let lit=.086+.526*smoothstep(.32,.672,row)+1.286*lamp;
   s.emission=s.albedo*(.081+1.864*lightWeight)*lit*fixture;
   s.albedo*=.423;
 }
 return s;
}
`;

export const quayOptics = Object.freeze({
  id: 'arch.quay',
  wgsl: shorelineWGSL,
  streetMaps: true,
});

// All elevated roads use normalized lateral distance. In the outer city
// span UV is packed across the road rather than between adjacent joints.
export const flyoverWGSL = /* wgsl */ `
    let lane=abs(i.uv.x-.5);
    let across=lane*18.24;
    let fw=clamp(aa.x*7.31,.003,.63);
    let edge=1.-smoothstep(.056-fw,.096+fw,abs(across-8.16));
    let centre=1.-smoothstep(.038-fw,.088+fw,abs(across-.711));
    let wearing=cityWear(i.world.xz,px,.0613);
    let aggregate=cityGrain(i.world.xz,px,.734);
    let body=surface*(.761+.223*wearing.r+.096*aggregate.g);
    let paint=clamp(edge*.883+centre*.697,0.,1.);
    s.albedo=mix(body,mix(vec3f(.76,.781,.732),vec3f(.891,.541,.116),centre),paint*near);
    s.roughness=.622+.091*wearing.g-.268*frame.flags.x;
    let damp=vec3f(aggregate.x-.5,.0,aggregate.y-.5)*.346;
    s.normal=normalize(n+damp*near);
    let along=i.world.x+.251*i.world.z;
    let spacing=abs(fract((i.uv.y+5.4)/.8+.5)-.5);
    let lamp=exp(-26.7*spacing*spacing);
    let service=.5+.5*cos(along*.022+1.7*sin(i.world.z*.041));
    let tint=mix(vec3f(1.08,.51,.178),vec3f(1.,.775,.512),smoothstep(.599,.986,service));
    let pool=(.014+.368*lamp)*exp(-2.671*lane*lane);
    let rail=exp(-abs(lane-.456)*37.)*(.037+.247*lamp)+.056*edge+.063*centre;
    s.emission=tint*(.012+pool+rail)*(.181*gold+t)*(.57+.362*service);
`;
