import { DataUtils } from 'three';
import { estimateTextureBytes } from '@arcforge2/gpu';

const USAGE_TEX = typeof GPUTextureUsage !== 'undefined' ? GPUTextureUsage : {
  COPY_DST: 0x02,
  TEXTURE_BINDING: 0x04,
};

/**
 * Deterministic GGX LTC fit, generated once per configuration.
 * The incident plane is XZ. Each texel stores:
 *   layer 0: [cos(phi), sin(phi), 1/sx, 1/sy] for the inverse transform
 *   layer 1: [diffuseFresnelScale, fresnelBias, 0, 0] split Schlick integrals
 */
export const ltcSize = 64;
let cache;

export function ltcFit(N = ltcSize, samples = 96) {
  if (N === ltcSize && samples === 96 && cache) return cache;
  const t = new Float32Array(N * N * 8);
  const a = new Float64Array(samples * 6);
  const { sqrt, max, min, sin, cos } = Math;
  const disk = [];
  for (let j = 0; j < samples; j++) {
    // Mirror pairs keep the Y mean zero at grazing incidence.
    const k = j >> 1;
    const r = sqrt((2 * k + 1) / samples);
    const phi = (k + 0.381966) * 2.399963229728653;
    disk.push([r * cos(phi), r * sin(phi) * (j % 2 ? 1 : -1)]);
  }
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const nv = max(0.0025, 1 - (y / (N - 1)) ** 2);
      const vx = sqrt(1 - nv * nv);
      const rough = max(0.045, x / (N - 1));
      const alpha = rough * rough;
      const stretch = 1 / sqrt((vx * alpha) ** 2 + nv * nv);
      const ax = vx * alpha * stretch;
      const az = nv * stretch;
      const blend = 0.5 + 0.5 * az;
      let sum = 0;
      let fres = 0;
      let rx = 0;
      let rz = 0;
      // Visible-normal sampling of the GGX lobe stretched to unit slope.
      for (let j = 0; j < samples; j++) {
        const [u, v] = disk[j];
        const p = (1 - blend) * sqrt(max(0, 1 - u * u)) + blend * v;
        const q = sqrt(max(0, 1 - u * u - p * p));
        const tx = (ax * q - az * p) * alpha;
        const ty = u * alpha;
        const tz = max(0, az * q + ax * p);
        const h = 1 / sqrt(max(1e-16, tx * tx + ty * ty + tz * tz));
        const vh = max(0, min(1, (tx * vx + tz * nv) * h));
        const dr = 2 * vh * h;
        const lx = tx * dr - vx;
        const ly = ty * dr;
        const lz = max(0, tz * dr - nv);
        const weight = (2 * lz) / (lz + sqrt(alpha * alpha + (1 - alpha * alpha) * lz * lz));
        sum += weight;
        fres += weight * (1 - vh) ** 5;
        rx += weight * lx;
        rz += weight * lz;
        const i = j * 6;
        a[i] = lx;
        a[i + 1] = ly;
        a[i + 2] = lz;
        a[i + 3] = weight;
      }
      if (!y) rx = 0;
      const length = sqrt(rx * rx + rz * rz) || 1;
      const c = rz / length;
      const s = rx / length;
      let sx = min(1, alpha * 2);
      let sy = min(1, 2 * alpha * max(nv, alpha));
      for (let i = 0; i < a.length; i += 6) {
        const z = max(0.008, a[i] * s + a[i + 2] * c);
        a[i + 4] = ((a[i] * c - a[i + 2] * s) / z) ** 2;
        a[i + 5] = (a[i + 1] / z) ** 2;
      }
      // Match projected second moments after the inverse transform.
      for (let k = 0; k < 5; k++) {
        let mx = 0;
        let my = 0;
        for (let i = 0; i < a.length; i += 6) {
          const u = a[i + 4] / (sx * sx);
          const v = a[i + 5] / (sy * sy);
          const w = a[i + 3] / (1 + u + v);
          mx += u * w;
          my += v * w;
        }
        sx *= sqrt(max(0.01, (4 * mx) / sum));
        sy *= sqrt(max(0.01, (4 * my) / sum));
      }
      if (!y) sx = sy = (sx + sy) * 0.5;
      const at = 4 * (y * N + x);
      const amp = at + N * N * 4;
      t[at] = c;
      t[at + 1] = s;
      t[at + 2] = 1 / max(0.00013, sx);
      t[at + 3] = 1 / max(0.00013, sy);
      t[amp] = (sum - fres) / samples;
      t[amp + 1] = fres / samples;
    }
  }
  if (N === ltcSize && samples === 96) cache = t;
  return t;
}

/**
 * Allocate and upload the 2-layer rgba16float LTC lookup table.
 * @param {GPUDevice} device
 * @param {import('@arcforge2/gpu').ResourceTracker | null} [resources]
 * @param {string} [scope='persistent']
 */
