import * as T from 'three';
import { prepareTiers, emitTiers } from './tier-page.js';
import { ResidentDraws, pageBindings } from './resident.js';
import { MultiDraw } from './multi-draw.js';
import { IndexRangeCuller } from './index-ranges.js';
import { cullBounds, submitRuns } from './pass-mask.js';
import { fixed, upload, kernel, set } from '@arcforge2/gpu';
import { packLOD, plantLOD, selectLOD } from './lod.wgsl.js';
import { planBatches, resetBatches, resolveDirectDraw } from './indirect.js';
import { visitFrame as defaultVisitFrame } from './traversal.js';

const BUF_USAGE = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage : {
  MAP_READ: 0x0001,
  MAP_WRITE: 0x0002,
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  INDEX: 0x0010,
  VERTEX: 0x0020,
  UNIFORM: 0x0040,
  STORAGE: 0x0080,
  INDIRECT: 0x0100,
  QUERY_RESOLVE: 0x0200,
};

const MAP_READ_MODE = typeof GPUMapMode !== 'undefined' ? GPUMapMode.READ : 0x0001;

// Immutable source stream in a pooled GPU arena. Each entry holds a local
// affine transform, unclamped tint/metadata, and bounding sphere.
export const instancesWGSL = /* wgsl */`
struct Item {
 r0: vec4f, r1: vec4f, r2: vec4f, tint: vec4f, bounds: vec4f,
}
struct Model {
 matrix: mat4x4f, extent: vec4f,
}
struct Slot { source:u32, parent:u32, }
`;

const makeCullWGSL = paged => instancesWGSL + packLOD + /* wgsl */`
struct Task {
 first: u32, count: u32, parent: u32, groupIndex: u32,
 flags: u32, level:u32, minLevel:u32, pad:u32,
}
struct Draw {
 count:u32, visible:atomic<u32>, firstIndex:u32, baseVertex:i32, firstInstance:u32,
}
struct Frusta {
 planes:array<vec4f,24>, eye:vec4f, pixel:vec4f,
 previous:mat4x4f, viewport:vec4f, threshold:vec4f,
 opposite:array<vec4f,6>, water:vec4f, trees:vec4f, forest:vec4f,
 ${paged ? 'pageInfo:vec4u,' : ''}
}
@group(0) @binding(0) var<uniform> clips: Frusta;
@group(0) @binding(1) var<storage,read> items:array<Item>;
@group(0) @binding(2) var<storage,read> models:array<Model>;
@group(0) @binding(3) var<storage,read> tasks:array<Task>;
@group(0) @binding(4) var<storage,read_write> visible:array<Slot>;
@group(0) @binding(5) var<storage,read_write> commands:array<Draw>;
@group(0) @binding(6) var pyramid:texture_2d<f32>;
${paged ? pageBindings : ''}
// The pyramid is from the last submitted frame in its original projection.
// Only stable geometry may use it. All four min-depth cells must obscure the
// nearest possible sphere depth; a background sample makes the test fail open.
fn hidden(center:vec4f,radius:f32)->bool{
 if(clips.viewport.z<.5){return false;}
 let q=clips.previous*center;
 let front=q.w-radius;
 if(front<4.5){return false;}
 let dims=clips.viewport.xy;
 let norm=q.xy/q.w;
 let mid=(norm*vec2f(.5,-.5)+.5)*dims;
 let expand=radius*(vec2f(clips.pixel.x)+.5*abs(norm)*dims)/front;
 let guard=vec2f(clips.viewport.w);
 let lo=mid-expand-guard;let hi=mid+expand+guard;
 let span=max(hi.x-lo.x,hi.y-lo.y);
 if(span>232.||any(lo<vec2f(.0))||any(hi>=dims)){return false;}
 let k=min(textureNumLevels(pyramid)-1u,u32(max(.0,ceil(log2(max(span,2.)))-1.)));
 let upper=textureDimensions(pyramid,i32(k))-1u;
 let sh=vec2u(k+1u);
 let a=min(vec2u(lo)>>sh,upper);let b=min(vec2u(hi)>>sh,upper);
 if(any(b-a>vec2u(1u))){return false;}
 let m=i32(k);
 let z0=textureLoad(pyramid,a,m).y;
 let z1=textureLoad(pyramid,vec2u(b.x,a.y),m).y;
 let z2=textureLoad(pyramid,vec2u(a.x,b.y),m).y;
 let z3=textureLoad(pyramid,b,m).y;
 let back=min(min(z0,z1),min(z2,z3));
 // Infinite-far near/d is strictly more conservative than finite reverse Z.
 return back>clips.threshold.x/(front-.315)*1.007;
}
fn inside(c:vec4f,r:f32,base:u32)->bool{
 for(var j=0u;j<6u;j++){
   if(dot(c,clips.planes[base+j]) < -r){return false;}
 }
 return true;
}
fn reflected(c:vec4f,r:f32)->bool{
 if(c.y+r<=clips.water.x){return false;}
 for(var j=0u;j<6u;j++){
   if(dot(c,clips.opposite[j]) < -r){return false;}
 }
 return true;
}
@compute @workgroup_size(64)
fn work(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) id:u32){
 ${paged ? 'let gid=group.x+65535u*group.y;if(gid>=clips.pageInfo.w){return;}let t=resolveTask(gid);' : 'let t=tasks[group.x];'}
 let world=models[t.parent];
 for(var index=id;index<t.count;index+=64u){
  let local=items[t.first+index].bounds;
  let center=world.matrix*vec4f(local.xyz,1.);
  let r=max(.0002,world.extent.x*local.w);
  let d=distance(center.xyz,clips.eye.xyz);
  let plant=(t.flags & 2u)!=0u;
  let meadow=(t.flags & 16u)!=0u;
  var level=0u;
  ${selectLOD}
  let backdrop=portion;
  if(plant){
    let spatial=(t.flags & 32u)!=0u;
    let smallPlant=(t.flags & 64u)!=0u;
    let optical=clamp(sqrt(max(.001,clips.pixel.x/802.)),.77,1.54);
    let factor=select(.804,.513,smallPlant)*optical;
    var dist=select(distance(center.xz,clips.eye.xz),d/factor,spatial);
    if(groupTree){dist=treeDistance/max(1.,optical);}
    if(meadow){
       dist=d/clamp(optical,1.,1.32);
       if(dist>56.+r){continue;}
       let stagger=fract(dot(fract(center.xz*.1031),vec2f(26.83,31.41)));
       dist*=1.+(.5-stagger)*.227;
    }
    let nearBand=select(clips.pixel.z,clamp(clips.pixel.z*.535,5.,8.84),meadow);
    let farBand=select(clips.pixel.w,min(29.52,clips.pixel.w*.465),meadow);
    ${plantLOD}
  }
  let size=r*clips.pixel.x/max(.05,d-r);
  if(size<clips.pixel.y){continue;}
  if((t.flags&8u)!=0u&&size>clips.water.y&&(!plant||t.level==2u)&&reflected(center,r)){
   let c=t.groupIndex*5u+4u;
   let offset=atomicAdd(&commands[c].visible,1u);
   visible[commands[c].firstInstance+offset]=Slot(t.first+index,ownership(t.parent,backdrop));
  }
  let passes=select(1u,1u+u32(clips.eye.w),(t.flags&1u)==1u);
  for(var layer=0u;layer<passes;layer++){
   if((layer==0u||layer>3u)&&(t.flags&4u)!=0u){continue;}
   if(layer==0u&&emptySpan(portion)){continue;}
   if(layer>0u&&(shadowSkip||emptySpan(backdrop)||r<clips.threshold[layer])){continue;}
   if((meadow||(t.flags&64u)!=0u)&&layer>0u&&(layer>1u||d>13.6)){continue;}
   if(plant){
     let levelForLayer=max(level,select(0u,layer-1u,layer>1u));
     if(layer>0u&&t.level!=levelForLayer){continue;}
   }
   if(inside(center,r,layer*6u)){
    if(layer==0u&&world.extent.z>.5&&hidden(center,r)){continue;}
    let c=t.groupIndex*5u+layer;
    let offset=atomicAdd(&commands[c].visible,1u);
    let shadowRange=select(backdrop,vec2f(0.,1.),groupTree);
    let owner=ownership(t.parent,select(shadowRange,portion,layer==0u));
    visible[commands[c].firstInstance+offset]=Slot(t.first+index,owner);
   }
  }
 }
}`;

export const cullWGSL = makeCullWGSL(false);
export const pagedCullWGSL = makeCullWGSL(true);
const primaryStream = {
  arrayStride: 32,
  stepMode: 'vertex',
  attributes: [
    { shaderLocation: 0, offset: 0, format: 'float32x3' },
    { shaderLocation: 1, offset: 12, format: 'snorm16x2' },
    { shaderLocation: 2, offset: 16, format: 'float32x2' },
    { shaderLocation: 3, offset: 24, format: 'float16x4' },
  ],
};
const extraAttribute = (width, format) => ({
  arrayStride: width,
  stepMode: 'vertex',
  attributes: [{ shaderLocation: 4, offset: 0, format }],
});
export const geometryFormat = {
  0: [primaryStream],
  1: [primaryStream, extraAttribute(4, 'float32')],
  4: [primaryStream, extraAttribute(16, 'float32x4')],
};

export function metadata(g) {
  const a = g.attributes;
  const field = a.finish || a.partKind || a.faceFinish;
  if (!field || field.count !== a.position.count || field.itemSize > 4) return 0;
  return field.itemSize === 1 && !(a.faceFinish && a.panelUV?.count === field.count && a.panelUV.itemSize === 4) ? 1 : 4;
}

const alignPow2 = (n) => Math.max(1, 2 ** Math.ceil(Math.log2(Math.max(1, n))));

/**
 * Eight reusable size classes per octave so large instance batches stay tight
 * without turning every instance count into a distinct pool.
 */
export function blockSize(count) {
  const safe = Math.max(1, count | 0);
  const quantum = 1 << Math.max(0, 28 - Math.clz32(Math.max(1, safe - 1)));
  return Math.ceil(safe / quantum) * quantum;
}

const noGroups = [null];
const registration = Symbol('arcforge2.streams');
const identity = new T.Matrix4();
const unit = new Float32Array(identity.elements);
const originRow = new Float32Array([...unit, 1]);

function initializeBank(rows) {
  for (let i = 0; i < 4; i++) {
    rows.set(unit, 20 * i);
    rows.set([1, i & 1, i >> 1, 0], 20 * i + 16);
  }
  return rows;
}

