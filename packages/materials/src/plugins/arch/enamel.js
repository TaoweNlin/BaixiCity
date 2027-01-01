import * as T from 'three';

// Self-contained procedural patina generator used when no external patinaTexture
// or generatePatina callback is injected. Channels store microscopic pits,
// rolled metal, timber growth rings and broad staining (linear data).
let defaultPatinaTexture;
const reliefCache = new WeakMap();

export function createDefaultPatinaTexture(size = 512) {
  const n = size;
  const N = n * n;
  const tau = 2 * Math.PI;
  const out = new Uint8Array(N * 4);
  const base = new Float32Array(N);
  let seed = 70471829;
  const next = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < N; i++) base[i] = next() - 0.5;
  const level = (freq) => {
    const a = new Float32Array(N);
    const m = freq - 1;
    for (let j = 0; j < n; j++) {
      const v = (freq * j) / n;
      const y = v | 0;
      const z = (y + 1) & m;
      const q = v - y;
      const vv = q * q * (3 - 2 * q);
      for (let i = 0; i < n; i++) {
        const u = (freq * i) / n;
        const x = u | 0;
        const k = (x + 1) & m;
        const p = u - x;
        const uu = p * p * (3 - 2 * p);
        const top = base[y * n + x] * (1 - uu) + base[y * n + k] * uu;
        const bot = base[z * n + x] * (1 - uu) + base[z * n + k] * uu;
        a[i + j * n] = top * (1 - vv) + bot * vv;
      }
    }
    return a;
  };
  const a = level(4);
  const b = level(8);
  const c = level(16);
  const d = level(32);
  const e = level(128);
  const byte = (x) => Math.min(255, Math.max(0, Math.round(255 * x)));
  const mask = n - 1;
  const grain = Float32Array.from({ length: n }, () => next() - 0.5);
  for (let j = 0; j < n; j++) {
    const v = j / n;
    for (let i = 0; i < n; i++) {
      const ix = j * n + i;
      const u = i / n;
      const p = base[ix];
      const m = ix * 4;
      const pore = Math.max(0, 3.6 * e[ix] + 1.4 * p - 1.38);
      const stain = 0.52 * a[ix] + 0.41 * b[ix] + 0.297 * c[ix] + 0.231 * d[ix] + 0.18 * e[ix] + 0.094 * p;
      const brushed = 0.61 * grain[j] + 0.195 * grain[(j + 1) & mask] + 0.247 * p + 0.21 * e[ix];
      const dx = (u - 0.517) * 3.94;
      const dy = (v - 0.61) * 0.93;
      const radial = dx * dx + dy * dy;
      const knot = Math.max(0, 1 - radial / 0.017);
      const eye = 0.059 * knot * knot * Math.sin(75 * dy);
      const slop = 0.024 * a[ix] + 0.019 * b[ix] + 0.0042 * c[ix] + 0.0026 * d[ix];
      const q = tau * 27 * (v + slop + eye);
      const fiber = 0.131 * Math.sin(q) + 0.127 * Math.sin(2 * q + 0.7) + 0.059 * Math.sin(q * 4.1 + p);
      const xh = (j + Math.floor(12 * slop + 135 * eye + 2.8 * b[ix])) & mask;
      const wood = 0.478 + fiber + 0.146 * a[ix] + 0.168 * b[ix] + 0.143 * p + 0.177 * grain[xh] - 0.31 * knot;
      out[m] = byte(0.581 + 0.64 * p + 0.336 * e[ix] - 0.747 * pore);
      out[m + 1] = byte(0.503 + brushed);
      out[m + 2] = byte(wood);
      out[m + 3] = byte(0.5 + stain);
    }
  }
  const tex = new T.DataTexture(out, n, n, T.RGBAFormat);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  tex.name = 'arch.enamel.patina';
  return tex;
}

function resolvePatina(options = {}) {
  if (options.patinaTexture) return options.patinaTexture;
  if (typeof options.generatePatina === 'function') return options.generatePatina();
  if (!defaultPatinaTexture) {
    defaultPatinaTexture = createDefaultPatinaTexture();
  }
  return defaultPatinaTexture;
}

