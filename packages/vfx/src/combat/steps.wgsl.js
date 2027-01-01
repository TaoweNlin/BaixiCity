import { viewHeader } from '@arcforge2/gpu';

/**
 * WGSL port of Footfalls ground-contact dust bursts.
 * Soft noise-perturbed puffs anchored in world space at the physical pad on departure.
 */

export const footfallsWGSL = viewHeader + /* wgsl */ `
struct FootfallRecord {
  start: vec4f,    // xyz world origin, w birth time
  velocity: vec4f, // xyz launch velocity, w strength/scale
}

struct FootfallParams {
  clock: vec4f,    // x simulation time, y active count, z softDepth fade, w pad
  tint: vec4f,     // rgb linear puff color, w opacity scale
}

@group(0) @binding(1) var<storage, read> footfalls: array<FootfallRecord>;
@group(0) @binding(2) var<uniform> stepParams: FootfallParams;
@group(0) @binding(3) var sceneDepth: texture_depth_2d;

struct FootfallInterp {
  @builtin(position) clip: vec4f,
  @location(0) uv: vec2f,
  @location(1) alpha: f32,
}

fn stepDepthMeters(z: f32) -> f32 {
  return frame.clip.x * frame.clip.y / max(0.000001, frame.clip.x + z * (frame.clip.y - frame.clip.x));
}

@vertex
fn vsFootfall(
  @builtin(vertex_index) vertexId: u32,
  @builtin(instance_index) instanceId: u32
) -> FootfallInterp {
  let corners = array<vec2f, 6>(
    vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0),
    vec2f(-1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0)
  );
  let uvs = array<vec2f, 6>(
    vec2f(0.0, 0.0), vec2f(1.0, 0.0), vec2f(1.0, 1.0),
    vec2f(0.0, 0.0), vec2f(1.0, 1.0), vec2f(0.0, 1.0)
  );
  let rec = footfalls[instanceId];
  let t = clamp((stepParams.clock.x - rec.start.w) * 3.8, 0.0, 1.0);
  if (rec.velocity.w <= 0.0 || t >= 1.0 || stepParams.clock.x < rec.start.w) {
    return FootfallInterp(vec4f(2.0, 2.0, 0.0, 1.0), vec2f(0.0), 0.0);
  }
  let center = rec.start.xyz + rec.velocity.xyz * (t * (2.0 - t));
  let span = rec.velocity.w * (0.39 + 1.4 * t);
  var viewPos = frame.view * vec4f(center, 1.0);
  let corner = corners[vertexId];
  viewPos = vec4f(viewPos.xy + corner * span * vec2f(1.45, 0.72), viewPos.zw);
  let alpha = (1.0 - t) * (1.0 - t) * smoothstep(0.0, 0.12, t) * (0.28 + 0.38 * rec.velocity.w);
  return FootfallInterp(frame.proj * viewPos, uvs[vertexId], alpha);
}

@fragment
fn fsFootfall(inData: FootfallInterp) -> @location(0) vec4f {
  let d = 2.0 * inData.uv - vec2f(1.0);
  let n = sin(9.0 * d.x + 1.5 * sin(8.0 * d.y)) * sin(7.0 * d.y - 3.1 * d.x);
  let p = dot(d, d);
  let maxPx = max(vec2i(0), vec2i(frame.screen.xy) - vec2i(1));
  let px = clamp(vec2i(inData.clip.xy), vec2i(0), maxPx);
  let gap = stepDepthMeters(textureLoad(sceneDepth, px, 0)) - stepDepthMeters(inData.clip.z);
  let soft = smoothstep(0.0, max(0.004, stepParams.clock.z), gap);
  let alpha = inData.alpha * soft * stepParams.tint.w * (1.0 - smoothstep(0.025, 0.91, p * (1.0 + 0.17 * n)));
  if (alpha < 0.004) { discard; }
  return vec4f(stepParams.tint.rgb * alpha, alpha);
}
`;