// Rigid depth eligibility is geometry/material metadata, never a camera
// decision. Cache it with the other pipeline flags. Do not walk all vertex
// attribute dictionaries each time a single far street enters the scene.
function hasSeed(r,mat) {
  return !!mat.coverageDepth && (mat.auxiliaryAlpha || (r.g.attributes?.color?.itemSize ?? 0)<4)
}
const bySurface = (a, b) => a.mat.order - b.mat.order || a.mat.sort - b.mat.sort;
const byDepth = (a, b) => a.mat.depthSort - b.mat.depthSort || a.mat.sort - b.mat.sort;

// Each addition was appended to the group map. Merge it after all previous
// equal keys to preserve exactly the stable full-sort order. Reused indirect
// indices must match the batch object, not only the old slot number.
function retainedOrder(before, added, ring, compare) {
  added.sort(compare);
  if (!before.length) return added;
  const out = [];
  let j = 0, changed = added.length !== 0;
  for (let i = 0; i < before.length; i++) {
    const b = before[i];
    if (ring[b.index] !== b) { changed = true; continue; }
    while (j < added.length && compare(added[j], b) < 0) out.push(added[j++]);
    out.push(b);
  }
  while (j < added.length) out.push(added[j++]);
  return changed ? out : before;
}

// Separate the hot runs from the general mesh compiler. A native cell is
// already in metres, so its job needs no matrix conversion. Process a whole
// contiguous run without exposing the cold material/mesh path to the JIT.
// The exit index resumes normal collection at exactly the first changed item.
function streamSurvey(stream, first, slotBase, eyeSquare, mirrored, jobCount, out) {
  const items = stream.objects, task = stream.jobs, bank = stream.entries;
  const ring = stream.ring, serial = stream.serial, assets = stream.assets;
  let active = 0, instances = 0, i = first;
  for (; i < items.length; i++) {
    if (stream.blockStarts[i]&&i!==first) break;
    const o = items[i];
    const rec = o[registration];
    if (!rec?.frozen || !rec.repeat || rec.bank !== bank || rec.last !== serial - 1) break;
    const n = o.isInstancedMesh ? o.count : 1, g = o.geometry, b = rec.primary;
    if (o.parent !== rec.owner || rec.epoch !== rec.owner.afPlacementEpoch ||
        n !== rec.count || o.material !== rec.src || !rec.src.visible || g.id !== rec.geoId ||
        g.attributes.position.version !== rec.version || rec.matrices !== o.instanceMatrix ||
        rec.colors !== o.instanceColor || rec.mv !== (rec.matrices?.version ?? 0) ||
        rec.cv !== (rec.colors?.version ?? 0) || ring[b.index] !== b ||
        !b.mat.live || b.geo.released || (jobCount + Math.ceil(n / 256)) * 8 > task.length) break;
    const u = o.userData, x = u.afTransit
    const mirror = mirrored && b.mat.reflectable && !u.shadowOnly && !u.skipTide ? 8 : 0;
    const cast = +(!b.mat.clear && (o.castShadow || b.mat.cast));
    if ((mirror && !b.tide) || (cast && !b.shadows) || x?.weight || x?.cap < 1 ||
        g.afSlices || u.afWeights || o.afHLOD || g.afGrowth || u.afForest ||
        b.geo.version!==rec.version+(g.attributes.normal?.version||0) ||
        g.drawRange.start!==b.start || Math.min(b.geo.count-b.start,g.drawRange.count)!==b.length) break;
    if (assets && b.geo.entry) assets.touch(b.geo.entry, o);
    if (b.mat.clear) b.z = Math.max(b.z, eyeSquare);
    const band = u.afBand, flags = cast + mirror + (u.shadowOnly?4:0) +
      (u.spatialGrowth?32:0) + (u.smallPlants?64:0) + (u.afTrunk?256:0) + (band?.flags||0), word = band?.word || 0;
    const slot = slotBase + (o.receiveShadow ? 1 : 0);
    rec.slot = slot; rec.last = serial; rec.validBake = true;
    if (!b.n) active++;
    b.seen = serial; b.n += n; instances += n;
    for (let j = 0; j < n; j += 256) {
      const p = jobCount++ * 8;
      task[p] = rec.first + j; task[p + 1] = Math.min(256, n - j);
      task[p + 2] = slot; task[p + 3] = b.index; task[p + 4] = flags;
      task[p + 5] = 0; task[p + 6] = 0; task[p + 7] = word;
    }
  }
  out.jobs = jobCount; out.active = active; out.instances = instances;
  return i;
}


// A single unscaled mesh may represent a tiled height field. Validate its
// ranges once before replaying any one of them; a changed draw range, edit,
// pass membership or freed resource takes the ordinary object path.
function replaySlices(s,o,rec,g,base,mirror,jobs,out) {
  const list=g.afSlices, n=list.length, pages=rec.pages, data=s.jobs
  if(!n||o.isInstancedMesh||!rec.unit||rec.count!==n||n!==pages?.length||
     rec.last!==s.serial-1||rec.bank!==s.entries||rec.geoId!==g.id||
     rec.version!==g.attributes.position.version||!rec.old.equals(o.matrixWorld)||
     !o.material.visible||rec.src!==o.material||g.afGrowth||o.afHLOD||(jobs+n)*8>data.length)return false
  const u=o.userData
  if(u.afWeights||u.afForest||u.afTransit?.weight||u.afTransit?.cap<1||u.afTrunk)return false
  const mat=rec.surface,b=pages[0],geo=b?.geo
  if(!mat?.live||mat.clear||!geo||geo.entry||geo.released||geo.g!==g||
     geo.version!==rec.version+(g.attributes.normal?.version||0))return false
  const cast=o.castShadow||mat.cast
  const wet=mirror&&mat.reflectable&&!u.skipTide&&!u.shadowOnly
  const ring=s.ring
  for(let i=0;i<n;i++){
    const m=pages[i],section=list[i]
    if(!m||!section||m.mat!==mat||m.geo!==geo||ring[m.index]!==m||
       (cast&&!m.shadows)||(wet&&!m.tide)||
       m.start!==Math.max(g.drawRange.start,section.start||0)||
       m.length!==Math.min(geo.count-m.start,section.count??Infinity,g.drawRange.count))return false
  }
  const band=u.afBand,flags=(cast?1:0)+(u.shadowOnly?4:0)+(wet?8:0)+
    (u.spatialGrowth?32:0)+(u.smallPlants?64:0)+(band?.flags||0)
  const slot=base+2+(+!!o.receiveShadow)
  let active=0
  for(let i=0;i<n;i++){
    const m=pages[i],p=(jobs+i)*8
    if(!m.n)active++
    m.n++;m.seen=s.serial
    data[p]=rec.first+i;data[p+1]=1;data[p+2]=slot;data[p+3]=m.index
    data[p+4]=flags;data[p+5]=data[p+6]=0;data[p+7]=band?.word||0
  }
  rec.slot=slot;rec.last=s.serial;rec.prevMv=rec.mv
  out.jobs=jobs+n;out.active=active;out.instances=n
  return true
}

// Keep validation and the temporal transform write of ordinary movers
// independently optimizable from cold geometry uploads and shader discovery.
// No mesh count, previous transform, coverage or shadow flag is inferred.
function replayMover(s,o,old,g,n,resident,hlod,jobs,rows,baseModel,eye,mirror,out) {
  const ring=s.ring, model=s.modelData, serial=s.serial;
  if (
    (jobs + (hlod ? hlod.jobs : Math.ceil(n / 256))) * 8 <= s.jobs.length &&
    old.bank === s.entries && old.last === serial - 1 &&
    old.count === resident && old.geoId === g.id && old.version === g.attributes.position.version &&
    old.src === o.material && old.src.visible &&
    old.matrices === o.instanceMatrix && old.colors === o.instanceColor &&
    old.mv === (old.matrices?.version ?? 0) && old.cv === (old.colors?.version ?? 0) &&
    old.owner === o.parent && !o.userData?.afWeights && !g.afSlices && !g.afGrowth && !o.userData?.afForest
  ) {
    const b = old.primary;
    const r = b.geo;
    const mat = b.mat;
    if (
      ring[b.index] === b && mat.live && !r.released &&
      r.version === g.attributes.position.version + (g.attributes.normal?.version || 0) &&
      g.drawRange.start === b.start && Math.min(r.count - b.start, g.drawRange.count) === b.length &&
      (b.shadows || mat.clear || !(o.castShadow || mat.cast)) &&
      (b.tide || !mirror || !mat.reflectable || o.userData?.skipTide || o.userData?.shadowOnly)
    ) {
      if (r.entry) s.assets.touch(r.entry, o);
      const u = o.userData || {};
      const band = u.afBand;
      const trans = u.afTransit;
      const receive = trans?.cap < 1 ? -trans.cap : +!!o.receiveShadow;
      const amount = trans?.weight || 0;
      const vm = o.matrixWorld;
      const fixedEpoch = old.epoch && old.epoch === o.parent?.afPlacementEpoch;
      const still = !!fixedEpoch || old.old.equals(vm);
      if (!still) {
        old.unit = vm.equals(identity);
        old.old.copy(vm);
        old.validBake = false;
      }
      if (mat.clear) {
        const v = vm.elements;
        const dx = eye.x - v[12];
        const dy = eye.y - v[13];
        const dz = eye.z - v[14];
        b.z = Math.max(b.z, dx * dx + dy * dy + dz * dz);
      }
      let slot;
      if (still && old.unit && receive >= 0 && amount === 0) {
        slot = baseModel + 2 + receive;
      } else {
        const at = 20 * rows;
        slot = baseModel + rows++;
        if (old.unit) model.set(originRow, at);
        else if (still && old.validBake) model.set(old.baked, at);
        else {
          vm.toArray(model, at);
          model[at + 16] = vm.getMaxScaleOnAxis();
          if (still) {
            const kept = old.baked ??= new Float32Array(17);
            for (let f = 0; f < 17; f++) kept[f] = model[at + f];
          }
        }
        model[at + 17] = receive;
        model[at + 18] = still ? 1 : -1 - old.slot;
        model[at + 19] = amount;
      }
      old.slot = slot;
      old.last = serial;
      old.validBake = still;
      old.epoch = o.parent?.afPlacementEpoch || 0;
      out.active=+!b.n;
      b.seen = serial;
      b.n += n;
      const job = s.jobs;
      const flags = (!mat.clear && (o.castShadow || mat.cast) ? 1 : 0) +
        (u.shadowOnly ? 4 : 0) +
        (mirror && mat.reflectable && !u.shadowOnly && !u.skipTide ? 8 : 0) +
        (u.spatialGrowth ? 32 : 0) + (u.smallPlants ? 64 : 0) +
        (band?.flags || 0) + (u.afTrunk ? 256 : 0);
      if (hlod) jobs = hlod.emit(job, jobs, old.first, slot, b.index, flags, mat.cast && !mat.clear, baseModel + receive);
      else for (let j = 0; j < n; j += 256) {
        const p = jobs++ * 8;
        job[p] = old.first + j;
        job[p + 1] = Math.min(256, n - j);
        job[p + 2] = slot;
        job[p + 3] = b.index;
        job[p + 4] = flags;
        job[p + 5] = 0;
        job[p + 6] = 0;
        job[p + 7] = band?.word || 0;
      }
      out.jobs=jobs;
      out.rows=rows;
      return true;
    }
  }
  return false;
}

