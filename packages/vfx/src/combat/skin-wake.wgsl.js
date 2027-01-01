import { viewHeader } from '@arcforge2/gpu';

/**
 * WGSL port of the multi-snapshot silhouette SkinWake afterimage pass.
 * Captures 2-3 time-shifted skinned silhouettes into a horizontal atlas texture
 * and composites them back onto the main HDR buffer with depth fade.
 */

export const skinWakeCaptureWGSL = viewHeader + /* wgsl */ `
struct WakeCaptureUniform {
  meta: vec4f,          // x jointCount, y columns, z pad, w pad
  views: array<vec4f, 3>,
}

@group(0) @binding(1) var<uniform> cap: WakeCaptureUniform;
@group(0) @binding(2) var<storage, read> bonePalette: array<mat4x4f>;

struct SkinVertexIn {
  @location(0) pos: vec3f,
  @location(1) normal: vec3f,
  @location(2) skinIndex: vec4u,
  @location(3) skinWeight: vec4f,
}

struct SkinCapInterp {
  @builtin(position) clip: vec4f,
  @location(0) clipXY: vec2f,
  @location(1) data: vec3f,
}

fn wakeBone(slot: u32, joint: u32) -> mat4x4f {
  let count = u32(cap.meta.x + 0.5);
  return bonePalette[slot * count + joint];
}

@vertex
fn vsSkinCapture(v: SkinVertexIn, @builtin(instance_index) inst: u32) -> SkinCapInterp {
  var pose = wakeBone(inst, v.skinIndex.x) * v.skinWeight.x;
  if (v.skinWeight.y > 0.001) { pose = pose + wakeBone(inst, v.skinIndex.y) * v.skinWeight.y; }
  if (v.skinWeight.z > 0.001) { pose = pose + wakeBone(inst, v.skinIndex.z) * v.skinWeight.z; }
  if (v.skinWeight.w > 0.001) { pose = pose + wakeBone(inst, v.skinIndex.w) * v.skinWeight.w; }

  let eye = frame.view * pose * vec4f(v.pos, 1.0);
  let pose3 = mat3x3f(pose[0].xyz, pose[1].xyz, pose[2].xyz);
  let view3 = mat3x3f(frame.view[0].xyz, frame.view[1].xyz, frame.view[2].xyz);
  let n = normalize(view3 * pose3 * v.normal);
  let projPos = frame.proj * eye;
  let chart = cap.views[inst];
  let columns = max(1.0, cap.meta.y);
  let localXY = (projPos.xy - projPos.w * chart.xy) / max(vec2f(0.0001), chart.zw);
  let atlasX = (localXY.x + projPos.w * (2.0 * f32(inst) + 1.0 - columns)) / columns;
  let outClip = vec4f(atlasX, localXY.y, projPos.zw);
  let normXY = localXY / max(0.001, projPos.w);
  let info = vec3f(clamp(v.pos.y * 0.5, 0.0, 1.0), abs(dot(n, normalize(eye.xyz))), -eye.z);
  return SkinCapInterp(outClip, normXY, info);
}

@fragment
fn fsSkinCapture(inData: SkinCapInterp) -> @location(0) vec4f {
  if (max(abs(inData.clipXY.x), abs(inData.clipXY.y)) > 1.0) { discard; }
  return vec4f(1.0, inData.data.x, 1.0 - inData.data.y, clamp(inData.data.z / 16.0, 0.0, 1.0));
}
`;

export const skinWakeCompositeWGSL = viewHeader + /* wgsl */ `
struct WakeCompositeUniform {
  rect: vec4f,          // xy center NDC, zw half-size NDC
  eyeAndTime: vec4f,    // xyz captured eye pos, w time
  params: vec4f,        // x columns, y power, z calm, w pixelSize
  tint: vec4f,          // rgb HDR wake tint, w opacity scale
  views: array<vec4f, 3>,
}

@group(0) @binding(1) var<uniform> wake: WakeCompositeUniform;
@group(0) @binding(2) var maskAtlas: texture_2d<f32>;
@group(0) @binding(3) var linearClamp: sampler;

struct WakeInterp {
  @builtin(position) clip: vec4f,
  @location(0) ndc: vec2f,
}

@vertex
fn vsSkinWake(@builtin(vertex_index) vertexId: u32) -> WakeInterp {
  let corners = array<vec2f, 6>(
    vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0),
    vec2f(-1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0)
  );
  let p = corners[vertexId];
  let ndc = wake.rect.xy + p * wake.rect.zw;
  let moved = distance(wake.eyeAndTime.xyz, frame.eye.xyz) > 0.01;
  let pos = select(vec4f(ndc, 0.0, 1.0), vec4f(3.0, 3.0, 0.0, 1.0), moved);
  return WakeInterp(pos, ndc);
}

@fragment
fn fsSkinWake(inData: WakeInterp) -> @location(0) vec4f {
  let cols = max(1, i32(wake.params.x + 0.5));
  let power = wake.params.y;
  let calm = wake.params.z;
  let t = wake.eyeAndTime.w;
  var acc = vec3f(0.0);
  var cover = 0.0;

  for (var i = 0; i < 3; i++) {
    if (i >= cols) { break; }
    let chart = wake.views[i];
    let local = (inData.ndc - chart.xy) / max(vec2f(0.0001), chart.zw);
    if (max(abs(local.x), abs(local.y)) > 1.0) { continue; }
    let uv = vec2f(
      (local.x * 0.5 + 0.5 + f32(i)) / f32(cols),
      0.5 - local.y * 0.5
    );
    let m = textureSampleLevel(maskAtlas, linearClamp, uv, 0.0);
    if (m.r < 0.05) { continue; }
    let fade = (1.0 - f32(i) / max(1.0, f32(cols))) * power * (1.0 - 0.35 * calm);
    let rim = pow(clamp(m.b, 0.0, 1.0), 1.35);
    let pulse = 0.78 + 0.22 * sin(t * 9.0 + m.g * 12.0 - f32(i) * 1.4);
    let k = m.r * (0.28 + 0.72 * rim) * fade * pulse * wake.tint.w;
    acc += wake.tint.rgb * k * mix(0.65, 1.35, rim);
    cover = max(cover, k * 0.65);
  }

  if (cover < 0.004) { discard; }
  return vec4f(acc, clamp(cover, 0.0, 0.85));
}
`;
