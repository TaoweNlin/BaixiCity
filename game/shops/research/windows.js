import {sheet,hash} from './common.js';

// Wall and curtain wall use the same virtual rooms. Room coordinates run
// from the window plane (z=0) to the back wall (z=1). Real glazing in
// front of modelled shop interiors uses the separate thinSheet kernel.
export const bay=sheet+hash+/* wgsl */`
struct BxRoom {
  glass: vec3f,
  glow: vec3f,
  rough: f32,
}
fn bxRoom(i: SurfaceIn, axis: mat3x3f, pane: vec2f, metres: vec2f,
          footprint: vec2f, roomId: vec2u, office: f32, dye: vec3f)->BxRoom{
  let r=bxHash(roomId);
  let decor=bxHash(roomId+vec2u(313u,283u));
  let group=bxHash(vec2u(roomId.x/3u,roomId.y));
  let night=frame.clock.y;
  let evening=frame.clock.z;
  let suite=bxHash(vec2u(round(abs(i.dim.xz)*19.31+abs(dye.rb)*216.))+vec2u(u32(round(abs(i.dim.y)*7.61))));
  let schedule=.561+.136*suite.y-.039*office;
  let lightOn=smoothstep(schedule-.027,schedule+.063,r.z*.724+group.z*.276);
  let fit=smoothstep(.287,.731,.618*suite.x+.236*group.y+.146*decor.y+.082-.151*office);
  let colour=mix(vec3f(.359,.697,1.212),vec3f(1.41,.628,.227),fit);
  let day=1.-night;
  let level=.068+.743*night+.161*evening*day;
  let fw=max(footprint,vec2f(.0001));
  let filterWidth=max(fw.x,fw.y);
  let resolve=1.-smoothstep(.144,.742,filterWidth);
  let detail=1.-smoothstep(.031,.141,filterWidth);
  let base=mix(vec3f(.052,.124,.17),clamp(dye,vec3f(.014),vec3f(.54)),.21);
  let farBase=base*(.64+.073*office);
  let distant=mix(.074,.127,suite.z);
  let farGlow=colour*level*mix(.007+.247*lightOn,distant,smoothstep(.58,2.48,filterWidth));
  let rough=.132+.085*(1.-detail)+.032*(r.x-.5)*resolve-.035*frame.flags.x;
  if(resolve<.001){return BxRoom(farBase,farGlow,rough);}

  // Ray/slab intersection, not a flat UV shift. Tangents follow the UV
  // direction on the front, sides, mirrored and curved corner pieces.
  let eye=frame.eye.xyz-i.world;
  let v=transpose(axis)*bxUnit(eye,axis[2]);
  let depth=mix(1.68,2.84,office)*(.91+.28*r.x);
  let slope=-v.xy*depth/(max(.083,abs(v.z))*max(metres,vec2f(.185)));
  let p=clamp(pane,vec2f(0.),vec2f(1.));
  let dist=select(p,1.-p,slope>vec2f(0.))/max(abs(slope),vec2f(.00001));
  let t=min(1.,min(dist.x,dist.y));
  let q=clamp(p+t*slope,vec2f(0.),vec2f(1.));
  let side=step(dist.x,min(dist.y,1.));
  let end=step(dist.y,min(dist.x,1.));
  let top=end*step(0.,slope.y);
  let floorMask=end-top;
  let back=1.-max(side,end);
  let uv=select(select(q,vec2f(t,q.y),side>.5),vec2f(q.x,t),end>.5);
  let roomAA=min(vec2f(.39),fw*(1.+.18*min(abs(slope),vec2f(2.))));
  let inset=min(uv,1.-uv);
  let seam=min(inset.x,inset.y);
  let close=1.-smoothstep(.008,.131,seam);
  let cove=1.-.43*close;
  var reflectance=(.36+.26*top-.198*floorMask-.075*side)*(.76+.36*uv.y)*cove;
  let drapeWidth=.048+.384*r.x;
  let drape=step(.37,decor.x)*bxInside(p.x,select(.016,.984,decor.z>.5),drapeWidth*2.,fw.x);
  let pleat=bxPeriodic(p.x*19.,.5,.288,fw.x*19.);
  let shutter=step(.68,r.y)*smoothstep(.57-.41*r.x,.602-.41*r.x,p.y);
  let blades=bxPeriodic(p.y*27.4,.467,.757,fw.y*27.4);
  let fabric=drape*(.757+.226*pleat);
  let barrier=max(fabric,shutter*(.29+.58*blades));
  var fixture=0.;
  var secondary=vec3f(0.);
  if(detail>.001){
    // Luminous ceiling troughs and a recessed strip on the wall.
    let lampSide=bxRect(uv,vec2f(.49,.889),vec2f(.68,.045),roomAA)*(side+back);
    let lampTop=top*bxRect(uv,vec2f(.5,.447),vec2f(.75,.109),roomAA);
    let second=top*office*bxRect(uv,vec2f(.5,.793),vec2f(.662,.066),roomAA);
    fixture=(lampSide+lampTop+second)*detail;
    let ledge=bxInside(uv.y,.076,.049,roomAA.y)*(1.-end);
    let wallArt=bxRect(uv,vec2f(.344+.242*r.z,.546),vec2f(.424,.301),roomAA)*back;
    let print=bxRect(uv,vec2f(.344+.242*r.z,.546),vec2f(.387,.271),roomAA)*back;
    reflectance*=1.-detail*(.39*ledge+.81*wallArt-.46*print);
    let books=side*bxRect(uv,vec2f(.623,.438),vec2f(.526,.531),roomAA)*step(.44,decor.z);
    let racks=bxPeriodic(uv.y*8.,.33,.214,roomAA.y*8.);
    reflectance*=1.-books*detail*(.356+.494*racks);
    // Furniture is a separate depth slice. It is clipped by the slab hit
    // so desks and displays cannot float through a side wall or a jamb.
    let layer=.265+.231*r.x;
    let table=p+slope*layer;
    let visible=detail*smoothstep(layer-.039,layer+.021,t);
    let deskHeight=.082+.22*decor.x;
    let desk=bxRect(table,vec2f(.41+.224*r.y,.098),vec2f(.749,.163+deskHeight),roomAA);
    let screenCentre=vec2f(.23+.543*r.x,.234+deskHeight*.5);
    let monitor=bxRect(table,screenCentre,vec2f(.244,.162),roomAA)*step(.62-.33*office,decor.y);
    let pixel=bxRect(table,screenCentre,vec2f(.211,.128),roomAA)*monitor;
    reflectance*=1.-.771*max(desk,monitor)*visible;
    let awake=lightOn+(.29*step(.848,r.y))*(1.-lightOn);
    secondary=mix(vec3f(.042,.133,.213),vec3f(.159,.094,.067),decor.x)
              *pixel*visible*(.19+.81*night)*awake;
  }
  let glassTint=base*(.357+.253*r.y+.249*reflectance)
               +vec3f(.143,.124,.092)*barrier*(.927-.613*office);
  let roomLight=colour*level*lightOn*(reflectance+1.373*fixture+.092*cove);
  let paneMask=bxRect(p,vec2f(.5,.539),vec2f(.774,.663),fw);
  let occluded=mix(1.,.091+.909*paneMask,smoothstep(39.,177.,length(frame.eye.xyz-i.world)));
  let glow=(roomLight+secondary)*(1.-.773*barrier)*occluded;
  return BxRoom(mix(farBase,glassTint,resolve),mix(farGlow,glow,resolve),rough);
}

fn bxGlaze(base: Surface, room: BxRoom, opening: f32)->Surface{
  var s=base;
  let weight=clamp(opening,0.,1.);
  s.albedo=mix(s.albedo,room.glass,weight);
  s.roughness=mix(s.roughness,room.rough,weight);
  s.metallic=mix(s.metallic,.167,weight);
  s.emission=mix(s.emission,room.glow,weight);
  s.ao=mix(s.ao,1.,weight);
  // kind is discrete in the deferred pass. Avoid toggling a whole pixel
  // at 50% coverage when glass and frame both fit inside one fragment.
  s.kind=select(0.,2.,weight>.609);
  return s;
}
`;

