// The vertex fetch is still a native WebGPU vertex fetch. In particular,
// normals and half-float colour are decoded by the *same* input hardware.
// The appended per-vertex pair names the original instance and vertex. No
// frame, deformation, parent-ownership or material bindings are changed.
export function multiDrawWGSL(source) {
  if (typeof source !== 'string') throw TypeError('Expected a WGSL source');
  const slot = /@builtin\(\s*instance_index\s*\)\s+slot\s*:\s*u32/g;
  const corner = /@builtin\(\s*vertex_index\s*\)\s+corner\s*:\s*u32/g;
  if (source.match(slot)?.length !== 1) throw TypeError('Expected one instance_index slot');
  const code = source.replace(slot,'@location(5) slot:u32').replace(corner,'@location(6) corner:u32');
  if (/@builtin\(\s*(instance|vertex)_index\s*\)/.test(code)) throw TypeError('Unrecognised draw index');
  return code;
}

export function multiDrawFormat(buffers, detailed = false) {
  if (!Array.isArray(buffers) || buffers.length !== 1 || buffers[0]?.arrayStride !== 32)
    throw TypeError('Expected a primary 32-byte geometry stream');
  const attributes = [{shaderLocation:5,offset:0,format:'uint32'}];
  if (detailed) attributes.push({shaderLocation:6,offset:4,format:'uint32'});
  return [...buffers,{arrayStride:8,stepMode:'vertex',attributes}];
}

// Packet = {first part, part count, first output index, persistent draw slot}.
// Part = {source command ordinal, first atlas index, first vertex,
//         vertex count (low 16), index count (high 16)}.
// Rank = {first atlas index, first packed index, count, original slot}.
// Summation is local and always in source order. Arbitrary atomic arrival
// order would switch coplanar winners in a greater-equal depth pass.
export const multiDrawScan = /* wgsl */ `
struct Draw { count:u32, instances:u32, start:u32, base:i32, slot:u32, }
@group(0) @binding(0) var<storage,read> original:array<Draw>;
@group(0) @binding(1) var<storage,read> parts:array<vec4u>;
@group(0) @binding(2) var<storage,read> packets:array<vec4u>;
@group(0) @binding(3) var<storage,read_write> ranks:array<vec4u>;
@group(0) @binding(4) var<storage,read_write> merged:array<Draw>;
var<workgroup> lengths:array<u32,64>;
@compute @workgroup_size(64)
fn work(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) lane:u32){
 let packet=packets[group.x];
 let index=packet.x+lane;
 var n=0u;
 var src=0u;
 var slot=0u;
 if(lane<packet.y&&(packet.w&2147483648u)==0u){
   let part=parts[index];
   let cmd=original[part.x];
   src=part.y;
   slot=cmd.slot;
   n=select(0u,min(part.w>>16u,cmd.count),cmd.instances==1u);
 }
 lengths[lane]=n;
 workgroupBarrier();
 if(lane<packet.y){
   var before=0u;
   for(var k=0u;k<lane;k++){before+=lengths[k];}
   ranks[index]=vec4u(src,packet.z+before,n,slot);
   if(lane+1u==packet.y){
     let total=before+n;
     merged[packet.w&2147483647u]=Draw(total,select(0u,1u,total!=0u),packet.z,0,0u);
   }
 }
}`;

// Every mesh owns separate atlas vertex indices, including identical views
// used by different material groups. Visible triangles copy in their original
// order. The local corner keeps chart, tangent and per-corner baking intact.
export const multiDrawScatter = /* wgsl */ `
@group(0) @binding(0) var<storage,read> parts:array<vec4u>;
@group(0) @binding(1) var<storage,read> ranks:array<vec4u>;
@group(0) @binding(2) var<storage,read> indices:array<u32>;
@group(0) @binding(3) var<storage,read_write> compacted:array<u32>;
@group(0) @binding(4) var<storage,read_write> identities:array<vec2u>;
@compute @workgroup_size(64)
fn work(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) lane:u32){
 let job=ranks[group.x];
 if(job.z==0u){return;}
 let part=parts[group.x];
 for(var i=lane;i<job.z;i+=64u){compacted[job.y+i]=indices[job.x+i];}
 for(var i=lane;i<(part.w&65535u);i+=64u){identities[part.z+i]=vec2u(job.w,i);}
}`;
