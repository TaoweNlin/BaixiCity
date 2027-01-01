// Slope, porosity and cracks use the same compute-baked 1024² fields
// as the harbour. Slots 0/1 remain dedicated to rooms and city heights.
import {matterWGSL,roadRepeat} from './matter.js'
export const streetWGSL=/* wgsl */`
${matterWGSL}
fn cityGrain(p:vec2f,px:f32,scale:f32)->vec4f{
 let lod=clamp(log2(1024.*max(.00006,px*scale)),0.,9.);
 return textureSampleLevel(tex2,rep,p*scale,lod);
}
fn cityWear(p:vec2f,px:f32,scale:f32)->vec4f{
 let lod=clamp(log2(1024.*max(.00006,px*scale)),0.,9.);
 return textureSampleLevel(tex3,rep,p*scale,lod);
}
// Rotate and offset the field so parcel borders do not share a texture seam.
fn districtStone(i:SurfaceIn,base:Surface,px:f32,modular:bool)->Surface{
 var s=base;
 let coord=i.world.xz;
 let local=cityWear(coord,px,.1443);
 let rain=cityWear(vec2f(dot(coord,vec2f(.887,.463)),dot(coord,vec2f(-.463,.887))),px,.03549);
 let angle=mat2x2f(vec2f(.749,.663),vec2f(-.663,.749));
 let chart=coord+.071*(rain.rg-.5)+.009*(local.gb-.5);
 let n=cityGrain(chart,px,.6857);let u=cityGrain(angle*chart,px,2.422);
 let section=hashScalar(floor(coord/39.));
 let tile=select(vec2f(.786,.541),vec2f(.41,.229),modular&&section>.435);
 let unit=select(vec2f(1.227,1.262),tile,modular);
 let raw=coord/unit;
 let offset=select(0.,.5,fract(floor(raw.y)*.5)>.251);
 let uv=raw+vec2f(offset,0.);
 let distinct=1.-smoothstep(.138,.901,px/min(unit.x,unit.y));
 let noise=mix(.5,hashScalar(floor(uv)),distinct);
 let tint=mix(.5,hashScalar(floor(uv)+vec2f(15.,9.)),distinct);
 let distance=min(fract(uv),1.-fract(uv))*unit;
 let fine=1.-smoothstep(.0027,.015,px);
 let stain=frame.surfaceFX.y*(1.-smoothstep(.008,.061,px));
 let patinaChip=smoothstep(.519,.79,local.g+.27*(rain.r-.5))*smoothstep(.472,.724,1.-n.w);
 let wear=stain*patinaChip;
 let gap=.0023+.0027*(n.w-.445)*fine+.0024*wear*fine;
 let footprint=max(fwidth(coord),vec2f(.0002));
 let jointCover=paverGap(distance,gap,unit,footprint);
 let seam=jointCover.x+jointCover.y-jointCover.x*jointCover.y;
 let chamfer=paverSlope(distance,gap,.0041,fract(uv),footprint);
 let edge=min(1.,length(chamfer));
 let colour=vec3f(.913+.161*noise,.935+.152*noise,.931+.176*noise)+vec3f(.088,.029,-.082)*(tint-.5);
 let patina=.841+.323*rain.y+.265*(local.g-.5)-.148*local.w;
 let crystal=smoothstep(.524,.681,n.w)*fine;
 let pits=(1.-smoothstep(.207,.344,n.w))*fine;
 let chalk=max(.482,.889+.497*(n.w-.45)+.271*(u.w-.421)+.121*local.x+.091*crystal-.12*pits);
 let border=1.-smoothstep(.926,.984,abs(i.uv.x*2.-1.));
 let contamination=select(.0,.223*(1.-border)+.124*rain.w,modular);
 s.albedo*=colour*(chalk*patina-.45*seam+.087*edge)*(1.-contamination);
 // Broad bands and lighter coping make arcades legible from terraces.
 let joint=min(abs(fract(coord/8.)-.5),abs(fract(coord/6.)-.5));
 let band=1.-smoothstep(.039,.065+px*.05,min(joint.x,joint.y));
 if(!modular){
   s.albedo*=1.-band*.24*(1.-smoothstep(.4,1.97,px));
 }
 // Match the same physical joint response on the city-scale batch,
 // without imposing the smaller shop pavement's texture grid on it.
 var side=vec4f(0.);
 if(seam>.001&&px<.031&&frame.surfaceFX.x>.0){
   let view=normalize(frame.eye.xyz-i.world);
   side=paverWall(distance,gap,fract(uv),footprint,view.xzy,frame.sun.xzy,.0046);
   side*=1.-smoothstep(.009,.031,px);
   s.albedo*=1.+seam*side.z*(.143+.251*side.w);
 }
 s.albedo*=vec3f(1.-.081*wear+.104*stain*edge)+stain*(tint-.5)*vec3f(.079,.027,-.053);
 let puddle=smoothstep(.41,.813,rain.x*.58+.26*local.b+.178*rain.g+.48*frame.flags.x-.211);
 let film=clamp(frame.flags.x*.358+puddle*.811,.0,1.);
 s.albedo*=mix(vec3f(1.),vec3f(.59,.643,.719),film);
 let honed=select(.527,.611,modular)+.131*(tint-.5)+.193*(local.g-.5);
 let dry=honed+.153*seam-.097*crystal+.113*pits+.021*(1.-fine);
 s.roughness=mix(clamp(dry+.108*wear-.081*stain*noise,.311,.896),.142,film*film);
 s.ao=(.872+.117*n.z)*(1.-seam*(.369-.137*side.z))*(1.-.096*pits);
 let slope=((n.rg-.5)*.572+transpose(angle)*(u.rg-.5)*.347+chamfer*.45+side.xy*seam*.396)*(1.-.926*film);
 s.normal=normalize(s.normal+vec3f(slope.x,0.,slope.y));
 if(film>.732){s.kind=6.;}
 return s;
}
fn fieldLine(rad:f32,w:f32,aa:f32)->f32{return 1.-smoothstep(w-aa,w+aa,abs(rad));}
fn floorArrow(x:f32,v:f32,aa:f32,turn:f32)->f32{
 let arrowWidth=.16;
 let stem=fieldLine(x,arrowWidth,aa)*(1.-smoothstep(1.53-aa,1.53+aa,abs(v)));
 let head=1.-smoothstep(-aa,aa,abs(x)+.472*(v-2.668));
 let tip=head*smoothstep(1.137-aa,1.137+aa,v);
 let lane=x*turn;
 let stroke=fieldLine(v+.44-.726*lane,.172,aa)*smoothstep(.02,.12,lane)*(1.-smoothstep(.858,1.118,lane));
 let barb=1.-smoothstep(-aa,aa,abs(v-.317-.714*(lane-.99))+.631*(lane-1.319));
 return max(max(stem,tip),step(.2,abs(turn))*max(stroke,barb*step(.727,lane)));
}
fn avenue(i:SurfaceIn,base:Surface,px:f32,aa:vec2f)->Surface{
 var s=base;
 let nLane=floor(i.uv.x*.5);
 let arterial=nLane>2.5;
 let f=i.uv.x-2.*nLane-.5;
 let lane=abs(f);
 let size=select(select(10.4,13.,nLane>1.5),23.,arterial);
 let lateral=f*size;
 let across=abs(lateral);
 let v=-i.uv.y-8.;
 let fray=1.-smoothstep(.51,2.44,px);
 let a=max(.004,min(.287,.49*size*aa.x));
 let y=max(.006,min(.293,aa.y*.461));
 let direction=smoothstep(-.015,.015,lateral);
 let first=select(2.578,3.231,arterial);
 let dn=across-first;
 let left=dn>1.77;
 let travel=select(0.,select(1.,2.,dn>5.257),left&&arterial);
 let axis=dn-travel*3.538;
 let curbstone=fieldLine(across-.464*size,.094,a);
 let sy=fieldLine(across-select(.151,1.239,arterial),.079,a);
 let painted=smoothstep(17.66,17.79,v);
 let dash=1.-smoothstep(.502-y*.116,.523+y*.116,fract(v*.119));
 let narrow=select(4.697,4.998,arterial);
 let marker=max(fieldLine(across-narrow,.081,a),select(.0,fieldLine(across-8.536,.071,a),arterial));
 let white=marker*mix(1.,dash,smoothstep(37.94,38.24,v));
 let hatch=fieldLine(abs(fract((v-across*.841)*.449)-.5),.046,.339*y);
 let reserve=select(.0,.741*hatch*(1.-smoothstep(.932,1.143,across)),arterial);
 let median=painted*max(sy,reserve)*select(.77,1.,nLane>1.5);
 let mark=smoothstep(13.58-y,13.58+y,v)*(1.-smoothstep(17.73-y,17.73+y,v))*select(0.,1.,nLane>1.5);
 let stripe=mark*(1.-smoothstep(.459-a,.532+a,fract(across*.922)))*(1.-smoothstep(.416,.456,lane));
 let stop=fieldLine(v-19.169,.182,y)*direction;
 let side=select(0.,select(-1.,select(.0,1.,travel>1.5),left),arterial);
 let arrow=direction*floorArrow(axis,26.3-v,max(a,y),side);
 let repeatArrow=direction*floorArrow(axis,48.7-v,max(a,y),side);
 let paint=clamp(max(max(white,curbstone)*painted,max(max(stripe,stop),max(arrow,repeatArrow)))*fray,0.,1.);
 let coord=i.world.xz;
 let wear=cityWear(coord,px,.036);let pores=cityWear(coord,px,.137);
 let field=cityWear(vec2f(across*4.74,v*.693),px*2.5,.0524);
 let chart=coord+.093*(wear.rg-.5)+.011*(pores.gb-.5);
 let spin=mat2x2f(vec2f(.835,.55),vec2f(-.55,.835));
 let n=cityGrain(chart,px,${roadRepeat.coarse});
 let dust=cityGrain(spin*chart,px,${roadRepeat.fine});
 let tread=tireProfile(axis,field.b,size*aa.x)*painted;
 let track=.42*tread.x+.58*tread.y;
 let crystal=smoothstep(.491,.679,n.w)*(1.-smoothstep(.0023,.014,px));
 let crack=max(pores.w*smoothstep(.29,.734,wear.x),wear.w*(.433+.588*pores.b));
 let repairs=.938+.267*(wear.x-.5)+.347*(pores.g-.49)+.163*(field.b-.5);
 let grit=clamp(.977+.933*(n.w-.451)+.575*(dust.w-.448)+.117*crystal,.461,1.651);
 let tar=s.albedo*grit*(repairs-.128*track-.31*crack)*(1.-.238*smoothstep(.406,.49,lane));
 let eroded=1.-.446*smoothstep(.572,.857,.618*(1.-n.w)+.382*pores.g);
 let yellow=vec3f(.943,.544,.069);
 let ink=mix(tar,yellow,median*(.471+.474*fray)*eroded);
 s.albedo=mix(ink,vec3f(.816,.798,.742),paint*.921*eroded);
 let water=.545*wear.x+.31*wear.g+.263*pores.g+.113*track+.061*crack-.051*n.w;
 let pool=smoothstep(.644,.887,water+frame.flags.x*.346-.031);
 let film=clamp(frame.flags.x*.442+pool*.728,.0,1.);
 s.albedo*=mix(vec3f(1.),vec3f(.481,.565,.665),film);
 let dry=.687+.164*(pores.g-.5)-.132*(n.w-.45)-.129*track-.061*tread.x-.09*paint-.046*crystal+.056*crack;
 s.roughness=mix(dry,.087+.08*pores.g,film*film);
 s.metallic=.027;s.ao=n.z*(1.-.273*crack);
 let slope=((n.rg-.5)*1.671+transpose(spin)*(dust.rg-.5)*.84)*(1.-.926*film*film)*(1.-.36*track);
 s.normal=normalize(s.normal+vec3f(slope.x,0.,slope.y));
 if(film>.68){s.kind=6.;}
 // Project the real 32.4 m lamp spacing on the same road chainage.
 let along=abs(fract((v-23.6)/32.4+.5)-.5)*32.4;
 let cone=vec2f((lane-.376)*size*.146,along*.117);
 let poolLight=exp(-dot(cone,cone))*smoothstep(6.,20.,v);
 let lampMask=exp(-abs(lane-.442)*13.)*(.141+.949*poolLight);
 let avenue=.5+.5*sin(i.world.x*.0058-i.world.z*.0059);
 let tint=mix(vec3f(1.036,.488,.161),vec3f(.964,.676,.388),smoothstep(.507,.978,avenue));
 let lightSource=select(mix(vec3f(.671,.744,1.021),tint,.702),tint,arterial);
 let corridor=(.009+.034*lampMask+.191*poolLight)*smoothstep(57.,187.,distance(i.world,frame.eye.xyz))*select(.59,1.,arterial);
 s.emission=lightSource*(.044*paint+.049*lampMask+.051*median+.003+corridor)*(frame.clock.y+.184*frame.clock.z);
 return s;
}
`
