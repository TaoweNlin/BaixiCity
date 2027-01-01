import * as T from 'three'
import { dataMap } from './surfaces.js'
import { TAU, random, limit } from './field.js'

// A small deterministic renderer for the leaf-clump atlas. RG encodes the
// local lobe normals, B stores depth tint and branch material, A coverage.
let atlas = null
export function crownAtlas() {
  if (atlas) return atlas
  const pitch = 256
  const n = pitch * 4
  const bytes = new Uint8Array(n * n * 4)
  for (let id = 0; id < 16; id++) {
    const rand = random(813 + 211 * id)
    const ox = (id % 4) * pitch
    const oy = (id >> 2) * pitch
    function stamp(x, y, w, h, shade, nx = 0, ny = 0, angle = 0, trunk = false) {
      const c = Math.cos(angle)
      const s = Math.sin(angle)
      const su = 1.0 / w
      const sv = 1.0 / h
      const a = Math.abs(c * w) + Math.abs(s * h)
      const b = Math.abs(s * w) + Math.abs(c * h)
      const left = Math.max(3, Math.floor(x - a))
      const right = Math.min(252, Math.ceil(x + a))
      const low = Math.max(3, Math.floor(y - b))
      const high = Math.min(252, Math.ceil(y + b))
      for (let j = low; j <= high; j++) {
        let k = ((j + oy) * n + ox + left) * 4
        const dy = j - y
        for (let i = left; i <= right; i++, k += 4) {
          const dx = i - x
          const u = (c * dx + s * dy) * su
          const v = (c * dy - s * dx) * sv
          const g = u * u + v * v
          if (g > 1.0) continue
          const alpha = limit((1.02 - g) * Math.min(w, h) * 0.971)
          if (alpha < 0.3 && bytes[k + 3] > 87) continue
          bytes[k] = 255 * limit(0.5 + 0.374 * nx + 0.087 * u)
          bytes[k + 1] = 255 * limit(0.5 + 0.373 * ny + 0.087 * v)
          bytes[k + 2] = trunk ? 16 : 255 * limit(shade + 0.079 * v - 0.064 * g, 0.17, 0.997)
          bytes[k + 3] = Math.max(bytes[k + 3], 255 * alpha)
        }
      }
    }
    function limb(x, y, u, v, w) {
      const len = Math.hypot(u - x, v - y)
      const a = Math.atan2(v - y, u - x)
      const count = Math.max(1, Math.ceil(len / Math.max(5, w * 3)))
      for (let k = 0; k < count; k++) {
        const t = (k + 0.5) / count
        stamp(x + t * (u - x), y + t * (v - y), (len / count) * 0.727, w * (1.0 - 0.61 * t), 0.1, 0, 0, a, true)
      }
    }
    function spray(x, y, w, h, value, narrow = false, amount = 1) {
      stamp(x, y, w * 0.498, h * 0.484, value * 0.743, 0, -0.07)
      const layers = Math.ceil(4 + amount * Math.min(66, w * h * 0.014))
      for (let j = 0; j < layers; j++) {
        const a = TAU * rand()
        const r = Math.sqrt(rand())
        const nx = Math.cos(a) * r
        const ny = Math.sin(a) * r
        const u = x + w * nx * 0.879
        const v = y + h * ny * 0.789
        const size = 0.079 + 0.251 * rand()
        const br = limit(value + ny * 0.183 + (rand() - 0.59) * 0.194, 0.237, 0.974)
        const tilt = narrow ? nx * 0.23 : (rand() - 0.5) * 1.84
        stamp(u, v, w * size, h * size, br, nx, ny, tilt)
        const count = Math.ceil(2 + size * 19 * amount)
        for (let k = 0; k < count; k++) {
          const ka = TAU * rand()
          const rx = u + w * size * Math.cos(ka)
          const rz = v + h * size * Math.sin(ka)
          const l = (narrow ? 2.71 : 1.58) + rand() * (narrow ? 6.2 : 3.87)
          stamp(rx, rz, l, 1.087 + 1.571 * rand(), br + 0.091 * rand(), nx, ny, narrow ? tilt + (rand() - 0.5) * 0.978 : ka)
        }
      }
    }
    if (id < 4) {
      const lean = (rand() - 0.5) * 26
      limb(128, 2, 128 + lean, 242, 4.26)
      for (let j = 0; j < 29; j++) {
        const t = j / 29
        const side = j % 2 === 0 ? -1 : 1
        const x = 128 + lean * t
        const y = 36 + t * 199
        const w = (15 + 77 * (1.0 - t)) * (0.629 + 0.568 * rand())
        const cap = y + 9.0 - 18.0 * rand()
        limb(x, y, x + side * w, cap, 2.387 - 1.362 * t)
        for (let k = 0; k < 3; k++) {
          const u = (k + 0.56) / 3
          const px = x + w * side * u
          const py = y + (cap - y) * u + rand() * 5.72
          spray(px, py, w * (0.241 + 0.209 * rand()), 13.48 - 6.0 * t, 0.471 + 0.367 * t + 0.051 * u, true, 0.49)
        }
      }
      spray(128 + lean, 230, 8, 18, 0.881, true, 0.63)
    } else if (id < 8) {
      const lean = (rand() - 0.5) * 52
      limb(128, 2, 128 + lean * 0.4, 103, 6.18)
      for (let j = 0; j < 9; j++) {
        const side = j % 2 === 0 ? -1 : 1
        const x = 128 + lean * 0.69 + side * (21 + 53 * rand())
        const y = 93 + 98 * rand()
        limb(128 + lean * 0.27, 36 + 26 * rand(), x, y, 4.7)
      }
      for (let j = 0; j < 19; j++) {
        const a = (TAU * j) / 19
        const wx = Math.cos(a)
        const wy = Math.sin(a)
        const x = 128 + lean * 0.33 + wx * (43 + 40 * rand())
        const y = 155 + wy * (29 + 32 * rand())
        spray(x, y, 21.0 + 29.0 * rand(), 21.0 + 21.0 * rand(), 0.582 + 0.163 * wy, false, 0.858)
      }
      for (let j = 0; j < 8; j++) spray(128 + lean * 0.46 + (rand() - 0.5) * 86, 122 + j * 12, 31.0 + 19 * rand(), 26.0 + 14 * rand(), 0.572 + 0.042 * j, false, 0.981)
    } else if (id < 12) {
      const slant = (rand() - 0.5) * 46
      limb(128, 3, 128 - 0.367 * slant, 89, 6.0)
      limb(128 - 0.367 * slant, 67, 128 + slant, 201, 4.55)
      for (let j = 0; j < 14; j++) {
        const t = j / 14
        const a = j % 2 === 0 ? -1 : 1
        const x = 128 + slant * t
        const y = 84 + t * 124
        const dx = a * (0.482 + 0.595 * rand()) * (78.0 - 23.0 * t)
        limb(x, y - 27, x + dx, y, 3.0)
        spray(x + dx, y, 31.0 + 24 * rand(), 14 + 10 * rand(), 0.527 + 0.321 * t, true, 0.934)
      }
      spray(128 + slant, 218, 54, 24, 0.847, true, 1.43)
    } else {
      const type = id % 2 === 0
      for (let j = 0; j < 13; j++) {
        const a = (TAU * j) / 13
        const rx = Math.cos(a) * (41 + 58 * rand())
        const ry = Math.sin(a) * (49 + 39 * rand())
        const x = 128 + rx
        const y = 128 + ry
        limb(128, 63, x, y, 1.51)
        spray(x, y, 19 + 21 * rand(), type ? 29 : 21, 0.647 + 0.151 * Math.sin(a), type, 1.13)
      }
      spray(135, 124, 58, 48, 0.717, type, 1.37)
    }
  }
  atlas = dataMap(bytes, n, 'land.crowns.atlas', T.ClampToEdgeWrapping)
  return atlas
}

