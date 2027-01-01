import { crowns } from './crown-field.js';
import { blockField, stoneNormal } from './lithology.js';
import { kernel, tex, set, dispatch, estimateTextureBytes } from '@arcforge2/gpu';
import { stoneCells } from '../../matter.js';

// Three seamless fields. Packed at startup on the graphics card, then only
// fetched as ordinary mipmapped texture samples by every metric hard surface.
// Fine gravel, binder, longitudinal wear and moisture have separate scales.
const field = /* wgsl */ `
 @group(0) @binding(0) var gravel:texture_storage_2d<rgba8unorm,write>;
 @group(0) @binding(1) var fieldMap:texture_storage_2d<rgba8unorm,write>;
 fn noiseU(coord:vec2i,n:i32,salt:u32)->f32{
   let p=vec2u((coord%n+n)%n);
   var u=p.x*389781023u+p.y*1930987901u+salt;
   u=(u^(u>>15u))*3266489917u;
   u=(u^(u>>16u))*2246822519u;
   return f32(u^(u>>16u))/4294967296.;
 }
 fn cloud(p:vec2f,n:i32,seed:u32)->f32{
   let q=p*f32(n);
   let pos=vec2i(floor(q));let k=smoothstep(vec2f(0.),vec2f(1.),fract(q));
   let a=noiseU(pos,n,seed);let b=noiseU(pos+vec2i(1,0),n,seed);
   let c=noiseU(pos+vec2i(0,1),n,seed);let d=noiseU(pos+1,n,seed);
   return mix(mix(a,b,k.x),mix(c,d,k.x),k.y);
 }
 fn pebble(uv:vec2f,n:i32)->vec4f{
   let p=uv*f32(n);let cell=vec2i(floor(p));
   var best=3.;var next=3.;var spec=.0;var flake=.0;
   for(var j=-1;j<=1;j++){for(var i=-1;i<=1;i++){
     let pos=cell+vec2i(i,j);
     let x=noiseU(pos,n,181u);let y=noiseU(pos,n,2876u);
     let off=vec2f(pos)-p+.059+.882*vec2f(x,y);
     let m=dot(off,off);
     if(m<best){
       next=best;best=m;
       spec=noiseU(pos,n,3321u);
       flake=noiseU(pos,n,5416u);
     }else{next=min(m,next);}
   }}
   return vec4f(sqrt(next)-sqrt(best),sqrt(best),spec,flake);
 }
 @compute @workgroup_size(8,8)
 fn rock(@builtin(global_invocation_id) gid:vec3u){
  let p=gid.xy;
  let dim=textureDimensions(gravel);
  if(any(p>=dim)){return;}
  let uv=(vec2f(p)+.5)/vec2f(dim);
  let bit=noiseU(vec2i(p),i32(dim.x),2484u)-.5;
  let pores=cloud(uv,419,1224u)-.5;
  let erosion=cloud(uv,151,51816u)-.5;
  let silica=pebble(uv+.00063*vec2f(erosion,pores),${stoneCells});
  let binder=cloud(uv,44,798u);
  // A crushed face is broad and nearly flat. Its dark perimeter belongs
  // to the binder. Chipped edges and open pores are recessed and rough.
  let radius=.384+.173*silica.w;
  let edgeGap=silica.x+.081*pores+.096*erosion;
  let face=smoothstep(.016,.194,edgeGap)*(1.-smoothstep(radius-.128,radius+.091,silica.y));
  let crown=face*smoothstep(.089,.903,silica.z+.17*erosion);
  let rim=4.*face*(1.-face);
  let fines=pores*.114+erosion*.079+bit*.058;
  let openPore=smoothstep(.723,.961,silica.w)*smoothstep(.316,.59,silica.y);
  let pit=openPore+rim*smoothstep(.176,.519,-pores-.401*bit)*.58;
  let resin=smoothstep(.227,.88,binder+.182*erosion);
  let exposed=clamp(crown*(1.09-.322*resin),0.,1.);
  let facet=exposed*(.212+.079*(silica.w-.5));
  let height=.379+facet+fines*(1.-.53*face)+.094*resin-.169*pit;
  let gain=.414+fines+.194*exposed+(.138*silica.w-.069)*face+.127*(binder-.5)-.169*pit;
  let rough=clamp(.739-.148*exposed-.065*resin+.117*pit+.037*rim+.087*pores-.031*silica.z,.431,.968);
  let tint=.51+.37*(silica.w-.5)*face+.108*(binder-.5);
  textureStore(gravel,p,vec4f(height,gain,rough,tint));
  let a=cloud(uv,4,49u);let b=cloud(uv,9,128u);let c=cloud(uv,19,983u);let d=cloud(uv,39,484u);
  let e=cloud(uv,72,131u);let f=cloud(uv,142,714u);
  let flow=.315*a+.284*b+.169*c+.118*d+.074*e+.04*f;
  let stained=.08*cloud(uv,321,622u)+.48*d+.17*e+.27*f;
  let stria=cloud(uv*vec2f(9.,1.),13,591u)*.38+cloud(uv*vec2f(13.,1.),51,333u)*.174+.446*c;
  let crease=pebble(uv+vec2f(c+a,b+e)*.031,5);
  let fissure=(1.-smoothstep(.004,.022,crease.x)) * smoothstep(.367,.687,flow+f*.136);
  textureStore(fieldMap,p,vec4f(flow,stained,stria,fissure));
 }`;

