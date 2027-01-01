import { tex, set, kernel, upload, dispatch, estimateTextureBytes } from '@arcforge2/gpu';

const DEFAULT_FLOORS = Object.freeze([1.53, 16, 47, 106, 218, 390, 682]);
const DIRECTION_COUNT = 12;

export const DEFAULT_TRANSFER_BOUNDS = Object.freeze({
  originXZ: [-4096, -4096],
  spanXZ: [8192, 8192],
  floors: DEFAULT_FLOORS,
});

export const directionTable = Array.from({ length: DIRECTION_COUNT }, (_, i) => {
  const a = ((i + 0.173) * 2 * Math.PI) / DIRECTION_COUNT;
  return [Math.cos(a), Math.sin(a)];
});

function buildCommon(bounds = DEFAULT_TRANSFER_BOUNDS) {
  const ox = (bounds?.originXZ?.[0] ?? DEFAULT_TRANSFER_BOUNDS.originXZ[0]).toFixed(2);
  const oz = (bounds?.originXZ?.[1] ?? DEFAULT_TRANSFER_BOUNDS.originXZ[1]).toFixed(2);
  const sx = Math.max(1, bounds?.spanXZ?.[0] ?? DEFAULT_TRANSFER_BOUNDS.spanXZ[0]).toFixed(2);
  const sz = Math.max(1, bounds?.spanXZ?.[1] ?? DEFAULT_TRANSFER_BOUNDS.spanXZ[1]).toFixed(2);
  const floors = bounds?.floors ?? DEFAULT_FLOORS;
  return /* wgsl */ `
const footprintOrigin=vec2f(${ox},${oz});
const footprintSpan=vec2f(${sx},${sz});
const lift=array<f32,${floors.length}>(${floors.map((v) => v.toFixed(2)).join(',')});
`;
}

/**
 * Generate parameterized SkyTransfer compute baking WGSL.
 */
export function createBakeSkyWGSL(bounds = DEFAULT_TRANSFER_BOUNDS) {
  const floors = bounds?.floors ?? DEFAULT_FLOORS;
  const levelCount = floors.length;
  return (
    buildCommon(bounds) +
    /* wgsl */ `
struct Scan { base:u32, count:u32, pitch:u32, spare:u32 }
@group(0) @binding(0) var surface:texture_2d<f32>;
@group(0) @binding(1) var filterMap:sampler;
@group(0) @binding(2) var basis:texture_storage_2d_array<rgba8unorm,write>;
@group(0) @binding(3) var<uniform> scan: Scan;
const azimuth=array<vec2f,${DIRECTION_COUNT}>(${directionTable.map(([x, y]) => `vec2f(${x.toFixed(7)},${y.toFixed(7)})`).join(',')});
fn measure(st:vec2f,l:f32)->f32{
 let outside=any(abs(st-.5)>vec2f(.498));
 return select(textureSampleLevel(surface,filterMap,st,l).r,-7.,outside);
}
@compute @workgroup_size(8,8)
fn work(@builtin(global_invocation_id) id:vec3u){
 let dims=textureDimensions(basis);
 let p=vec2u(id.x,id.y+scan.base);
 if(id.y>=scan.count||any(p>=dims)){return;}
 let uv=(vec2f(p)+.5)/vec2f(dims);
 var accum:array<vec4f,${levelCount}>;
 for(var j=0u;j<${DIRECTION_COUNT}u;j++){
    let dir=azimuth[j];
    let du=dir/footprintSpan;
    let a=vec4f(measure(uv+du*6.76,.41),measure(uv+du*20.7,1.36),
       measure(uv+du*61.91,2.31),measure(uv+du*166.,3.32));
    let b=vec2f(measure(uv+du*377.,4.05),measure(uv+du*928.,5.14));
    for(var layer=0u;layer<${levelCount}u;layer++){
       let g=(a-lift[layer])*vec4f(.147929,.0396,.0113,.00337);
       let h=(b-lift[layer])*vec2f(.00117,.00036);
       let slope=max(0.,max(max(g.x,g.y),max(max(g.z,g.w),max(h.x,h.y))));
       let occ=(slope*slope)/(.927+slope*slope);
       let access=1.-occ;
       accum[layer]+=vec4f(access,access*dir,access*access);
    }
 }
 for(var layer=0u;layer<${levelCount}u;layer++){
    let a=accum[layer]*(1./${DIRECTION_COUNT}.);
    let rim=sqrt(max(.0,a.a-a.x*a.x));
    textureStore(basis,p,layer,vec4f(a.x,a.yz*1.41+.5,rim*1.97));
 }
}`
  );
}

/**
 * Generate parameterized SkyTransfer sampling WGSL.
 */