// Reuse a *complete* prepared set of plant tiers. Unlike a draw page
// the forest changes first/last/casting every camera step. Only the
// transform allocation and source buffers are immutable. Test all active
// tiers before changing any counter, so a cold level can fall back safely.
function replayTiers(s,o,r,n,jobs,slotBase,mirrored,small,stamp,out) {
  const parent=o.parent, u=o.userData, g=o.geometry
  if (!parent?.afPlacementEpoch || r.epoch!==parent.afPlacementEpoch || r.owner!==parent ||
      r.bank!==s.entries || r.count!==n || !r.unit || !r.validBake ||
      !o.isInstancedMesh || r.geoId!==g.id || r.version!==g.attributes.position.version ||
      r.src!==o.material || !r.src.visible || r.matrices!==o.instanceMatrix || r.colors!==o.instanceColor ||
      r.mv!==r.matrices.version || r.cv!==(r.colors?.version??0) ||
      u.afWeights || g.afSlices || o.afHLOD || u.afTransit?.weight || u.afTransit?.cap<1) return false
  const f=u.afForest, growth=g.afGrowth
  if (!f && !growth || f!==r.forestRef || growth!==r.growthRef) return false
  const minimum=f?f.first:Math.max(small?1:0,growth.lod),last=f?f.last:2
  const tree=f?(f.old?1536:f.valley?8704:512):0
  const meadow=!!(growth?.meadow || growth?.id?.startsWith?.('ecology/'))
  if (minimum<0 || minimum>last || last>2 || (jobs+(last-minimum+1)*Math.ceil(n/256))*8>s.jobs.length) return false
  const band=u.afBand
  const base=(growth?2:0) + (u.shadowOnly?4:0) + (meadow?16:0) + (u.spatialGrowth?32:0) +
    (u.smallPlants?64:0) + (band?.flags||0) + (u.afTrunk?256:0) + tree
  const wet=mirrored&&!u.shadowOnly&&!u.skipTide
  for(let l=minimum;l<=last;l++) {
    const b=l===0?r.primary:l===1?r.secondary:r.distant
    if(!b || s.ring[b.index]!==b || !b.mat.live || b.mat.clear || b.geo.released ||
       (b.mat.cast||o.castShadow)&&!b.shadows || wet&&b.mat.reflectable&&!b.tide) return false
    const a=b.geo, shape=a.g
    if (a.version!==shape.attributes.position.version+(shape.attributes.normal?.version||0) ||
        b.start!==shape.drawRange.start || b.length!==Math.min(a.count-b.start,shape.drawRange.count) ||
        f && l && shape!==f.asset.horizon || b.mat!==(f&&l?r.skyMat:r.surface)) return false
  }
  const slot=slotBase+(r.last===stamp-1?2:0)+(+!!o.receiveShadow)
  const task=s.jobs
  let active=0
  for(let l=minimum;l<=last;l++) {
    const b=l===0?r.primary:l===1?r.secondary:r.distant
    if (b.geo.entry&&b.mat.detailed) s.assets?.touch(b.geo.entry,o)
    const flags=base + ((o.castShadow||b.mat.cast)?1:0) + (wet&&b.mat.reflectable?8:0)
    if(!b.n) active++
    b.n+=n
    b.seen=stamp
    for(let j=0;j<n;j+=256) {
      const p=jobs++*8
      task[p]=r.first+j;task[p+1]=Math.min(256,n-j)
      task[p+2]=slot;task[p+3]=b.index;task[p+4]=flags
      task[p+5]=l;task[p+6]=minimum;task[p+7]=band?.word||0
    }
  }
  r.slot=slot;r.last=stamp
  out.jobs=jobs;out.active=active;out.instances=(last-minimum+1)*n
  return true
}

// A sector asset has no updater for the duration of one activation. Compile
// its static bindings once. Per-camera visibility, material lifetimes, fades,
// shading flags, texture priority and draw order must still be evaluated.
// The fast path is all or nothing so fallback cannot double-submit a leaf.
function collectBlock(stream,owner,children,meshes,offset,layers,mirror){
  let block=stream.cellJobs.get(owner)
  const stamp=stream.serial,ring=stream.ring
  if(!block||block.epoch!==owner.afPlacementEpoch||block.members.length!==children.length){
    block=describeBlock(stream,owner,children,stamp)
    if(!block)return false
    stream.cellJobs.set(owner,block)
  }
  const v=block.members
  for(let i=0;i<v.length;i++){
    const m=v[i],o=children[i],b=m.b,f=m.u.afTransit
    if(!o.visible||!(o.layers.mask&layers.mask)||!o.material.visible||f?.weight||f?.cap<1||mirror&&m.tide&&!b.tide)return false
    if(o!==m.o||o.count!==m.n||!m.r.repeat||!m.r.unit||m.r.last!==stamp||b.geo.released||!b.mat.live||ring[m.index]!==b||
       o.geometry!==m.geometry||o.material!==m.material||m.pos.version!==m.pv||m.normal?.version!==m.nv||
       o.instanceMatrix!==m.matrix||m.matrix.version!==m.mv||o.instanceColor!==m.color||m.color?.version!==m.cv||
       m.draw.start!==m.start||m.draw.count!==m.length||o.castShadow!==m.cast||m.r.primary!==b){
       stream.cellJobs.delete(owner)
       return false
    }
    meshes[offset+i]=o
  }
  block.stamp=stamp+1
  stream.blockStarts[offset]=block
  return true
}
function describeBlock(stream,owner,list,serial){
  const members=[]
  let jobs=0,instances=0
  for(let i=0;i<list.length;i++){
    const o=list[i],r=o[registration],b=r?.primary,geometry=o.geometry
    if(!r?.repeat||!r.unit||r.bank!==stream.entries||r.owner!==owner||!r.epoch||
       r.last!==serial||!b||!o.isInstancedMesh||!r.matrices||o.isSkinnedMesh||
       r.epoch!==owner.afPlacementEpoch||r.src!==o.material||r.geoId!==geometry.id||
       r.matrices!==o.instanceMatrix||r.colors!==o.instanceColor||r.mv!==r.matrices.version||
       r.cv!==(r.colors?.version??0)||r.version!==geometry.attributes.position.version||
       b.geo.version!==r.version+(geometry.attributes.normal?.version||0)||
       geometry.drawRange.start!==b.start||b.length!==Math.min(b.geo.count-b.start,geometry.drawRange.count))return
    const mat=b.mat,u=o.userData
    if(o.afHLOD||u.headlights||u.afWeights||u.afForest||geometry.afGrowth||geometry.afSlices||!r.count)return
    const plain=(!mat.clear&&(o.castShadow||mat.cast)?1:0)+(u.shadowOnly?4:0)+
       (u.spatialGrowth?32:0)+(u.smallPlants?64:0)+(u.afTrunk?256:0)
    const tide=mat.reflectable&&!u.shadowOnly&&!u.skipTide?8:0
    const page=b.geo.entry,focus=page&&stream.assets?.focus
    const bound=focus&&o.boundingSphere
    members.push({o,r,b,u,plain,tide,n:r.count,geometry,index:b.index,material:r.src,cast:o.castShadow,
      pos:geometry.attributes.position,pv:r.version,normal:geometry.attributes.normal,nv:geometry.attributes.normal?.version,
      matrix:r.matrices,mv:r.mv,color:r.colors,cv:r.colors?.version,
      draw:geometry.drawRange,start:geometry.drawRange.start,length:geometry.drawRange.count,
      bound:bound?.center,radius:bound?.radius,maxScale:bound?focus.bound(o):0})
    jobs+=Math.ceil(r.count/256)
    instances+=r.count
  }
  return {members,instances,jobs,epoch:owner.afPlacementEpoch,stamp:-1}
}
function replayBlock(stream,block,jobCount,slotBase,eyeSquare,mirror,out){
  const slots=stream.jobs,v=block.members,serial=stream.serial,assets=stream.assets
  let active=0
  for(let i=0;i<v.length;i++){
    const m=v[i],r=m.r,b=m.b,entry=b.geo.entry
    if(entry&&assets){
      if(m.bound)assets.focus.placed(entry,m.bound,m.radius,m.maxScale,m.n)
      else assets.touch(entry,m.o)
    }
    if(b.mat.clear)b.z=Math.max(b.z,eyeSquare)
    if(!b.n)active++
    b.n+=m.n;b.seen=serial
    const slot=slotBase+(m.o.receiveShadow?1:0),band=m.u.afBand
    const flags=m.plain+(mirror?m.tide:0)+(band?.flags||0)
    r.slot=slot;r.last=serial;r.validBake=true
    for(let j=0;j<m.n;j+=256){
       const dest=jobCount++*8
       slots[dest]=r.first+j;slots[dest+1]=Math.min(256,m.n-j)
       slots[dest+2]=slot;slots[dest+3]=b.index;slots[dest+4]=flags
       slots[dest+5]=slots[dest+6]=0;slots[dest+7]=band?.word||0
    }
  }
  out.jobs=jobCount;out.active=active
}


