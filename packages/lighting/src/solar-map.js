import { set, shader, passDepth, fixed, triangle, passColor, estimateTextureBytes } from '@arcforge2/gpu';
import { viewHeader } from '@arcforge2/gpu';
import { districtOccluders, solarRoots } from './district-occlusion.js';
import { sunBounds, eachRun } from './mesh-ranges.js';
import { createSurveySlopeWGSL } from './landform-light.js';

const USAGE_TEX = typeof GPUTextureUsage !== 'undefined' ? GPUTextureUsage : {
  RENDER_ATTACHMENT: 0x10,
  TEXTURE_BINDING: 0x04,
};
const USAGE_BUF = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage : {
  VERTEX: 0x20,
  INDEX: 0x10,
  UNIFORM: 0x40,
};

/**
 * Generic default solar projection covering an 8 km centered world.
 * Production scenes supply exact bounds via options.projection or
 * WorldDataProvider.getSolarProjection().
 */
export const DEFAULT_SOLAR_PROJECTION = Object.freeze({
  originXZ: [0, 0],
  spanXZ: [8192, 8192],
  altitudeTop: 1024,
  altitudeSpan: 1536,
  altitudeCenter: 64,
  depthRange: 7168,
  coarseBoundsXZ: [-4096, -4096, 4096, 4096],
});

const DEFAULT_LOCAL_SIZES = Object.freeze([1024, 4096]);

/**
 * Normalize a SolarProjectionSpec (from WorldDataProvider.getSolarProjection() or options).
 * @param {Partial<import('@arcforge2/types').SolarProjectionSpec & { altitudeCenter?: number, depthRange?: number }>} [spec]
 */
export function resolveSolarProjection(spec = {}) {
  const originXZ = spec?.originXZ ?? DEFAULT_SOLAR_PROJECTION.originXZ;
  const spanXZ = spec?.spanXZ ?? DEFAULT_SOLAR_PROJECTION.spanXZ;
  const altitudeTop = Number.isFinite(spec?.altitudeTop) ? spec.altitudeTop : DEFAULT_SOLAR_PROJECTION.altitudeTop;
  const altitudeSpan = Number.isFinite(spec?.altitudeSpan) && spec.altitudeSpan > 0
    ? spec.altitudeSpan
    : DEFAULT_SOLAR_PROJECTION.altitudeSpan;
  const altitudeCenter = Number.isFinite(spec?.altitudeCenter) ? spec.altitudeCenter : 0;
  const depthRange = Number.isFinite(spec?.depthRange) && spec.depthRange > 0
    ? spec.depthRange
    : DEFAULT_SOLAR_PROJECTION.depthRange;

  let coarseMinX;
  let coarseMinZ;
  let coarseSpanX;
  let coarseSpanZ;
  if (Array.isArray(spec?.coarseBoundsXZ) && spec.coarseBoundsXZ.length === 4) {
    const [x0, z0, x1, z1] = spec.coarseBoundsXZ;
    coarseMinX = x0;
    coarseMinZ = z0;
    coarseSpanX = Math.max(1, x1 - x0);
    coarseSpanZ = Math.max(1, z1 - z0);
  } else {
    coarseMinX = originXZ[0] - spanXZ[0] * 0.5;
    coarseMinZ = originXZ[1] - spanXZ[1] * 0.5;
    coarseSpanX = Math.max(1, spanXZ[0]);
    coarseSpanZ = Math.max(1, spanXZ[1]);
  }

  return {
    originXZ: [originXZ[0], originXZ[1]],
    spanXZ: [Math.max(1, spanXZ[0]), Math.max(1, spanXZ[1])],
    altitudeTop,
    altitudeSpan,
    altitudeCenter,
    depthRange,
    coarseOriginXZ: [coarseMinX + coarseSpanX * 0.5, coarseMinZ + coarseSpanZ * 0.5],
    coarseMinXZ: [coarseMinX, coarseMinZ],
    coarseSpanXZ: [coarseSpanX, coarseSpanZ],
  };
}

/**
 * Generate parameterized WGSL solar projection functions from a SolarProjectionSpec.
 */
