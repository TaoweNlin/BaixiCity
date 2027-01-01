import * as T from 'three'
import { NativeSurface } from './helpers.js'

// Material descriptors are assigned by this module when creating a fountain.
// Ordinary scene meshes pass through untouched.
const descriptors = new WeakMap()

export function selectFountain(mesh, material) {
  if (!material) return null
  const hit = descriptors.get(material)
  if (hit) return hit
  const tag = material.userData?.fountain ?? material.name
  if (tag === 'fountain.basin' || tag === 'fountain.bed') {
    return { id: 'fountain.basin', wgsl: bedShader, textures: material.map ? [material.map] : [flowMap()], params: [], transparent: false }
  }
  if (tag === 'fountain.water' || tag === 'fountain.flow') {
    return { id: tag, wgsl: flowShader, textures: material.map ? [material.map] : [flowMap()], params: [], transparent: true }
  }
  if (tag === 'fountain.sculpture' || tag === 'fountain.heart') {
    return { id: 'fountain.sculpture', wgsl: starShader, textures: [], params: [], transparent: false }
  }
  return null
}

// The sampler is periodic in both axes and shared by the basin, curtains,
// ripples and every jet. No render target or per-frame texture upload.
let tile
function flowMap() {
  if (tile) return tile
  const n = 256
  const pixels = new Uint8Array(n * n * 4)
  const hash = (x, y, s) => {
    let i = (Math.imul(x, 51698477) ^ Math.imul(y, 2830189) ^ Math.imul(s, 1337135)) | 0
    i = Math.imul(i ^ (i >>> 13), 239487433)
    i = Math.imul(i ^ (i >>> 15), 313593157)
    return ((i ^ (i >>> 16)) >>> 0) / 4294967296
  }
  const ease = (x) => x * x * (3 - 2 * x)
  function noise(u, v, freq, s) {
    const x = u * freq
    const y = v * freq
    const a = Math.floor(x)
    const b = Math.floor(y)
    const dx = ease(x - a)
    const dy = ease(y - b)
    const f = (i, j) => hash((a + i + freq) % freq, (b + j + freq) % freq, s)
    return ((1 - dx) * f(0, 0) + dx * f(1, 0)) * (1 - dy) + ((1 - dx) * f(0, 1) + dx * f(1, 1)) * dy
  }
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const u = i / n
      const v = j / n
      const k = (j * n + i) * 4
      const a = noise(u, v, 9, 19)
      const b = noise(u, v, 13, 77)
      const c = noise(u, v, 32, 317)
      const d = noise(u, v, 43, 491)
      const grain = noise(u, v, 113, 71)
      const line = Math.abs(a * 0.45 + b * 0.33 + c * 0.22 - 0.509)
      pixels[k] = Math.round(255 * (0.711 * a + 0.216 * c + 0.073 * grain))
      pixels[k + 1] = Math.round(255 * (0.661 * b + 0.237 * d + 0.102 * grain))
      pixels[k + 2] = Math.round(255 * Math.pow(Math.max(0, 1 - line * 9.727), 2.76))
      pixels[k + 3] = Math.round(255 * (0.282 * c + 0.343 * d + 0.375 * grain))
    }
  }
  const t = new T.DataTexture(pixels, n, n, T.RGBAFormat)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.generateMipmaps = true
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.anisotropy = 4
  t.needsUpdate = true
  t.name = 'fountain.flow-map'
  tile = t
  return t
}

const common = /* wgsl */`
fn fqField(uv:vec2f)->vec4f{return textureSample(tex0,rep,uv);}
fn fqRings(r:f32)->f32{
 let d=abs(fract(r)-.5);
 let w=min(.41,fwidth(r)*.49);
 return 1.-smoothstep(.018-w,.038+w,d);
}
`