// Keep callable identities stable across render iterations. In particular,
// the visitor can specialize on the same accept/batch handlers even as
// the neighbourhood changes. Only the current view's counters are reused.
function createSubmissionList(s) {
  let layers,meshes,characters,lamps,actor,pages
  let meshCount=0,skinCount=0,lampCount=0
  let prepared=false,blocks=false,mirror=false
  function accept(o) {
    const light=o.userData?.headlights
    if(light&&(light.enabled||light.brake))lamps[lampCount++]=light
    if(!o.isMesh||o.count===0||!o.layers.test(layers)||!o.geometry.attributes.position?.count)return
    if(!o.isSkinnedMesh){meshes[meshCount++]=o;return}
    if(actor&&(actor.deferClassification&&o.afFixedLayout||actor.supports(o)))characters[skinCount++]=o
  }
  function batch(children,owner) {
      if (blocks && pages && prepareTiers(s,owner,children,registration,layers.mask,meshes,meshCount)) {
        meshCount+=children.length;
        return;
      }
      const selected = prepared && pages && pages.select(s, owner, children, layers.mask, mirror, describeBlock);
      if (selected) {
        if (!selected.rest) return;
        children=selected.rest;
      }
      if(blocks&&!pages&&owner?.afPacket&&children.length>=4&&collectBlock(s,owner,children,meshes,meshCount,layers,mirror)){
        meshCount+=children.length;
        return;
      }
      for (let j = 0; j < children.length; j++) {
        const v = children[j];
        if (!v.visible) continue;
        if (!v.isInstancedMesh || v.userData?.headlights || v.isSkinnedMesh) {
          accept(v);
          continue;
        }
        if (v.count !== 0 && v.geometry.attributes.position?.count && v.layers.test(layers)) meshes[meshCount++] = v;
      }
  }

  return function gather(scene,frame,live) {
    layers=frame.cam.layers;meshes=s.objects;characters=s.living;lamps=s.lamps
    actor=s.actor;pages=s.resident;prepared=live;blocks=live&&frame.history;mirror=!!frame.tide?.enabled
    meshCount=skinCount=lampCount=0
    s.visitFrameFn(scene,frame.cam,accept,!!actor?.deferCrowd,batch)
    meshes.length=meshCount;characters.length=skinCount;lamps.length=lampCount
  }
}

function unwrapDevice(deviceOrEngine) {
  if (deviceOrEngine && typeof deviceOrEngine === 'object' && deviceOrEngine.device) {
    return {
      device: deviceOrEngine.device,
      tracker: deviceOrEngine.resources ?? null,
      capabilities: deviceOrEngine.capabilities ?? null,
      profile: deviceOrEngine.profile ?? null,
    };
  }
  return { device: deviceOrEngine, tracker: null, capabilities: null, profile: null };
}

class Stream {
  constructor(device, label, size, usage = BUF_USAGE.STORAGE, tracker = null, scope = 'streaming:streams') {
    this.d = device;
    this.usage = usage;
    this.name = label;
    this.tracker = tracker;
    this.scope = scope;
    this.buffer = upload(device, label, size, usage | BUF_USAGE.COPY_SRC);
    if (tracker) tracker.track('buffer', this.buffer, this.buffer.size, scope, label);
  }

  grow(bytes, copy = false) {
    if (bytes <= this.buffer.size) return;
    const old = this.buffer;
    const size = alignPow2(bytes);
    const maxBinding = this.d.limits?.maxStorageBufferBindingSize ?? Infinity;
    if (size > maxBinding) throw new Error(`GPU storage capacity exceeded for ${this.name}: ${size}`);
    this.buffer = upload(this.d, this.name, size, this.usage | BUF_USAGE.COPY_SRC);
    if (this.tracker) this.tracker.track('buffer', this.buffer, this.buffer.size, this.scope, this.name);
    if (copy) {
      const encoder = this.d.createCommandEncoder();
      encoder.copyBufferToBuffer(old, 0, this.buffer, 0, old.size);
      this.d.queue.submit([encoder.finish()]);
    }
    if (this.tracker) this.tracker.release(old);
    else old.destroy();
  }

  write(array, used = array.length, start = 0) {
    if (!used) return;
    this.grow(start + used * array.BYTES_PER_ELEMENT);
    this.d.queue.writeBuffer(this.buffer, start, array, 0, used);
  }

  dispose() {
    if (!this.buffer) return;
    if (this.tracker) this.tracker.release(this.buffer);
    else this.buffer.destroy();
    this.buffer = null;
  }
}

/**
 * GPU-driven scene instance streamer with compute frustum/LOD culling, Hi-Z
 * occlusion testing, Render Bundle caching, and `drawIndexedIndirect`.
 *
 * Automatically falls back to non-indirect `drawIndexed(..., firstInstance=0)`
 * when `engineDevice.capabilities.hasIndirectFirstInstance === false` so devices
 * lacking `indirect-first-instance` never hard-crash.
 */
export class SceneStreams {
  /**
   * @param {GPUDevice | { device: GPUDevice, resources?: any, capabilities?: any }} deviceOrEngine
   * @param {any} pack Stream kernel adapter (`pack`, `compact`, `instances`)
   * @param {any} materials Material registry / lookup (`resolve`, `shell`)
   * @param {any} actor Optional skinned actor renderer
   * @param {GPUBindGroupLayout} layout Scene bind group layout (`@group(0)`)
   * @param {boolean | {
   *   bench?: boolean;
   *   indirect?: boolean;
   *   tracker?: any;
   *   scope?: string;
   *   visitFrame?: Function;
   *   onBeforeCollect?: Function;
   *   bundleLabel?: string;
   * }} [optionsOrBench]
   */
  constructor(deviceOrEngine, pack, materials, actor, layout, optionsOrBench = false) {
    const opts = typeof optionsOrBench === 'boolean' ? { bench: optionsOrBench } : (optionsOrBench || {});
    const { device, tracker, capabilities, profile: deviceProfile } = unwrapDevice(deviceOrEngine);
    const profile = opts.profile ?? deviceProfile ?? null;
    this.d = device;
    this.tracker = opts.tracker ?? tracker ?? null;
    this.scope = opts.scope ?? 'streaming:scene';
    this.capabilities = capabilities;
    this.profile = profile;
    this.pack = pack;
    this.materials = materials;
    this.actor = actor;
    this.layout = layout;
    this.visitFrameFn = opts.visitFrame ?? defaultVisitFrame;
    this.onBeforeCollect = opts.onBeforeCollect ?? null;
    this.bundleLabel = opts.bundleLabel ?? 'ArcForge2';

    // Clean non-indirect fallback when device lacks `indirect-first-instance` or profile disables it.
    const supportsIndirect = capabilities ? Boolean(capabilities.hasIndirectFirstInstance) : true;
    const profileAllowsIndirect = profile ? profile.useIndirectDraw !== false : true;
    this.useIndirect = opts.indirect !== undefined
      ? Boolean(opts.indirect && supportsIndirect)
      : Boolean(supportsIndirect && profileAllowsIndirect);
    this.drawPath = this.useIndirect ? 'indirect' : 'direct';

    const bench = Boolean(opts.bench);
    // Pre-size indirect/transform banks to the working set. A replacement
    // of any one of these four buffers invalidates every render bundle.
    // Clamp a hint to device limits; growth is still available on demand.
    const reserve=opts.reserve??{};
    const byteLimit=Math.min(device.limits?.maxBufferSize??134217728,
       device.limits?.maxStorageBufferBindingSize??134217728);
    const hint=(key,unit,minimum)=>{
      const n=reserve[key]??0;
      if(!Number.isSafeInteger(n)||n<0)throw RangeError('Bad stream reservation: '+key);
      return Math.min(Math.max(1,Math.floor(byteLimit/unit)),Math.max(n,minimum));
    };
    const initialCapacity = hint('transforms',160,profile?.id === 'mobile-low' ? 1024 : profile?.isMobile ? 2048 : 8192);
    const arenaMiB = bench ? 2 : profile?.id === 'mobile-low' ? 8 : profile?.isMobile ? 16 : 64;
    const visibleMiB = bench ? 1 : profile?.id === 'mobile-low' ? 2 : profile?.isMobile ? 4 : 16;
    const batchSlots = hint('batches',100,profile?.id === 'mobile-low' ? 512 : profile?.isMobile ? 1024 : 2048);
    const arenaBytes=hint('instances',80,Math.ceil(arenaMiB*1048576/80))*80;
    const visibleBytes=hint('visibleSlots',8,visibleMiB*1048576/8)*8;
    this.rebinds=0;

    this.sequenceDirty = true;
    this.recent = new Map();
    this.ring = [];
    this.open = [];
    this.added = [];
    this.entries = new Map();
    // Rotate independent buckets rather than walking a city-sized map
    // on one unlucky frame. Eager disposal still unlinks immediately.
    this.retireBins = Array.from({length:64},()=>new Set());
    this.geo = new Map();
    this.edges = new Map();

    const cmdUsage = this.useIndirect
      ? (BUF_USAGE.INDIRECT | BUF_USAGE.STORAGE)
      : BUF_USAGE.STORAGE;

    this.models = new Stream(device, 'Current and previous transform banks', initialCapacity * 160, BUF_USAGE.STORAGE, this.tracker, this.scope);
    this.arena = new Stream(device, 'Geometry transforms and bounds', arenaBytes, BUF_USAGE.STORAGE, this.tracker, this.scope);
    this.visible = new Stream(device, 'Draw slots', visibleBytes, BUF_USAGE.STORAGE, this.tracker, this.scope);
    this.commands = new Stream(device, 'Draw commands (5 frusta)', batchSlots * 100, cmdUsage, this.tracker, this.scope);
    this.header = new Stream(device, 'Instance space / draw plans', batchSlots * 16, BUF_USAGE.STORAGE, this.tracker, this.scope);
    this.tasks = new Stream(device, 'Visibility jobs', initialCapacity * 32, BUF_USAGE.STORAGE, this.tracker, this.scope);

    this.resetSlots = kernel(device, 'Batch reset (5 frusta)', resetBatches);
    this.multi = this.useIndirect && opts.multiDraw && (device.limits?.maxStorageBuffersPerShaderStage ?? 8) >= 6
      ? new MultiDraw(device, {tracker:this.tracker,scope:this.scope}) : null;
    this.rangeCuller = this.useIndirect && opts.indexRanges && (device.limits?.maxStorageBuffersPerShaderStage ?? 8) >= 6
      ? new IndexRangeCuller(device,{tracker:this.tracker,scope:this.scope,instancesWGSL}) : null;
    const paged = this.useIndirect && opts.residentPages && (device.limits?.maxStorageBuffersPerShaderStage ?? 8) >= 7;
    this.filterPackets = !!paged && opts.packetMasks !== false;
    this.resident = paged ? new ResidentDraws(
      new Stream(device, 'Resident visibility jobs', initialCapacity * 32, BUF_USAGE.STORAGE, this.tracker, this.scope),
      new Stream(device, 'Active page ranges', 4096, BUF_USAGE.STORAGE, this.tracker, this.scope),
      initialCapacity, !!opts.validatePages, opts.residentFrames) : null;
    this.cull = kernel(device, 'Batch frustum / LOD / occlusion cull', paged ? pagedCullWGSL : cullWGSL);

    this.cursor = 0;
    this.free = new Map();
    this.capacity = initialCapacity;
    this.bankBase = 0;
    this.modelStore = new Float32Array(this.capacity * 40);
    this.modelData = this.modelStore.subarray(0, this.capacity * 20);
    this.jobs = new Uint32Array(initialCapacity * 8);
    this.plans = new Uint32Array(batchSlots * 4);
    this.viewData = new Float32Array(paged ? 168 : 164);
    this.pageInfo = paged ? new Uint32Array(this.viewData.buffer, 164*4, 4) : null;
    this.priorEye = new T.Vector3();

    this.frusta = upload(device, 'Frusta', this.viewData.byteLength);
    if (this.tracker) this.tracker.track('buffer', this.frusta, this.frusta.size, this.scope, 'Frusta');

    this.layers = [0, 1, 2].map((k) => {
      const buf = fixed(device, `Shadow layer ${k}`, new Uint32Array([k, 0, 0, 0]), BUF_USAGE.UNIFORM);
      if (this.tracker) this.tracker.track('buffer', buf, buf.size, this.scope, `Shadow layer ${k}`);
      return buf;
    });

    this.objects = [];
    this.gather=createSubmissionList(this);
    this.cellJobs = new WeakMap();
    this.blockStarts = [];
    this.compileBlocks = true;
    this.living = [];
    this.lamps = [];
    this.groups = [];
    this.shadowGroups = [];
    this.opaque = [];
    this.forward = [];
    this.transparent = [];
    this.envelopes = [];
    this.tideGroups = [];
    this.assets = null;
    this.bundleEpoch = 0;
    this.bindings = null;
    this.geoBytes = 0;
    this.bundles = new Map();
    this.reused = 0;
    this.recorded = 0;
    this.keptPackets = 0;
    this.changedPackets = 0;
    this.indirectDraws = 0;
    this.directDraws = 0;
    this.serial = 0;
    this.lastStats = {};
    this.metric = {};
    this.debug = false;
    this.pending = null;
    this.disposed = false;
  }

