import * as THREE from 'three';
import {bay} from './windows.js';

// Keep these WGSL constants in step with the geometry in blocks/skin.js.
export const schedule=[
 [3.13,.766,.642],[3.57,.696,.696],[3.03,.639,.562],[2.12,.933,.822],
 [2.71,.837,.667],[2.68,.894,.703],[3.3,.675,.777]
];
export const paints=[0xe4d2b7,0xac5135,0xd6c5b1,0x516171,0x698394,0xc7d3d6,0xe8deca];
const gridTable=schedule.map(row=>'vec3f('+row.join(',')+')');
const palette=paints.map(rgb=>'vec3f('+new THREE.Color(rgb).toArray().map(v=>v.toFixed(7)).join(',')+')');

export const wall=bay+/* wgsl */`
fn bxPitch(style:u32, zone:u32)->vec2f{
  if(style==1u){return vec2f(.318,.113);}
  if(zone>0u){
    if(style==0u){return vec2f(.237,.094);}
    if(style==2u||style==5u){return vec2f(.103,.281);}
    if(style==4u||style==6u){return vec2f(.144);}
    return vec2f(.907,.634);
  }
  if(style==2u){return vec2f(.173,.219);}
  if(style==4u){return vec2f(.183,.221);}
  return vec2f(1.173,.648);
}
fn architecture(i: SurfaceIn)->Surface{
  var s=newSurface(i);
  let axis=bxAxes(i);
  let size=max(vec2f(.001),round(bxWidth(i)*1000.)*.001);
  // Metadata is linear HDR payload, not pigment. Quantise before deriving
  // the storey schedule, occupancy, style or procedural variation.
  let dataBX=vec3u(round(clamp(i.instanceColor,vec3f(0.),vec3f(65534.))));
  let style=clamp(dataBX.x,1u,7u)-1u;
  let zone=dataBX.z/256u;
  let seed=dataBX.z%256u;
  let schedules=array<vec3f,7>(${gridTable.join(',')});
  let paints=array<vec3f,7>(${palette.join(',')});
  let shape=schedules[style];
  let aperture=select(shape.yz,vec2f(min(.641,shape.y),.462),zone==1u);
  let count=max(vec2f(1.),vec2f(floor(size.x/shape.x+.51001),f32(dataBX.y)));
  let metres=i.uv*size;
  let runs=i.uv*count;
  let fw=max(vec2f(.00012),fwidth(runs));
  let q=fract(runs);
  let tileSize=bxPitch(style,zone);
  let tileUV=metres/tileSize;
  let tileDX=dpdx(tileUV); let tileDY=dpdy(tileUV);
  let pixel=max(abs(tileDX)+abs(tileDY),vec2f(.00004));
  let pitch=max(pixel.x,pixel.y);
  let sharp=1.-smoothstep(.084,.582,pitch);
  let brick=style==1u;
  let oddRow=select(0.,.5,brick && (u32(floor(max(0.,tileUV.y)))&1u)==1u);
  let addr=tileUV+vec2f(oddRow,0.);
  let tile=vec2u(floor(max(addr,vec2f(0.))));
  let chips=bxHash(tile+vec2u(seed));
  let width=select(.0057,.0096,brick);
  let seamX=bxPeriodic(addr.x,0.,width/tileSize.x,pixel.x);
  let seamY=bxPeriodic(addr.y,0.,width/tileSize.y,pixel.y);
  let grout=max(seamX,seamY);
  let lipX=bxPeriodic(addr.x,0.,(width+.0057)/tileSize.x,pixel.x);
  let lipY=bxPeriodic(addr.y,0.,(width+.0057)/tileSize.y,pixel.y);
  let bevel=max(lipX,lipY)-grout;

  // Use the unshifted derivatives for staggered courses. Sampling with
  // fwidth(fract(UV)) would choose a completely wrong mip at the joint.
  let frequency=vec2f(1./14.,1./8.);
  let grainUV=addr*frequency;
  let dx=tileDX*frequency; let dy=tileDY*frequency;
  let mapN=textureSampleGrad(tex0,rep,grainUV,dx,dy).xyz*2.-1.;
  let orm=textureSampleGrad(tex1,rep,grainUV,dx,dy);
  let glaze=textureSampleGrad(tex2,rep,grainUV,dx,dy).rgb;
  let grit=textureSample(tex3,rep,metres*.942);
  let leak=textureSample(tex3,rep,metres*vec2f(.176,.019));
  let coarse=textureSample(tex3,rep,metres*vec2f(.23,.146));
  let fleck=smoothstep(.527,.879,grit.a);
  let rain=max(.0,leak.g-.433)*(.271+.644*leak.r);
  let lower=1.-smoothstep(.018,.768,metres.y);
  let top=smoothstep(.897,1.,i.uv.y);
  let corners=min(min(metres.x,size.x-metres.x),size.y-metres.y);
  let corner=1.-smoothstep(.008,.381,corners);
  let trail=(.111+.317*rain+.194*coarse.b)*lower+top*(.069+.237*rain);
  let damp=frame.flags.x*(.27+.63*smoothstep(.24,.797,orm.a)+.28*lower);
  let ceramic=select(.408,.862,!brick&&(style==2u||style==4u||style==5u||zone>0u));
  let tint=mix(vec3f(1.058,.928,.796),vec3f(.866,.975,1.096),fract(f32(seed)*.3781));
  var masonry=paints[style]*tint;
  masonry=mix(masonry,vec3f(.739,.711,.626),.035*leak.r+.063*rain);
  masonry*=mix(vec3f(1.),glaze*vec3f(1.289,1.315,1.39),ceramic*.69);
  if(brick){
    masonry*=1.+.427*(chips.r-.5)*sharp;
    masonry=mix(masonry,vec3f(.224,.17,.126),.869*grout);
  }else{
    masonry*=1.+.108*(chips.r-.5)*sharp-.326*grout+.167*bevel*sharp;
  }
  masonry*=1.+.127*(grit.r-.5)+.095*(leak.g-.5)-.392*fleck-.11*damp;
  let fade=1.-smoothstep(16.,63.,length(frame.eye.xyz-i.world));
  let inward=sign(.5-fract(addr))*vec2f(lipX-seamX,lipY-seamY);
  let slope=-inward*select(.179,.293,brick)*sharp+mapN.xy*ceramic*.814+(.5-grit.rg)*.079;
  s.normal=normalize(axis[2]+(axis[0]*slope.x+axis[1]*slope.y)*fade);
  s.albedo=clamp(masonry*(1.-.477*trail),vec3f(.002),vec3f(.969));
  s.ao=clamp((1.-.18*corner-.327*trail-.09*grout)*mix(1.,orm.r,.533*fade),.298,1.);
  s.roughness=clamp(mix(.737,orm.g,ceramic)+.217*grout+.064*(chips.r-.5)*sharp-.267*damp,.205,.941);
  s.metallic=.018+.046*ceramic;
  s.alpha=1.;
  if(zone==2u||abs(i.localNormal.y)>.67){return s;}

  var cap=.5*aperture.y;
  if(brick && q.y>.691){
    let x=(q.x-.5)/.355;
    let arch=.205+.145*sqrt(max(0.,1.-x*x));
    cap=mix(arch,.322,smoothstep(.04,.51,max(fw.x,fw.y)));
  }
  let opening=bxPeriodic(q.x,.5,aperture.x,fw.x)*bxPeriodic(q.y,.502,cap*2.,fw.y);
  let border=bxPeriodic(q.x,.5,min(1.,aperture.x+.068),fw.x)
            *bxPeriodic(q.y,.502,min(1.,cap*2.+.056),fw.y);
  let reveal=clamp(border-opening,0.,1.);
  var bar=bxPeriodic(q.x,.5,.018,fw.x);
  var rail=bxPeriodic(q.y,.648,.024,fw.y);
  if(brick){
    bar=clamp(bar+bxPeriodic(q.x,.332,.018,fw.x)+bxPeriodic(q.x,.668,.018,fw.x),0.,1.);
    rail=clamp(rail+bxPeriodic(q.y,.406,.023,fw.y),0.,1.);
  }
  let frameMask=1.-(1.-bar)*(1.-rail);
  let pane=opening*(1.-frameMask);
  let frameWeight=clamp(reveal+frameMask*opening,0.,1.);
  s.albedo=mix(s.albedo,vec3f(.026,.045,.061),frameWeight);
  s.metallic=mix(s.metallic,.477,frameWeight);
  s.roughness=mix(s.roughness,.387,frameWeight);
  s.ao*=1.-.237*reveal;
  if(pane<.0005){return s;}
  let n=vec2u(round(i.localNormal.xz+1.));
  let roomId=vec2u(max(vec2f(0.),floor(runs)))+vec2u(seed*17u,seed*29u)+n*67u;
  let office=select(.139,.906,style==3u||style==5u||style==6u);
  let room=bxRoom(i,axis,(q-vec2f(.5,.502))/aperture+.5,size/count*aperture,fw/aperture,
                  roomId,office,vec3f(.061,.138,.203));
  s.normal=normalize(mix(s.normal,axis[2],pane));
  return bxGlaze(s,room,pane);
}
`;