export function createSolarCoordinatesWGSL(spec = DEFAULT_SOLAR_PROJECTION) {
  const p = resolveSolarProjection(spec);
  const halfDepth = p.depthRange * 0.5;
  return /* wgsl */ `
fn projectedMetres(p:vec3f)->vec3f{
 let foot=p.xz-p.y*frame.sun.xz/max(.161,frame.sun.y);
 return vec3f((foot-vec2f(${p.originXZ[0].toFixed(2)},${p.originXZ[1].toFixed(2)}))/vec2f(${p.spanXZ[0].toFixed(2)},${p.spanXZ[1].toFixed(2)}),(${p.altitudeTop.toFixed(2)}-p.y)/${p.altitudeSpan.toFixed(2)});
}
fn blockSun(p:vec3f,width:f32)->vec3f{
 let span=width*.25;
 let snapped=floor(frame.eye.xz/span+.5)*span;
 let x=normalize(vec3f(-frame.sun.z,0.,frame.sun.x));
 let y=cross(x,frame.sun.xyz);
 let off=p-vec3f(snapped.x,${p.altitudeCenter.toFixed(2)},snapped.y);
 let depth=(${halfDepth.toFixed(2)}-dot(off,frame.sun.xyz))/${p.depthRange.toFixed(2)};
 return vec3f(vec2f(dot(off,x),dot(off,y))*(2./width),depth);
}
`;
}

function createDepthShaderWGSL(spec) {
  const p = resolveSolarProjection(spec);
  return (
    viewHeader +
    createSolarCoordinatesWGSL(p) +
    /* wgsl */ `
@group(0) @binding(1) var<uniform> domain:vec4f;
fn projectSun(p:vec3f)->vec4f{
 var q=projectedMetres(p);
 if(domain.x>1.){q=blockSun(p,domain.x);}
 if(domain.x<0.){q=vec3f((p.xz-vec2f(${p.coarseOriginXZ[0].toFixed(2)},${p.coarseOriginXZ[1].toFixed(2)}))/vec2f(${p.coarseSpanXZ[0].toFixed(2)},${p.coarseSpanXZ[1].toFixed(2)}),(${p.altitudeTop.toFixed(2)}-p.y)/${p.altitudeSpan.toFixed(2)});}
 return vec4f(q.x,-q.y,q.z,1.);
}
@vertex fn main(@location(0) p:vec3f)->@builtin(position) vec4f{
 return projectSun(p);
}
struct Sprig {
 @builtin(position) clip:vec4f, @location(0) uv:vec2f,
}
@vertex fn canopy(@location(0) p:vec3f,@location(1) uv:vec2f,
 @location(2) a:vec4f,@location(3) b:vec4f,@location(4) c:vec4f,@location(5) d:vec4f)->Sprig{
 return Sprig(projectSun((mat4x4f(a,b,c,d)*vec4f(p,1.)).xyz),uv);
}
@group(1) @binding(0) var leaves:texture_2d<f32>;
@group(1) @binding(1) var bilinear:sampler;
@fragment fn perforation(s:Sprig){
 let v=textureSampleLevel(leaves,bilinear,s.uv,2.11).a;
 if(v<.255){discard;}
}
`
  );
}

/**
 * Generate parameterized WGSL far-shadow sampling functions.
 */