export function disposeCrownAtlas() {
  if (!atlas) return
  atlas.dispose()
  atlas = null
}

export const groveWGSL = /* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
  var s=newSurface(i);
  let packet=textureSample(tex0,edge,i.uv);
  let view=normalize(frame.eye.xyz-i.world);
  let n=normalize(i.normal);
  let front=dot(n,view);
  let face=select(-1.,1.,front>=0.);
  let tangent=normalize(vec3f(n.z,.0001,-n.x));
  let up=normalize(cross(n,tangent));
  // Remove transparent texel contributions from mip-filtered lobe data.
  let channels=min(vec3f(1.),packet.rgb/max(.18,packet.a));
  let knob=(channels.rg-.5)*2.;
  let lobeData=i.finish;
  let peak=clamp(lobeData.x,0.,1.);
  let shell=.216+.612*peak;
  let axis=n*.289+tangent*knob.x*.696+up*knob.y*.542;
  let crown=normalize(axis+vec3f(.0,.813,.0));
  let twig=1.-smoothstep(.065,.172,channels.b);
  let tint=i.vertexColor.rgb;
  let shade=clamp(.253+1.127*channels.b,.39,1.337);
  let value=shade*(.643+.477*peak)*(.828+.284*lobeData.y);
  let transmission=pow(max(0.,dot(-view,frame.sun.xyz)),4.)*(1.-frame.clock.y);
  let pine=tint*value*mix(vec3f(.723,.864,.947),vec3f(1.209,1.117,.917),peak);
  let needle=pine*(1.+transmission*.329);
  s.albedo=clamp(mix(needle,vec3f(.094,.052,.029),twig),vec3f(.006),vec3f(.87));
  s.ao=clamp(.693*shell+.39*channels.b+.207,.378,1.);
  s.roughness=.833-.074*frame.flags.x;
  s.emission=tint*mix(vec3f(.084,.139,.204),vec3f(.162,.201,.115),peak)
      *(.613+.427*transmission)*(1.-frame.clock.y)*(1.-twig);
  s.metallic=.0;
  s.normal=crown*face;
  s.alpha=smoothstep(.066,.47,packet.a)*smoothstep(.039,.221,abs(front));
  s.kind=7.;
  return s;
}
`