export function makeLTC(device, resources = null, scope = 'persistent') {
  const n = ltcSize;
  const label = 'lighting/ltc-ggx-lut';
  const tex = device.createTexture({
    label,
    size: [n, n, 2],
    format: 'rgba16float',
    usage: USAGE_TEX.TEXTURE_BINDING | USAGE_TEX.COPY_DST,
  });
  if (resources) {
    resources.track('texture', tex, estimateTextureBytes(n, n, 'rgba16float', 2), scope, label);
  }
  const fit = ltcFit();
  const dst = Uint16Array.from(fit, DataUtils.toHalfFloat);
  device.queue.writeTexture({ texture: tex }, dst, { bytesPerRow: n * 8, rowsPerImage: n }, [n, n, 2]);
  return tex;
}

export const ltcWGSL = /* wgsl */ `
@group(0) @binding(17) var ltc:texture_2d_array<f32>;
fn ltcUnit(v:vec3f)->vec3f{return v*inverseSqrt(max(1e-17,dot(v,v)));}
// Signed projected solid angle of a spherical edge, divided by 2 pi.
fn ltcEdge(a:vec3f,b:vec3f)->f32{
 let c=clamp(dot(a,b),-.9999999,1.);
 let s=max(.000001,1.-c*c);
 let x=abs(c);
 let polynomial=(.8543985+(.4965155+.0145206*x)*x)/(3.417594+4.1616724*x+x*x);
 let v=select(.5*inverseSqrt(s)-polynomial,polynomial,c>=0.);
 return (a.x*b.y-a.y*b.x)*v;
}
// Clip against the cosine horizon in transformed space.
fn ltcQuad(a:vec3f,b:vec3f,c:vec3f,d:vec3f)->f32{
 let z=vec4f(a.z,b.z,c.z,d.z);
 if(all(z<=vec4f(0.))){return 0.;}
 if(all(z>vec4f(0.))){
   let A=ltcUnit(a);let B=ltcUnit(b);let C=ltcUnit(c);let D=ltcUnit(d);
   return min(1.,abs(ltcEdge(A,B)+ltcEdge(B,C)+ltcEdge(C,D)+ltcEdge(D,A)));
 }
 let p=array<vec3f,4>(a,b,c,d);
 var prev=d;var first=vec3f(0.);var tail=vec3f(0.);
 var count=0u;var integral=0.;
 for(var i=0u;i<4u;i++){
   let v=p[i];
   if((prev.z>0.)!=(v.z>0.)){
      let hit=ltcUnit(mix(prev,v,prev.z/(prev.z-v.z)));
      if(count>0u){integral+=ltcEdge(tail,hit);}else{first=hit;}
      tail=hit;count++;
   }
   if(v.z>0.){
      let next=ltcUnit(v);
      if(count>0u){integral+=ltcEdge(tail,next);}else{first=next;}
      tail=next;count++;
   }
   prev=v;
 }
 return min(1.,abs(integral+ltcEdge(tail,first)));
}
fn ltcRect(l:Light,off:vec3f,N:vec3f,V:vec3f,r:f32,kd:vec3f,f0:vec3f)->vec3f{
 let dist=-dot(l.axis.xyz,off);
 if(dist<=.0005){return vec3f(0.);}
 let nv=max(.0005,min(1.,dot(N,V)));
 let projected=V-N*nv;
 let safe=select(vec3f(0.,1.,0.),vec3f(1.,0.,0.),abs(N.y)>.8);
 let X=normalize(select(projected,cross(N,safe),dot(projected,projected)<1.e-8));
 let B=transpose(mat3x3f(X,cross(N,X),N));
 let center=B*off;
 let u=B*(l.profile.xyz*l.axis.w);
 let v=B*(cross(l.axis.xyz,l.profile.xyz)*l.profile.w);
 let a=center-u-v;let b=center+u-v;let c=center+u+v;let d=center-u+v;
 if(max(max(a.z,b.z),max(c.z,d.z))<=0.){return vec3f(0.);}
 let address=(vec2f(r,sqrt(1.-nv))*63.+.5)/64.;
 let q=textureSampleLevel(ltc,envSampler,address,0,0.);
 let amp=textureSampleLevel(ltc,envSampler,address,1,0.).xy;
 let M=mat3x3f(vec3f(q.x*q.z,0.,q.y),vec3f(0.,q.w,0.),vec3f(-q.y*q.z,0.,q.x));
 let diffuseForm=ltcQuad(a,b,c,d);
 let specularForm=ltcQuad(M*a,M*b,M*c,M*d);
 let edge=dot(off,off)/(l.sphere.w*l.sphere.w);
 let weight=1.-edge*edge;
 let energy=kd*diffuseForm+(f0*amp.x+amp.y)*specularForm;
 return energy*l.lumens.rgb*weight*weight;
}
`;