export function createFarShadeWGSL(spec = DEFAULT_SOLAR_PROJECTION, sizes = DEFAULT_LOCAL_SIZES) {
  const p = resolveSolarProjection(spec);
  return (
    createSolarCoordinatesWGSL(p) +
    /* wgsl */ `
@group(0) @binding(14) var metroDepth:texture_depth_2d;
@group(0) @binding(15) var districtDepth:texture_depth_2d_array;
fn worldShadow(p:vec3f,n:vec3f,l:f32)->f32{
 let q=projectedMetres(p+n*mix(1.738,.519,smoothstep(.0,.86,l)));
 if(max(abs(q.x),abs(q.y))>=.996||q.z<=.0||q.z>=1.){return 1.;}
 let uv=q.xy*.5+.5;
 let dx=vec2f(.38)/vec2f(textureDimensions(metroDepth));
 let referenceZ=q.z-(.793+.926*(1.-max(.0,l)))/${p.altitudeSpan.toFixed(2)};
 var s=textureSampleCompareLevel(metroDepth,cmp,uv+dx,referenceZ);
 s+=textureSampleCompareLevel(metroDepth,cmp,uv-dx,referenceZ);
 return s*.5;
}
fn shadowRegion(p:vec3f,n:vec3f,l:f32,layer:i32,width:f32)->vec2f{
 let dim=f32(textureDimensions(districtDepth).x);
 let texel=width/dim;
 let bias=texel*(.449+1.213*(1.-l));
 let q=blockSun(p+n*bias,width);
 let edge=max(abs(q.x),abs(q.y));
 if(edge>=.991||q.z<=.0||q.z>=1.){return vec2f(1.,0.);}
 let uv=q.xy*.5+.5;
 let blocker=textureLoad(districtDepth,vec2i(uv*dim),layer,0);
 let separation=max(.0,q.z-blocker)*${p.depthRange.toFixed(2)};
 let radius=clamp(.597+.00362*separation/texel,.597,1.738);
 let depth=q.z-(.087+texel*(.241+.314*(1.-l)))/${p.depthRange.toFixed(2)};
 let x=vec2f(.919,.388)*radius/dim;let y=vec2f(-x.y,x.x);
 var shade=textureSampleCompareLevel(districtDepth,cmp,uv,layer,depth)*2.;
 shade+=textureSampleCompareLevel(districtDepth,cmp,uv-x,layer,depth);
 shade+=textureSampleCompareLevel(districtDepth,cmp,uv+x,layer,depth);
 shade+=textureSampleCompareLevel(districtDepth,cmp,uv-y,layer,depth);
 shade+=textureSampleCompareLevel(districtDepth,cmp,uv+y,layer,depth);
 return vec2f(shade/6.,1.-smoothstep(.817,.989,edge));
}
fn skylineShade(p:vec3f,n:vec3f)->f32{
 let l=clamp(dot(frame.sun.xyz,n),0.,1.);
 let a=shadowRegion(p,n,l,0,${sizes[0]}.);
 if(a.y>.999){return a.x;}
 let b=shadowRegion(p,n,l,1,${sizes[1]}.);
 if(b.y>.999){return mix(b.x,a.x,a.y);}
 return mix(mix(worldShadow(p,n,l),b.x,b.y),a.x,a.y);
}
`
  );
}

export const coordinates = createSolarCoordinatesWGSL();
export const farShade = createFarShadeWGSL();

/**
 * Parameterized static world occlusion & vertical height survey in sun space.
 * Reads bounds from options.projection or WorldDataProvider.getSolarProjection().
 */
