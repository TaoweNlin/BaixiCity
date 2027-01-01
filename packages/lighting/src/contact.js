import * as T from 'three';
import { viewHeader, set, upload, passColor, shader } from '@arcforge2/gpu';
import { vectorTools } from './wgsl-common.js';

const USAGE_BUF = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage : { STORAGE: 0x80 };

/**
 * Screen-space soft capsule contact occlusion cast from articulated feet
 * onto the actual receiving surface beneath characters.
 */
const contactWGSL =
  viewHeader +
  vectorTools +
  /* wgsl */ `
struct Capsule { heel:vec4f, toe:vec4f }
struct Vertex {
 @builtin(position) pos:vec4f,
 @location(0) @interpolate(flat) idx:u32,
}
@group(0) @binding(1) var<storage,read> shape:array<Capsule>;
@group(0) @binding(2) var depth:texture_depth_2d;
@group(0) @binding(3) var gbuffer:texture_2d<f32>;
@vertex fn vert(@builtin(vertex_index) v:u32,@builtin(instance_index) id:u32)->Vertex{
 let obj=shape[id];
 let center=mix(obj.heel.xyz,obj.toe.xyz,.5)-vec3f(0.,.088,0.);
 let clip=frame.vp*vec4f(center,1.);
 let halfW=.69/(max(.069,clip.w-.612))*vec2f(frame.proj[0].x,frame.proj[1].y);
 let xy=vec2f(f32(v&1u),f32(v>>1u))*2.-1.;
 return Vertex(vec4f(clip.xy/max(.054,clip.w)+xy*halfW,.5,1.),id);
}
@fragment fn pixel(i:Vertex)->@location(0) vec4f{
 let p=vec2i(i.pos.xy);
 let wp=unproject(i.pos.xy*frame.screen.zw,textureLoad(depth,p,0));
 let obj=shape[i.idx];
 let seg=obj.toe.xyz-obj.heel.xyz;
 let t=saturate(dot(wp-obj.heel.xyz,seg)/max(.00001,dot(seg,seg)));
 let d=mix(obj.heel.xyz,obj.toe.xyz,t)-wp;
 let n=cameraNormal(textureLoad(gbuffer,p,0).xy*2.-1.);
 let vertical=max(.0,dot(d,n));
 let side2=max(.0,dot(d,d)-vertical*vertical);
 let radius=mix(obj.heel.w,obj.toe.w,t);
 let bias=max(.0,vertical-.055);
 let tight=exp(-side2/(radius*radius+bias*.054)-bias*17.);
 let underneath=exp(-side2/.062-bias*5.);
 let visibility=smoothstep(-.38,.91,n.y)*smoothstep(-.036,.013,dot(n,d));
 let weight=(.582*tight+.163*underneath)*visibility*(1.-smoothstep(.273,.681,length(d)));
 return vec4f(.012,.018,.031,min(.801,weight));
}`;

const H = new T.Vector3();
const P = new T.Vector3();
const worldFoot = new T.Matrix4();
const DEFAULT_MAX_CAPSULES = 192;
const DEFAULT_FOOT_PATTERN = /^(LeftFoot|RightFoot|foot-?1)$/i;