// Micro-relief normals are baked once from physically scaled wrapped height
// fields. RG = pits and rolled metal, BA = wood pore directions. Unlike a
// derivative of colour they remain valid when distant mip levels are sampled.
export function shopNormals(options = {}) {
  const patina = resolvePatina(options);
  if (reliefCache.has(patina)) return reliefCache.get(patina);
  const { data: p, width: n } = patina.image;
  const q = new Uint8Array(n * n * 4);
  const pos = (x, y) => (((y + n) % n) * n + ((x + n) % n)) * 4;
  function encode(a, b, c) {
    const r = 1 / Math.sqrt(1 + a * a + b * b);
    q[c] = Math.round(127.5 * (1 + r * a));
    q[c + 1] = Math.round(127.5 * (1 + r * b));
  }
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const c = pos(x, y);
      const l = pos(x - 1, y);
      const r = pos(x + 1, y);
      const u = pos(x, y + 1);
      const b = pos(x, y - 1);
      encode((p[l] - p[r]) * 0.000939, (p[b] - p[u]) * 0.000962 + (p[b + 1] - p[u + 1]) * 0.00116, c);
      encode((p[l + 2] - p[r + 2]) * 0.000895, (p[b + 2] - p[u + 2]) * 0.00257, c + 2);
    }
  }
  const relief = new T.DataTexture(q, n, n, T.RGBAFormat, T.UnsignedByteType);
  relief.name = 'arch.enamel.relief.xy-zw';
  relief.wrapS = relief.wrapT = T.RepeatWrapping;
  relief.minFilter = T.LinearMipmapLinearFilter;
  relief.magFilter = T.LinearFilter;
  relief.generateMipmaps = true;
  relief.needsUpdate = true;
  reliefCache.set(patina, relief);
  return relief;
}

