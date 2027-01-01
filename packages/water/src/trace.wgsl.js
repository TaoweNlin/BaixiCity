/**
 * Reverse-Z interval ray walk for hierarchical screen-space reflections.
 * Coordinates along the ray are affine in screen xy and device z.
 * Range level 0 spans 2x2 screen pixels; level -1 performs fine depth tests.
 */

export const traceSource = /* wgsl */ `
fn deviceMeters(z:f32)->f32{
 return frame.clip.x*frame.clip.y/(frame.clip.x+z*(frame.clip.y-frame.clip.x));
}
fn cellExit(q:vec2f,d:vec2f,cell:f32)->f32{
 let dir=select(vec2f(0.),vec2f(1.),d>=vec2f(0.));
 let next=(floor(q/cell)+dir)*cell;
 let s=select(vec2f(65535.),(next-q)/d,abs(d)>vec2f(.000001));
 return max(.004,min(s.x,s.y)+.006);
}
fn tracePath(point:vec3f,n:vec3f,dir:vec3f,rough:f32,pixelShift:f32,limit:i32,solid:bool)->vec4f{
 let eyeD=-(frame.view*vec4f(point,1.)).z;
 let slope=2.*frame.screen.w*eyeD/frame.proj[1].y;
 let push=max(.006,.72*slope);
 let start=point+n*push;
 let depthDir=-(frame.view*vec4f(dir,0.)).z;
 let polish=select(.0,1.-smoothstep(.154,.467,rough),solid);
 let reach=mix(111.,286.,polish);
 let maxRange=min(reach,max(12.+27.*polish,eyeD*6.7));
 var lengthLimit=maxRange;
 if(depthDir<-.01){lengthLimit=min(lengthLimit,max(.01,(eyeD-.13)/-depthDir));}
 let a=frame.vp*vec4f(start,1.);
 let b=frame.vp*vec4f(start+dir*lengthLimit,1.);
 if(min(a.w,b.w)<frame.clip.x){return vec4f(.0);}
 let p0=vec3f(clipUV(a)*frame.screen.xy,a.z/a.w);
 let p1=vec3f(clipUV(b)*frame.screen.xy,b.z/b.w);
 let range=p1-p0;
 let last=max(abs(range.x),abs(range.y));
 if(last<2.){return vec4f(.0);}
 let d=range/last;
 let maxMip=i32(textureNumLevels(intervals))-1;
 var mip=0;
 var t=1.47+pixelShift*.831;
 let minTravel=push*1.53;
 var hit=vec4f(.0);
 var met=.0;var pushZ=.0;var moved=true;
 for(var iter=0;iter<63;iter++){
   if(iter>=limit||t>=last){break;}
   let p=p0+t*d;
   if(any(p.xy<=vec2f(0.))||any(p.xy>=frame.screen.xy)||p.z<=.0||p.z>=1.){break;}
   let cell=f32(1u<<u32(mip+1));
   let dt=cellExit(p.xy,d.xy,cell);
   let end=p.z+min(last-t,dt)*d.z;
   let zNear=max(p.z,end);let zFar=min(p.z,end);
   var bounds=vec2f(.0);
   if(mip<0){
     bounds=vec2f(readFineDepth(vec2i(p.xy)));
   }else{
     let uv=min(textureDimensions(intervals,mip)-1u,vec2u(p.xy/cell));
     bounds=textureLoad(intervals,uv,mip).rg;
   }
   // A descent to a finer mip retains the same ray parameter.
   if(moved){
   met=clamp(deviceMeters(p.z),.001,222.);
   let thickness=.071+min(1.184,.0136*met+.0032*rough*t);
   pushZ=thickness*frame.clip.x/(met*met);
   moved=false;}
   let inCell=(zFar<bounds.x)&&(zNear>bounds.y-pushZ);
   if(inCell){
    if(mip>-1){mip--;continue;}
    // Find the subpixel crossing on the fine interval, keeping the
    // original receiver footprint for the dedicated water resolve.
    var within=.0;
    if(solid&&abs(d.z)>1.e-10){within=clamp((bounds.x-p.z)/d.z,.0,max(.0,min(dt-.008,last-t)));}
    let uv=(p.xy+d.xy*within)*frame.screen.zw;
    let hitWorld=unproject(uv,bounds.x);
    let rayDistance=distance(hitWorld,point);
    let facing=dot(readFineNormal(vec2i(p.xy)),-dir);
    let outward=dot(n,hitWorld-point);
    if(rayDistance>minTravel&&outward>push*.62&&facing>-.047&&t>2.){
      let edgeDistance=min(uv,1.-uv);
      let guard=smoothstep(.003,.066,min(edgeDistance.x,edgeDistance.y));
      let facingConfidence=smoothstep(-.116,.26,facing);
      let travelConfidence=(1.-smoothstep(mix(63.,158.,polish),reach,rayDistance));
      let agree=1.-smoothstep(.411,1.0,max(.0,(bounds.x-zNear)/max(.000000001,pushZ)));
      let weight=guard*facingConfidence*travelConfidence*mix(.201,1.,agree)*smoothstep(minTravel,4.1*push+.028,rayDistance);
      let cone=rayDistance*.5*frame.proj[1].y*frame.screen.y/max(.1,met);
      hit=vec4f(uv,select(t,max(t,.84*cone),solid),weight);
      if(weight>.002){break;}
    }else if(solid&&t>4.&&rayDistance>minTravel&&outward>push&&facing<-.15){
      // The back of the first occupied surface cannot reveal a bright
      // sign farther along the ray. Leave the gap to the world cache.
      break;
    }
   }
   t+=dt;
   moved=true;
   mip=min(mip+1,min(5,maxMip));
 }
 return hit;
}
fn rayTrace(point:vec3f,n:vec3f,dir:vec3f,rough:f32,pixelShift:f32,limit:i32)->vec4f{
 return tracePath(point,n,dir,rough,pixelShift,limit,true);
}
fn lodFromRay(rayLen:f32,perceptual:f32)->f32{
 return clamp(log2(max(1.,rayLen*(.163*perceptual*perceptual+.0011))),0.,5.);
}
`;