export const bedShader = common + /* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let t=frame.clock.x;
 let uv=i.uv;
 let grid=uv*6.;
 let cell=floor(grid);
 let hue=hashScalar(cell);
 let seam=abs(fract(grid)-.5)*2.;
 let fw=min(vec2f(.479),fwidth(grid));
 let grout=max(smoothstep(.941-fw.x,.985+fw.x,seam.x),smoothstep(.941-fw.y,.985+fw.y,seam.y));
 let cr=fqField(uv*.141+vec2f(.032,-.059)*t);
 let cr2=fqField(uv*.219+cr.rg*.117-vec2f(.042,.021)*t);
 let light=cr.b*.67+cr2.b*.44;
 let ring=fqRings(length(uv*vec2f(.494,.802))*.936);
 let stone=mix(vec3f(.044,.209,.235),vec3f(.112,.416,.359),hue);
 let distanceToEye=length(frame.eye.xyz-i.world);
 let fine=1.-smoothstep(15.,52.,distanceToEye);
 let tileTint=mix(vec3f(.083,.315,.312),stone,fine);
 let mosaic=mix(tileTint,vec3f(.326,.438,.406),grout*fine);
 s.albedo=mix(mosaic,vec3f(.416,.446,.329),.46*ring);
 s.roughness=.284+.092*hue;
 s.metallic=.046;
 s.emission=vec3f(.137,.625,.689)*(light*(.393+.489*frame.clock.y)+frame.clock.y*.188);
 return s;
}`

// Native transparent pass. The pool uses the renderer's existing clear
// reflection path. The free-falling surfaces read one refracted opaque
// sample and a filtered sky sample, not a 55-step trace for every drop.
export const flowShader = common + /* wgsl */`
fn fqBehind(pos:vec3f,n:vec3f,amount:f32)->vec3f{
 let clip=frame.vp*vec4f(pos,1.);
 let uv=clipUV(clip);
 let axis=(frame.view*vec4f(n,0.)).xy*vec2f(1.,-1.);
 let shift=clamp(uv+axis*amount,vec2f(.002),vec2f(.998));
 let wh=vec2f(textureDimensions(viewportDepth,0));
 let probe=textureLoad(viewportDepth,vec2i(shift*wh),0);
 // Main camera depth is reversed. Reject foreground pixels, especially
 // silhouettes of characters walking between the camera and the water.
 let safeUV=select(uv,shift,probe<clip.z/max(clip.w,.00001)-.000004);
 return textureSampleLevel(litMap,edge,safeUV,.41).rgb;
}
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let role=u32(round(i.vertexColor.x*8.));
 let v=i.uv.y;
 let u=i.uv.x;
 let t=frame.clock.x;
 let night=frame.clock.y;
 let evening=frame.clock.z;
 let aux=i.vertexColor.y;
 let phase=i.vertexColor.z;
 let view=frame.eye.xyz-i.world;
 let V=normalize(view);
 let distanceToEye=length(view);
 let fine=1.-smoothstep(19.,82.,distanceToEye);
 let base=normalize(i.normal);
 let white=mix(vec3f(.978,1.131,1.214),vec3f(.542,.839,1.017),night);
 let aqua=mix(vec3f(.044,.423,.488),vec3f(.084,.653,.871),night);
 let sunset=vec3f(1.54,.958,.543);
 s.metallic=.037;
 s.albedo=vec3f(0.);
 s.roughness=.127;
 if(role==0u){
   let a=fqField(i.uv*.146+vec2f(.038,-.046)*t);
   let b=fqField(i.uv*.277+a.rg*.136+vec2f(-.026,.061)*t);
   let r=length(i.uv*vec2f(.81,1.));
   let radial=cos(10.12*r-4.18*t+2.24*a.g);
   let wiggle=(a.rg-.5)*.263+(b.rg-.5)*.119+radial*.035;
   let N=normalize(vec3f(wiggle.x,1.,wiggle.y));
   let fresnel=pow(1.-clamp(abs(dot(N,V)),0.,1.),4.);
   let through=fqBehind(i.world,N,.036);
   let ink=through*vec3f(.531,.873,.897)+vec3f(.009,.057,.073);
   let shimmer=pow(max(.0,dot(reflect(-V,N),frame.sun.xyz)),271.);
   let rim=smoothstep(.892,.996,aux);
   s.normal=N;
   s.roughness=.105+.039*a.b;
   s.emission=ink+vec3f(1.32,1.029,.697)*shimmer*(1.-night)+aqua*night*(.114+.141*rim);
   s.alpha=.589+.116*fresnel;
   s.kind=2.;
   return s;
 }
 if(role==5u){
   let delta=vec2f((u-.5)*1.117,v-.5);
   let q=fqField(i.uv*.613+vec2f(.064*t,.027*t));
   let r=length(delta)+.031*(q.r-.5);
   let pulse=pow(.5+.5*cos(r*63.827-5.157*t+phase*2.166),4.);
   let core=1.-smoothstep(.0,.237,r);
   let rim=1.-smoothstep(.236,.471,r);
   s.emission=white*(.681+.347*q.a)+aqua*.176*night;
   s.alpha=clamp((.413*pulse*rim+core)*(.476+.738*q.r),0.,.869);
   return s;
 }
 if(role==3u){
   let q=vec2f(u,v);
   let a=fqField(q*vec2f(2.373,.319)+vec2f(phase,.254*t));
   let b=fqField(q*vec2f(8.71,1.121)+vec2f(-.07*t,-.314*t)+a.gr*.267);
   let show=1.-smoothstep(.743,1.,abs(u*2.-1.));
   let ring=abs(v*2.-1.);
   let land=1.-smoothstep(.126,.73,ring+a.g*.211+b.a*.234-.183);
   let crest=pow(.5+.5*cos(28.1*ring-7.843*t+a.r*4.17),5.);
   let rip=crest*(1.-smoothstep(.48,1.,ring))*.537;
   let foam=clamp(land*(.343+.887*b.r)+rip,0.,1.);
   s.normal=normalize(base+vec3f(a.r-.5,.017,b.g-.5)*.297);
   s.emission=white*(.627+.473*b.g)+evening*.133*sunset;
   s.alpha=foam*show*.974;
   return s;
 }
 let clock=t-v*aux;
 let axis=normalize(cross(vec3f(.013,1.,.011),base));
 let flow=fqField(vec2f(1.959*u+phase,-.429*clock+phase*.43));
 let crest=fqField(vec2f(4.79*u+.064*flow.r+phase,.817*clock));
 let drops=fqField(vec2f(12.728*u+.083*flow.g,-1.593*clock+phase));
 let strand=clamp(flow.x*.411+crest.g*.361+drops.a*.283,0.,1.);
 let bend=(flow.g-.5)*.249+(crest.r-.5)*.187+(drops.g-.5)*.126*fine;
 let N=normalize(base+bend*axis+vec3f(0.,(drops.x-.5)*.178,0.));
 let facing=abs(dot(V,N));
 let f=pow(1.-clamp(facing,0.,1.),3.71);
 let delta=reflect(-V,N);
 let gleam=pow(max(0.,dot(delta,frame.sun.xyz)),73.);
 let milk=smoothstep(.478,.822,strand);
 let splash=smoothstep(.742,1.,v);
 s.normal=N;
 if(role==6u){
   let flutter=clamp(.33+flow.x*.836+crest.b*.651,.25,1.);
   s.alpha=flutter*(.148+.576*milk+.236*splash)*fine;
   s.emission=white*(.851+.329*flow.g+.657*gleam)+aqua*.218*night;
   return s;
 }
 if(role==4u){
   let mask=smoothstep(.231,.672,drops.w+flow.z*.36);
   let dash=pow(.5+.5*cos(19.37*clock+phase*61.3+u*2.2),3.);
   let fade=smoothstep(.0,.16,v)*(1.-smoothstep(.781,1.,v));
   s.alpha=clamp(.133+dash*mask,0.,1.)*fade*(.472+.598*fine);
   s.emission=white*(.735+.4*gleam+.399*drops.g);
   return s;
 }
 let solar=gleam*(1.-night)*vec3f(1.351,1.21,.967);
 let sky=textureSampleLevel(envMap,sunSampler,hemiUV(delta),1.96).rgb;
 if(role==2u){
   let ribbon=clamp(.088+.384*milk+.387*crest.b+.276*f,.09,.97);
   let clear=fqBehind(i.world,N,.012);
   let water=mix(clear*vec3f(.671,.899,.97),sky*vec3f(.427,.723,.816),.417+.286*f);
   let bead=.5+.5*cos(clock*51.78+phase*13.47+2.724*flow.r);
   let fleck=pow(bead,3.)*smoothstep(.216,.895,v);
   let tail=mix(1.,.499+fleck*.64,smoothstep(.531,.927,v));
   s.emission=mix(water,white,ribbon)+solar+aqua*.143*night+white*.424*fleck;
   s.alpha=clamp((.362+.493*ribbon+.197*f)*tail,.108,.94);
   return s;
 }
 let trail=smoothstep(.244,.913,v);
 let holes=smoothstep(.219,.437,flow.a*.421+crest.r*.389+drops.a*.207+(.769-trail)*.226);
 let fade=smoothstep(0.,.054,min(u,1.-u));
 let lace=smoothstep(.44,.781,strand+.12*crest.b);
 let behind=fqBehind(i.world,N,.019+.009*flow.g);
 let glass=mix(behind*vec3f(.462,.776,.861),sky,.176+.27*f);
 let lit=white*(1.051+.218*evening-.224*night)+aqua*(.084+night*.447)+sunset*(.135*evening);
 let foam=clamp(.067+.238*milk+.439*lace+.124*f+.446*splash,0.,1.);
 s.emission=mix(glass,lit,foam)+solar;
 s.alpha=clamp(.467+.202*lace+.143*f+.197*splash,.02,.953)*fade*holes;
 return s;
}`