export class SolarMap {
  /**
   * @param {GPUDevice} device
   * @param {'high'|'medium'|'low'} [quality='medium']
   * @param {{
   *   projection?: Partial<import('@arcforge2/types').SolarProjectionSpec & { altitudeCenter?: number, depthRange?: number }>,
   *   world?: import('@arcforge2/types').WorldDataProvider,
   *   resources?: import('@arcforge2/gpu').ResourceTracker | null,
   *   scope?: string,
   *   sizes?: [number, number],
   * }} [opts]
   */
  constructor(device, quality = 'medium', opts = {}) {
    this.d = device;
    this.quality = quality;
    this.resources = opts.resources ?? null;
    this.scope = opts.scope ?? 'lighting-solar';
    this.sizes = opts.sizes ?? [...DEFAULT_LOCAL_SIZES];
    this.projection = resolveSolarProjection(
      opts.projection ?? (typeof opts.world?.getSolarProjection === 'function' ? opts.world.getSolarProjection() : undefined)
    );
    this.disposed = false;

    const profile = opts.profile ?? null;
    const isMobileLow = quality === 'mobile-low' || profile?.id === 'mobile-low';
    const isMobileHigh = quality === 'mobile-high' || profile?.id === 'mobile-high';
    const small = quality === 'low';
    const w = isMobileLow ? 1024 : isMobileHigh ? 2048 : small ? 3072 : 5632;
    const h = isMobileLow ? 768 : isMobileHigh ? 1536 : small ? 2304 : 4224;
    const local = isMobileLow ? 512 : isMobileHigh ? 1024 : small ? 2048 : quality === 'high' ? 4096 : 3328;

    const trackTex = (label, width, height, format, layers = 1, mipLevelCount = 1) => {
      const texture = device.createTexture({
        label,
        size: [width, height, layers],
        format,
        mipLevelCount,
        usage: USAGE_TEX.RENDER_ATTACHMENT | USAGE_TEX.TEXTURE_BINDING,
      });
      if (this.resources) {
        this.resources.track('texture', texture, estimateTextureBytes(width, height, format, layers, mipLevelCount), this.scope, label);
      }
      return texture;
    };

    const trackBuf = (label, data, usage) => {
      const buf = fixed(device, label, data, usage);
      if (this.resources) {
        this.resources.track('buffer', buf, data.byteLength, this.scope, label);
      }
      return buf;
    };

    this.map = trackTex('solar-map/world-shadow', w, h, 'depth16unorm');
    this.near = trackTex('solar-map/local-cache', local, local, 'depth16unorm', 2);
    this.view = this.map.createView();
    this.cacheView = this.near.createView({ dimension: '2d-array' });

    const depthWGSL = createDepthShaderWGSL(this.projection);
    const module = shader(device, 'solar-map/depth-bake', depthWGSL);
    const normal = [{ shaderLocation: 0, format: 'float32x3', offset: 0 }];
    const base = {
      layout: 'auto',
      primitive: { topology: 'triangle-list', cullMode: 'none' },
      depthStencil: { format: 'depth16unorm', depthWriteEnabled: true, depthCompare: 'less' },
    };
    this.pipeline = device.createRenderPipeline({
      ...base,
      label: 'solar-map/world-solids',
      vertex: { module, entryPoint: 'main', buffers: [{ arrayStride: 32, attributes: normal }] },
    });
    this.district = device.createRenderPipeline({
      ...base,
      label: 'solar-map/occluder-shell',
      vertex: { module, entryPoint: 'main', buffers: [{ arrayStride: 12, attributes: normal }] },
    });
    const instance = Array.from({ length: 4 }, (_, i) => ({
      shaderLocation: i + 2,
      format: 'float32x4',
      offset: i * 16,
    }));
    this.leaf = device.createRenderPipeline({
      ...base,
      label: 'solar-map/canopy-alpha',
      vertex: {
        module,
        entryPoint: 'canopy',
        buffers: [
          { arrayStride: 32, attributes: normal.concat({ shaderLocation: 1, format: 'float32x2', offset: 16 }) },
          { arrayStride: 64, stepMode: 'instance', attributes: instance },
        ],
      },
      fragment: { module, entryPoint: 'perforation', targets: [] },
    });

    const pitch = small ? 2048 : 4096;
    const pitchH = Math.round((pitch * 3) / 4);
    this.survey = trackTex('solar-map/vertical-survey', pitch, pitchH, 'depth16unorm');
    this.elevation = trackTex('solar-map/height-pyramid', pitch, pitchH, 'r16float', 1, 7);
    this.heightView = this.elevation.createView();
    this.top = this.elevation.createView({ baseMipLevel: 0, mipLevelCount: 1 });

    this.extract = triangle(
      device,
      'solar-map/extract-height',
      /* wgsl */ `
@group(0) @binding(0) var atlas:texture_depth_2d;
@fragment fn pixel(i:Quad)->@location(0) vec4f{
 let h=textureLoad(atlas,vec2i(i.pos.xy),0);
 return vec4f(max(-7.,${this.projection.altitudeTop.toFixed(2)}-${this.projection.altitudeSpan.toFixed(2)}*h),0.,0.,1.);
}
`,
      'r16float'
    );

    const width = small ? 768 : 1280;
    const height = Math.round((width * 3) / 4);
    this.slopes = trackTex('solar-map/terrain-slopes', width, height, 'rgba8unorm');
    this.slopeView = this.slopes.createView();

    const slopeWGSL = createSurveySlopeWGSL({
      originXZ: this.projection.coarseMinXZ,
      spanXZ: this.projection.coarseSpanXZ,
      maxHeight: this.projection.altitudeTop,
    });
    this.relief = triangle(device, 'solar-map/slope-bake', slopeWGSL, 'rgba8unorm');

    this.regions = [...this.sizes, 0, -1].map((span, i) => ({
      span,
      view:
        span < 0
          ? this.survey.createView()
          : span
            ? this.near.createView({ dimension: '2d', baseArrayLayer: i, arrayLayerCount: 1 })
            : this.view,
      setting: trackBuf('solar-map/region-span', new Float32Array([span, 0, 0, 0]), USAGE_BUF.UNIFORM),
      key: null,
    }));

    this.batches = [];
    this.cityShell = null;
    this.root = null;
    this.primed = false;
    this.counters = {
      reliefBytes: width * height * 4,
      reliefUpdates: 0,
      raster: [0, 0, 0, 0],
      local,
      city: [w, h],
      trees: 0,
    };
  }

