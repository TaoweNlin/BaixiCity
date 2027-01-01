// Local charts use metres from the actual cap and return. The roof
// furniture is geometric; these are the smaller mounting pads, service
// lanes, drains, grilles and sun collectors that sit between it.
export const roofServices = /* wgsl */ `
fn coverLine(value:f32,width:f32,foot:f32)->f32{
 return (1.-smoothstep(max(.0,width-foot*.55),width+foot*.61,abs(value)))*
             min(1.,width*1.87/max(.0001,foot));
}
fn facilities(i:SurfaceIn,raw:Surface,px:f32)->Surface{
 var s=raw;
 let plant=i.uv.y< -1.128;
 let wh=select(-i.finish.zw,vec2f(select(i.dim.x,i.dim.z,abs(i.localNormal.x)>.54),i.dim.y),plant);
 let metric=select(i.finish.xy,i.finish.xy*wh,plant);
 let a=clamp(metric/max(wh,vec2f(.01)),vec2f(0.),vec2f(1.));
 let d=distance(frame.eye.xyz,i.world);
 let fit=1.-smoothstep(.284,2.581,px);
 let edge=min(metric,wh-metric);
 let border=1.-smoothstep(.073,.432,min(edge.x,edge.y));
 let slice=fract((i.world.y+.15)/3.62);
 let inward=1.-smoothstep(.12,.34,min(edge.x,edge.y));
 let warm=vec3f(.741,.694,.607);
 let pale=vec3f(.564,.667,.697);
 let cobalt=vec3f(.019,.039,.068);
 let fin=vec3f(.084,.113,.148);
 let u=vec3f(i.normal.z,0.,-i.normal.x);
 let p=metric*vec2f(.891,.163);
 let deck=clamp(.673+.268*raw.albedo.b+.211*raw.albedo.g,.65,.95);
 let code=hashScalar(floor(wh*1.97));
 let seed=fract(code*31.71);
 let wet=frame.flags.x*.26;
 let panel=abs(fract(p)-.5);
 let join=coverLine(.5-panel.x,.021,px*.891)+coverLine(.5-panel.y,.013,px*.163);
 let fold=coverLine(.5-abs(fract(metric.x*3.76)-.5),.21,px*3.76);
 let tone=mix(raw.albedo,pale,.191);
 if(plant){
    let gap=1.-smoothstep(.391,.429,max(abs(a.x-.5),abs(a.y-.51)*1.274));
    let blade=coverLine(.5-abs(fract(metric.y/.351)-.5),.183,px/.351);
    let bar=coverLine(.5-abs(fract(metric.x/2.37)-.5),.036,px/2.37);
    let louver=mix(cobalt,mix(fin,pale,.292),clamp(.21+.631*blade+.442*bar,0.,1.));
    s.albedo=mix(tone,louver,gap*(.582+.374*fit))*(1.-.318*border-.11*join*fit);
    s.metallic=.34;s.roughness=.521-wet*.417;s.ao=.942-.286*gap;
    return s;
 }
 // Service shafts: a repeated stair reveal, framed metal heat registers,
 // recessed side return and downpipes. Do not mirror a blank concrete wall.
 let sign=select(1.,-1.,seed>.5);
 let crossAxis=(a.x-.5)*sign;
 let opening=1.-smoothstep(.093,.121,abs(crossAxis-.159));
 let head=1.-smoothstep(.234,.315,abs(slice-.565));
 let window=opening*mix(head,.598,1.-fit)*smoothstep(3.,6.,wh.x);
 let stripe=1.-smoothstep(.051,.069,abs(crossAxis+.273));
 let piped=coverLine((crossAxis+.361)*wh.x,.157,px);
 let grate=coverLine(abs(fract(metric.y*2.91)-.5),.163,2.91*px);
 let groove=coverLine((slice-.071)*3.62,.116,px);
 let sill=coverLine((slice-.231)*3.62,.078,px)*opening;
 let backing=mix(cobalt,vec3f(.118,.183,.254),.241+.621*slice);
 let bars=mix(fin,vec3f(.384,.452,.483),.14+.443*grate);
 var body=mix(tone,mix(warm,pale,seed),.269);
 body*=deck*(.937-.116*join*fit-.09*groove-.135*fold+.106*seed);
 body=mix(body,bars,stripe*.833);
 body=mix(body,backing,window*.946);
 body=mix(body,pale,clamp(.727*piped+.9*sill,0.,1.));
 s.albedo=body*(1.-.272*inward);
 s.normal=normalize(i.normal+u*(.049*join-.074*fold+.169*piped)*fit);
 s.ao=.927-.218*window-.118*stripe;
 s.metallic=.062+.416*stripe+.211*window;
 s.roughness=.696-.233*stripe-.427*window-.211*wet;
 s.kind=12.;
 let occupied=smoothstep(.677,.874,hashScalar(vec2f(floor(i.world.y/3.62),code)));
 s.emission=window*vec3f(.593,.548,.348)*occupied*frame.clock.y*.492;
 return s;
}
fn roofPlan(i:SurfaceIn,raw:Surface,px:f32)->Surface{
 let size=-i.finish.zw;
 if(min(size.x,size.y)<7.1||px>2.34||i.normal.y<.868){return raw;}
 var s=raw;
 let p=i.finish.xy;
 let turn=fract(dot(size,vec2f(.386,.273))+.131*i.world.y);
 let local=(p-size*.5)*select(vec2f(1.),vec2f(-1.,1.),turn>.53);
 let edge=size*.5-abs(local);
 let inside=min(edge.x,edge.y);
 let unit=clamp(size*vec2f(.067,.081),vec2f(1.426,1.336),vec2f(3.74,3.23));
 let rim=coverLine(inside-.867,.411,px);
 let drain=coverLine(inside-.379,.091,px);
 let stripe=coverLine(inside-1.367,.089,px);
 let safetyLine=stripe*smoothstep(.32,.73,fract((local.x+local.y)*.271));
 let service=coverLine(local.x+.027*size.x,.433,px);
 let seam=coverLine(abs(local.y)-size.y*.259,.277,px);
 let fill=1.-smoothstep(.683,2.34,px);
 let red=vec3f(.386,.164,.076);
 let off=vec3f(.401,.436,.424);
 let steel=vec3f(.143,.199,.237);
 let paving=mix(vec3f(.119,.159,.198),vec3f(.327,.346,.309),turn);
 let surface=mix(s.albedo,paving,.342);
 let laneColour=mix(off,steel,.287);
 let guards=smoothstep(1.276,2.279,inside);
 let duct=max(seam,service)*guards;
 let shade=coverLine(local.x+.027*size.x+.542,.342,px)*guards;
 s.albedo=mix(surface*(1.-.31*shade-.421*drain),laneColour,(.434*rim+.68*duct)*fill);
 s.albedo+=safetyLine*vec3f(.411,.235,.034);
 s.ao*=1.-.315*(1.-smoothstep(.191,1.436,inside));
 // Subdivided PV strings, vent banks or shallow planting. Keep a clear
 // service lane along the edge. No extra overlaid quads or Z fighting.
 let dims=abs(size);
 let padP=(local-vec2f(.251*size.x,-.172*size.y));
 let extent=vec2f(.163,.209)*dims;
 let fade=1.-smoothstep(-.024,.33+px,max(abs(padP.x)-extent.x,abs(padP.y)-extent.y));
 let field=padP/unit;
 let edgeUV=abs(fract(field)-.5);
 let border=max(edgeUV.x,edgeUV.y);
 let clarity=1.-smoothstep(.08,.891,px);
 let panel=mix(.837,1.-smoothstep(.407,.481,border),clarity);
 let lift=guards*fade*fill;
 let warmth=hashScalar(floor(field)+turn);
 if(lift>.004){
   if(turn<.325){
      let neck=length(edgeUV);
      let duct=1.-smoothstep(.334,.391,neck);
      let fan=1.-smoothstep(.041,.081,abs(neck-.27));
      let tongue=sin(atan2(edgeUV.x+.00001,edgeUV.y)*16.+neck*8.);
      let metal=mix(vec3f(.029,.051,.074),off,.078+.127*tongue+.327*fan);
      s.albedo=mix(s.albedo,mix(steel,mix(off,metal,duct*clarity),panel),lift);
      s.roughness=mix(s.roughness,.371,lift);
   }else if(turn<.688){
      let hair=coverLine(.5-abs(fract(field.x*6.)-.5),.048,px*6./unit.x);
      let pane=mix(vec3f(.021,.043,.08),vec3f(.081,.212,.316),warmth);
      s.albedo=mix(s.albedo,mix(steel,pane+hair*vec3f(.119,.163,.211),panel),lift);
      s.roughness=mix(s.roughness,.162,lift*panel);
      s.metallic=mix(s.metallic,.36,lift);
      s.normal=normalize(s.normal+vec3f(.11,.0,.243)*lift*panel);
   }else{
      let plot=mix(vec3f(.038,.105,.069),vec3f(.187,.264,.074),warmth);
      s.albedo=mix(s.albedo,mix(red,plot,panel),lift*.832);
   }
 }
 return s;
}
`;