const pool = new Map()
export function waterMaterial(role = 'flow') {
  if (pool.has(role)) return pool.get(role)
  const bottom = role === 'bed'
  const map = flowMap()
  const m = new NativeSurface({ transparent: !bottom, depthWrite: bottom, side: T.DoubleSide, vertexColors: true })
  m.name = bottom ? 'fountain.basin' : role === 'pool' ? 'fountain.water' : 'fountain.flow'
  m.userData.skipTide = true
  m.userData.fountain = m.name
  m.forceSinglePass = true
  descriptors.set(m, {
    id: bottom ? 'fountain.basin' : role === 'pool' ? 'fountain.water' : 'fountain.flow',
    wgsl: bottom ? bedShader : flowShader,
    textures: [map],
    params: [],
    transparent: !bottom
  })
  pool.set(role, m)
  return m
}

export const starShader = /* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let V=normalize(frame.eye.xyz-i.world);
 let N=normalize(i.normal);
 let n=clamp(dot(N,V),0.,1.);
 let edge=pow(1.-n,2.67);
 let night=frame.clock.y;
 let up=clamp(.538+.431*N.y+.139*N.x,0.,1.);
 let peak=pow(max(0.,dot(N,normalize(vec3f(.391,.624,.53)))),9.21);
 let vein=sin(7.42*N.y+1.66*N.z+1.19*N.x);
 let amber=mix(vec3f(.897,.277,.063),vec3f(1.,.839,.518),up);
 let gold=mix(vec3f(1.21,.346,.047),vec3f(1.466,1.008,.516),smoothstep(.27,.98,up));
 let kernel=pow(n,2.16);
 s.albedo=amber*(.871+.039*vein);
 s.roughness=.244;
 s.metallic=.171;
 s.emission=gold*(.135+.943*night)*(.44+.617*kernel+.32*up);
 s.emission+=vec3f(1.,.824,.537)*(.367*edge+.413*peak);
 s.kind=6.;
 return s;
}`

let star
export function stellarEnamel() {
  if (star) return star
  const n = 96
  const data = new Uint8Array(n * 4)
  for (let i = 0; i < n; i++) {
    const v = i / (n - 1)
    const j = i * 4
    data[j] = 246
    data[j + 1] = Math.round(91 + 122 * v)
    data[j + 2] = Math.round(35 + 89 * v)
    data[j + 3] = 255
  }
  const t = new T.DataTexture(data, 1, n, T.RGBAFormat)
  t.colorSpace = T.SRGBColorSpace
  t.minFilter = T.LinearFilter
  t.magFilter = T.LinearFilter
  t.needsUpdate = true
  star = new T.MeshStandardMaterial({ map: t, roughness: 0.241, metalness: 0.158, emissiveMap: t, emissive: 0xffcca2, emissiveIntensity: 0.628 })
  star.name = 'fountain.sculpture'
  star.userData.fountain = 'fountain.sculpture'
  descriptors.set(star, { id: 'fountain.sculpture', wgsl: starShader, textures: [], params: [], transparent: false })
  return star
}

export function disposeFountainMaterials() {
  for (const m of pool.values()) m.dispose()
  pool.clear()
  if (tile) {
    tile.dispose()
    tile = undefined
  }
  if (star) {
    star.map?.dispose()
    star.dispose()
    star = undefined
  }
}
