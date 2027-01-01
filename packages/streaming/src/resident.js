// ArcForge 2.1. A draw page owns immutable instance bindings. Selection,
// distance fade, per-view shadow and reflection decisions are live inputs.
// No object IDs, addresses or screen visibility are read back from the GPU.
import {pageBounds,packetMask,safePlanes} from './pass-mask.js'
import {createPacketKernel} from './packet-kernel.js'
export {sealTierPage,unsealTierPage} from './tier-page.js'
const sealed = Symbol('arcforge2.draw-page')
let revision = 0

/**
 * Opt an already positioned, stationary leaf group into cached GPU jobs.
 * The owner must have been marked with fixedInstances(). While sealed its
 * children, transforms, geometry, instance arrays, material assignments,
 * individual visibility and per-leaf flags must be immutable. Change the
 * group visibility, shared band.word and shared afTransit freely. Call
 * sealDrawPage again after modifying a leaf, before the next collect().
 * To go back to the ordinary live traversal use unsealDrawPage().
 */
export function sealDrawPage(owner) {
  if (!owner?.userData?.afStationary || !owner.afPlacementEpoch || !Array.isArray(owner.children)) {
    throw new TypeError('A draw page requires a positioned stationary group')
  }
  // A single authoring group often interleaves rigid pieces with animated
  // foliage or coverage bands. Keep their membership separate instead of
  // repeatedly trying, and rejecting, a full group compilation on each pan.
  let bandSet=false, band
  const fixed=[], other=[], indices=[]
  const list=owner.children
  for(let i=0;i<list.length;i++){
    const o=list[i],g=o.geometry,u=o.userData
    if (!o.isInstancedMesh||!g||!o.count||o.afHLOD||g.afSlices||g.afGrowth||
        u.afWeights||u.afForest||u.headlights||Array.isArray(o.material)||!o.visible||
        !o.material?.visible||bandSet&&band!==u.afBand) other.push(o)
    else {
      fixed.push(o)
      indices.push(i)
      if(!bandSet){band=u.afBand;bandSet=true}
    }
  }
  owner[sealed] = {version:++revision, length:list.length,
    fixed:other.length ? fixed : list, indices:other.length ? indices : null, rest:other.length?other:null}
  return owner
}
export function unsealDrawPage(owner) {
  if (owner) owner[sealed] = 0
  return owner
}

// A workgroup for each consecutive range of at most 256 instances. The
// directory records the exclusive prefix sum, base offset, transform pair
// and live coverage word of each block. One 16 B entry replaces many 32 B
// job uploads. Page lookup is uniform among the 64 lanes of a workgroup.
export const pageBindings = /* wgsl */`
@group(0) @binding(7) var<storage,read> pageJobs:array<Task>;
@group(0) @binding(8) var<storage,read> pageMap:array<vec4u>;
fn resolveTask(i:u32)->Task {
  if(i<clips.pageInfo.x){return tasks[i];}
  let cursor=i-clips.pageInfo.x;
  var lo=0u;
  var hi=clips.pageInfo.y;
  loop{
    if(lo>=hi){break;}
    let mid=(lo+hi)>>1u;
    if(pageMap[mid].x<=cursor){lo=mid+1u;}
    else{hi=mid;}
  }
  let p=pageMap[lo];
  var t=pageJobs[p.y+cursor];
  t.parent+=p.z;
  t.pad=p.w;
  if(clips.pageInfo.z==0u){t.flags&=~8u;}
  return t;
}`

