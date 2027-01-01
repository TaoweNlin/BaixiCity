import { metricWGSL } from './recipes.js';

/**
 * Compute shader that evaluates periodic procedural PBR recipes at texel centres.
 * Each 8x8 workgroup supplies its own wrapped halo across tile borders so height,
 * wear, occlusion, and albedo refer to the same individual grains.
 */
export const buildCode = metricWGSL + /* wgsl */`
struct Controls { seed:u32, relief:f32, wear:f32, contrast:f32, }
@group(0) @binding(0) var<uniform> control:Controls;
@group(0) @binding(1) var toneOut:texture_storage_2d_array<rgba8unorm,write>;
@group(0) @binding(2) var detailOut:texture_storage_2d_array<rgba8unorm,write>;
struct Coat { tone:vec4f, wear:f32, cavity:f32, }
var<workgroup> rim:array<f32,100>;
var<private> salt:u32;
var<private> resolution:i32;

fn roll(p:vec2i,n:vec2i,code:u32)->f32{
  let q=vec2u((p%n+n)%n);
  var x=q.x*19349663u+q.y*73856093u+code*83492791u+salt;
  x=(x^(x>>16u))*2146121005u;
  x=(x^(x>>15u))*2221713035u;
  return f32(x^(x>>16u))*(1./4294967296.);
}

fn cloud(p:vec2f,period:vec2i,code:u32)->f32{
  let n=min(period,vec2i(resolution/2));
  let x=p*vec2f(n);
  let k=vec2i(floor(x));
  let f=fract(x);
  let t=f*f*f*(f*(f*6.-15.)+10.);
  let a=mix(roll(k,n,code),roll(k+vec2i(1,0),n,code),t.x);
  let b=mix(roll(k+vec2i(0,1),n,code),roll(k+1,n,code),t.x);
  return mix(a,b,t.y)-.5;
}

// Distances to a cell edge and centre, and a value constant on each chip.
fn pieces(uv:vec2f,count:vec2i)->vec3f{
  let n=min(count,vec2i(resolution/4));
  let v=uv*vec2f(n);
  let cell=vec2i(floor(v));
  var first=8.;var second=8.;var face=.0;
  for(var j=-1;j<=1;j++){
    for(var i=-1;i<=1;i++){
      let k=cell+vec2i(i,j);
      let o=vec2f(k)-v+.096+.808*vec2f(roll(k,n,321u),roll(k,n,338u));
      let d=dot(o,o);
      if(d<first){second=first;first=d;face=roll(k,n,31u)-.5;}
      else{second=min(d,second);}
    }
  }
  return vec3f(sqrt(second)-sqrt(first),sqrt(first),face);
}

fn line(x:f32,halfWidth:f32)->f32{
  return 1.-smoothstep(halfWidth*.453,halfWidth,abs(fract(x+.5)-.5));
}

fn paint(coord:vec2i,id:u32)->Coat{
  let dim=vec2i(resolution);
  let wrap=(coord+dim)%dim;
  let uv=(vec2f(wrap)+.5)/f32(resolution);
  let broad=cloud(uv,vec2i(4,5),29u);
  let mid=cloud(uv,vec2i(17,21),57u);
  let fine=cloud(uv,vec2i(81,97),105u);
  let grit=roll(wrap,dim,801u)-.5;
  var l=.0;var c=.0;var r=.0;var h=.0;var wear=.0;var pit=.0;
  switch id {
    case 0u: {
      // Exposed stone flashes against a dark, porous asphalt binder.
      let q=pieces(uv+vec2f(mid,fine)*.0023,vec2i(33));
      let chip=smoothstep(.008,.234,q.x)*(1.-smoothstep(.258,.674,q.y));
      pit=(1.-chip)*smoothstep(.196,.459,.628*grit+.52*fine);
      wear=chip*smoothstep(-.31,.44,q.z+.477*broad);
      l=.27*(chip-.28)+q.z*chip*.38+.13*grit+.15*broad-.38*pit;
      c=.297*q.z+.21*mid;r=.129-.315*wear+.167*pit+.067*grit;
      h=.396*(chip-.34)+.18*q.z*chip+.134*grit+.11*mid-.38*pit;
    }
    case 1u: {
      // Four 36 cm fired tiles across. The edge bevel meets recessed grout.
      let at=uv*4.;
      let edge=min(fract(at),1.-fract(at));
      let bead=min(edge.x,edge.y);
      let joint=1.-smoothstep(.004,.019,bead);
      let face=roll(vec2i(floor(at)),vec2i(4),118u)-.5;
      wear=(1.-smoothstep(.014,.064,bead))*(.63+.47*fine);
      pit=joint*(.54+.37*grit);
      l=.129*face-.24*joint+.076*broad+.034*fine;
      c=.17*face-.071*joint+.073*mid;r=-.072+.358*joint+.118*wear+.043*mid;
      h=.114-.481*(1.-smoothstep(.003,.043,bead))+.051*face+.053*mid+.022*grit;
    }
    case 2u: {
      // Formed concrete. Pinholes collect in small connected groups.
      let pour=cloud(uv,vec2i(3,29),319u);
      pit=smoothstep(.231,.465,.48*fine+.774*grit+.329*mid);
      wear=smoothstep(.043,.378,broad+.35*pour)*(.73+.25*grit);
      l=.239*broad+.128*pour+.076*fine-.352*pit+.067*grit;
      c=.183*mid+.151*pour;r=.068+.119*fine+.178*pit-.094*wear;
      h=.092*broad+.097*mid+.076*fine-.359*pit+.038*grit;
    }
    case 3u: {
      // Folded panels, returned flanges and recessed fixings.
      let at=uv*vec2f(3.,6.);
      let edge=min(fract(at),1.-fract(at));
      let distanceToEdge=min(edge.x*2.,edge.y);
      let seam=1.-smoothstep(.006,.031,distanceToEdge);
      let bevel=1.-smoothstep(.015,.065,distanceToEdge);
      let stud=1.-smoothstep(.024,.049,length((edge-vec2f(.067,.12))*vec2f(2.,1.)));
      let face=roll(vec2i(floor(at)),vec2i(3,6),739u)-.5;
      pit=.639*seam+.181*stud;wear=bevel*(.391+.67*mid)+.36*stud;
      l=.141*face-.279*seam+.111*stud+.051*broad+.031*fine;
      c=.081*face+.113*wear;r=-.057+.244*seam+.109*mid+.117*wear;
      h=.091*face+.038*mid-.382*bevel-.109*seam+.083*stud;
    }
    case 4u: {
      let brushed=cloud(uv,vec2i(6,117),395u);
      let cut=line(uv.y*31.+broad*.142,.053)*smoothstep(-.131,.314,mid);
      wear=smoothstep(.02,.395,.473*mid+broad)*.56+.51*cut;
      pit=.334*cut;
      l=.217*brushed+.06*grit+.077*broad-.121*cut;
      c=.23*wear-.062*mid;r=-.157+.126*brushed+.167*wear;
      h=.213*brushed+.068*fine+.086*grit-.173*cut;
    }
    case 5u: {
      let twist=cloud(uv,vec2i(9,4),93u);
      let strip=uv+vec2f(.069*twist+.019*mid,.036*broad);
      let q=pieces(strip,vec2i(17,5));
      let fibre=cloud(strip,vec2i(96,15),199u);
      let ridge=smoothstep(.024,.247,q.x+.061*fine);
      pit=(1.-ridge)*(.673+.247*mid);
      wear=ridge*smoothstep(-.037,.397,twist+fibre*.347);
      l=.267*(ridge-.54)+.279*fibre-.194*pit+.113*q.z;
      c=.199*mid+.163*ridge;r=.106+.14*pit-.105*wear;
      h=.431*(ridge-.52)+.15*q.z+.169*fibre+.112*mid;
    }
    case 6u: {
      let x=abs(uv.x-.5);
      let midrib=1.-smoothstep(.003,.038,x);
      let stem=uv.y*11.-x*4.72-x*x*2.34+.15*mid;
      let branch=line(stem,.105)*(1.-smoothstep(.282,.491,x));
      let fineVeins=line(stem*3.+broad,.155)*.163*(1.-smoothstep(.43,.5,x));
      let vein=.642*midrib+.361*branch+fineVeins;
      wear=smoothstep(.17,.46,broad+.377*mid)*.477;
      l=.273*vein+.177*broad+.107*mid+.036*grit;
      c=.211*vein+.196*wear;r=-.081+.124*vein+.156*wear+.075*mid;
      h=.481*vein+.097*mid+.049*fine-.047;
    }
    case 7u: {
      // Alternating warp and weft, with an even number of repeats.
      let count=min(32.,f32(resolution)/8.);
      let tex=uv*count;
      let yarn=sin(3.141592654*fract(tex));
      let wave=cos(3.141592654*tex);
      let crossOver=(1.+wave.x*wave.y)*.5;
      let layer=mix(yarn.x,yarn.y,crossOver);
      pit=(1.-yarn.x)*(1.-yarn.y);
      wear=smoothstep(.117,.453,.39*mid+.77*grit)*layer;
      l=.21*(layer-.57)-.169*pit+.094*grit+.054*broad;
      c=.104*(crossOver-.5);r=.088+.076*grit+.167*pit;
      h=.481*(layer-.55)-.114*pit+.073*grit;
    }
    case 8u: {
      let q=pieces(uv+vec2f(mid,broad)*.007,vec2i(23,27));
      pit=1.-smoothstep(.009,.183,q.x+.021*fine);
      let raised=1.-smoothstep(.038,.75,q.y);
      wear=raised*smoothstep(-.142,.337,broad+.38*q.z);
      l=.137*q.z-.171*pit+.132*wear+.072*mid+.052*grit;
      c=.163*wear-.091*pit;r=.077*mid+.138*pit-.144*wear;
      h=.286*(raised-.416)-.213*pit+.108*fine+.091*q.z;
    }
    case 10u: {
      // Exposed aggregate. Each grain has a cut face, a narrow dull rim
      // and a shallow binder recess. Light feldspar and dark mica follow
      // the same height and slope, including across the repeat boundary.
      let grain=pieces(uv+vec2f(mid,fine)*.0061,vec2i(34,39));
      let face=smoothstep(.021,.211,grain.x)*(1.-smoothstep(.379,.779,grain.y));
      let flake=smoothstep(.18,.447,grain.z+.12*mid);
      let rim=(1.-smoothstep(.01,.157,grain.x))*(.65+.402*mid);
      let salt=smoothstep(.344,.488,grit+.21*fine);
      pit=smoothstep(.234,.552,-mid*.63-grit*.79+.24*rim)*(1.-face*.82);
      wear=clamp(face*(.44+.42*flake)+salt*.29,0.,1.);
      l=(grain.z*face*.91+.26*salt-.071)+.141*fine+.137*grit-.25*pit+.053*broad;
      c=.36*grain.z*face+.213*mid-.124*rim;
      h=.298*(face-.378)+.093*flake*face+.132*grit-.087*rim+.056*mid-.354*pit;
      r=.103-.313*wear+.181*pit+.053*grit;
    }
    case 11u: {
      // Weather skin. Porous deposits and iron bloom accumulate along
      // an irregular boundary. A folded noise field forms quiet veins;
      // no screen-space randomness enters the runtime material.
      let drift=cloud(uv,vec2i(3,2),871u);
      let warp=uv+vec2f(broad,drift)*.056+vec2f(mid,fine)*.0067;
      let bank=cloud(warp,vec2i(8,6),681u);
      let worn=cloud(warp,vec2i(26,17),70u);
      let edge=abs(bank+.197*worn+.086*fine-.099);
      let vein=(1.-smoothstep(.003,.032,edge))*smoothstep(-.19,.247,drift+.374*mid);
      let deposit=clamp(.481+.72*broad+.61*bank+.31*mid+.191*worn+.16*fine,0.,1.);
      pit=vein*.82+smoothstep(.271,.529,fine+.251*grit)*.19;
      wear=deposit;
      l=.215*bank+.271*broad+.13*mid+.107*fine-.19*vein+.071*worn;
      c=.436*drift+.267*worn+.159*bank+.113*vein;
      h=.46*(deposit-.5)+.184*worn+.117*fine+.078*grit-.261*vein;
      r=.229*(deposit-.46)+.157*mid+.123*vein+.061*worn;
    }
    default: {
      let rib=line(uv.x*13.+.092*broad,.138);
      let scuff=cloud(uv,vec2i(7,91),631u);
      wear=smoothstep(.097,.479,mid+.547*scuff)*(.844-.297*rib);
      pit=.591*rib+.191*smoothstep(.131,.491,grit);
      l=.101*broad+.054*grit-.114*rib+.159*wear;
      c=-.079*mid;r=.089-.172*wear+.074*rib+.069*grit;
      h=.059-.263*rib+.115*scuff+.073*fine+.049*grit;
    }
  }
  let channels=vec4f(l*control.contrast,c*control.contrast,r,h);
  return Coat(clamp(128./255.+channels,vec4f(0.),vec4f(1.)),clamp(wear*control.wear,.0,1.),pit);
}

@compute @workgroup_size(8,8)
fn work(@builtin(global_invocation_id) gid:vec3u,@builtin(local_invocation_id) tid:vec3u){
  salt=control.seed+gid.z*2654435761u;
  resolution=i32(textureDimensions(toneOut).x);
  let xy=vec2i(gid.xy);
  let k=(tid.y+1u)*10u+tid.x+1u;
  var value:Coat;
  // Interior first, then 32 consecutive lanes evaluate the halo. Keep
  // one call site for the recipe switch in the driver's generated code.
  for(var lane=tid.y*8u+tid.x;lane<96u;lane+=64u){
    var sampleAt=xy;
    var dst=k;
    if(lane>=64u){
      let i=i32(lane&7u);
      let off=array<vec2i,4>(vec2i(-1,i),vec2i(8,i),vec2i(i,-1),vec2i(i,8))[(lane-64u)>>3u];
      sampleAt=xy-vec2i(tid.xy)+off;
      dst=u32((off.y+1)*10+off.x+1);
    }
    let sampleValue=paint(sampleAt,gid.z);
    rim[dst]=sampleValue.tone.a;
    if(lane<64u){value=sampleValue;}
  }
  workgroupBarrier();
  let metric=afPbrMetric[gid.z];
  let grad=vec2f(rim[k-1u]-rim[k+1u],rim[k-10u]-rim[k+10u]);
  let slope=grad*metric.z*f32(resolution)*(.5*control.relief)/metric.xy;
  let n=normalize(vec3f(slope,1.));
  let hollow=max(.0,(rim[k-1u]+rim[k+1u]+rim[k-10u]+rim[k+10u])*.25-value.tone.a);
  let ao=clamp(1.-.312*value.cavity-.647*hollow,.348,1.);
  textureStore(toneOut,xy,gid.z,value.tone);
  textureStore(detailOut,xy,gid.z,vec4f((128.+127.*n.xy)/255.,ao,value.wear));
}
`;

