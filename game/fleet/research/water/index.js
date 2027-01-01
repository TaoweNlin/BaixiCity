import {enabled as innerBay} from '../../../estuary/plan.js'
// Basin type, shore line, depth fallback and rectangle count. The coastal
// material reserves the remaining lanes for short-lived surface impulses.
// Optical depth comes from a shallow shelf and a refracted seabed sample.
// The deferred light pass owns sky reflection, direct specular and SSR.

import {hydrograph} from '../../../pipeline/littoral.js'
import {bedWGSL} from './bathymetry.js'
import {swellWGSL} from './waves.js'
const tideSurface=/* wgsl */`
${swellWGSL}
${bedWGSL}
fn tideTurn(v:vec2f)->vec2f{
 return vec2f(.7846*v.x-.62*v.y,.62*v.x+.7846*v.y);
}
fn tideUntwist(v:vec2f)->vec2f{
 return vec2f(.7846*v.x+.62*v.y,-.62*v.x+.7846*v.y);
}
fn tideTile(uv:vec2f,gx:vec2f,gy:vec2f)->vec4f{
 // Source channels are linear encoded slopes, a cellular ridge and height.
 // The emergency analytic path also handles bare material-name fixtures.
 if(textureDimensions(tex0).x<2u){
  let phi=vec3f(dot(uv,vec2f(43.98,31.416)),dot(uv,vec2f(-31.416,69.115)),dot(uv,vec2f(75.398,18.85)));
  let q=sin(phi);let f=abs(q.x+q.y+.433*q.z);
  return vec4f(.5+.148*(q.xy+q.z),1.-smoothstep(.02,.29,f),.5+.223*(q.x+q.y));
 }
 return textureSampleGrad(tex0,rep,uv,gx,gy);
}
fn tidePier(p:vec2f,previous:vec3f,box:vec4f)->vec3f{
 let d=p-box.xy;
 let sd=abs(d)-box.zw;
 let outside=max(sd,vec2f(0.));
 let radius=length(outside);
 let dist=radius+min(0.,max(sd.x,sd.y));
 let face=select(vec2f(0.,1.),vec2f(1.,0.),sd.x>sd.y);
 let outward=select(face,outside/max(radius,.0001),radius>.0001)*sign(d);
 return select(previous,vec3f(outward,dist),dist<previous.z);
}
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let basin=mat.extra[0];let river=basin.x;
 let p=i.world.xz;
 let t=frame.clock.x;
 let night=frame.clock.y;let dusk=frame.clock.z;
 let view=frame.eye.xyz-i.world;
 let distanceToEye=max(.001,length(view));
 let V=view/distanceToEye;
 let gx=dpdx(p);let gy=dpdy(p);
 let delta=vec2f(dpdx(i.uv.y),dpdy(i.uv.y));
 let det=gx.x*gy.y-gx.y*gy.x;
 let footprint=sqrt(abs(det));
 let micro=1.-smoothstep(.034,.277,footprint);
 let detail=1.-smoothstep(.164,1.076,footprint);
 // The normalized basin UV axis need not align with world Z. Reconstruct
 // its metric gradient so slanted river banks remain the same width.
 let uvGrad=(delta.x*vec2f(gy.y,-gy.x)+delta.y*vec2f(-gx.y,gx.x))
            *select(-1.,1.,det>=0.)/max(abs(det),1.e-10);
 let gradLength=length(uvGrad);
 let across=select(basin.z,1./max(gradLength,1.e-6),gradLength>1.e-5);
 let shoreZ=select(basin.y,i.uv.x,i.uv.x>10.);
 let station=vec2f(dpdx(shoreZ),dpdy(shoreZ));
 let off=(station.x*gy.y-station.y*gx.y)*select(-1.,1.,det>=0.)/max(abs(det),1.e-10);
 let coastN=normalize(vec2f(-clamp(off,-4.,4.),1.));
 let coast=vec3f(coastN*select(-1.,1.,p.y>=shoreZ),abs(p.y-shoreZ)*coastN.y);
 // Refracted bathymetry is bounded by the actual triangle footprint.
 let mapSize=vec2f(${hydrograph.width*hydrograph.pitch}.,${hydrograph.height*hydrograph.pitch}.);
 let uvBed=(p-vec2f(${hydrograph.left}.,${hydrograph.top}.))/mapSize;
 let margin=min(uvBed,1.-uvBed)*mapSize;
 let access=select(.0,1.-river,textureDimensions(tex1).x>1u)*smoothstep(2.,65.,min(margin.x,margin.y));
 var chart=vec4f(1.,1.,.5,0.);
 if(access>.0){
   chart=textureSampleGrad(tex1,edge,uvBed,gx/mapSize,gy/mapSize);
 }
 // The 1-D swash survey is independent of mip level. Using the area
 // averaged bed here would put the foam on the dry side of small coves.
 var section=vec4f(.0,.0,.32,.498);
 if(access>.0&&textureDimensions(tex2).x>1u&&p.y-shoreZ<69.){
   section=textureSampleLevel(tex2,edge,vec2f(uvBed.x,.5),0.);
 }
 let run=dot(section.rg,vec2f(256.,1.))*(255./1024.);
 let grade=max(.066,.5*section.b);
 let swashDepth=(p.y-shoreZ-run)*grade+i.world.y+.86;
 let spanNormal=vec2f(-off-(section.a*255.-127.)/24.,1.)*grade;
 let radius=clamp(.48*(abs(dot(spanNormal,gx))+abs(dot(spanNormal,gy))),.009,.68);
 let beach=smoothstep(.704,3.48,run)*access;
 let banks=vec3f(uvGrad/max(gradLength,1.e-5)*select(1.,-1.,i.uv.y>.5),
                  max(0.,min(i.uv.y,1.-i.uv.y))*across);
 var contact=select(coast,banks,river>.5);
 contact.z=mix(contact.z,min(contact.z,96.*chart.g),access);
 // A second shoreline encloses the tidal harbour. Its side walls, sloped
 // corners and open throat are a single metric field; no foam fence at z=84.
 let inner=select(0.,1.,${innerBay?'true':'false'}&&river<.5&&p.x>=162.&&p.x<=253.&&p.y>=-112.&&p.y<140.);
 // Keep the signed wall distance exact, but let suspended colour spread
 // out in a fan in the bay. A rectangular pigment mask leaves two dark
 // lines down the sides of the channel once viewed from the air.
 let runout=max(0.,p.y-62.);
 let plume=smoothstep(0.,68.,runout);
 let lateral=abs(p.x-207.5+plume*(3.7*sin(.109*p.y)+2.1*sin(.217*p.x)));
 let spread=plume*24.;
 let inletTint=(1.-smoothstep(29.+spread*.41,45.51+spread,lateral))*(1.-smoothstep(66.,156.,p.y));
 let tintGate=select(0.,1.,${innerBay?'true':'false'}&&river<.5&&p.y>=-112.);
 let lagoon=tintGate*mix(inner,inletTint,smoothstep(30.,83.,p.y));
 if(inner>.5){
   let a=vec2f(162.,84.);let q=vec2f(253.,84.);
   let side=select(q,a,p.x<207.5);
   let mouth=p-vec2f(side.x,min(84.,p.y));
   let len=length(mouth);
   var gap=vec3f(mouth/max(len,.0001),len);
   let n1=normalize(vec2f(41.,10.));
   let n2=normalize(vec2f(10.,18.));
   let n3=normalize(vec2f(-17.,25.));
   let pos1=dot(p-vec2f(162.,-56.),n1);
   let pos2=dot(p-vec2f(190.,-107.),n2);
   let pos3=dot(p-vec2f(228.,-107.),n3);
   if(gap.z>pos1){gap=vec3f(n1,pos1);}
   if(gap.z>pos2){gap=vec3f(n2,pos2);}
   if(gap.z>pos3){gap=vec3f(n3,pos3);}
   if(gap.z>p.y+107.){gap=vec3f(0.,1.,p.y+107.);}
   contact=mix(contact,gap,1.-smoothstep(83.,137.,p.y));
 }
 for(var k=0u;k<u32(basin.w);k++){
  contact=tidePier(p,contact,mat.extra[k+1u]);
 }
 // ADDITIONAL_PIERS
 let bedScan=tideBed(p,river,i.world.y,footprint);
 contact=tideContact(contact,bedScan);
 let shore=max(0.,contact.z);

 // Centimetre displacement is shared by the vessel wakes and the mesh.
 // Keep the two contact phases in the near field, not in the distant sea.
 let k0=vec2f(-.348,.821);let k1=vec2f(.727,.55);
 let a0=dot(k0,p)+1.322*t;let a1=dot(k1,p)-1.164*t;
 let slope=(k0*cos(a0)+.79*k1*cos(a1))*mix(.019,.006,river);
 let waveHeight=sin(a0)+.79*sin(a1);
 let rate=mix(1.,.54,river);
 let advect=t*rate;
 // Advect the smaller gravity waves downstream along the channel axis.
 let current=vec2f(uvGrad.y,-uvGrad.x)/max(gradLength,1.e-5);
 let waveP=p-current*(river*.524*t);
 let rot=tideTurn(waveP);let rx=tideTurn(gx);let ry=tideTurn(gy);
 let a=tideTile(waveP*.0418+advect*vec2f(.0191,.0334),gx*.0418,gy*.0418);
 let b=tideTile(rot*.106+advect*vec2f(-.0289,.0252)+.061*(a.rg-.5),rx*.106,ry*.106);
 let jitter=tideUntwist(b.rg-.5);
 var c=vec4f(.5,.5,.12,.5);
 if(micro>.001){
  c=tideTile(tideUntwist(waveP)*.358+advect*vec2f(.0355,-.049)+jitter*.054,
             tideUntwist(gx)*.358,tideUntwist(gy)*.358);
 }
 // Wind slicks follow long, curving currents. Bend a second field by
 // the first in metres; the shape has a much slower drift than ripples.
 let axis=vec2f(.928*p.x+.373*p.y,.928*p.y-.373*p.x);
 let swell=tideTile((p+vec2f(t*.266,t*.517))*.000217,gx*.000217,gy*.000217);
 let bias=swell.rg-.5;
 let along=axis*vec2f(.000303,.000979)+bias*.064+vec2f(-t*.000216,t*.000319);
 let lanes=tideTile(along,gx*.000936,gy*.000936);
 let front=.71*lanes.a+.178*swell.a+.112*lanes.r;
 let riffle=mix(.151+.849*smoothstep(.357,.615,front),.485,river);
 let gust=(.795+.489*a.a)*mix(1.,.458,river)*(.214+1.078*riffle);
 let wind=((a.rg-.5)*.204+jitter*.158+tideTurn(c.rg-.5)*(.073*micro))*gust;
 let surge=shore*4.355+t*2.47+1.29*a.a+.37*sin(dot(p,vec2f(.422,.344))-t*.895);
 let swash=exp(-shore*1.148)*mix(.058,.014,river)*cos(surge);
 // Filter wave trains by the projected pixel footprint. A valid,
 // low-frequency normal persists at glancing angles in the far field.
 let wash=1.-smoothstep(.214,2.73,footprint);
 let closeSlope=slope*(.416+.642*riffle)*detail;
 let longSlope=(bias*.0267+(lanes.rg-.5)*.0286)*(.19+riffle)*(1.-.637*river);
 let crestBreak=(.294+1.219*a.g)*(.763+.461*lanes.r);
 // Wave packets retain their own phase at all distances. Quiet the
 // fetch near narrow channels and where a surf line reaches the land.
 let fetch=(.61+.607*riffle)*(1.-.648*river)*(.523+.477*smoothstep(.28,8.16,shore));
 let eddy=tideTile(rot*.00383+advect*vec2f(.00257,-.00346)+bias*.127+.039*lanes.gr,
                   rx*.00422,ry*.00422);
 let packet=tideSwell(p,gx,gy,advect,swell,lanes,eddy,fetch);
 let G=packet.xy+closeSlope*crestBreak+contact.xy*swash-wind*(.168+.832*wash)+longSlope;
 let crestLevel=packet.z+.297*waveHeight*detail+.613*(a.a-.5);
 let rough=tideGloss(riffle,b.a,detail,micro,packet.w,river);
 var capillary=vec2f(0.);var bubbles=0.;
 if(river<.5&&mat.extra[1].w>.0&&distanceToEye<100.){
  // Subpixel fronts are integrated over the water pixel footprint. A
  // traveling trough changes the reflected sky before the foam dissipates.
  for(var channel=1u;channel<=3u;channel++){
    let pulse=mat.extra[channel];
    if(pulse.w<.01){continue;}
    let toPoint=p-pulse.xy;
    let radius2=dot(toPoint,toPoint);
    if(radius2>5.2){continue;}
    let age=pulse.z;
    let d=sqrt(max(.000001,radius2));
    let size=pulse.w;
    let off=(a.a-.46)*.073+(b.b-.54)*.038;
    let reach=(.074+1.23*sqrt(age+.001))*size;
    let position=d-reach+off;
    let phase=position*(22.5/max(.61,size));
    let swell=exp2(-13.*position*position);
    let decay=(1.-smoothstep(.043,1.29,age))*(1.-smoothstep(.14,.6,footprint));
    let helix=sin(phase)*swell-.39*cos(phase*1.42)*exp2(-9.*pow(abs(position+.17),2.));
    capillary+=toPoint/d*helix*(.194+.08*size)*decay;
    let froth=1.-smoothstep(.021,.127+.38*footprint,abs(position+.04));
    let lacy=smoothstep(.14,.79,a.b*.59+b.a*.68+.22*sin(toPoint.x*34.+toPoint.y*15.-age*5.));
    let splash=exp2(-13.*radius2)*exp2(-4.3*age);
    bubbles=max(bubbles,(.68*froth*lacy+splash)*decay);
  }
 }
 let n=normalize(vec3f(-G.x-capillary.x,1.,-G.y-capillary.y));
 let nv=clamp(dot(n,V),0.,1.);

 // A stationary bed gives real parallax under travelling ripples. Snell's
 // law determines the intersection in the bed plane and the optical path.
 let rock=tideTile(p*.00628+vec2f(.248,.534),gx*.00628,gy*.00628);
 let ledge=(rock.a-.5)*11.69+(rock.r-.5)*5.436+(rock.g-.5)*2.44;
 let shelf=max(0.,shore+ledge*smoothstep(.19,4.38,shore));
 let gradient=.125+.452*smoothstep(.225,.784,lanes.r*.42+swell.a*.58);
 let toe=4.617+12.91*swell.r;
 let slopeDepth=(1.218+1.72*rock.a)+gradient*min(shelf,47.)+9.037*smoothstep(toe,1.421*toe+13.31,shelf);
 let reading=27.*chart.r*chart.r;
 let localDepth=mix(reading*(.956+.116*rock.g),max(0.,swashDepth),
                    beach*(1.-smoothstep(.245,1.372,swashDepth)));
 let baseline=mix(mix(slopeDepth,localDepth,access),
                  1.48+.134*min(shelf,26.)+2.187*smoothstep(2.6,23.8,shelf),river);
 let trueDepth=tideDepth(mix(baseline,1.64+.391*rock.a+5.7*smoothstep(.24,25.,shore),lagoon),bedScan);
 let depth=trueDepth;
 let below=refract(-V,n,.75019);
 let path=depth/max(.425,-below.y);
 let bedP=p+below.xz*path;
 let bed=tideTile(tideTurn(bedP)*.0316+vec2f(.834,.632),rx*.0316,ry*.0316);
 var grit=vec4f(.5,.5,.12,.5);
 if(path<8.5&&detail>.001){
  grit=tideTile(bedP*.123+bed.rg*.066,gx*.123,gy*.123);
 }
 let clusters=.359*rock.a+.268*bed.a+.15*bed.g+.113*grit.a+.11*grit.r;
 let reef=smoothstep(.506,.591,clusters)*smoothstep(.04,.31,nv);
 let mineral=.893+.297*grit.g-.104*grit.a;
 let sand=mix(mix(vec3f(.111,.34,.291),vec3f(.256,.489,.387),chart.b),vec3f(.077,.244,.211),river);
 let sediment=mix(sand,vec3f(.263,.284,.195),beach*(1.-smoothstep(.06,.854,depth))*.644);
 let seabed=tideLagoon(sediment,bedScan.reef,bedScan.sand,bedScan.pier,path,1.-river);
 let floorColor=seabed*mix(vec3f(1.),vec3f(.338,.466,.626),max(reef*.742,chart.a*.536*access))*(.787+.411*bed.g)*mineral;
 let sigma=mix(vec3f(.586,.239,.164),vec3f(.573,.414,.32),river);
 let passThrough=exp(-sigma*path);
 var body=tideColumn(floorColor,passThrough,.63*lanes.g+.37*swell.a,river);
 body=mix(body,body*vec3f(.42,1.52,1.66)+vec3f(.0,.092,.179)*(1.-.4*rock.b),lagoon*(1.-night*.6));
 body+=tideScatter(V,frame.sun.xyz,crestLevel,rough,river)*(1.-.93*night);
 body*=(.947+.081*a.a+.032*b.a+.017*crestLevel)*(.799+.268*riffle);
 body*=mix(vec3f(1.),vec3f(.697,.844,1.),night);
 body*=.51+.49*smoothstep(-1.19,.142,contact.z);

 var foam=0.;var lens=0.;
 if(shore<1.75&&detail>.001){
  // A moving wash front with an aerated rim and pockets of receding foam.
  let skin=tideTile(rot*.927+jitter*.082+advect*vec2f(.0611,-.0347),rx*.927,ry*.927);
  let crest=.144+.082*sin(surge-shore*4.355)+.111*(b.a-.5)+.215*(c.a-.5)+.107*(skin.g-.5);
  let gap=shore-crest;
  let froth=.262*skin.a+.28*skin.g+.174*skin.r+.132*c.r+.1*b.a+.044*skin.b+.039*c.b;
  let grain=smoothstep(.337,.637,froth);
  let front=1.-smoothstep(-.096,.188,gap);
  let rim=1.-smoothstep(.02,.131,abs(gap));
  let pockets=smoothstep(.519,.703,froth+.071*b.a)*(1.-smoothstep(.06,.746,gap));
  let wet=clamp(front*(.168+.882*grain)+.148*rim+.512*pockets,0.,1.);
  foam=wet*mix(1.,.307,river)*smoothstep(-.115,.012,contact.z)*detail;
 }
 if(access>.0&&shore<6.8&&reading<1.72){
   let signal=.61*rock.r+.39*a.a;
   let slopeLine=.54+.142*sin(t*1.139-dot(p,vec2f(.313,.236)))+.287*signal;
   let toe=1.-smoothstep(.119,.504+.071*footprint,abs(shore-slopeLine));
   let cluster=smoothstep(.31,.71,.474*signal+.394*b.a+.132*grit.b);
   let hiss=.657*toe+.212*(1.-smoothstep(.18,2.91,shore));
   let crest=abs(fract((shore+t*1.322+signal*1.26)*.298)-.5);
   let shoal=(1.-smoothstep(.025,.196,crest))*cluster*.482;
   let splash=(1.-smoothstep(.43,1.725,reading))*access;
   foam=max(foam,clamp(((.193+.746*cluster)*hiss+shoal)*splash,0.,.876));
 }
 if(beach>.0&&swashDepth<.25+radius){
   // A moving breaker less than a quarter metre deep. Preserve integrated
   // coverage as the crest becomes subpixel and break it up at low tide.
   let tide=sin(t*1.551+dot(p,vec2f(.248,.132))+1.756*a.a);
   let fleck=tideTile(rot*.473+jitter*.085+vec2f(.019,-.053)*advect,rx*.473,ry*.473);
   let comb=tideTile(p*1.325+fleck.rg*.049+vec2f(.021,.073)*advect,gx*1.325,gy*1.325);
   let spray=.323*b.a+.214*c.r+.144*grit.g+.194*fleck.a+.125*comb.a;
   let head=.056+.049*tide+.118*(spray-.458)+.054*(fleck.g-.5)+.022*comb.b;
   let strip=.012+.044*spray;
   let linearDepth=abs(swashDepth-head);
   let line=1.-smoothstep(max(0.,strip*.552-radius),strip*1.625+radius,linearDepth);
   let gaps=smoothstep(.331,.624,.426*spray+.163*fleck.a+.189*a.r+.14*comb.g+.082*grit.a+.079*tide);
   let lace=.19+.783*gaps+.477*comb.b+.319*fleck.b;
   let grain=.445*(1.-smoothstep(.03,.204+radius,swashDepth))*smoothstep(.451,.731,spray+.296*fleck.b+.215*comb.b);
   let breakup=min(1.,.099/(radius+.032))*(1.-smoothstep(.168,.25+radius,swashDepth));
   let curl=(line*lace+grain)*breakup;
   foam=mix(foam,clamp((.044+.092*fleck.b)*foam+curl,0.,1.),beach);
 }else{foam*=1.-.946*beach;}
 foam=max(bubbles,tideBreak(foam,bedScan,a,b,rock,footprint,p,t));
 if(path<7.6&&detail>.001){
  // Refract sunlight toward the same bed location. Two differently
  // oriented ridge fields make bright caustic junctions swell and part.
  let incoming=refract(-frame.sun.xyz,n,.75019);
  let surfaceP=bedP-incoming.xz*(depth/max(.46,-incoming.y));
  let l0=tideTile(surfaceP*.136+wind*.292-advect*.0111,gx*.136,gy*.136);
  let l1=tideTile(tideTurn(surfaceP)*.193-jitter*.153+advect*.0163,rx*.193,ry*.193);
  let focus=clamp((l0.b*l1.b)*2.73+.183*(l0.b+l1.b)-.026,0.,1.);
  lens=focus*detail*smoothstep(.095,.58,nv)*(1.-smoothstep(2.32,7.6,path))
      *mix(1.,.348,river)*(.529+.493*max(0.,frame.sun.y));
 }
 let froth=mix(vec3f(.647,.826,.864),vec3f(.46,.644,.686),river);
 s.albedo=clamp(mix(body,froth,foam),vec3f(0.),vec3f(1.));
 s.normal=n;
 s.roughness=mix(rough,.394,foam);
 // Metric bank occlusion attenuates both the river bed and the separate
 // reflection composite. Pier contact foam does not shadow the entire basin.
 s.ao=1.-river*(.236*(1.-smoothstep(0.,5.,banks.z))+.117*exp(-2.62*banks.z));
 s.ao*=1.-.109*bedScan.pier*(1.-smoothstep(.05,1.35,bedScan.gap));
 s.metallic=0.;s.alpha=1.;s.kind=4.;

 // Broad solar energy and cloud shadowing are resolved by the light
 // pass. Small glitter still rides the filtered normals of distant waves.
 let sparkle=tideSunPath(V,frame.sun.xyz,n,crestLevel,rough,micro,c.a)
            *(1.-.856*foam)*(1.-.44*river)*(1.-.907*frame.weather.z);
 let pearl=mix(vec3f(1.,.944,.766),vec3f(1.,.604,.261),dusk);
 s.emission=(vec3f(.119,.304,.249)*lens*passThrough+pearl*(sparkle+.067*foam))
           *(1.-.967*night)*mix(1.,.807,dusk)*s.ao;
 return s;
}
`

