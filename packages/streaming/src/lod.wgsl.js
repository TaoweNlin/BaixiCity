// Two six-bit endpoints packed into the unused high bits of the draw-slot owner.
// Smooth LOD transitions share the same render targets and never sample scene colour.

export const packLOD = /* wgsl */`
fn stepsOf(portion:vec2f)->vec2u {
 return vec2u(clamp(portion,vec2f(0.),vec2f(1.))*63.+.5);
}
fn emptySpan(portion:vec2f)->bool {
 if(portion.y-portion.x>=.015874){return false;}
 let ends=stepsOf(portion);
 return ends.y<=ends.x;
}
fn ownership(parent:u32,portion:vec2f)->u32 {
 // Quantise the same endpoint on both sides, then complement the integer.
 // Rounding 1-t independently leaves a gap at exact half steps.
 let q=stepsOf(portion);
 return parent | (q.x<<26u) | ((63u-q.y)<<20u);
}
fn subrange(src:vec2f,nearWeight:f32,far:bool)->vec2f{
 let cut=mix(src.x,src.y,clamp(nearWeight,0.,1.));
 return select(vec2f(src.x,cut),vec2f(cut,src.y),far);
}
`;

export const screenOwnership = /* wgsl */`
fn outsideCoverage(p:vec2f,code:u32,phase:u32)->bool{
 if(code==0u){return false;}
 let first=f32(code>>6u)/63.;
 let last=f32(63u-(code&63u))/63.;
 // Stratify every 2x2 footprint independently. Adjacent variants always
 // test the exact same pixel. Scrambling removes diagonal screen-door bars.
 let pixel=vec2u(p);
 let pair=pixel>>vec2u(1u);
 var h=pair.x*1597334677u+pair.y*3812015801u;
 h=(h^(h>>16u))*2246822519u;
 h=(h^(h>>13u))*3266489917u;
 let rank=(((pixel.x^pixel.y)&1u)<<1u)|(pixel.y&1u);
 let key=(((rank^(h&3u))<<14u)|((h>>9u)&16383u))+phase;
 let grain=(f32(key&65535u)+.5)/65536.;
 return grain<first||grain>=last;
}
`;

export const sampleLOD = screenOwnership + /* wgsl */`
fn outOfLOD(p:vec2f,code:u32)->bool{
 if(code==0u){return false;}
 let phase=select(0u,(u32(frame.clock.w)&7u)*24576u,dot(frame.jitter.xy,frame.jitter.xy)>.0000001);
 return outsideCoverage(p,code,phase);
}
`;

export const selectLOD = /* wgsl */`
  var weight=world.extent.w;
  if((t.flags&16384u)!=0u){weight=items[t.first+index].tint.w;}
  var portion=vec2f(max(0.,-weight),select(1.,weight,weight>0.));
  if(world.extent.y<0.){portion*=-world.extent.y;}
  var shadowSkip=false;
  let groupTree=(t.flags&768u)!=0u;
  var treeDistance=d;
  if(groupTree){
    // Compute the same anchor for every tier, including trunk and crown.
    let v=items[t.first+index];
    let point=vec4f(0.,4.06,0.,1.);
    let hub=world.matrix*vec4f(dot(v.r0,point),dot(v.r1,point),dot(v.r2,point),1.);
    let distanceToEye=distance(hub.xyz,clips.eye.xyz);
    let legacy=(t.flags&1024u)!=0u;
    let sy=abs(v.r1.y);
    treeDistance=distanceToEye/clamp(sy,.797,1.221);
    let nearWeight=select(1.-smoothstep(clips.trees.x,clips.trees.y,treeDistance),0.,legacy||sy<=.43);
    if((t.flags&256u)!=0u){
      portion=subrange(portion,nearWeight,false);
      shadowSkip=nearWeight<.22;
    }else{
      var retained=1.-smoothstep(clips.forest.x,clips.forest.y,distanceToEye);
      if(legacy){retained*=max(clips.forest.z,smoothstep(213.,303.,distanceToEye));}
      var middle=1.-smoothstep(clips.trees.z,clips.trees.w,distanceToEye);
      if((t.flags&8192u)!=0u){
        let lens=min(1.39,sqrt(clips.forest.w));
        middle=1.-smoothstep(344.*lens,504.*lens,distanceToEye);
        // Mix in the relief from the full canopy field over a broad slope.
        // A tree-specific radius breaks up the visible contour at altitude.
        let reach=lens*clamp(.792+.079*sy,.893,1.065);
        retained=1.-smoothstep(985.*reach,1696.*reach,distanceToEye);
      }
      portion=subrange(portion,retained,false);
      portion=subrange(portion,nearWeight,true);
      portion=subrange(portion,middle,t.level==1u);
      shadowSkip=nearWeight>=.22||t.level!=0u||retained<.42;
    }
    if(emptySpan(portion)){continue;}
  }
  if(t.pad!=0u&&(t.flags&4096u)!=0u){
    let remaining=f32(t.pad&65535u)/65535.;
    let origin=f32(t.pad>>16u)*.25;
    let offset=distance(center.xz,clips.eye.xz)-origin;
    let lag=clamp(offset/(25.+.113*origin+r),-1.,1.);
    let keep=smoothstep(0.,1.,remaining-.941*lag*remaining*(1.-remaining));
    // Apply the same envelope to both halves of any running handoff.
    portion*=keep;
    if(groupTree){shadowSkip=shadowSkip||keep<.29;}
    if(emptySpan(portion)){continue;}
  }else if(t.pad!=0u){
    let near=f32(t.pad&65535u)*.25;
    let far=f32(t.pad>>16u)*.25;
    let invert=(t.flags&128u)!=0u;
    let metric=select(d,distance(center.xz,clips.eye.xz),(t.flags&2048u)!=0u)-min(r*.572,(far-near)*.351);
    let nearWeight=1.-smoothstep(near,far,metric);
    portion=subrange(portion,nearWeight,invert);
    if(emptySpan(portion)){continue;}
    // Tree cascades select one stable shell. All other ranges share
    // the same complementary endpoints in depth and colour.
    if(groupTree){shadowSkip=select((nearWeight < .22),(nearWeight >= .22),invert);}
  }
`;

// Stable metre-scale overlap band between adjacent vegetation LOD meshes.
// The shared coverage sample partitions the screen so canopies never brighten.
export const plantLOD = /* wgsl */`
    let endNear=nearBand+max(3.1,nearBand*.535);
    let endFar=farBand+max(7.7,farBand*.346);
    level=max(t.minLevel,select(select(0u,1u,dist>(nearBand+endNear)*.5),2u,dist>(farBand+endFar)*.5));
    var cut=1.;
    var other=false;
    if(t.level==0u){cut=1.-smoothstep(nearBand,endNear,dist);}
    if(t.level==1u){
       if(t.minLevel==0u&&dist<endNear){cut=1.-smoothstep(nearBand,endNear,dist);other=true;}
       else{cut=1.-smoothstep(farBand,endFar,dist);}
    }
    if(t.level==2u&&t.minLevel<2u){cut=1.-smoothstep(farBand,endFar,dist);other=true;}
    portion=subrange(portion,cut,other);
`;