  resources(g) {
    let q = this.geo.get(g.id);
    const n = g.attributes.position.count;
    if (!q) {
      const channels = metadata(g);
      let packed = this.pack.pack(g);
      let idx = g.index?.array;
      let vertices = n;
      if (packed.byteLength !== n * (32 + 4 * channels)) {
        throw new Error(`Vertex layout mismatch for ${g.name || g.id}`);
      }
      if (g.afRigid && !g.afSlices && n > 512) {
        const slim = this.pack.compact?.(packed, idx, n, channels);
        if (slim) {
          packed = slim.data;
          idx = slim.index;
          vertices = slim.unique;
        }
      }
      if (!idx) {
        idx = n < 65536 ? new Uint16Array(n) : new Uint32Array(n);
        for (let i = 0; i < n; i++) idx[i] = i;
      }
      if (idx instanceof Uint8Array) idx = new Uint16Array(idx);
      const relay = !!(this.assets && g.attributes.partKind && vertices === n && n > 900 && packed.byteLength < 96000000);
      const vb = fixed(
        this.d,
        `VB/${g.name || g.id}`,
        packed,
        BUF_USAGE.VERTEX | BUF_USAGE.COPY_DST | (relay ? BUF_USAGE.COPY_SRC | BUF_USAGE.STORAGE : 0),
      );
      const pool = this.materials?.passIndices;
      const page = pool?.prepare(this, g, packed, idx, vertices);
      const ib = page?.ib || fixed(this.d, `IB/${g.name || g.id}`, idx, BUF_USAGE.INDEX);
      if (this.tracker) {
        this.tracker.track('buffer', vb, vb.size, this.scope, `VB/${g.name || g.id}`);
        this.tracker.track('buffer', ib, ib.size, this.scope, `IB/${g.name || g.id}`);
      }
      const format = idx.BYTES_PER_ELEMENT === 2 ? 'uint16' : 'uint32';
      const bytes = vb.size + ib.size;
      this.geoBytes += bytes;
      const split = channels ? vertices * 32 : 0;
      q = { vb, ib, passIndex: page, g, relay, count: idx.length, vertices, bytes, format, channels, split, version: -1 };
      this.multi?.capture(q,packed,idx);
      q.free = () => {
        if (q.released) return;
        q.released = true;
        if (page) pool.forget(page);
        this.multi?.forget(q);
        this.assets?.remove(q);
        if (this.tracker) {
          this.tracker.release(vb);
          this.tracker.release(ib);
        } else {
          vb.destroy();
          ib.destroy();
        }
        this.geoBytes -= bytes;
        this.geo.delete(g.id);
        g.removeEventListener?.('dispose', q.free);
      };
      g.addEventListener?.('dispose', q.free);
      this.geo.set(g.id, q);
    }
    const version = g.attributes.position.version + (g.attributes.normal?.version || 0);
    if (q.version !== version) {
      if (q.version >= 0) {
        this.multi?.forget(q);
        this.assets?.invalidate(q);
        const data = this.pack.pack(g);
        if (data.byteLength !== q.vb.size || q.channels !== metadata(g)) {
          q.free();
          return this.resources(g);
        }
        if (q.passIndex) this.materials.passIndices.invalidate(this, q.passIndex);
        this.d.queue.writeBuffer(q.vb, 0, data);
      }
      q.version = version;
    }
    return q;
  }

  release(item) {
    if (!item) return;
    if (item.page) this.resident?.drop(item.page);
    const a = this.free.get(item.capacity) || [];
    a.push(item.first);
    this.free.set(item.capacity, a);
    this.entries.delete(item.object.id);
    this.retireBins[item.object.id & 63].delete(item);
    if (item.object[registration] === item) item.object[registration] = null;
    item.object.removeEventListener?.('dispose', item.free);
  }

  register(obj, count, speculative = false) {
    const g = obj.geometry;
    let q = obj[registration];
    if (q && q.bank !== this.entries) q = this.entries.get(obj.id);
    if (q && (q.capacity < count || q.geoId !== g.id)) {
      this.release(q);
      q = null;
    }
    if (!q) {
      const capacity = blockSize(count);
      const first = this.free.get(capacity)?.pop() ?? this.cursor;
      if (first === this.cursor) {
        this.cursor += capacity;
        this.arena.grow(this.cursor * 80, true);
      }
      q = {
        object: obj, geoId: g.id, first, capacity, prefetched:-1, old: new T.Matrix4(), last: -10, bank: this.entries,
        mv: -1, cv: -1, count: 0, version: -1, baked: null, prevMv: -1, src: null, surface: null,
        primary: null, secondary: null, distant: null, skyMat: null, repeat: false, validBake: false,
        owner: null, epoch: 0, slot: 0, unit: false,
        frozen: false, matrices: null, colors: null, pages: null,
      };
      obj[registration] = q;
      q.free = () => this.release(q);
      this.entries.set(obj.id, q);
      this.retireBins[obj.id & 63].add(q);
      obj.addEventListener?.('dispose', q.free);
    }
    const matrix = obj.instanceMatrix;
    const color = obj.instanceColor;
    const ver = matrix?.version ?? 0;
    const cv = color?.version ?? 0;
    if (
      q.mv !== ver || q.cv !== cv || q.count !== count ||
      q.version !== g.attributes.position.version ||
      q.matrices !== matrix || q.colors !== color
    ) {
      if (!g.boundingSphere) g.computeBoundingSphere();
      const p = g.boundingSphere.center;
      const b = g.afGrowth;
      const bounds = b
        ? (b.bounds ?? [0, 4.25, 0, b.radius ?? 6.428])
        : [p.x, p.y, p.z, g.boundingSphere.radius];
      let stream;
      if (g.afSlices) {
        const base = this.pack.instances(unit, undefined, 1, bounds);
        stream = new Float32Array(count * 20);
        for (let k = 0; k < count; k++) {
          const s = g.afSlices[k].sphere;
          stream.set(base.subarray(0, 16), k * 20);
          s.center.toArray(stream, k * 20 + 16);
          stream[k * 20 + 19] = s.radius;
        }
        q.pages = [];
      } else {
        stream = this.pack.instances(matrix?.array || unit, color?.array, count, bounds);
      }
      const shares = obj.userData?.afWeights;
      if (shares) {
        for (let i = 0; i < count; i++) stream[20 * i + 15] = shares[i];
      }
      if (this.filterPackets && (speculative || obj.parent?.userData.afStationary) && !g.afSlices)
        q.drawBounds = cullBounds(stream, count);
      else q.drawBounds = null;
      this.arena.write(stream, 20 * count, q.first * 80);
      q.mv = ver; q.cv = cv; q.count = count;
      q.version = g.attributes.position.version;
      q.matrices = matrix; q.colors = color;
    }
    return q;
  }

