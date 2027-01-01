import * as T from 'three'
import { LandMesh } from './mesh.js'
import { noise } from './field.js'

// Extract the zero contour of the actual support triangles. All wave
// skirts use the same deformation mode as native coastal water.
export function shore(terrain) {
  const { source, triangles, field } = terrain
  const mesh = new LandMesh()
  const pos = source.positions
  const normal = source.normals
  const idx = source.index
  const colour = new T.Color(0xb3ede6)
  function edge(a, b) {
    const i = 3 * a
    const j = 3 * b
    const d = pos[i + 1]
    const h = pos[j + 1]
    if ((d < 0) === (h < 0)) return null
    const u = d / (d - h)
    const v = 1.0 - u
    const x = pos[i] * v + pos[j] * u
    const z = pos[i + 2] * v + pos[j + 2] * u
    const nx = normal[i] * v + normal[j] * u
    const nz = normal[i + 2] * v + normal[j + 2] * u
    const w = 0.77 + 1.793 * noise(0.117 * x, 0.119 * z, field.seed + 36)
    const amp = w / Math.max(0.14, Math.hypot(nx, nz))
    return [x, z, x + nx * amp, z + nz * amp]
  }
  for (let t = 0; t < triangles * 3; t += 3) {
    const i = idx[t]
    const j = idx[t + 1]
    const k = idx[t + 2]
    const p = pos[3 * i + 1] < 0
    if (p === (pos[3 * j + 1] < 0) && p === (pos[3 * k + 1] < 0)) continue
    const [a, b] = [edge(i, j), edge(j, k), edge(k, i)].filter(Boolean)
    if (!a || !b || Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.0001) continue
    const q = mesh.vertices
    for (const point of [a, b]) {
      mesh.add(point[0], 0.031, point[1], 0, 1, 0, 0, 0, colour)
      mesh.add(point[2], 0.031, point[3], 0, 1, 0, 1, 1, colour)
    }
    mesh.index.push(q, q + 1, q + 2, q + 1, q + 3, q + 2)
  }
  return mesh
}

export const tidalWGSL = /* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
  var s=newSurface(i);
  let dist=length(frame.eye.xyz-i.world);
  let p=i.world.xz;
  let time=frame.clock.x;
  let q=textureSample(tex0,rep,p*.276+vec2f(.013,.048)*time);
  let y=textureSample(tex0,rep,vec2f(p.x-p.y,p.y+p.x)*.596-vec2f(.014,.063)*time);
  let wave=.381+.129*sin(2.83*time+.737*p.x-.351*p.y)+.414*(q.r-.49);
  let t=i.uv.x;
  let foam=1.-smoothstep(.01,.163,abs(t-wave-.27*(q.b-.467)));
  let shallow=1.-smoothstep(.086,.87,t);
  let fine=smoothstep(.396,.649,.484*q.b+.306*y.a+.216*y.r);
  let mask=(foam*.373+shallow*.561)*(.481+.519*fine);
  s.alpha=clamp(mask*(1.-smoothstep(144.,272.,dist)),0.,.71);
  s.emission=mix(vec3f(.58,.82,.884),vec3f(.038,.091,.133),frame.clock.y);
  s.albedo=vec3f(0.);
  s.kind=3.;
  s.roughness=.29;
  s.metallic=.01;
  return s;
}
`
