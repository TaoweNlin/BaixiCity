/**
 * Photographic lens depth-of-field (signed circle of confusion) and film print
 * grading WGSL helpers, applied in linear HDR after temporal resolve.
 * Prevents in-focus silhouettes from bleeding into blurred backgrounds and
 * preserves bright disc highlights at night.
 */

export const lens = /* wgsl */ `
fn linearDepth(p:vec2i)->f32{
 let z=textureLoad(depth,p,0);
 return frame.clip.x*frame.clip.y/max(.000001,frame.clip.x+z*(frame.clip.y-frame.clip.x));
}
fn coc(z:f32)->f32{
 let f=frame.lens.x;
 let amount=frame.lens.y;
 let lensScale=clamp(1./max(.02,frame.invProj[1][1])* .38,.58,2.3);
 return clamp((1.-f/max(.031,z))*frame.screen.y*.0124*amount*lensScale,-27.,27.);
}
fn focusImage(p:vec2i)->vec3f{
 let center=crisp(p);
 if(frame.lens.y<.001){return center;}
 let z=linearDepth(p);
 let signedRadius=coc(z);
 let radius=abs(signedRadius);
 if(radius<.41){return center;}
 let rotation=hashScalar(floor(vec2f(p)*.5))*1.47;
 var arm=vec2f(cos(rotation),sin(rotation));
 let golden=mat2x2f(vec2f(-.7373689,.6754903),vec2f(-.6754903,-.7373689));
 var color=center*.358;
 var weights=.358;
 let taps=select(17,37,radius>4.);
 for(var i=0;i<taps;i++){
   arm=golden*arm;
   let r=sqrt((f32(i)+.5)/f32(taps))*radius;
   let ij=clamp(p+vec2i(round(arm*r)),vec2i(0),vec2i(frame.screen.xy)-1);
   let d=linearDepth(ij);
   let aperture=abs(coc(d));
   let front=smoothstep(.05,.432,z-d);
   let bg=smoothstep(.1,.743,d-z);
   let accept=1.-smoothstep(aperture+.637,aperture+2.634,r);
   var weight=mix(1.,accept,max(front,.55*bg));
   if(signedRadius>.0){weight*=1.-front*(1.-smoothstep(.033,1.66,aperture));}
   let col=sampleColor(ij);
   let l=dot(col,vec3f(.21,.72,.07));
   weight*=1.+.383*smoothstep(.616,2.04,l);
   color+=weight*col;weights+=weight;
 }
 return mix(center,color/weights,smoothstep(.44,1.67,radius));
}
fn filmPrint(color:vec3f)->vec3f{
 let mode=i32(round(frame.lens.w));
 if(mode==0){return color;}
 let l=dot(color,vec3f(.248,.665,.087));
 if(mode==1){
   let shadow=vec3f(.026,.061,.071)*pow(max(.0,1.-l),2.);
   return color*vec3f(1.026,.994,.951)+shadow;
 }
 if(mode==2){
   let deep=mix(color,vec3f(l),.141)*vec3f(.94,1.01,1.06);
   return deep+.031*vec3f(1.,.14,.55);
 }
 return vec3f(smoothstep(-.103,1.036,l))*vec3f(1.01,.998,.982)+vec3f(.011,.014,.017);
}
`;
