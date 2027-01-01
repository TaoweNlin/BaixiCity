// One 16-byte plan per batch. GPU expands it to five 20-byte native
// draw records and resets all instance counters before visibility runs.
// Hole indices are cleared explicitly so live render bundles cannot draw a
// retired batch. No indirect arguments are copied back during gameplay.

export const resetBatches = /* wgsl */`
struct IndexedDraw { count:u32, visible:u32, start:u32, base:i32, offset:u32 }
@group(0) @binding(0) var<storage,read> plans:array<vec4u>;
@group(0) @binding(1) var<storage,read_write> commands:array<IndexedDraw>;
@compute @workgroup_size(64)
fn work(@builtin(global_invocation_id) gid:vec3u){
 let group=gid.x;
 let i=group*5u;
 if(group>=arrayLength(&plans)||i+4u>=arrayLength(&commands)){return;}
 let a=plans[group];
 let n=a.z&1073741823u;
 let s=select(0u,n,(a.z&2147483648u)!=0u);
 let origin=a.w+n;
 commands[i]=IndexedDraw(a.x,0u,a.y,0,a.w);
 commands[i+1u]=IndexedDraw(a.x,0u,a.y,0,origin);
 commands[i+2u]=IndexedDraw(a.x,0u,a.y,0,origin+s);
 commands[i+3u]=IndexedDraw(a.x,0u,a.y,0,origin+s*2u);
 commands[i+4u]=IndexedDraw(a.x,0u,a.y,0,origin+s*3u);
}`;

/**
 * Plan 16-byte indirect batch records and reserve contiguous visible-slot ranges.
 * Uses group iteration order (never reusable slot order) so all passes share
 * consistent base offsets after handoff.
 *
 * @param {Array<{index:number,n:number,start:number,length:number,shadows?:boolean,tide?:boolean,geo?:{count?:number,drawRangeOverride?:{start:number,length:number}|null}}>} groups
 * @param {number[]} holes
 * @param {Uint32Array} data
 * @returns {number} Total visible slot capacity required.
 */
export function planBatches(groups, holes, data, resident) {
  for (let i = 0; i < holes.length; i++) {
    const j = holes[i] * 4;
    if (j + 3 < data.length) {
      data[j] = data[j + 1] = data[j + 2] = data[j + 3] = 0;
    }
  }
  let base = 0, added = 0;
  const sums=resident?.sums;
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    const j = g.index * 4;
    // Fold page totals into the same sequential pass that plans slot
    // ranges. Sparse page indices never trigger a scan of inactive mesh
    // objects. Batches created after the sum pass only contain live draws.
    if (sums) {
      const k=g.index*2;
      const n=k<sums.length ? sums[k] : 0;
      g.fixedCount=n;
      g.mask=n?sums[k+1]:0;
      if(n){
        if(!g.n)added++;
        g.n+=n;
        g.seen=resident.stamp;
        if(g.mat.clear&&g.z<resident.eye2)g.z=resident.eye2;
      }
    }
    const n = g.n;
    const alt = g.geo?.drawRangeOverride;
    if (alt && g.start === 0 && g.length === g.geo.count) {
      data[j] = n ? alt.length : 0;
      data[j + 1] = alt.start;
    } else {
      data[j] = n ? g.length : 0;
      data[j + 1] = g.start;
    }
    data[j + 2] = n | (g.shadows ? 0x80000000 : 0);
    data[j + 3] = base;
    base += n * (1 + (g.shadows ? 3 : 0) + (g.tide ? 1 : 0));
  }
  if(resident)resident.batches=added;
  return base;
}

/**
 * Resolve a non-indirect `drawIndexed` argument tuple from the planned batch
 * data. Guarantees `firstInstance === 0` so WebGPU devices without the
 * `indirect-first-instance` feature never fail validation or hard-crash.
 *
 * @param {{index:number,n:number,start:number,length:number,shadows?:boolean,tide?:boolean,geo?:{count?:number,drawRangeOverride?:{start:number,length:number}|null}}} batch
 * @param {boolean} isShadow
 * @param {boolean} isTide
 * @returns {{ indexCount: number, instanceCount: number, firstIndex: number, baseVertex: number, firstInstance: 0 } | null}
 */
export function resolveDirectDraw(batch, isShadow = false, isTide = false) {
  const instanceCount = batch?.n | 0;
  if (instanceCount <= 0) return null;
  if (isShadow && !batch.shadows) return null;
  if (isTide && !batch.tide) return null;
  const alt = batch.geo?.drawRangeOverride;
  const useAlt = alt && batch.start === 0 && batch.length === batch.geo.count;
  const indexCount = (useAlt ? alt.length : batch.length) | 0;
  const firstIndex = (useAlt ? alt.start : batch.start) | 0;
  if (indexCount <= 0) return null;
  return {
    indexCount,
    instanceCount,
    firstIndex,
    baseVertex: 0,
    firstInstance: 0,
  };
}