  collect(scene, frame, t) {
    if (this.disposed) return;
    if (this.onBeforeCollect) this.onBeforeCollect(scene, frame);
    this.depthRange = t.range;
    this.batched = frame.settings?.bundles !== false;
    const meshes = this.objects;
    const characters = this.living;
    this.assets?.begin(frame);
    // Reuse the backing arrays across frames. Keep the same order as the
    // scene walker and re-evaluate visibility, layers and lights every frame.
    // A stationary cell contains only leaves with world transforms already
    // prepared. Visitors without this hook use the normal object callback.
    const prepared=this.compileBlocks&&this.reuseStatic!==false&&this.useTownLists!==false;
    const blocks=prepared&&frame.history;
    const pages=this.resident;
    // A lens change or a fast turn invalidates motion history, not the
    // stationary source buffers. Reset the placement cache only on a
    // real relocation (the group ring is then replaced as well).
    const relocate = !frame.history && this.priorEye.distanceToSquared(frame.eye) > 64 * 64;
    pages?.begin(prepared && !relocate, this.serial, this.ring.length>9500 || this.cursor>1250000);
    const groups = this.recent;
    const ring = this.ring;
    const open = this.open;
    const serial = this.serial + 1;
    const added = this.added;
    added.length = 0;
    let shadowResort = false;
    // Reset temporal visibility and motion at a camera cut, independently
    // of command residency. Fast yaw and zoom keep the same neighbourhood.
    if (relocate) {
      this.sequenceDirty = true;
      groups.clear();
      ring.length = open.length = 0;
      this.opaque = [];
      this.shadowGroups = [];
    }
    for (let k = 0; k < ring.length; k++) {
      const g = ring[k];
      if (!g) continue;
      if (g.geo.released || !g.mat.live || serial-g.seen>19 &&
          (!g.pinnedBy?.size || serial-g.seen>(pages?.keep??19))) {
        if (g.pinnedBy?.size && pages) {
          for (const p of g.pinnedBy) pages.drop(p);
        }
        groups.delete(g.key);
        open.push(k);
        ring[k] = null;
        this.sequenceDirty = true;
        continue;
      }
      g.n = 0;
      g.z = 0;
    }


    const blockStarts=this.blockStarts;
    blockStarts.fill(null);
    this.gather(scene,frame,prepared);

    this.actor?.prepare(characters, frame);
    const budget = meshes.length;
    const needed = budget + 4 + (pages?.slots || 0);
    if (needed > this.capacity) {
      const cap = alignPow2(needed);
      if (cap > 524288) throw new Error('Transform slot capacity exceeded');
      const data = new Float32Array(cap * 40);
      data.set(this.modelStore);
      this.modelStore = data;
      this.capacity = cap;
      this.bankBase = cap;
      this.models.grow(cap * 160, true);
    } else {
      this.bankBase = this.bankBase ? 0 : this.capacity;
    }

    const baseModel = this.bankBase;
    const model = this.modelData = initializeBank(this.modelStore.subarray(baseModel * 20, (baseModel + this.capacity) * 20));
    let rows = 4;
    this.serial++;

    let count = 0;
    let jobs = 0;
    let sources = 0;
    let active = 0;
    let reused = 0, blockItems = 0, tierItems = 0, groupedTiers = 0;
    const replay = this.reuseStatic !== false && frame.history;
    const small = frame.quality === 'low';
    const run = { jobs: 0, active: 0, instances: 0 };
    const survey = !relocate && this.reuseStatic !== false && this.useTownLists !== false;
    const eyeSquare = frame.eye.x ** 2 + frame.eye.y ** 2 + frame.eye.z ** 2;

    if (pages) {
      rows = pages.emit(this, baseModel, eyeSquare, rows, originRow, frame);
      count = sources = pages.instances;
      blockItems = reused = pages.items;
      active = 0;
    }
    for (let i = 0; i < budget; i++) {
      const block=blocks&&blockStarts[i];
      if(block&&block.stamp===serial&&(jobs+block.jobs)*8<=this.jobs.length){
        if(block.tiers) {
          emitTiers(this,block,jobs,baseModel,run)
          jobs=run.jobs;active+=run.active;sources+=block.total;count+=run.instances
          groupedTiers+=block.refs.length;tierItems+=block.refs.length;reused+=block.refs.length
          i+=block.refs.length-1;continue
        }
        replayBlock(this,block,jobs,baseModel+2,eyeSquare,!!frame.tide?.enabled,run)
        jobs=run.jobs;active+=run.active;sources+=block.instances;count+=block.instances
        blockItems+=block.members.length;reused+=block.members.length;i+=block.members.length-1
        continue
      }
      const o = meshes[i];
      // HLOD keeps one immutable allocation per page. Only selected runs
      // participate in this frame's indirect capacity and instance count.
      const resident = o.isInstancedMesh ? o.count : 1;
      const hlod = o.afHLOD;
      const n = hlod ? hlod.count : resident;
      if (!n) continue;
      const g = o.geometry;
      const old = replay || survey ? o[registration] : null;
      if (replay && g.afSlices && old && replaySlices(this,o,old,g,baseModel,!!frame.tide?.enabled,jobs,run)) {
        jobs=run.jobs;active+=run.active;count+=run.instances;sources++;reused++
        continue
      }
      if (replay && old?.tier && replayTiers(this,o,old,n,jobs,baseModel,!!frame.tide?.enabled,small,serial,run)) {
        jobs=run.jobs; active+=run.active; sources+=n; count+=run.instances;
        reused++;tierItems++;
        continue;
      }
      if (survey && old?.frozen) {
        const next = streamSurvey(this, i, baseModel + (frame.history ? 2 : 0), eyeSquare,
          !!frame.tide?.enabled, jobs, run);
        if (next > i) {
          jobs = run.jobs; active += run.active; sources += run.instances;
          count += run.instances; reused += next - i; i = next - 1;
          continue;
        }
      }

      if (replay && old?.repeat &&
          replayMover(this,o,old,g,n,resident,hlod,jobs,rows,baseModel,frame.eye,!!frame.tide?.enabled,run)) {
        jobs=run.jobs;rows=run.rows;active+=run.active;sources+=n;count+=n;reused++;
        continue;
      }
      const slices = g.afSlices;
      const item = this.register(o, slices ? slices.length : resident);
      const vm = o.matrixWorld;
      const prior = frame.history && item.last === this.serial - 1;
      const epoch = o.parent?.afPlacementEpoch || 0;
      const fixedEpoch = epoch !== 0 && item.epoch === epoch && item.owner === o.parent;
      const still = prior && (fixedEpoch || item.old.equals(vm));
      const validBefore = item.validBake;
      item.epoch = epoch;
      item.validBake = !!(
        o.parent?.userData?.afStationary ||
        replay && still && item.prevMv === item.mv && !slices && !g.afGrowth && !o.userData?.afForest && !o.userData?.afWeights
      );
      if (!still || !validBefore) {
        item.unit = vm.equals(identity);
        item.old.copy(vm);
        if (item.validBake && !item.unit) {
          const world = item.baked ??= new Float32Array(17);
          vm.toArray(world, 0);
          world[16] = vm.getMaxScaleOnAxis();
        }
      }
      const u = o.userData || {};
      const coverage = u.afTransit;
      const band = u.afBand;
      const receive = coverage?.cap < 1 ? -coverage.cap : +!!o.receiveShadow;
      const amount = coverage?.weight || 0;
      const motion = still && item.prevMv === item.mv ? 1 : prior ? -1 - item.slot : 0;
      let slot;
      if (item.unit && motion >= 0 && receive >= 0 && amount === 0) {
        slot = baseModel + 2 * motion + receive;
      } else {
        const at = 20 * rows;
        slot = baseModel + rows++;
        if (item.validBake && !item.unit) model.set(item.baked, at);
        else {
          vm.toArray(model, at);
          model[at + 16] = vm.getMaxScaleOnAxis();
        }
        model[at + 17] = receive;
        model[at + 18] = motion;
        model[at + 19] = amount;
      }
      item.slot = slot;
      item.prevMv = item.mv;
      item.last = this.serial;

      const forest = u.afForest;
      const growth = g.afGrowth;
      const minimum = forest ? forest.first : growth ? Math.max(small ? 1 : 0, growth.lod) : 0;
      const end = forest ? forest.last : growth ? 2 : 0;
      const meadow = Boolean(growth?.meadow || growth?.id?.startsWith?.('ecology/'));
      const sections = slices || (Array.isArray(o.material) ? g.groups : noGroups);
      item.tier = !!(this.resident && epoch && item.unit && (forest||growth) && sections===noGroups &&
        !u.afWeights && !hlod && o.isInstancedMesh && o.parent?.userData.afStationary);
      if(item.tier){
        item.owner=o.parent;
        item.forestRef=forest;
        item.growthRef=growth;
      }
      item.repeat = false;
      item.frozen = false;
      sources += n;

      for (let part = 0; part < sections.length; part++) {
        const section = sections[part];
        const m = section && !slices ? o.material[section.materialIndex] : o.material;
        if (!m?.visible) continue;
        const mainMat = section && !slices
          ? this.materials.resolve(o, m)
          : item.src === m && item.surface?.live
            ? item.surface
            : (item.src = m, item.surface = this.materials.resolve(o, m));
        const shadows = (o.castShadow || mainMat.cast) && !mainMat.clear;
        const tide = frame.tide?.enabled && mainMat.reflectable && !u.shadowOnly && !u.skipTide;
        const flags = (shadows ? 1 : 0) + (growth ? 2 : 0) + (u.shadowOnly ? 4 : 0) +
          (tide ? 8 : 0) + (meadow ? 16 : 0) + (u.afWeights ? 16384 : 0) +
          (u.spatialGrowth ? 32 : 0) + (u.smallPlants ? 64 : 0) + (band?.flags || 0) +
          (u.afTrunk ? 256 : 0) + (forest ? (forest.old ? 1536 : forest.valley ? 8704 : 512) : 0);

        for (let l = minimum; l <= end; l++) {
          let batch = slices ? item.pages[part] : section ? null : l === 0 ? item.primary : l === 1 ? item.secondary : item.distant;
          const cached = batch?.geo;
          const mesh = forest && l
            ? forest.asset.horizon
            : growth
              ? (cached && !cached.released ? cached.g : growth.resolve(l))
              : g;
          const mat = forest && l
            ? (item.skyMat?.live ? item.skyMat : (item.skyMat = this.materials.resolve(o, forest.asset.low)))
            : mainMat;
          const start = Math.max(mesh.drawRange.start, section?.start || 0);
          const r = cached?.g === mesh && !cached.released &&
            cached.version === mesh.attributes.position.version + (mesh.attributes.normal?.version || 0)
            ? cached
            : this.resources(mesh);
          const length = Math.min(r.count - start, section?.count ?? Infinity, mesh.drawRange.count);
          if (length < 3) continue;
          if (this.assets && mat.detailed) {
            if (!r.assetKnown) {
              this.assets.add(r, o, m);
              r.assetKnown = true;
            }
            if (r.entry && part === 0) this.assets.touch(r.entry, o);
          }
          if (!batch || batch.geo !== r || batch.mat !== mat || batch.start !== start || batch.length !== length || ring[batch.index] !== batch) {
            const key = `${mat.key}>${mesh.id}.${start}.${length}`;
            batch = groups.get(key);
            if (batch && batch.geo.released) {
              batch.geo = r;
              batch.envelope=!!r.g.afEnvelope;
              batch.seed=hasSeed(r,mat);
              this.sequenceDirty = true;
              this.bundleEpoch++;
            }
            if (!batch) {
              const slotIndex = open.length ? open.pop() : ring.length;
              batch = { key, geo: r, mat, start, length, index: slotIndex, n: 0, fixedCount: 0, mask: 0, created: serial, envelope: !!r.g.afEnvelope, seed: hasSeed(r,mat), shadows: false, tide: false, z: 0, seen: 0 };
              added.push(batch);
              groups.set(key, batch);
              ring[slotIndex] = batch;
              this.sequenceDirty = true;
            }
            if (slices) item.pages[part] = batch;
            else if (!section) {
              if (l === 0) item.primary = batch;
              else if (l === 1) item.secondary = batch;
              else item.distant = batch;
            }
          }
          if (!growth && !forest && !section && !u.afWeights && batch === item.primary) {
            item.repeat = true;
            item.owner = o.parent;
            if (item.unit && epoch && o.parent.afSurvey && !hlod) item.frozen = true;
          }
          if (!batch.n) active++;
          batch.seen = serial;
          if (mat.clear) {
            const v = vm.elements;
            batch.z = Math.max(batch.z, (frame.eye.x - v[12]) ** 2 + (frame.eye.y - v[13]) ** 2 + (frame.eye.z - v[14]) ** 2);
          }
          batch.n += n;
          if (shadows && !batch.shadows) {
            if (batch.created !== serial) shadowResort = true;
            batch.shadows = true; this.sequenceDirty = true;
          }
          if (tide && !batch.tide) { batch.tide = true; this.sequenceDirty = true; }
          count += n;
          if (hlod) {
            const required = (jobs + hlod.jobs) * 8;
            if (required > this.jobs.length) {
              const grown = new Uint32Array(alignPow2(required));
              grown.set(this.jobs);
              this.jobs = grown;
            }
            jobs = hlod.emit(this.jobs, jobs, item.first, slot, batch.index, flags, mat.cast && !mat.clear, baseModel + receive);
            continue;
          }
          for (let j = 0; j < n; j += 256) {
            if ((jobs + 1) * 8 > this.jobs.length) {
              const a = new Uint32Array(this.jobs.length * 2);
              a.set(this.jobs);
              this.jobs = a;
            }
            const jobOffset = jobs++ * 8;
            this.jobs[jobOffset] = item.first + j + (slices ? part : 0);
            this.jobs[jobOffset + 1] = Math.min(256, n - j);
            this.jobs[jobOffset + 2] = slot;
            this.jobs[jobOffset + 3] = batch.index;
            this.jobs[jobOffset + 4] = flags;
            this.jobs[jobOffset + 5] = l;
            this.jobs[jobOffset + 6] = minimum;
            this.jobs[jobOffset + 7] = band?.word || 0;
          }
        }
      }
    }

    // A speculative upload is not a rendered frame. Do not set last or
    // grant motion history, but preserve the reservation through a pan.
    const retention=pages?.keep ?? 19;
    for(const q of this.retireBins[this.serial & 63]){
      const age=this.serial-(q.page?.last??q.last);
      if(age<=180 || (q.page && age<=retention))continue;
      if(q.prefetched>=0 && this.serial-q.prefetched<=retention)continue;
      this.release(q);
    }

    // A fast pan temporarily retains many offscreen slots with count zero.
    // Trim only actual free tail entries. Renumbering a whole active ring
    // here used to force every view and cascade to be encoded next frame.
    if (open.length && !ring[ring.length - 1]) {
      while (ring.length && !ring[ring.length - 1]) ring.pop();
      let used = 0;
      for (const k of open) if (k < ring.length) open[used++] = k;
      open.length = used;
    }
    const batches = ring.length;
    if (this.plans.length < batches * 4) this.plans = new Uint32Array(alignPow2(batches) * 4);
    if (this.sequenceDirty) this.groups = Array.from(groups.values());
    this.assets?.update(frame);

    const base = planBatches(this.groups, open, this.plans, pages);
    if (pages) active += pages.batches;
    if (this.sequenceDirty) {
      const entered = added.filter(g => !g.mat.clear);
      this.opaque = retainedOrder(this.opaque, entered, ring, bySurface);
      this.shadowGroups = shadowResort ? this.opaque.filter(g => g.shadows).sort(byDepth)
        : retainedOrder(this.shadowGroups, entered.filter(g => g.shadows), ring, byDepth);
      const envelopes=[], forward=[], tide=[];
      const opaque=this.opaque;
      for(let k=0;k<opaque.length;k++){
        const g=opaque[k];
        // Explicit hulls are closed. Other rigid draws are opt-in and keep
        // their live LOD ownership. RGBA palettes can contain cutouts unless
        // the material explicitly uses the last lane as auxiliary data.
        if(g.envelope||g.seed)envelopes.push(g);
        if(g.tide)tide.push(g);
      }
      for(let k=0;k<this.groups.length;k++){
        const g=this.groups[k];
        if(!g.mat.clear)continue;
        forward.push(g);
        if(g.tide)tide.push(g);
      }
      this.envelopes=envelopes;
      this.forward=forward;
      this.tideGroups=tide;
      this.sequenceDirty = false;
    }
    this.transparent = this.forward.filter((g) => g.n).sort((a, b) => (a.mat.sortLayer || 0) - (b.mat.sortLayer || 0) || b.z - a.z || a.mat.sort - b.mat.sort);

    const A = this.viewData;
    for (let j = 0; j < 4; j++) A.set(frame.planes[j], j * 24);
    const hi = frame.quality === 'high';
    A.set([
      ...frame.eye.toArray(),
      frame.settings?.shadows ? (frame.shadowCount??3) : 0,
      0.5 * frame.height * frame.proj.elements[5],
      hi ? 0.286 : frame.lite ? 1.04 : small ? 0.748 : 0.462,
      hi ? 16.82 : frame.lite ? 8.25 : 11.2,
      hi ? 74 : frame.lite ? 18 : small ? 25 : 53,
    ], 96);
    frame.prevVP.toArray(A, 104);
    const travel = this.priorEye.distanceTo(frame.eye);
    const useDepth = frame.settings?.hiz !== false && frame.history && t.validPyramid === true && travel < 0.34;
    this.priorEye.copy(frame.eye);
    A.set([frame.width, frame.height, +useDepth, 3.34 + Math.min(36, travel * 68)], 120);
    const pitch = 1 / (frame.shadowMap?.width || 2048);
    A.set([frame.cam.near, 12 * pitch, 42 * pitch, 158 * pitch], 124);
    if (frame.tide?.enabled) {
      A.set(frame.tide.planes, 128);
      A[152] = frame.tide.opt[0];
      A[153] = hi ? 0.837 : 1.361;
    }
    if (frame.forestParams) A.set(frame.forestParams, 156);
    const directory = pages?.directory;
    const totalJobs = jobs + (directory?.count ?? 0);
    if (this.pageInfo) {
      this.pageInfo[0] = jobs;
      this.pageInfo[1] = directory.size;
      this.pageInfo[2] = +!!frame.tide?.enabled;
      this.pageInfo[3] = totalJobs;
    }
    this.d.queue.writeBuffer(this.frusta, 0, A);
    this.models.write(model, rows * 20, baseModel * 80);
    this.tasks.write(this.jobs, jobs * 8);
    this.commands.grow(batches * 100);
    this.header.write(this.plans, batches * 4);
    this.batchCount = batches;
    if (this.drawPlan !== this.header.buffer || this.drawArgs !== this.commands.buffer) {
      this.drawPlan = this.header.buffer;
      this.drawArgs = this.commands.buffer;
      this.resetBind = set(this.d, this.resetSlots.getBindGroupLayout(0), [this.drawPlan, this.drawArgs], 'Reset batches');
    }
    this.visible.grow(Math.max(1, base) * 8);
    this.jobCount = totalJobs;
    this.configure(frame);
    if (this.rangeCuller) this.rangeCuller.splitWindows = frame.settings?.splitWindows === true;
    this.rangeCuller?.prepare(this);
    this.multi?.prepare(this);
    this.metric = {
      drawPath: this.drawPath,
      omittedDraws: 0, omittedBundles: 0,
      modelRows: rows,
      modelBytes: rows * 80,
      modelSaved: (budget + (pages?.items ?? 0)) * 144 - rows * 80,
      gpuPlans: batches,
      planBytes: batches * 16,
      transferSaved: batches * 84,
      hiz: useDepth,
      reusedStatic: reused, blockItems, tierItems, groupedTiers,
      sources,
      batches,
      active,
      objects: budget + (pages?.items ?? 0),
      residentPages: directory?.size ?? 0,
      residentJobs: directory?.count ?? 0,
      residentItems: pages?.items ?? 0,
      residentBuilt: pages?.built ?? 0,
      residentRetired: pages?.retired ?? 0,
      jobBytes: jobs * 32 + (directory ? directory.size * 16 + directory.uploaded : 0),
      characters: characters.length,
      groups: groups.size,
      slotCapacity: base,
      jobs: totalJobs,
      verticesMiB: this.geoBytes / 1048576,
      cache: this.geo.size,
      allocated: this.cursor,
    };
  }