export const curtain=bay+/* wgsl */`
fn architecture(i: SurfaceIn)->Surface{
  var s=newSurface(i);
  let axis=bxAxes(i);
  let mode=mat.extra[0].x;
  let flat=mode<.5;
  let metric=bxWidth(i);
  let perimeter=select((i.dim.x+i.dim.z)*1.86,i.dim.x*1.57079633,mode>1.5);
  let size=select(vec2f(perimeter,i.dim.y),metric,flat);
  let span=select(vec2f(1.662,3.78),vec2f(1.73,3.16),flat);
  let limit=select(vec2f(9.,1.),vec2f(1.),flat||mode>1.5);
  let count=clamp(floor(size/span+select(vec2f(.47,.44),vec2f(.49),flat)+.00005),limit,vec2f(142.,300.));
  let runs=i.uv*count;
  let width=max(vec2f(.00016),fwidth(runs));
  let cell=fract(runs);
  let dye=clamp(i.instanceColor,vec3f(.007),vec3f(.97));
  let aperture=select(vec2f(.959,.818),vec2f(.969,.793),flat);
  let u=bxPeriodic(runs.x,.5,aperture.x,width.x);
  let v=bxPeriodic(runs.y,.5,aperture.y,width.y);
  let bar=bxPeriodic(runs.y,.716,.016,width.y);
  let lip=bxPeriodic(runs.y,.092,.015,width.y);
  let frameColour=mix(dye,vec3f(.077,.13,.16),.427);
  s.albedo=frameColour*(.731+.493*lip);
  s.metallic=.482;
  s.roughness=.324;
  s.ao=1.-.108*v;
  s.alpha=1.;
  if(abs(i.localNormal.y)>.69){
     // A non-vision panel closes the roof over the last glazed bay.
     s.roughness=.772;s.metallic=.082;
     s.albedo=mix(s.albedo,vec3f(.071,.092,.133),.733);
     s.emission=vec3f(0.);
     return s;
  }
  let seed=vec2u(round(i.dim.xz*19.))+vec2u(round(dye.xy*211.))+vec2u(u32(round(i.dim.y*117.)));
  let k=vec2u(max(floor(runs),vec2f(0.)))+seed;
  let room=bxRoom(i,axis,(cell-.5)/aperture+.5,max(size/count*aperture,vec2f(.01)),width/aperture,k,.91,dye);
  return bxGlaze(s,room,u*max(0.,v-.87*bar));
}
`;

export const thinSheet=sheet+/* wgsl */`
fn architecture(i: SurfaceIn)->Surface{
  var s=newSurface(i);
  let n=bxFace(i);
  let v=bxUnit(frame.eye.xyz-i.world,n);
  let rim=min(i.uv,1.-i.uv);
  let border=1.-smoothstep(.002,.019,min(rim.x,rim.y));
  let dust=(1.-smoothstep(.005,.158,i.uv.y))*(.64+.36*sin(i.uv.x*87.));
  let power=pow(1.-clamp(dot(n,v),0.,1.),3.);
  let custom=mat.extra[0].x>.5;
  let tint=select(vec3f(.064,.136,.176),i.vertexColor.rgb*.242,custom);
  s.albedo=tint*(.896+.316*border);
  s.normal=normalize(i.normal);
  s.roughness=.074+.109*dust+.062*border+.024*frame.flags.x;
  s.metallic=.106;
  s.kind=2.;
  s.alpha=clamp(select(.191,i.finish.x,custom)*(1.-.327*frame.clock.y)
              +.243*power+.113*border+.068*dust,.029,.62);
  return s;
}
`;
