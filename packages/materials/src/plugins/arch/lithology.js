// Bake a periodic fractured rock surface. Source data is entirely
// procedural. Two oblique joint families break down into a hierarchy of
// split slabs, blunt corners, sediment and granular inclusions.
export const blockField = /* wgsl */ `
@group(0) @binding(0) var mineral:texture_storage_2d<rgba8unorm,write>;
// Distance to the nearest fracture, internal facet direction and strata.
// The metric is a near-orthogonal grain, as opposed to round bubbles.
fn joints(p:vec2f,period:vec2i,seed:u32)->vec4f{
 let q=p*vec2f(period);
 let cell=vec2i(floor(q));let t=fract(q);
 var a=6.;var b=6.;var face=vec2f(0.);var age=0.;
 for(var v=-1;v<=1;v++){
   for(var u=-1;u<=1;u++){
      let pos=(cell+vec2i(u,v)+period*16)%period;
      let r=noiseU(pos,383,seed);
      let s=noiseU(pos,383,seed+67u);
      let d=vec2f(f32(u),f32(v))-t+.13+.74*vec2f(r,s);
      let skew=d.x*(s-.5)*.274;
      let metric=max(abs(d.x+d.y*.232),abs(d.y+skew))+.186*length(d);
      if(metric<a){
        b=a;a=metric;age=noiseU(pos,383,seed+15u);
        face=d;
      }else{b=min(b,metric);}
   }
 }
 return vec4f(b-a,age,face);
}
@compute @workgroup_size(8,8)
fn erode(@builtin(global_invocation_id) gid:vec3u){
 let dim=textureDimensions(mineral);
 let pt=gid.xy;
 if(any(pt>=dim)){return;}
 let uv=(vec2f(pt)+.5)/vec2f(dim);
 let a=cloud(uv,4,917u);let b=cloud(uv,11,471u);
 let c=cloud(uv,24,103u);let f=cloud(uv,55,34u);
 let g=cloud(uv,137,81u);let h=cloud(uv,319,382u);
 let grit=noiseU(vec2i(pt),i32(dim.x),1359u);
 let stone=uv+vec2f((a-.5)*.034+.005*(c-.5),(b-.5)*.018+.002*(f-.5));
 let weathered=stone+vec2f(g-.5,f-.5)*.0029+vec2f(h-.5,grit-.5)*.00077;
 let large=joints(weathered,vec2i(5,7),1367u);
 let split=joints(vec2f(weathered.x-weathered.y,weathered.x+weathered.y),vec2i(7,13),983u);
 let chips=joints(uv+.007*vec2f(b,f),vec2i(26,49),558u);
 let rubble=pebble(uv+.0014*vec2f(f,h),106);
 let basin=clamp(.448*a+.196*b+.214*c+.142*split.y,0.,1.);
 let aggregate=(.178*g+.137*h+.124*grit+.171*f+.39*c);
 let erosion=.514+.711*basin;
 let fault=1.-smoothstep(.005,.177*erosion,large.x);
 let spread=1.-smoothstep(.008,.227,split.x);
 let flake=1.-smoothstep(.0,.146,chips.x);
 let crack=1.-smoothstep(.003,.036,large.x);
 let trace=1.-smoothstep(.0,.022,split.x);
 let heel=large.z*(large.y-.468)+large.w*(b-.613);
 let sheet=smoothstep(.12,.712,abs(split.w*.837+split.z*.566));
 let side=.567-.231*sheet+.164*heel+.139*(large.y-.5)+.18*(split.y-.5);
 let shelf=mix(.362,side,smoothstep(.0,.165,large.x));
 let dull=smoothstep(.26,.72,.517*c+.316*f+.167*h);
 let flecks=(.2+g)*(.04*(rubble.z-.5)+.017*(rubble.w-.5));
 let pores=.067*(1.-smoothstep(.0,.296,rubble.y))*(.5+rubble.w);
 let bite=(.108*fault+.056*crack+.046*trace+.073*spread+.034*flake)*(.511+.713*dull);
 let fractures=clamp(.507*fault+.358*spread+.482*crack+.166*flake+.32*trace,0.,1.);
 // Mineral veins occupy the shoulders of older joints. The open crack
 // remains recessed. Flakes on its upper lip catch the same light as
 // their height, without introducing a second, unrelated noise field.
 let vein=smoothstep(.014,.063,large.x)*(1.-smoothstep(.064,.108,large.x))*smoothstep(.38,.693,basin);
 let inclusion=smoothstep(.478,.731,rubble.z)*smoothstep(.037,.196,rubble.x)*(1.-fractures);
 let growth=.019*vein+.027*inclusion;
 let relief=clamp(shelf+.127*(a-.5)+.094*(aggregate-.5)+.053*(chips.y-.5)+.044*(g-.5)+.012*(grit-.5)+.419*flecks-.146*pores-bite+growth,.014,.991);
 let brightness=.421+.281*(aggregate-.5)+.24*(large.y-.5)+.191*(relief-.5)+.154*(chips.y-.5)+.092*(h-.5)+.049*(grit-.5)-.226*fractures+flecks-pores+.077*vein+.051*inclusion;
 let iron=.423*a+.155*f+.129*chips.y+.19*large.y+.103*g+.075*vein;
 let open=.946-.457*fractures-.125*flake-.072*spread-.382*pores;
 textureStore(mineral,pt,vec4f(relief,brightness,iron,open));
}`;

export const stoneNormal = /* wgsl */ `
@group(0) @binding(0) var slab:texture_2d<f32>;
@group(0) @binding(1) var relief:texture_storage_2d<rgba8unorm,write>;
fn level(p:vec2i)->f32{
 let size=vec2i(textureDimensions(slab));
 return textureLoad(slab,(p+size)%size,0).r;
}
@compute @workgroup_size(8,8)
fn reliefField(@builtin(global_invocation_id) gid:vec3u){
 let p=vec2i(gid.xy);
 if(any(p>=vec2i(textureDimensions(slab)))){return;}
 let x=vec2i(1,0);let y=vec2i(0,1);
 let v=textureLoad(slab,p,0);
 let n0=level(p-x);let n1=level(p+x);
 let n2=level(p-y);let n3=level(p+y);
 let detail=vec2f(n0-n1,n2-n3);
 let middle=vec2f(level(p-x*3)-level(p+x*3),level(p-y*3)-level(p+y*3));
 let size=f32(textureDimensions(slab).x);
 let slope=(5.57*detail+2.446*middle)*size/1024.;
 let N=normalize(vec3f(slope,1.));
 let edge=.25*(n0+n1+n2+n3)-v.x;
 let broad=(level(p+12*x)+level(p-12*x)+level(p+12*y)+level(p-12*y))*.25-v.x;
 let occlusion=clamp(v.a-.382*max(.0,broad*4.)-.31*smoothstep(.012,.106,edge),.137,1.);
 let weathered=clamp((.901-v.a)*1.37,0.,1.);
 let exposed=smoothstep(.5,.781,v.y)*N.z*(1.-weathered);
 let rough=clamp(.507+.372*(1.-v.y)+.096*weathered+.079*abs(edge)-.063*exposed+.057*(1.-N.z),.326,.991);
 textureStore(relief,p,vec4f(.5+.5*N.xy,occlusion,rough));
}`;