export class ContactLight {
  /**
   * @param {GPUDevice} device
   * @param {{
   *   maxCapsules?: number,
   *   footBonePattern?: RegExp,
   *   getSkeletonPose?: (skeleton: any) => { pending?: boolean, parent?: T.Matrix4, data?: Array<{ matrix: T.Matrix4 }> } | null,
   *   resources?: import('@arcforge2/gpu').ResourceTracker | null,
   *   scope?: string,
   * }} [opts]
   */
  constructor(device, opts = {}) {
    this.d = device;
    this.resources = opts.resources ?? null;
    this.scope = opts.scope ?? 'lighting-contact';
    this.maxCapsules = opts.maxCapsules ?? DEFAULT_MAX_CAPSULES;
    this.footBonePattern = opts.footBonePattern ?? DEFAULT_FOOT_PATTERN;
    this.getSkeletonPose = opts.getSkeletonPose ?? ((s) => s?.pose ?? null);
    this.disposed = false;

    const bytes = this.maxCapsules * 32;
    this.source = upload(device, 'lighting/contact-capsules', bytes, USAGE_BUF.STORAGE);
    if (this.resources) {
      this.resources.track('buffer', this.source, bytes, this.scope, 'lighting/contact-capsules');
    }
    this.data = new Float32Array(this.maxCapsules * 8);
    this.seen = new Set();
    this.cache = new WeakMap();
    const module = shader(device, 'lighting/contact-ao', contactWGSL);
    this.pass = device.createRenderPipeline({
      label: 'lighting/contact-ao',
      layout: 'auto',
      vertex: { module, entryPoint: 'vert' },
      fragment: {
        module,
        entryPoint: 'pixel',
        targets: [
          {
            format: 'rgba16float',
            blend: {
              color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' },
              alpha: { srcFactor: 'zero', dstFactor: 'one' },
            },
          },
        ],
      },
      primitive: { topology: 'triangle-strip' },
    });
    this.bg = null;
  }

  resize(t, f) {
    if (this.disposed) return;
    this.bg = set(this.d, this.pass.getBindGroupLayout(0), [f.uniform, this.source, t.depth, t.normal]);
  }

  encode(e, t, f, timer, meshes = []) {
    if (this.disposed || !meshes.length || f.settings?.debug || f.settings?.ao === false) return 0;
    this.seen.clear();
    let k = 0;
    const eye = f.eye ?? new T.Vector3(f.cameraPosition?.[0] ?? 0, f.cameraPosition?.[1] ?? 0, f.cameraPosition?.[2] ?? 0);
    for (const mesh of meshes) {
      const s = mesh?.skeleton;
      if (!s || this.seen.has(s)) continue;
      this.seen.add(s);
      let feet = this.cache.get(s);
      if (!feet) {
        feet = [];
        for (let i = 0; i < s.bones.length; i++) {
          const b = s.bones[i];
          if (this.footBonePattern.test(b.name) || b.userData?.contactVolume) feet.push({ b, i });
        }
        this.cache.set(s, feet);
      }
      const pose = this.getSkeletonPose(s);
      for (const { b, i } of feet) {
        const m = pose?.pending ? worldFoot.multiplyMatrices(pose.parent, pose.data[i].matrix) : b.matrixWorld;
        // Optional rig-authored ground contacts use the exact animated
        // joint matrix. Unannotated skeletons keep the standard foot.
        const shape = b.userData?.contactVolume;
        if (shape?.skip) continue;
        if (shape) H.fromArray(shape,0).applyMatrix4(m);
        else H.set(0, -0.043, -0.036).applyMatrix4(m);
        if (eye.distanceToSquared(H) > 49 * 49 || k === this.maxCapsules) continue;
        if (shape) P.fromArray(shape,4).applyMatrix4(m);
        else P.set(0, -0.041, 0.154).applyMatrix4(m);
        H.toArray(this.data, k * 8);
        this.data[k * 8 + 3] = shape ? shape[3] : 0.067;
        P.toArray(this.data, k * 8 + 4);
        this.data[k * 8 + 7] = shape ? shape[7] : 0.079;
        k++;
      }
    }
    if (k === 0) return 0;
    this.d.queue.writeBuffer(this.source, 0, this.data, 0, k * 8);
    const p = e.beginRenderPass({
      label: 'lighting/foot-capsules',
      colorAttachments: [passColor(t.main, null)],
      timestampWrites: timer?.stamp?.('feet'),
    });
    p.setPipeline(this.pass);
    p.setBindGroup(0, this.bg);
    p.draw(4, k);
    p.end();
    return k;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    if (this.resources) this.resources.release(this.source);
    else this.source.destroy();
    this.bg = null;
  }
}

export const contactAOShader = contactWGSL;