export function createSkyTransferWGSL(bounds = DEFAULT_TRANSFER_BOUNDS) {
  return (
    buildCommon(bounds) +
    /* wgsl */ `
@group(0) @binding(21) var skyCoefficients:texture_2d_array<f32>;
fn transferAmbient(p:vec3f,n:vec3f,dist:f32,weight:f32)->vec4f{
 let uv=(p.xz+n.xz*3.67-footprintOrigin)/footprintSpan;
 let inside=1.-smoothstep(.483,.499,max(abs(uv.x-.5),abs(uv.y-.5)));
 let t=inside*frame.optics.y*weight;
 if(t<.001){return vec4f(skylineVisibility(p,n),.0,.0);}
 let y=max(lift[0],p.y+1.532);
 let k=i32(y>lift[1])+i32(y>lift[2])+i32(y>lift[3])+i32(y>lift[4])+i32(y>lift[5]);
 let h=clamp((y-lift[k])/(lift[k+1]-lift[k]),0.,1.);
 let field=mix(textureSampleLevel(skyCoefficients,envSampler,uv,k,0.),
    textureSampleLevel(skyCoefficients,envSampler,uv,k+1,0.),h);
 let bent=(field.yz-vec2f(128./255.))*.70922;
 let vertical=1.-clamp(n.y,0.,1.);
 let open=clamp(field.x+vertical*dot(n.xz,bent)*1.407,.0,1.);
 let opposite=clamp(.419*(1.-open)+dot(frame.sun.xz,bent)*.56,.0,1.);
 let shaped=vec2f(open,opposite);
 let full=t*smoothstep(58.,398.,dist);
 var hemi=shaped;
 if(full<.999){
    let exact=skylineVisibility(p,n);
    hemi=mix(exact,shaped,mix(.138*t,1.,full));
 }
 let depth=mix(.52,1.,smoothstep(0.,.61,field.w));
 return vec4f(hemi,bent*(t*depth));
}
`
  );
}

export const bakeSky = createBakeSkyWGSL();
export const skyTransferWGSL = createSkyTransferWGSL();

/**
 * Progressive multi-elevation angular sky-openness and bent-normal integrator.
 */
export class SkyTransfer {
  /**
   * @param {GPUDevice} device
   * @param {GPUTextureView} atlas
   * @param {GPUSampler} sampler
   * @param {'high'|'medium'|'low'} [quality='medium']
   * @param {{
   *   bounds?: { originXZ: [number, number], spanXZ: [number, number], floors?: readonly number[] },
   *   resources?: import('@arcforge2/gpu').ResourceTracker | null,
   *   scope?: string,
   * }} [opts]
   */
  constructor(device, atlas, sampler, quality = 'medium', opts = {}) {
    this.device = device;
    this.resources = opts.resources ?? null;
    this.scope = opts.scope ?? 'lighting-transfer';
    this.bounds = opts.bounds ?? DEFAULT_TRANSFER_BOUNDS;
    this.floors = this.bounds.floors ?? DEFAULT_FLOORS;
    this.width = quality === 'low' ? 768 : quality === 'medium' ? 1152 : 1536;
    this.height = Math.round((this.width * 3) / 4);
    this.disposed = false;

    const label = 'lighting/sky-transfer';
    this.texture = tex(device, label, this.width, this.height, 'rgba8unorm', {
      layers: this.floors.length,
      render: false,
      store: true,
      copy: true,
    });
    if (this.resources) {
      this.resources.track(
        'texture',
        this.texture,
        estimateTextureBytes(this.width, this.height, 'rgba8unorm', this.floors.length),
        this.scope,
        label
      );
    }
    this.view = this.texture.createView({ dimension: '2d-array' });
    this.region = upload(device, 'lighting/sky-transfer-strip', 16);
    if (this.resources) {
      this.resources.track('buffer', this.region, 16, this.scope, 'lighting/sky-transfer-strip');
    }
    this.scan = new Uint32Array(4);
    this.program = kernel(device, 'lighting/sky-transfer-bake', createBakeSkyWGSL(this.bounds));
    this.group = set(device, this.program.getBindGroupLayout(0), [atlas, sampler, this.view, this.region]);
    this.total = 0;
    this.frames = 0;
    this.issued = 0;
    this.row = 0;
    this.blend = 0;
    this.revision = undefined;
  }

  encode(encoder, f, timer, revision, busy = false) {
    if (this.disposed) return;
    if (revision !== this.revision) {
      this.revision = revision;
      this.row = 0;
      this.blend = 0;
    }
    if (f.settings?.transfer === false) return;
    if (this.row >= this.height) {
      const dt = f.dt ?? 1 / 60;
      this.blend = Math.min(1, this.blend + Math.min(0.084, Math.max(1 / 90, dt)) / 0.42);
      return;
    }
    const count = Math.min(this.height - this.row, busy ? 24 : 64);
    this.scan[0] = this.row;
    this.scan[1] = count;
    this.device.queue.writeBuffer(this.region, 0, this.scan);
    const p = encoder.beginComputePass({
      label: 'lighting/sky-transfer',
      timestampWrites: timer?.stamp?.('skyBake'),
    });
    p.setPipeline(this.program);
    p.setBindGroup(0, this.group);
    dispatch(p, this.width, count);
    p.end();
    this.row += count;
    this.frames++;
    this.total += count * this.width;
    this.issued = count;
  }

  stats() {
    return {
      width: this.width,
      height: this.height,
      levels: this.floors.length,
      cones: DIRECTION_COUNT,
      rows: this.row,
      bytes: this.width * this.height * this.floors.length * 4,
      completed: this.row === this.height,
      blend: this.blend,
      tiles: this.frames,
      rebuilt: this.revision,
      vertices: this.total,
      transferSamples: this.total * DIRECTION_COUNT * 6,
    };
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    if (this.resources) {
      this.resources.release(this.region);
      this.resources.release(this.texture);
    } else {
      this.region.destroy();
      this.texture.destroy();
    }
  }
}