  configure(frame) {
    const args = [this.frusta, this.arena.buffer, this.models.buffer, this.tasks.buffer, this.visible.buffer, this.commands.buffer, this.depthRange];
    const p = this.resident?.directory;
    if (p) args.push(p.storage.buffer, p.directory.buffer);
    if (!this.bindings || args.some((b, i) => this.bindings[i] !== b)) {
      this.bindings = args;
      this.computeBind = set(this.d, this.cull.getBindGroupLayout(0), args, 'SceneStreams cull');
    }
    const views = [args[1], args[2], args[4], args[5], frame.uniform, frame.roofs, frame.tide?.uniform];
    if (!this.renderResources || views.some((v,i) => this.renderResources[i] !== v)) {
      if(this.renderResources)this.rebinds++;
      this.renderResources = views;
      this.bundles.clear();
      if (frame.tide?.uniform) {
        this.tideBind = set(this.d, this.layout, [frame.tide.uniform, args[1], args[2], args[4], this.layers[0], frame.roofs], 'SceneStreams tide');
      }
      this.viewBinds = this.layers.map((layer) => set(this.d, this.layout, [frame.uniform, args[1], args[2], args[4], layer, frame.roofs], 'SceneStreams view'));
    }
  }

  encode(encoder, timer) {
    if (this.disposed || !this.batchCount) return;
    const pass = encoder.beginComputePass({ label: 'Visibility and LOD', timestampWrites: timer?.stamp?.('cull') });
    pass.setPipeline(this.resetSlots);
    pass.setBindGroup(0, this.resetBind);
    pass.dispatchWorkgroups(Math.ceil(this.batchCount / 64));
    if (this.jobCount) {
      pass.setPipeline(this.cull);
      pass.setBindGroup(0, this.computeBind);
      if (this.resident && this.jobCount > 65535) pass.dispatchWorkgroups(65535, Math.ceil(this.jobCount / 65535));
      else pass.dispatchWorkgroups(this.jobCount);
    }
    this.rangeCuller?.encode(pass);
    this.multi?.encode(pass);
    pass.end();
    if (this.debug && !this.pending && this.serial % 12 === 1) {
      const count = this.ring.length * 100;
      if (count > 0) {
        const buffer = this.d.createBuffer({ label: 'Visible batch stats', size: count, usage: BUF_USAGE.MAP_READ | BUF_USAGE.COPY_DST });
        encoder.copyBufferToBuffer(this.commands.buffer, 0, buffer, 0, count);
        let masks;
        if (this.filterPackets) {
          masks = new Uint8Array(this.ring.length);
          for (let i=0;i<this.ring.length;i++) {
            const b=this.ring[i];
            masks[i]=b?.n ? (b.fixedCount===b.n ? b.mask : 31) : 0;
          }
        }
        this.pending = { buffer, count, masks };
      }
    }
  }