  _releaseBuffer(buf) {
    if (!buf) return;
    if (this.resources) this.resources.release(buf);
    else buf.destroy();
  }

  bakeDistrict(world) {
    if (this.cityShell) {
      this._releaseBuffer(this.cityShell.vertex);
      this._releaseBuffer(this.cityShell.index);
      this.cityShell = null;
    }
    const q = districtOccluders(solarRoots(world));
    if (!q) return;
    const vertex = fixed(this.d, 'solar-map/occluder-vertices', q.xyz, USAGE_BUF.VERTEX);
    const index = fixed(this.d, 'solar-map/occluder-indices', q.ix, USAGE_BUF.INDEX);
    if (this.resources) {
      this.resources.track('buffer', vertex, q.xyz.byteLength, this.scope, 'solar-map/occluder-vertices');
      this.resources.track('buffer', index, q.ix.byteLength, this.scope, 'solar-map/occluder-indices');
    }
    this.cityShell = { pages: q.pages, count: q.ix.length, vertex, index };
    this.counters.buildings = {
      instances: q.instances,
      triangles: q.ix.length / 3,
      pages: q.pages.length,
      bytes: q.xyz.byteLength + q.ix.byteLength,
    };
  }

  forest(streams, forestSource) {
    for (const b of this.batches) this._releaseBuffer(b.mat);
    this.batches.length = 0;
    this.counters.trees = 0;
    const shapes = forestSource?.shapes || [];
    if (!shapes.length || !streams) return;
    const groups = new Map();
    for (const [m, asset] of shapes) {
      if (!groups.has(asset)) groups.set(asset, { total: 0, sources: [] });
      const group = groups.get(asset);
      group.total += m.count;
      group.sources.push(m);
    }
    const bank = streams.materials?.bank;
    for (const [asset, group] of groups) {
      const transforms = new Float32Array(group.total * 16);
      let at = 0;
      const ranges = [];
      for (const m of group.sources) {
        if (!m.boundingSphere) m.computeBoundingSphere();
        ranges.push({ sphere: m.boundingSphere, start: at / 16, count: m.count });
        transforms.set(m.instanceMatrix.array, at);
        at += 16 * m.count;
      }
      const mat = fixed(this.d, 'solar-map/canopy-instances', transforms, USAGE_BUF.VERTEX);
      if (this.resources) {
        this.resources.track('buffer', mat, transforms.byteLength, this.scope, 'solar-map/canopy-instances');
      }
      const bind = bank
        ? set(this.d, this.leaf.getBindGroupLayout(1), [bank.get(asset.material?.map), bank.edge])
        : null;
      this.batches.push({ mat, ranges, count: group.total, bind, g: streams.resources(asset.horizon) });
      this.counters.trees += group.total;
    }
  }

  invalidate() {
    this.primed = false;
    for (const t of this.regions) t.key = null;
  }