const retained=new WeakMap()
let variant=0
const number=(v,def)=>Number.isFinite(v)?v:def
function pierBounds(rect){
 if(!rect)return null
 const x=number(rect.x??rect[0],0),z=number(rect.y??rect[1],0)
 const halfX=number(rect.z??rect[2],0),halfZ=number(rect.w??rect[3],0)
 return halfX>0&&halfZ>0?[x,z,halfX,halfZ]:null
}

// Keep the river contract intact. All coastal piers are static and can be
// baked into the retained program, without expanding the material layout.
export function selectWater(mesh,material){
 const role=material?.name
 if(role!=='water/coast'&&role!=='water/river')return null
 const cached=retained.get(material)
 const u=material.uniforms||{}
 // Program warm-up can precede the shoreline survey and texture upload.
 // The material identity remains stable when the final atlases arrive.
 if(cached&&cached.textures[0]===(u.waves?.value??null)&&
     cached.textures[1]===(u.chart?.value??null)&&cached.textures[2]===(u.contour?.value??null)&&
     cached.textures[3]===(u.soundings?.value??null))return cached
 const river=role==='water/river'
 const coast=number(u.coastZ?.value,84)
 const width=number(u.basinWidth?.value,number(mesh?.geometry?.parameters?.height,74))
 const source=u.pierArea?.value||[]
 const count=Math.min(8,Math.max(0,Math.trunc(number(u.pierCount?.value,source.length))))
 const piers=Array.from(source).slice(0,count).map(pierBounds).filter(Boolean)
 const fixed=river?Math.min(3,piers.length):0
 const params=[+river,coast,width,fixed,...piers.slice(0,fixed).flat()]
 const extra=piers.slice(fixed).map(box=>'contact=tidePier(p,contact,vec4f('+box.join(',')+'));').join('\n ')
 const id=extra?'water.tide.piers.'+(++variant):'water.tide'
 const wgsl=extra?tideSurface.replace('// ADDITIONAL_PIERS',extra):tideSurface
 const desc={id,wgsl,params,textures:[u.waves?.value??null,u.chart?.value??null,u.contour?.value??null,u.soundings?.value??null],transparent:false,mode:3,shade:4}
 if(!river)desc.dynamic=data=>{
  const impact=material.userData?.tpsWaves
  if(impact)data.set(impact,20)
  else data.fill(0,20)
 }
 retained.set(material,desc)
 return desc
}