  // The water pass can discard the current mirror list after a strict
  // full-resolution visibility test, without a host/GPU round trip.
  planarCommands() {
    if (!this.useIndirect || !this.batchCount || this.disposed) return null;
    return {buffer:this.commands.buffer,batches:this.batchCount,wordsPerBatch:25,instanceWord:21,
      refreshDebug:encoder=>{
        if (this.pending && !this.pending.sent) encoder.copyBufferToBuffer(this.commands.buffer,0,this.pending.buffer,0,this.pending.count);
      }};
  }

  sample() {
    if (!this.pending || this.pending.sent) return;
    this.pending.sent = true;
    const { buffer, masks } = this.pending;
    let maskErrors = 0;
    buffer.mapAsync(MAP_READ_MODE).then(() => {
      const a = new Uint32Array(buffer.getMappedRange());
      const tris = [0, 0, 0, 0, 0];
      const objects = [0, 0, 0, 0, 0];
      for (let j = 0; j < a.length; j += 5) {
        const k = (j / 5) % 5;
        tris[k] += a[j + 1] * a[j] / 3;
        objects[k] += a[j + 1];
        if (masks && a[j+1] && !(masks[(j/25)|0] & (1<<k))) maskErrors++;
      }
      this.maskErrors = (this.maskErrors || 0) + maskErrors;
      this.lastStats = { visible: objects, triangles: tris, maskErrors:this.maskErrors };
    }).catch(() => {}).finally(() => {
      buffer.destroy();
      this.pending = null;
    });
  }

  draw(pass, which, layer = 0) {
    if (this.disposed) return;
    if (!this.batched || which === 'clear' || !this.useIndirect || typeof this.d.createRenderBundleEncoder !== 'function') {
      this.record(pass, which, layer);
      return;
    }
    const depth = which === 'shadow';
    const tide = which === 'tide';
    const shell = which === 'shell';
    const key = `${which}${layer}`;
    const list = shell ? this.envelopes : depth ? this.shadowGroups : tide ? this.tideGroups : (this.multi?.opaque ?? this.opaque);
    const bank = this.bundles.get(key);
    const bit = 1 << (depth ? layer+1 : tide ? 4 : 0);
    // A list survives until an actual command is added, removed or promoted.
    // Instance counts, clipping and LOD still come from this frame's indirect
    // buffer. Changes to the bindings themselves invalidate the entire bank.
    if (bank?.activeList === list && bank.activeEpoch === this.bundleEpoch) {
      this.keptPackets += list.length;
      this.reused++;
      if (this.filterPackets) submitRuns(bank, pass, bit, this.metric);
      else pass.executeBundles(bank.commands);
      return;
    }
    // A single material can span thousands of storefronts. Anchor short runs
    // to the first *object*, not its transient list offset, and resynchronise
    // with the next retained run after an insertion. Keys are unique per list.
    // Replacing the map each rebuild drops dead GPU references immediately.
    const anchors = bank?.anchors;
    const next = new Map();
    const commands = [];
    const runs = [];
    const format = depth || shell ? [] : tide ? ['rgba16float'] : ['rgba8unorm', 'rgba8unorm', 'rgba16float', 'rg16float'];
    let changed = false;
    let lo = 0;
    while (lo < list.length) {
      const first = list[lo];
      const prior = anchors?.get(first);
      if (prior && lo + prior.groups.length <= list.length) {
        const run = prior.groups, end = run.length;
        const check = bank.activeEpoch !== this.bundleEpoch;
        let j = 0;
        for (; j < end; j++) {
          const g = list[lo + j];
          if (g !== run[j] || (check && (g.geo.compiled || g.geo) !== prior.pages[j])) break;
        }
        if (j === end) {
          next.set(first, prior);
          commands.push(prior.bundle);
          runs.push(prior);
          this.keptPackets += end;
          lo += end;
          continue;
        }
      }
      const cap = Math.min(lo + (this.filterPackets ? 12 : 24), list.length);
      let hi = cap;
      if (anchors) {
        // A short insertion immediately before a full run must not shift
        // every following boundary by the same amount. Allow a small overlap
        // past the target size when looking for the next old run head.
        const stop = Math.min(cap + 8, list.length);
        for (let k = lo + 1; k < stop; k++) {
          const run = anchors.get(list[k])?.groups;
          if (!run || run.length + k > list.length) continue;
          // A one-object insertion can otherwise invalidate the next
          // entire run. Only make a tiny bundle when the next long run
          // survives. Coalesce neighbouring scraps on the following edit.
          if (k - lo < 5 && run.length < 12) continue;
          if (run[run.length - 1] !== list[k + run.length - 1]) continue;
          hi = k;
          break;
        }
      }
      const enc = this.d.createRenderBundleEncoder({
        label: `${this.bundleLabel} / ${key} / ${first.index}`,
        colorFormats: format, depthStencilFormat: 'depth32float',
      });
      const groups = list.slice(lo, hi);
      this.record(enc, which, layer, groups);
      const bundle = enc.finish();
      const result = { groups, bundle, pages: groups.map(g => g.geo.compiled || g.geo) };
      next.set(first, result);
      runs.push(result);
      this.changedPackets += hi - lo;
      commands.push(bundle);
      changed = true;
      lo = hi;
    }
    if (changed) this.recorded++;
    else this.reused++;
    const item = { activeList: list, activeEpoch: this.bundleEpoch, commands, anchors: next, runs, used: bank?.used ?? [] };
    this.bundles.set(key, item);
    if (this.filterPackets) submitRuns(item, pass, bit, this.metric);
    else pass.executeBundles(commands);
  }

  record(pass, which, layer, groups) {
    const depth = which === 'shadow';
    const narrow = depth && (this.materials?.shadowPolicy & 1);
    const stage = this.materials?.indexStages?.[which] || 0;
    const tide = which === 'tide';
    const shell = which === 'shell';
    const list = groups || (shell ? this.envelopes : depth ? this.shadowGroups : tide ? this.tideGroups : which === 'clear' ? this.transparent : (this.multi?.opaque ?? this.opaque));
    let prev;
    let mat;
    let geo;
    let indices;
    let region = 0;
    let relief;
    pass.setBindGroup(0, tide ? this.tideBind : this.viewBinds[depth ? layer : 0]);
    for (const g of list) {
      if (g.multi) {
        this.multi.record(pass,g,this.assets?.neutral);
        this.indirectDraws++;
        prev=mat=geo=indices=relief=null;
        continue;
      }
      const args = this.useIndirect ? null : resolveDirectDraw(g, depth, tide);
      if (!this.useIndirect && !args) continue;
      const m = g.mat;
      const surface = g.geo.compiled || g.geo;
      const group = which === 'opaque' && m.detailed ? surface.bind || this.assets?.neutral : null;
      const p = shell ? (g.envelope ? this.materials.shell : m.coverageDepth) : depth ? (narrow && m.shadowLayers?.[layer] || m.shadow) : tide ? m.mirror() :
        (m.neutral && group && group === this.assets?.neutral ? m.neutral : m.surface);
      if (prev !== p) { pass.setPipeline(p); prev = p; }
      if (mat !== m.bind && (!shell || !mat || !this.materials.depthUniformFree)) { pass.setBindGroup(1, m.bind); mat = m.bind; }
      if (group && relief !== group) { pass.setBindGroup(2, group); relief = group; }
      if (geo !== surface) {
        geo = surface;
        pass.setVertexBuffer(0, geo.vb, 0, geo.split || geo.vb.size);
        if (!depth && !shell && geo.split) pass.setVertexBuffer(1, geo.vb, geo.split);
      }
      // The same mesh may appear under a cutout immediately after a solid
      // material. Cache both buffer AND range. Compiled meshes own a new IB.
      const size = geo === g.geo ? geo.passIndex?.offset : 0;
      const offset = size && (stage & m.indexStages) ? size : 0;
      if (indices !== geo.ib || region !== offset) {
        indices = geo.ib;
        region = offset;
        if (size) pass.setIndexBuffer(indices, geo.format, offset, size);
        else pass.setIndexBuffer(indices, geo.format);
      }
      if (args) {
        pass.drawIndexed(args.indexCount, args.instanceCount, args.firstIndex, args.baseVertex, args.firstInstance);
        this.directDraws++;
        continue;
      }
      if ((depth || which === 'opaque') && this.rangeCuller?.windows?.record(pass,g,depth ? layer+1 : 0)) {
        this.indirectDraws+=4;
        continue;
      }
      pass.drawIndexedIndirect(this.commands.buffer, (g.index * 5 + (depth ? layer + 1 : tide ? 4 : 0)) * 20);
      this.indirectDraws++;
    }
  }

  stats() {
    return {
      ...this.metric,
      ...this.lastStats,
      indexRanges: this.rangeCuller?.stats,
      rebinds:this.rebinds,
      reserve:{instances:Math.floor(this.arena.buffer?.size/80),visibleSlots:(this.visible.buffer?.size??0)/8,
         batches:Math.floor(this.commands.buffer?.size/100),transforms:this.capacity},
      multiDraw: this.multi?.stats,
      drawPath: this.drawPath,
      indirectDraws: this.indirectDraws,
      directDraws: this.directDraws,
      bundles: {
        recorded: this.recorded,
        reused: this.reused,
        kept: this.keptPackets,
        changed: this.changedPackets,
      },
    };
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.bundles.clear();
    this.multi?.dispose();
    this.rangeCuller?.dispose();
    this.resident?.dispose();
    this.recent.clear();
    this.ring.length = 0;
    this.open.length = 0;
    for (const r of Array.from(this.geo.values())) r.free();
    for (const q of Array.from(this.entries.values())) this.release(q);
    for (const key of ['models', 'arena', 'visible', 'tasks', 'commands', 'header']) {
      this[key]?.dispose();
    }
    for (const b of [...this.layers, this.frusta]) {
      if (!b) continue;
      if (this.tracker) this.tracker.release(b);
      else b.destroy();
    }
    this.layers.length = 0;
    this.frusta = null;
    if (this.pending?.buffer) {
      this.pending.buffer.destroy();
      this.pending = null;
    }
  }
}