export const enamelLayersWGSL = /* wgsl */ `
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let f=i.finish;
 let span=floor(abs(f.xy))*.001;
 let which=i32(floor(f.w+.001));
 let phase=fract(f.w)*4.;
 let face=span.y>.0001;
 let data=fract(abs(f.xy));
 s.roughness=max(.085,data.x);
 s.metallic=data.y;
 let incident=i.vertexColor.a;
 s.ao=incident;
 s.alpha=1.;
 if(which==0){
   let printing=textureSample(tex0,edge,i.uv);
   s.albedo*=printing.rgb;
   s.emission=s.albedo*f.z*mix(.59,1.12,frame.clock.y);
   return s;
 }
 let st=(i.uv-.5)*span;
 let local=i.local;
 let flatUV=vec2f(local.x+.438*local.z,local.y-.749*local.z);
 let planar=select(flatUV,st,face);
 let uv=planar+vec2f(.541,.713)*phase;
 let gap=max(vec2f(.0),span*.5-abs(st));
 let border=select(.5,min(select(.5,gap.x,f.x>=.0),gap.y),face);
 let size=smoothstep(.012,.084,min(span.x,span.y));
 let edgeRoll=1.-smoothstep(.0003,.0053,border);
 let crease=(1.-smoothstep(.001,.027,border))*(1.-.72*edgeRoll)*size;
 let detail=textureSample(tex1,rep,uv*1.391);
 let wide=textureSample(tex1,rep,uv*.537+vec2f(.904,.327));
 let fine=textureSample(tex1,rep,uv*5.347+vec2f(.451,.127));
 let dust=clamp(.72*wide.a+.42*detail.a+.28*fine.a-.239,.0,1.);
 let scuff=1.-smoothstep(.027,.293,detail.r);
 let grain=textureSample(tex2,rep,uv*1.391).xy*2.-1.;
 let rough=1.-smoothstep(.15,.7,local.y);
 let detailAmount=1.-smoothstep(4.,27.,distance(frame.eye.xyz,i.world));
 var n=grain*.75;
 var k=.157*(detail.r-.48)+.128*(dust-.51);
 var mapUV=uv;
 if(which==1||which==2){
   let rolled=select(.0,1.,which==2);
   let worn=smoothstep(.435,.862,fine.r+.61*dust+.322*detail.r-.532);
   let scratch=step(.744,detail.g)*smoothstep(.561,.874,fine.a)*.37;
   let bare=clamp((1.16*edgeRoll+.367*crease+scratch+.127*rough)*worn,.0,1.);
   let brush=(detail.g-.5)*.319+(wide.g-.5)*.147;
   k+=rolled*brush+.341*edgeRoll-.393*crease-.192*scuff;
   s.albedo=mix(s.albedo,vec3f(.335,.378,.401),bare*.59);
   s.albedo=mix(s.albedo,vec3f(.243,.104,.041),crease*.26*smoothstep(.516,.818,dust));
   s.roughness=clamp(s.roughness+.17*(.5-detail.r)+.196*(dust-.48)+.07*crease-.16*edgeRoll,.132,.842);
   s.metallic=mix(s.metallic,.67,bare);
   s.kind=select(.0,6.,which==1);
   n*=.785+.176*rolled;
 }else if(which==3){
   k+=.258*edgeRoll-.465*crease+.083*(fine.r-.5);
   n*=1.347;s.roughness=clamp(.859+.277*(fine.a-.47),.562,.976);
 }else if(which==4){
   mapUV=select(uv,uv.yx,span.x*1.8<span.y)*vec2f(.72,2.421);
   let tree=textureSample(tex1,rep,mapUV);
   let wood=tree.b-.471;
   k+=.79*wood+.172*(tree.g-.5)+.267*edgeRoll-.41*crease;
   n=textureSample(tex2,rep,mapUV).zw*2.-1.;
   s.albedo*=vec3f(1.-.112*wood,1.+.096*wood,1.+.319*wood);
   s.roughness=clamp(.547-.211*wood-.143*edgeRoll,.289,.843);
 }else if(which==5){
   k+=.284*(detail.r-.51)+.139*(fine.a-.48)-.60*scuff-.387*crease;
   s.albedo=mix(s.albedo,vec3f(.287,.229,.196),.164*dust+.139*scuff);
   n*=2.26;
   s.roughness=.771+.165*dust;
 }else if(which==6){
   let thread=uv*vec2f(266.,312.);
   let weave=sin(thread*6.28318)*(1.-smoothstep(vec2f(.134),vec2f(.61),fwidth(thread)));
   let band=(1.-smoothstep(.0006,.0031,abs(border-.009)))*size;
   let along=select(st.x,st.y,gap.x<gap.y);
   let stitch=band*smoothstep(-.13,.19,sin(along*540.));
   k+=.091*(weave.x+weave.y)+.167*stitch+.15*edgeRoll-.383*crease;
   s.kind=5.;n+=.197*weave;
 }else if(which==7){
   s.roughness=.724-.113*fine.g;
   k+=.133*(wide.a-.49);
   s.albedo*=1.+.046*smoothstep(-.1,.57,i.normal.y);
 }
 s.ao*=1.-.227*crease-.043*dust;
 s.albedo*=max(.27,1.+k*detailAmount-.127*dust*rough);
 let film=frame.flags.x*smoothstep(.12,.87,i.normal.y);
 s.roughness=max(.123,s.roughness-film*.227);
 n*=detailAmount;
 s.normal=tangentNormal(i,mapUV,vec3f(n,sqrt(max(.0,1.-dot(n,n)))));
 return s;
}
`;

export const enamelVitreousWGSL = /* wgsl */ `
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 if(i.finish.w>7.5){
  let q=abs(i.uv-.5)*2.;
  let dist=mix(max(q.x,q.y),length(q),i.finish.y);
  s.albedo=vec3f(.014,.018,.025);
  s.alpha=(1.-smoothstep(.94-i.finish.x,1.,dist))*i.finish.z;
  return s;
 }
 let uv=i.local.xy+vec2f(.711,.196)*i.local.z;
 let roll=textureSample(tex1,rep,uv*vec2f(.853,2.191));
 s.albedo=vec3f(.026,.064,.097);
 s.kind=2.;s.alpha=.212+.096*(roll.a-.51);s.roughness=.271+.089*(roll.g-.51);
 return s;
}
`;

export function selectEnamel(o, m, options = {}) {
  if (!o?.geometry?.attributes?.faceFinish) return null;
  const sheet = m?.name === 'glass' || !!m?.transparent;
  const patina = resolvePatina(options);
  const normals = shopNormals({ patinaTexture: patina });
  return {
    id: sheet ? 'arch.glass' : 'arch.enamel',
    wgsl: sheet ? enamelVitreousWGSL : enamelLayersWGSL,
    textures: [m?.map, patina, normals],
    transparent: sheet,
  };
}