// Grow-only slabs, powers of two per page; coalesce dirty updates on the
// host. Bounded by live/retained cells, independent of distance travelled.
const ceiling = n => 2 ** Math.ceil(Math.log2(Math.max(1, n)))
export class DrawDirectory {
  constructor(storage, directory, capacity = 1024) {
    this.storage = storage
    this.directory = directory
    this.slab = new Uint32Array(8 * ceiling(capacity))
    this.table = new Uint32Array(4 * 256)
    this.holes = new Map()
    this.cursor = 0
    this.dirtyStart = Infinity
    this.dirtyEnd = 0
    this.clearFrame()
  }
  clearFrame() {
    this.size = 0
    this.count = 0
    this.uploaded = 0
  }
  reserve(count) {
    const slots = ceiling(count)
    const lo = this.holes.get(slots)?.pop() ?? this.cursor
    if (lo === this.cursor) this.cursor += slots
    if (this.cursor * 8 > this.slab.length) {
      const v = new Uint32Array(ceiling(this.cursor) * 8)
      v.set(this.slab)
      this.slab = v
    }
    this.dirtyStart = Math.min(this.dirtyStart, lo)
    this.dirtyEnd = Math.max(this.dirtyEnd, lo + count)
    return lo
  }
  free(first, count) {
    const slots = ceiling(count)
    if (first + slots === this.cursor) this.cursor = first
    else {
      const holes = this.holes.get(slots)
      if (holes) holes.push(first)
      else this.holes.set(slots, [first])
    }
  }
  add(first, count, slot, band) {
    const j = this.size++ * 4
    if (j >= this.table.length) {
      const v = new Uint32Array(this.table.length * 2)
      v.set(this.table)
      this.table = v
    }
    this.table[j] = this.count + count
    this.table[j + 1] = first - this.count // unsigned offset, WGSL u32 addition wraps
    this.table[j + 2] = slot
    this.table[j + 3] = band
    this.count += count
  }
  flush() {
    let lo = this.dirtyStart
    if (this.dirtyEnd > lo) {
      if (this.dirtyEnd * 32 > this.storage.buffer.size) {
        // Stream.grow(..., false) creates a fresh GPU buffer.
        this.dirtyEnd = Math.max(this.dirtyEnd, this.cursor)
        lo = 0
      }
      const bytes = (this.dirtyEnd - lo) * 32
      this.storage.write(this.slab.subarray(lo * 8, this.dirtyEnd * 8), bytes / 4, lo * 32)
      this.uploaded = bytes
      this.dirtyStart = Infinity
      this.dirtyEnd = 0
    }
    if (this.size) this.directory.write(this.table, this.size * 4)
  }
  dispose() {
    this.storage.dispose()
    this.directory.dispose()
    this.holes.clear()
    this.slab = this.table = null
  }
}