/**
 * Slope-variance mip prefilter compute shader.
 * Preserves average linear pigment, height, wear and AO while folding
 * lost normal variance into the microfacet roughness lobe.
 */
export const filterCode = /* wgsl */`
@group(0) @binding(0) var toneIn:texture_2d_array<f32>;
@group(0) @binding(1) var detailIn:texture_2d_array<f32>;
@group(0) @binding(2) var toneOut:texture_storage_2d_array<rgba8unorm,write>;
@group(0) @binding(3) var detailOut:texture_storage_2d_array<rgba8unorm,write>;

@compute @workgroup_size(8,8)
fn work(@builtin(global_invocation_id) gid:vec3u){
  if(any(gid.xy>=textureDimensions(toneOut))){return;}
  var channels=vec4f(.0);var normal=vec3f(.0);var mask=vec2f(.0);
  for(var j=0;j<4;j++){
    let xy=vec2i(gid.xy)*2+vec2i(j&1,j>>1u);
    let tone=textureLoad(toneIn,xy,gid.z,0);
    let detail=textureLoad(detailIn,xy,gid.z,0);
    let n=(detail.xy*255.-128.)/127.;
    let r=tone.z*tone.z;
    channels+=vec4f(tone.xy,r*r,tone.w);
    normal+=vec3f(n,sqrt(max(.0001,1.-dot(n,n))));
    mask+=detail.zw;
  }
  channels*=.25;normal*=.25;
  let variance=max(.0,1.-dot(normal,normal));
  channels.z=sqrt(sqrt(min(1.,channels.z+.119*variance)));
  let xy=(128.+normalize(normal).xy*127.)/255.;
  textureStore(toneOut,gid.xy,gid.z,channels);
  textureStore(detailOut,gid.xy,gid.z,vec4f(xy,mask*.25));
}
`;