const slopes = /* wgsl */ `
 @group(0) @binding(0) var rock:texture_2d<f32>;
 @group(0) @binding(1) var normal:texture_storage_2d<rgba8unorm,write>;
 fn height(q:vec2i)->f32{
   let dim=vec2i(textureDimensions(rock));return textureLoad(rock,(q+dim)%dim,0).r;
 }
 @compute @workgroup_size(8,8)
 fn gradient(@builtin(global_invocation_id) gid:vec3u){
   let p=vec2i(gid.xy);
   let d=vec2i(textureDimensions(rock));
   if(any(p>=d)){return;}
   let a=height(p+vec2i(-1,0));let b=height(p+vec2i(1,0));
   let c=height(p+vec2i(0,-1));let e=height(p+vec2i(0,1));
   let z=height(p);
   let x=vec2i(2,0);let y=vec2i(0,2);
   let ax=height(p-x);let bx=height(p+x);
   let ay=height(p-y);let by=height(p+y);
   // Two central differences share the same height. The wider stencil
   // damps single-texel sparkles without rounding away chipped perimeters.
   let delta=vec2f(a-b,c-e)*1.396+vec2f(ax-bx,ay-by)*.294;
   let n=normalize(vec3f(delta*(f32(d.x)/1024.),1.));
   let lip=max(0.,(a+b+c+e)*.25-z);
   let basin=max(0.,(ax+bx+ay+by)*.25-z);
   let loss=1.-.421*smoothstep(.022,.223,lip)-.196*smoothstep(.037,.274,basin);
   textureStore(normal,p,vec4f(.5+.5*n.xy,loss,z));
 }`;

export class MineralBank {
  /**
   * @param {GPUDevice} d
   * @param {{ pending: unknown[], bytes: number, prepare(encoder: GPUCommandEncoder): void }} bank
   * @param {number} [size=1024]
   * @param {{ track: Function, release: Function } | null} [tracker=null]
   */
  constructor(d, bank, size = 1024, tracker = null) {
    this.tracker = tracker;
    this.textures = [];
    const levels = Math.log2(size) + 1;
    const byteSize = estimateTextureBytes(size, size, 'rgba8unorm', 1, levels);
    const mk = (name) => {
      const t = tex(d, name, size, size, 'rgba8unorm', { store: true, levels });
      if (tracker?.track) {
        tracker.track('texture', t, byteSize, 'materials.mineral', name);
      }
      this.textures.push(t);
      return t;
    };

    this.crown = mk('arch.mineral.crown');
    this.crownView = this.crown.createView();
    this.stone = mk('arch.mineral.stone');
    this.wear = mk('arch.mineral.wear');
    this.normal = mk('arch.mineral.normal');
    this.rock = mk('arch.mineral.rock');
    this.relief = mk('arch.mineral.relief');

    const shared = field.slice(field.indexOf('fn noiseU'), field.indexOf('@compute'));
    const woods = kernel(d, 'arch.mineral.canopy', shared + crowns, 'prefilterWood');
    const stone = kernel(d, 'arch.mineral.erode', shared + blockField, 'erode');
    const engrave = kernel(d, 'arch.mineral.relief', stoneNormal, 'reliefField');
    const a = kernel(d, 'arch.mineral.aggregate', field, 'rock');
    const b = kernel(d, 'arch.mineral.gradient', slopes, 'gradient');

    const views = [this.stone, this.wear, this.normal, this.rock, this.relief].map((t) =>
      t.createView({ baseMipLevel: 0, mipLevelCount: 1 })
    );
    const e = d.createCommandEncoder({ label: 'arch.mineral.bake' });
    const pass = e.beginComputePass();
    pass.setPipeline(woods);
    pass.setBindGroup(0, set(d, woods.getBindGroupLayout(0), [this.crown.createView({ baseMipLevel: 0, mipLevelCount: 1 })]));
    dispatch(pass, size, size);
    pass.setPipeline(a);
    pass.setBindGroup(0, set(d, a.getBindGroupLayout(0), [views[0], views[1]]));
    dispatch(pass, size, size);
    pass.setPipeline(b);
    pass.setBindGroup(0, set(d, b.getBindGroupLayout(0), [views[0], views[2]]));
    dispatch(pass, size, size);
    pass.setPipeline(stone);
    pass.setBindGroup(0, set(d, stone.getBindGroupLayout(0), [views[3]]));
    dispatch(pass, size, size);
    pass.setPipeline(engrave);
    pass.setBindGroup(0, set(d, engrave.getBindGroupLayout(0), [views[3], views[4]]));
    dispatch(pass, size, size);
    pass.end();

    for (const t of this.textures) {
      if (bank?.pending) bank.pending.push(t);
      if (bank && typeof bank.bytes === 'number') bank.bytes += byteSize;
    }
    if (bank?.prepare) bank.prepare(e);
    d.queue.submit([e.finish()]);

    this.views = [this.stone, this.normal, this.wear].map((t) => t.createView());
    this.soil = [this.rock.createView(), this.relief.createView(), this.views[1], this.views[2]];
  }

  dispose() {
    for (const t of this.textures) {
      if (this.tracker?.release) {
        this.tracker.release(t);
      } else {
        t.destroy();
      }
    }
    this.textures.length = 0;
  }
}
