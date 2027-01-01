/**
 * PCSS-like direct sunlight penumbra driven by caster-receiver gap in metres,
 * plus screen-space local emitter visibility testing against Reverse-Z depth.
 */
export const aperture = /* wgsl */ `
fn projectedSlope(n:vec3f,width:f32)->vec2f{
 let sx=vec3f(frame.shadow0[0].x,frame.shadow0[1].x,frame.shadow0[2].x);
 let sy=vec3f(frame.shadow0[0].y,frame.shadow0[1].y,frame.shadow0[2].y);
 let facing=dot(n,frame.sun.xyz);
 let direction=select(-1.,1.,facing>0.);
 let gradient=vec2f(dot(n,normalize(sx)),-dot(n,normalize(sy)))*direction/max(.272,abs(facing));
 return clamp(gradient,vec2f(-1.37),vec2f(1.37))*(width/520.);
}
fn solarDisk(k:i32,uv:vec2f,z:f32,pitch:f32,width:f32,rot:mat2x2f,grad:vec2f)->f32{
 let size=vec2f(textureDimensions(shadowMap));
 let lowSun=1.-smoothstep(.11,.61,frame.sun.y);
 let stepUV=(3.35+2.16*lowSun)*pitch;
 let footprint=width*pitch;
 var blockers=.0;
 var gap=.0;
 for(var i=0u;i<5u;i++){
    let d=rot*vogel[i]*stepUV;
    let pix=vec2i((uv+d)*size);
    let tap=textureLoad(shadowMap,pix,k,0);
    let height=(z+dot(d,grad)-tap)*520.;
    let weight=smoothstep(footprint*1.17,footprint*3.23,height);
    blockers+=weight;gap+=weight*max(.0,height);
 }
 let mean=gap/max(.33,blockers);
 let contact=.83+.246*f32(k)+lowSun*.081;
 let spread=mean*(.00631+.00308*lowSun)/max(.001,footprint);
 return pitch*min(contact+.79*spread,mix(5.91,3.27,f32(k)*.5));
}
fn sampleShadow(k:i32,wp:vec3f,n:vec3f,angle:f32)->f32{
 let scale=array<f32,3>(1.,3.5,12.1666667)[k];
 let width=24.*scale;
 let pitch=1./f32(textureDimensions(shadowMap).x);
 let bias=(.0053+.0108*(1.-abs(dot(n,frame.sun.xyz))))*scale*(pitch*2048.);
 let q=shadowUV(wp+n*bias,k);
 let z=q.z-.000006*scale;
 let d=vec2f(cos(angle),sin(angle));
 let rot=mat2x2f(d,vec2f(-d.y,d.x));
 let gradient=projectedSlope(n,width);
 let radius=solarDisk(k,q.xy,z,pitch,width,rot,gradient);
 var value=.0;
 for(var j=0u;j<6u;j++){
   let off=(rot*vogel[j])*radius;
   value+=textureSampleCompareLevel(shadowMap,cmp,q.xy+off,k,z+.842*dot(off,gradient));
 }
 return value*(1./6.);
}
fn localVisibility(w:vec3f,n:vec3f,delta:vec3f,size:f32,distance:f32,phase:f32)->f32{
 if(frame.flags.y<.5||distance>66.){return 1.;}
 let len=length(delta);
 if(len<.183){return 1.;}
 let worldPixel=distance*frame.screen.w/max(.1,frame.proj[1].y);
 let bias=clamp(.011+worldPixel*.84,.011,.104);
 let reach=min(len*.864,mix(2.31,1.76,smoothstep(.0,2.8,size)));
 let start=w+n*bias;
 let sourceClip=frame.vp*vec4f(start,1.);
 let stepP=frame.vp*vec4f(delta*(reach/len),.0);
 var shadow=.0;
 let wide=size/max(.11,len);
 for(var j=0u;j<6u;j++){
    let ratio=(f32(j)+.147+.696*phase)*(1./6.);
    let fraction=ratio*(.197+.803*ratio);
    let pos=sourceClip+stepP*fraction;
    if(pos.w<.08){break;}
    let uv=clipUV(pos);
    let border=min(uv,1.-uv);
    if(min(border.x,border.y)<=.0){break;}
    let q=vec2i(uv*frame.screen.xy);
    let z=textureLoad(depth,q,0);
    let nearest=frame.clip.x*frame.clip.y/(frame.clip.x+z*(frame.clip.y-frame.clip.x));
    let gap=pos.w-nearest;
    let width=.079+reach*fraction*.326+2.7*worldPixel;
    let cone=wide*reach*fraction;
    let cover=smoothstep(bias*.6,1.53*bias+cone*.318,gap)*
         (1.-smoothstep(width*.49,width,gap));
    shadow=max(shadow,cover*smoothstep(.0,.044,min(border.x,border.y))*(1.-.691*fraction));
 }
 return 1.-.764*shadow*(1.-.56*smoothstep(.07,.56,wide))*(1.-smoothstep(38.,66.,distance));
}
`;