// The GPU owns stable culling jobs. The host holds only resource lifetime,
// draw capacity, material priority and the compact active page directory.
export class ResidentDraws {
  constructor(storage, directory, capacity, check = false, keep = 19, accelerate = true) {
    this.retention = this.keep = Math.max(19,Math.min(720,keep | 0))
    this.pages = new Map()
    this.sums = new Uint32Array(4096)
    this.kernel = accelerate ? createPacketKernel() : null
    this.usePacketKernel = !!this.kernel
    this.active = []
    // Recently observed very large pages must not keep an array of
    // distant scene nodes hot. Entry holders are cleared on retirement.
    this.lookup = new Array(4096)
    this.directory = new DrawDirectory(storage, directory, capacity)
    this.check = check
    this.built = this.retired = 0
  }
  begin(enabled, stamp, pressure = false) {
    // Long yaw sweeps can take several seconds. A stationary camera may
    // keep inactive commands, but a continuous flight must never reserve
    // its entire route. Drop pins before resizing another arena slab.
    this.keep = pressure ? Math.min(this.retention, 126) : this.retention
    this.active.length = 0
    this.items = this.slots = this.instances = this.batches = 0
    this.directory.clearFrame()
    if (!enabled) this.clear()
    else if ((stamp & 15) === 0) {
      for (const p of this.pages.values()) if (stamp - p.last > this.keep) this.drop(p)
    }
  }
  clear() {
    for (const p of this.pages.values()) this.drop(p)
  }
  drop(p) {
    if (!p || !this.pages.delete(p.owner)) return
    if(this.lookup[p.key?.version&4095]===p)this.lookup[p.key.version&4095]=undefined
    this.kernel?.release(p)
    this.directory.free(p.first, p.jobs)
    for (const w of p.batches) w.b.pinnedBy.delete(p)
    if (p.lease) for (const m of p.touch) if(m.locked) p.lease.unlease(m.locked)
    for (const {r, receive} of p.members) {
      if (r.page !== p) continue
      r.page = null
      if (r.last < p.last) {
        r.last = p.last
        r.slot = p.slot + receive
        r.validBake = true
      }
    }
    this.retired++
  }
  compile(owner, list, s, layers, mirror, describe) {
    const page = describe(s, owner, list, s.serial)
    if (!page) return
    const first = page.members[0], band = first.u.afBand, shared = owner.userData.afTransit
    const batches = new Map(), touch = []
    let needed = false
    for (const m of page.members) {
      const {o, r, b, u} = m
      if (!o.visible || !(o.layers.mask & layers) || !m.material.visible || !b.mat.live ||
          b.geo.released || s.ring[b.index] !== b || u.afBand !== band || u.afTransit !== shared ||
          m.n !== o.count || o.parent !== owner || r.page || (m.plain & 1) && !b.shadows) return
      if (m.tide && !b.tide) needed = true
      m.receive = +!!o.receiveShadow
      const q = batches.get(b)
      if (q) q.n += m.n
      else batches.set(b, {b, n:m.n})
      // Keep the frequently visited lease records compact. A member
      // also has many authoring and validation references, all cold
      // during normal projection. Snapshot its unit placement only.
      if(b.geo.entry)touch.push({geo:b.geo,o:m.o,n:m.n,
        x:m.bound?.x??0,y:m.bound?.y??0,z:m.bound?.z??0,
        bound:!!m.bound,radius:m.radius,maxScale:m.maxScale,locked:null})
    }
    if (mirror && needed) return
    page.first = this.directory.reserve(page.jobs)
    page.key = owner[sealed]
    page.size = page.members.length
    this.lookup[page.key.version&4095]=page
    page.owner = owner
    page.layers = layers
    page.last = s.serial
    page.slot = 0
    page.batches = Array.from(batches.values())
    page.additions = new Uint32Array(page.batches.length * 2)
    let offset = 0
    for (const w of page.batches) {
      page.additions[offset++] = w.b.index * 2
      page.additions[offset++] = w.n
    }
    for (const w of page.batches) (w.b.pinnedBy ??= new Set()).add(page)
    // A surface compiler may skip geometry revalidation only for the
    // lifetime of an explicit immutable lease. Geometry disposal still
    // invalidates every page referencing the corresponding draw.
    page.lease = !this.check && s.assets?.lease && s.assets?.unlease ? s.assets : null
    if (page.lease) for (const m of touch) {
      m.locked = m.geo.entry
      page.lease.lease(m.locked)
    }
    page.bounds = pageBounds(page.members)
    page.packet = this.kernel?.register(page) || 0
    page.touch = touch
    page.band = band
    page.flags = band?.flags || 0
    page.needsTide = needed
    const v = this.directory.slab
    let at = page.first * 8
    for (const m of page.members) {
      m.r.page = page
      for (let j = 0; j < m.n; j += 256) {
        v[at++] = m.r.first + j
        v[at++] = Math.min(256, m.n - j)
        v[at++] = m.receive
        v[at++] = m.b.index
        v[at++] = m.plain | m.tide | page.flags
        v[at++] = 0
        v[at++] = 0
        v[at++] = 0
      }
    }
    this.pages.set(owner, page)
    this.built++
    return page
  }
  // Full live checks are available for development and differential tests.
  validate(p, list) {
    for (let i = 0; i < p.members.length; i++) {
      const m = p.members[i], o = list[p.key.indices ? p.key.indices[i] : i]
      if (o !== m.o || !o.visible || o.count !== m.n || !o.material.visible ||
          o.material !== m.material || o.geometry !== m.geometry || !(o.layers.mask & p.layers) ||
          o.receiveShadow !== !!m.receive || o.castShadow !== m.cast || o.userData.afBand !== p.band ||
          o.instanceMatrix !== m.matrix || m.matrix.version !== m.mv || o.instanceColor !== m.color ||
          m.color?.version !== m.cv || m.pos.version !== m.pv || m.normal?.version !== m.nv ||
          m.draw.start !== m.start || m.draw.count !== m.length || m.r.primary !== m.b ||
          m.u.afTransit !== p.owner.userData.afTransit || o.afHLOD) return false
    }
    return true
  }
  select(s, owner, list, layers, mirror, describe) {
    if (!owner) return false
    const key = owner[sealed]
    let p = key?this.lookup[key.version&4095]:null
    if(!p||p.owner!==owner)p=this.pages.get(owner)
    if (p) {
      if (!owner[sealed] || p.key !== owner[sealed] || p.epoch !== owner.afPlacementEpoch ||
          list.length !== key.length || layers !== p.layers ||
          (p.band?.flags || 0) !== p.flags || s.serial + 1 - p.last > this.keep ||
          this.check && !this.validate(p, list)) {
        this.drop(p)
        return false
      }
      if (mirror && p.needsTide) {
        // The job already contains its reflection eligibility. Expand
        // destination capacity once, preserving all pinned source slots.
        for (const m of p.members) if (m.tide) m.b.tide = true
        s.sequenceDirty = true
        p.needsTide = false
      }
    } else {
      if (!key || key.length!==list.length || !key.fixed.length) return false
      p = this.compile(owner, key.fixed, s, layers, mirror, describe)
      if (!p) return false
    }
    this.items += p.size
    this.instances += p.instances
    const f = owner.userData.afTransit
    p.fade = !!(f?.weight || f?.cap < 1)
    if (p.fade) this.slots += 2
    this.active.push(p)
    return key
  }
  emit(s, base, eye2, rows, unit, frame) {
    const planes = s.filterPackets ? [
      safePlanes(frame.planes[0]), safePlanes(frame.planes[1]), safePlanes(frame.planes[2]),
      safePlanes(frame.planes[3]), safePlanes(frame.tide?.enabled && frame.tide.planes)
    ] : null
    const serial = s.serial, model = s.modelData, a = s.assets, d = this.directory
    const size = s.ring.length * 2
    if (size > this.sums.length) this.sums = new Uint32Array(ceiling(size))
    this.eye2 = eye2
    this.stamp = serial
    const sums = this.sums
    const batch=this.usePacketKernel&&this.active.length>=32&&!d.size
      ? this.kernel?.stage(planes,this.active.length,sums.length) : null
    if(!batch)sums.fill(0)
    for (let i = 0; i < this.active.length; i++) {
      const p = this.active[i]
      const previous = +(frame.history !== false && p.last === serial - 1)
      let slot = base + 2 * previous
      if (p.fade) {
        const f = p.owner.userData.afTransit
        slot = base + rows
        for (let j = 0; j < 2; j++) {
          const at = rows++ * 20
          model.set(unit, at)
          model[at+17] = f.cap < 1 ? -f.cap : j
          model[at+18] = previous
          model[at+19] = f.weight || 0
        }
      }
      p.slot = slot
      p.last = serial
      if(batch){
        const at=i*4
        batch[at]=p.packet
        batch[at+2]=slot
        batch[at+3]=p.band?.word||0
      }else this.addPage(p,planes)
      if (a) for (let j = 0; j < p.touch.length; j++) {
        const m = p.touch[j], entry = m.geo.entry
        if (!entry || a.needCandidates===false && entry.state===0) continue
        if (m.bound) a.focus.placed(entry, m, m.radius, m.maxScale, m.n)
        else a.touch(entry,m.o)
      }
    }
    if(batch&&!this.kernel.commit(sums,d)){
      // A page may have been retired after selection but before the draw.
      // Only retry the aggregation, never repeat leases, transforms or touches.
      sums.fill(0)
      for(const p of this.active)this.addPage(p,planes)
    }
    d.flush()
    return rows
  }
  addPage(p,planes) {
    const sums=this.sums,v=p.additions,mask=planes?packetMask(p.bounds,planes):31
    this.directory.add(p.first,p.jobs,p.slot,p.band?.word||0)
    for(let j=0;j<v.length;j+=2){
      const index=v[j]
      sums[index]+=v[j+1]
      sums[index+1]|=mask
    }
  }
  dispose() {
    this.clear()
    this.kernel?.dispose()
    this.active.length = 0
    this.directory.dispose()
  }
}
