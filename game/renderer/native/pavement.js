// Stone and asphalt: analytic millimetre bevels in metre coordinates, two
// distinct grain scales and a larger water-retention/tyre field. No per-lot
// bitmaps. The three baked maps are shared across every sidewalk and highway.
import * as T from 'three'
import {finishes} from '../../pipeline/finish.js'
import {streetLampWGSL} from '../../library/road-beams.js'
import {matterWGSL,roadRepeat,ringOffsets} from './matter.js'
const modes={aggregate:1,bricks:2,granite:3,sandstone:4,curb:5,fairface:6,concrete:6,guide:7,alert:8,asphalt:1,stone:3,tactile:8,mark:9}
const pave=/* wgsl */`
${matterWGSL}
fn slabRandom(pos:vec2i,seed:u32)->f32{
 let p=vec2u(pos+vec2i(300000));
 var h=p.x*132163783u+p.y*1942223311u+seed;
 h=(h^(h>>16u))*1768276531u;
 return f32(h^(h>>15u))/4294967296.;
}
fn rainRing(g:vec2f,stepT:f32,seed:u32)->vec2f{
  let id=vec2i(floor(g));
  let p=fract(g)-.5;
  let area=p+(vec2f(slabRandom(id,seed),slabRandom(id,seed+61u))-.5)*.27;
  let age=fract(stepT+slabRandom(id,seed+53u));
  let radius=length(area);
  let q=(radius-age*.301);
  let ripple=sin(113.*q)*exp(-254.*q*q);
  return ripple*area/max(.016,radius)*smoothstep(0.,.07,age)*(1.-smoothstep(.03,1.,age));
}
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let id=i32(mat.extra[0].w+.5);
 let asphalt=id==1;
 let lane=id==9;
 let granite=id==3;
 let wall=id==6;
 let ribs=id==7||id==8;
 let highway=mat.extra[1].w>.5;
 let n=i.normal;
 let ax=abs(n);
 let up=smoothstep(.575,.974,n.y);
 var coord=vec2f(i.world.x,-i.world.z);
 if(ax.x>.71){coord=vec2f(-i.world.z,i.world.y);}
 else if(ax.z>.71){coord=vec2f(i.world.x,i.world.y);}
 if(ribs||mat.extra[1].z>.5){
  let dim=select(i.dim.xy,i.dim.xz,abs(i.localNormal.y)>.89);
  coord=i.uv*dim;
 }
 let d=distance(frame.eye.xyz,i.world);
 let close=1.-smoothstep(6.,33.,d);
 let span=max(fwidth(coord),vec2f(.0001));
 let px=max(span.x,span.y);
 let gritVisible=1.-smoothstep(.0023,.014,px);
 let sandVisible=1.-smoothstep(.00053,.0042,px);
 let warm=mat.extra[0].rgb;
 s.albedo*=warm;
 let road=asphalt||lane;
 // A stationary field in world space holds water even as paving rotates.
 let scaleA=mat2x2f(vec2f(.835,.550),vec2f(-.550,.835));
 let macroUV=scaleA*vec2f(i.world.x+.217*i.world.y,i.world.z)*.05184;
 let stain=textureSample(tex2,rep,macroUV);
 let local=textureSample(tex2,rep,coord*.16791+stain.gb*.007);
 let q=textureSample(tex2,rep,coord*.03916+vec2f(.14,.57));
 // Use the same gently warped chart for colour, height and slope.
 // Keep the UV continuous across the slab grid and sector boundaries.
 let baseCoord=coord+.061*(q.rg-.5)+.021*(stain.gr-.5);
 let basic=baseCoord*select(.9519,${roadRepeat.coarse},road);
 let a=textureSample(tex0,rep,basic);
 let nA=textureSample(tex1,rep,basic);
 let tight=scaleA*baseCoord*${roadRepeat.fine}+vec2f(.731,.219);
 let fine=textureSample(tex0,rep,tight);
 let nB=textureSample(tex1,rep,tight);
 var ao=nA.b*mix(1.,nB.b,.43*sandVisible);
 let coarseSlope=(nA.rg*2.-1.)*select(.226,.889,road);
 let fineSlope=transpose(scaleA)*(nB.rg*2.-1.)*select(.194,.483,road);
 var slope=coarseSlope*(.47+.53*gritVisible)+fineSlope*(.29+.71*sandVisible);
 let value=(a.g-.434);let micro=fine.g-.434;
 let tone=stain.x-.48;
 let marks=.673*(local.g-.512)+.328*(stain.g-.495);
 let pores=(1.-smoothstep(.219,.366,fine.x))*sandVisible;
 var basin=.0;
 var rutNormal=vec3f(0.);
 var grain=vec3f(1.);
 if(road){
   let lateral=select(coord.x,abs(i.uv.x*2.),highway);
   let along=select(coord.y,i.uv.y*2.,highway);
   let parallel=textureSample(tex2,rep,vec2f(lateral*.222,along*.021)).b;
   let band=select(${ringOffsets[0]},${ringOffsets[1]},lateral>${(ringOffsets[0]+ringOffsets[1])/2});
   let laneX=i.uv.x*2.-sign(i.uv.x)*band;
   let track=tireProfile(laneX,parallel,fwidth(i.uv.x)*2.)*select(.0,up,highway);
   let tire=(.42*track.x+.58*track.y)*(.631+.718*stain.y);
   let binder=.453*marks+.367*tone+.166*(parallel-.529)+.137*(q.x-.5);
   let crack=max(stain.a*(.46+.454*q.x),local.a*smoothstep(.497,.651,q.x));
   let stoneFace=smoothstep(.446,.671,a.r)*gritVisible;
   let quartz=stoneFace*smoothstep(.516,.682,a.g);
   let pebbleTone=(.18+.176*stoneFace)*(a.w-.52);
   let oxidized=.961+.187*marks+.074*(q.x-.49);
   let variation=clamp(1.+value*1.371+micro*.57+binder-tire*.16-crack*.301-.17*pores+.151*quartz,.382,1.756);
   grain=vec3f(1.+pebbleTone,1.,1.-pebbleTone)*variation;
   // The metre chart is world anchored. A tyre rut has to turn with the
   // road instead. Its shallow cross slope is applied after tangentNormal.
   slope*=1.-.312*tire;
   if(lane){
     let wear=smoothstep(.68,.923,.467*(1.-a.g)+.533*local.y);
     let grey=vec3f(.081,.079,.092);
     s.albedo=mix(s.albedo,grey,wear*.823);
     grain=vec3f(.958+.398*value+.133*marks);
     slope*=.669;
   }
   // Sun bleaches the crown of coastal roads. Tyre contact polishes
   // paired tracks through the fine, salt-grey basalt aggregate.
   if(mat.extra[1].x>.5&&asphalt){
      let shoulder=smoothstep(10.715,11.68,lateral);
      let roll=track.y;
      let median=1.-smoothstep(1.211,1.73,lateral);
      let zNoise=textureSample(tex2,rep,vec2f(lateral*.047,along*.0069)).r;
      let closeGrain=1.-smoothstep(5.,19.,d);
      let seam=abs(fract((along+zNoise*.447)/18.47)-.5)*18.47;
      let saw=1.-smoothstep(.01,.052+min(.319,d*.00171),seam);
      let stone=clamp(1.+.51*value+.66*micro+.727*(stain.g-.51)+.599*(q.r-.5)+.256*(zNoise-.5),.68,1.391);
      let bleached=vec3f(1.077,1.014,.944)*stone;
      grain*=bleached*(1.-.144*roll-.193*median-.29*shoulder-.077*saw);
      grain+=vec3f(.066)*closeGrain*smoothstep(.613,.864,fine.r);
      slope*=1.129;
   }
   s.albedo*=grain*oxidized;
   s.roughness=clamp(a.b+.034+marks*.144+tone*.176+.117*micro-.097*tire-.055*track.x-.051*quartz+.092*crack-.061*fine.r,.355,.956);
   basin=(.5-a.r)*.231+.084*track.y+.083*crack;
   ao*=1.-.165*crack;
   // Positive gradient points across the ribbon even in a hairpin.
   if(highway){
     let lateralDir=tangentNormal(i,i.uv,vec3f(1.,0.,.0001));
     rutNormal=lateralDir*(track.z*.035);
   }
 }else{
   // Every paving unit has a slight shade and finish variation. No
   // repeated image of a whole tiled pavement, even at high camera angles.
   var size=vec2f(.6,.45);
   if(id==2){size=vec2f(.312,.156);}
   if(id==4){size=vec2f(.634,.321);}
   if(id==5){size=vec2f(.914,.179);}
   if(wall){size=select(vec2f(.9,1.8),vec2f(2.4,3.6),up>.59);}
   if(ribs){size=vec2f(.302);}
   let shift=select(.0,.5,((id==2||id==4)&&i32(floor(coord.y/size.y))%2!=0));
   let UV=coord/size+vec2f(shift,0.);
   let index=vec2i(floor(UV));
   let tileShade=slabRandom(index,723u)-.5;
   let alloy=slabRandom(index,923u)-.5;
   let t=fract(UV);
   let aa=max(.00027,.43*px);
   let edges=min(t,1.-t)*size;
   let nick=(a.r-.444)*.0036+(local.y-.47)*.0014;
   let stone=id==2||id==3||id==4;
   let finish=select(0.,frame.surfaceFX.y,stone)*(1.-smoothstep(.012,.073,px));
   // Eroded corners meet their neighbours at a small radius. Accumulate
   // damage along the shared cut, not at arbitrary screen coordinates.
   let wear=smoothstep(.524,.791,local.g+.29*(q.r-.5)+.15*alloy);
   let chip=wear*smoothstep(.02,.178,.498-a.r+.37*(.453-fine.r));
   let radius=.0074+.0052*wear+.0026*alloy;
   let corner=max(vec2f(radius)-edges,vec2f(0.));
   let broken=length(corner)-max(corner.x,corner.y);
   let gap=max(.0006,select(select(.0026,.00175,granite),.0016,wall)+nick*gritVisible+
     finish*(broken+.0036*chip*gritVisible));
   let chamfer=select(.0039,.0027,granite||wall)+finish*(.0015*wear+.00067);
   let fade=1.-smoothstep(.007,.041,aa);
   let coverage=paverGap(edges,gap,size,span);
   let shaped=paverSlope(edges,gap,chamfer,t,span);
   let cut=select(1.,.0,id==5);
   let seam=(coverage.x+coverage.y-coverage.x*coverage.y)*cut;
   let bevel=min(1.,length(shaped))*cut;
   slope+=shaped*cut*.653;
   let distinct=1.-smoothstep(.129,.94,max(span.x/size.x,span.y/size.y));
   let mottling=.241*tone+.183*marks+.107*(q.y-.5);
   let dust=.086*pores+.129*stain.a;
   let cutDistance=min(edges.x,edges.y)-gap;
   let pale=(1.-smoothstep(.0018,.0055+wear*.0073,cutDistance))*finish;
   let matrix=clamp(.5+1.28*tileShade+.67*(stain.x-.51)+.54*(local.r-.49),0.,1.);
   let polished=finish*(1.-wear*.57)*smoothstep(.39,.88,matrix);
   let fleck=gritVisible*finish*(1.-smoothstep(.321,.424,a.x))*(1.-polished*.61);
   let pits=smoothstep(.348,.494,.593-a.r);
   let erosion=1.-.29*pits;
   let pigment=vec3f(1.)+select(.058,.125,id==2)*alloy*vec3f(1.,-.22,-.986)*distinct;
   let v=max(.26,1.+.757*value+.544*micro+mottling-dust+.154*tileShade*distinct);
   grain=vec3f(v*erosion)*pigment;
   s.roughness=clamp(.7+.166*marks+.159*value+.231*micro+.165*tileShade*distinct+.059*seam,.417,.921);
   if(granite){
     // Honed grey stone. Pale feldspar has a smooth cut face, while
     // mica inclusions break the sheen and sit just below the surface.
     let crystal=smoothstep(.463,.612,a.r)*gritVisible;
     let mica=(1.-smoothstep(.392,.485,a.w))*crystal;
     let quartz=smoothstep(.508,.683,a.g)*crystal;
     let polish=clamp(.55+.46*tileShade*distinct+.36*marks,0.,1.);
     let mineral=quartz*.264-mica*.471;
     grain=grain*vec3f(.999,1.002,1.019)*(1.+mineral+.034*(q.g-.5));
     s.roughness=clamp(.658-.244*polish+.105*mica-.079*quartz+.174*seam+.094*pores,.293,.889);
     slope*=1.-.433*polish+.169*mica;
     ao*=1.-.083*mica;
   }
   // Exposed sand, lime at the shoulder, and sealed harder stones give
   // different roughness at the same point in the colour pattern.
   let quartz=smoothstep(.471,.633,a.y)*gritVisible;
   let talc=(.108+.153*quartz)*pale*(1.-seam);
   let patina=vec3f(.131,.034,-.113)*(alloy+tileShade*.23);
   grain*=vec3f(1.+talc-.155*fleck)+finish*(patina+vec3f(.136*tileShade));
   s.roughness=clamp(s.roughness+fleck*.124-polished*.133+wear*.076*finish,.26,.96);
   slope*=1.-.238*polished;
   var joint=vec3f(.118,.115,.111)*(1.+.67*local.g-.31);
   joint*=1.+finish*(.951*micro+.397*value-.126*chip);
   var side=vec4f(0.);
   if(stone&&seam>.001&&px<.031&&up>.67&&frame.surfaceFX.x>.0){
     let view=normalize(frame.eye.xyz-i.world);
     let incoming=vec3f(view.x,-view.z,view.y);
     let light=vec3f(frame.sun.x,-frame.sun.z,frame.sun.y);
     side=paverWall(edges,gap,t,span,incoming,light,.0039+chip*.0017);
     side*=1.-smoothstep(.009,.031,px);
     joint=mix(joint,s.albedo*grain*mix(.46,.781,side.w),side.z);
     slope+=side.xy*seam*.458;
   }
   s.albedo=mix(s.albedo*grain,joint,seam*(.722+.149*finish));
   s.albedo*=1.+.077*bevel;
   basin=seam*.118-.114*tileShade*distinct+.073*pores;
   ao*=1.-(.461-.186*side.z)*seam;
   if(wall){
    // Tie sockets are present on formed vertical faces only. The lip,
    // core and shallow relief share one metric distance and one filter.
    let off=(fract(coord/.45)-.5)*.45;
    let holes=length(off);
    let mask=fade*(1.-smoothstep(.32,.74,ax.y));
    let tie=(1.-smoothstep(.009-aa,.013+aa,holes))*mask;
    let rim=(1.-smoothstep(.001,.0036+aa,abs(holes-.012)))*mask;
    let bughole=(1.-smoothstep(.258,.337,a.r))*gritVisible;
    let board=(local.b-.5)*(.113+.083*distinct);
    s.albedo*=1.+board-.432*tie-.235*bughole+.079*rim;
    s.roughness=clamp(.786+.122*marks+.083*bughole+.08*seam+.083*tie-.06*rim,.51,.961);
    ao*=1.-.292*tie-.144*bughole;
    slope-=off/max(.001,holes)*rim*.372;
   }
   if(ribs){
    let unit=fract(t*6.)-.5;
    let pad=abs(unit.y)-.163;
    let end=(abs(t.x-.5)-.389)*6.;
    let d0=select(length(unit)-.24,max(pad,end),id==7)*.0503;
    let bump=1.-smoothstep(-.0011-aa,.0027+aa,d0);
    let edgeRim=(1.-smoothstep(.0,aa+.0034,abs(d0)))*(1.-smoothstep(.004,.022,aa));
    let normalPad=select(vec2f(0.,sign(unit.y)),vec2f(sign(t.x-.5),.0),end>pad);
    let gradient=select(unit/max(.003,length(unit)),normalPad,id==7);
    slope+=gradient*edgeRim*.784;
    s.albedo*=vec3f(.925+.113*bump+.038*bevel);
    s.roughness-=bump*.175;basin-=.126*bump;
   }
 }
 // Capillary film collects in the joints first. Water smooths the finest
 // normals but leaves larger-scale changes intact. A dried surface retains
 // porosity and the distinct reflective shape of the original aggregate.
 let exposed=select(1.,.097,frame.weather.y>.001&&shelterHeight(i.world.xz)>i.world.y+.887);
 let wet=frame.flags.x*exposed;
 let puddleField=stain.x*.738+q.x*.539+local.g*.182- .763+basin;
 let pool=smoothstep(.18,.52,puddleField+wet*.596-.109)*up;
 let film=clamp(up*(wet*.529+pool*.692),.0,1.);
 let fresnel=film*film;
 let specWet=select(.174,.113,asphalt||lane)*(1.-.396*frame.weather.y);
 s.albedo*=mix(vec3f(1.),vec3f(.482,.533,.586),film);
 // Preserve part of the unresolved normal variance in the specular lobe.
 let variance=select(.007,.017,road)*(1.-gritVisible)+.004*(1.-sandVisible);
 s.roughness=mix(sqrt(min(1.,s.roughness*s.roughness+variance)),specWet+.086*local.y,fresnel);
 s.ao=ao;
 s.metallic=.012;
 let bumpy=vec3f(slope*mix(1.,.125,fresnel)*(.351+.649*close),1.);
 s.normal=normalize(tangentNormal(i,coord,normalize(bumpy))+rutNormal*(1.-.691*fresnel));
 if(frame.weather.x>.001&&up>.71&&exposed>.5){
   let flick=rainRing(i.world.xz*1.467,frame.clock.x*1.509,1487u)+
     .719*rainRing(i.world.xz*2.876+17.861,frame.clock.x*2.013,35269u);
   let amp=(1.-smoothstep(6.,18.,distance(i.world,frame.eye.xyz)))*min(1.,film*1.371);
   s.normal=normalize(s.normal+vec3f(flick.x,.0,flick.y)*frame.weather.x*amp*.128);
 }
 ${streetLampWGSL}
 if(film>.711){s.kind=6.;}
 return s;
}`
const registered=new WeakMap()
export function selectMineral(m){
 if(registered.has(m))return registered.get(m)
 const name=m.userData.finish||m.userData.surface||m.name
 const mode=modes[name]??(m.name==='road / stripe'?9:0)
 if(!mode){registered.set(m,null);return null}
 const highway=m.name.startsWith('road / ')
 const tint=m.userData.finish?new T.Color(finishes[name].tint):new T.Color(1,1,1)
 if(mode===1)tint.multiplyScalar(.874)
 if(mode===2)tint.lerp(new T.Color(0xaba7a1),.286)
 if(mode===3&&m.userData.finish)tint.multiplyScalar(.91)
 const result={id:'mineral',wgsl:pave,mineral:true,params:[...tint.toArray(),mode,+(!!m.userData.seaside),0,0,+highway]}
 registered.set(m,result)
 return result
}