  encode(e, streams, frame, world) {
    if (this.disposed) return;
    const revision = world?.revision ?? null;
    const occluderRoots = solarRoots(world);
    const primaryRoot = occluderRoots.values().next().value ?? null;
    const next = revision !== this._lastRevision || primaryRoot !== this.root || !this.primed;
    if (next) {
      this.bakeDistrict(world);
      this.forest(streams, world?.forest ?? null);
      this.root = primaryRoot;
      this._lastRevision = revision;
      this.primed = true;
    }

    const eye = frame.eye ?? { x: frame.cameraPosition?.[0] ?? 0, z: frame.cameraPosition?.[2] ?? 0 };
    const sun = frame.sun ?? {
      x: frame.sunDir?.[0] ?? 0,
      y: frame.sunDir?.[1] ?? 1,
      z: frame.sunDir?.[2] ?? 0,
    };
    const uniform = frame.uniform;
    if (!uniform) return;

    for (const [i, t] of this.regions.entries()) {
      const span = Math.max(0, t.span * 0.25);
      const cx = span ? Math.floor(eye.x / span + 0.5) * span : 0;
      const cz = span ? Math.floor(eye.z / span + 0.5) * span : 0;
      const key = t.span < 0 ? 'permanent' : `${frame.grade ?? 'day'}:${cx}:${cz}`;
      if (!next && key === t.key) continue;
      t.key = key;
      this.counters.raster[i]++;
      const see = sunBounds(sun, cx, cz, t.span, this.projection.altitudeCenter, this.projection.depthRange * 0.5 + 1.25);
      let solids = 0;
      let crowns = 0;
      const pass = e.beginRenderPass({
        label: `solar-map/region-${i}`,
        colorAttachments: [],
        depthStencilAttachment: passDepth(t.view, 1),
      });
      const args = [uniform, t.setting];
      t.bind ??= set(this.d, this.pipeline.getBindGroupLayout(0), args);
      pass.setPipeline(this.pipeline);
      pass.setBindGroup(0, t.bind);
      if (primaryRoot?.children && streams) {
        for (const mesh of primaryRoot.children) {
          if (mesh.userData?.flat || mesh.userData?.local || !mesh.isMesh) continue;
          const geo = mesh.geometry;
          if (see && !see(geo.boundingSphere)) continue;
          const g = streams.resources(geo);
          pass.setVertexBuffer(0, g.vb);
          pass.setIndexBuffer(g.ib, g.format);
          const slices = geo.spatialSlices ?? geo.bxSlices;
          if (see && slices) {
            eachRun(slices, see, (start, n) => {
              pass.drawIndexed(n, 1, start);
              solids += n;
            });
          } else {
            pass.drawIndexed(g.count);
            solids += g.count;
          }
        }
      }
      const shell = this.cityShell;
      if (shell) {
        t.architecture ??= set(this.d, this.district.getBindGroupLayout(0), args);
        pass.setPipeline(this.district);
        pass.setBindGroup(0, t.architecture);
        pass.setVertexBuffer(0, shell.vertex);
        pass.setIndexBuffer(shell.index, 'uint32');
        if (see) {
          eachRun(shell.pages, see, (start, count) => {
            pass.drawIndexed(count, 1, start);
            solids += count;
          });
        } else {
          pass.drawIndexed(shell.count);
          solids += shell.count;
        }
      }
      if (this.batches.length) {
        t.leaves ??= set(this.d, this.leaf.getBindGroupLayout(0), args);
        pass.setPipeline(this.leaf);
        pass.setBindGroup(0, t.leaves);
        for (const { mat, ranges, count, bind, g } of this.batches) {
          if (bind) pass.setBindGroup(1, bind);
          pass.setVertexBuffer(0, g.vb);
          pass.setVertexBuffer(1, mat);
          pass.setIndexBuffer(g.ib, g.format);
          if (see) {
            eachRun(ranges, see, (start, n) => {
              pass.drawIndexed(g.count, n, 0, 0, start);
              crowns += n;
            });
          } else {
            pass.drawIndexed(g.count, count);
            crowns += count;
          }
        }
      }
      pass.end();
      this.counters[`region${i}`] = { triangles: solids / 3, crowns };
      if (t.span < 0) {
        const extract = e.beginRenderPass({
          label: 'solar-map/extract-height',
          colorAttachments: [passColor(this.top)],
        });
        extract.setPipeline(this.extract);
        this.source ??= set(this.d, this.extract.getBindGroupLayout(0), [t.view]);
        extract.setBindGroup(0, this.source);
        extract.draw(3);
        extract.end();
        const bank = streams?.materials?.bank;
        if (bank) {
          bank.pending.push(this.elevation);
          bank.prepare(e);
          const grade = e.beginRenderPass({
            label: 'solar-map/terrain-slopes',
            colorAttachments: [passColor(this.slopeView)],
          });
          this.atlas ??= set(this.d, this.relief.getBindGroupLayout(0), [this.heightView, bank.regular]);
          grade.setPipeline(this.relief);
          grade.setBindGroup(0, this.atlas);
          grade.draw(3);
          grade.end();
        }
        this.counters.reliefUpdates++;
      }
    }
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    const release = (r) => {
      if (!r) return;
      if (this.resources) this.resources.release(r);
      else r.destroy();
    };
    if (this.cityShell) {
      release(this.cityShell.vertex);
      release(this.cityShell.index);
      this.cityShell = null;
    }
    release(this.map);
    release(this.near);
    release(this.elevation);
    release(this.survey);
    release(this.slopes);
    for (const t of this.regions) release(t.setting);
    for (const b of this.batches) release(b.mat);
    this.batches.length = 0;
  }
}
