import * as T from 'three'
import { mix, limit, hash, ramp } from './field.js'

export function dataMap(data, n, label, wrap = T.RepeatWrapping) {
  const tex = new T.DataTexture(data, n, n)
  tex.name = label
  tex.wrapS = tex.wrapT = wrap
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.anisotropy = 4
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

function seamless(u, v, period, key) {
  const x = u * period
  const z = v * period
  const i = Math.floor(x)
  const j = Math.floor(z)
  const a = ramp(0, 1, x - i)
  const b = ramp(0, 1, z - j)
  const l = (i + period) % period
  const r = (i + 1 + period) % period
  const t = (j + period) % period
  const d = (j + 1 + period) % period
  return mix(mix(hash(l, t, key), hash(r, t, key), a), mix(hash(l, d, key), hash(r, d, key), a), b)
}

function fracture(u, v, n) {
  const x = u * n
  const y = v * n
  const i = Math.floor(x)
  const j = Math.floor(y)
  let a = 9.0
  let b = 9.0
  for (let p = i - 1; p <= i + 1; p++) {
    for (let q = j - 1; q <= j + 1; q++) {
      const ii = (p + n) % n
      const jj = (q + n) % n
      const dx = x - p - 0.093 - 0.814 * hash(ii, jj, 383)
      const dy = y - q - 0.115 - 0.77 * hash(ii, jj, 157)
      const d = dx * dx + dy * dy
      if (d < a) {
        b = a
        a = d
      } else if (d < b) b = d
    }
  }
  return Math.sqrt(b) - Math.sqrt(a)
}

let stonePack
export function strataMaps() {
  if (stonePack) return stonePack
  const n = 384
  const bytes = new Uint8Array(n * n * 4)
  const surface = new Uint8Array(n * n * 4)
  const height = new Float32Array(n * n)
  for (let z = 0; z < n; z++) {
    for (let x = 0; x < n; x++) {
      const k = z * n + x
      const idx = k * 4
      const u = x / n
      const v = z / n
      const broad = seamless(u, v, 4, 141)
      const ridge = seamless(u, v, 9, 598)
      const s = u + 0.103 * (ridge - 0.5)
      const t = v + 0.076 * (broad - 0.5)
      const joint = seamless(s, t, 7, 871)
      const ripple = seamless(s, t, 26, 583)
      const vein = seamless(s, t, 53, 571)
      const grain = seamless(u, v, 128, 337)
      const fleck = hash(x, z, 719)
      const g = 0.21 * broad + 0.24 * ridge + 0.208 * ripple + 0.14 * vein + 0.119 * grain + 0.083 * fleck
      const distance = fracture(u + 0.011 * (ripple - 0.5), v + 0.007 * (joint - 0.5), 7)
      const fissure = 1 - ramp(0.005, 0.052, distance + 0.047 * (grain - 0.5))
      const crack = fissure * (0.319 + 0.679 * broad)
      const fine = 1 - ramp(0.001, 0.06, Math.abs(ripple - 0.492 + 0.057 * grain))
      const light = 0.66 * ripple + 0.18 * grain + 0.16 * fleck
      height[k] = g - 0.259 * crack - 0.067 * fine
      bytes[idx] = 255 * limit(g)
      bytes[idx + 1] = 255 * limit(crack + 0.087 * fine)
      bytes[idx + 2] = 255 * limit(light)
      bytes[idx + 3] = 255 * limit(0.617 * vein + 0.182 * grain + 0.201 * fleck)
    }
  }
  for (let z = 0; z < n; z++) {
    for (let x = 0; x < n; x++) {
      const k = z * n + x
      const i = k * 4
      const a = (height[z * n + ((x + n - 1) % n)] - height[z * n + ((x + 1) % n)]) * 1.88
      const b = (height[((z + n - 1) % n) * n + x] - height[((z + 1) % n) * n + x]) * 1.88
      const inv = 1 / Math.sqrt(a * a + b * b + 1)
      surface[i] = 127.5 * (1.0 + a * inv)
      surface[i + 1] = 127.5 * (1.0 + b * inv)
      surface[i + 2] = 255 * limit(height[k])
      surface[i + 3] = 255 * limit(0.642 + 0.336 * height[k])
    }
  }
  stonePack = [dataMap(bytes, n, 'land.stone.strata'), dataMap(surface, n, 'land.stone.relief')]
  return stonePack
}

export function disposeStrataMaps() {
  if (!stonePack) return
  for (const t of stonePack) t.dispose()
  stonePack = undefined
}

export const terrainWGSL = /* wgsl */`
struct ShoreSample { fine:vec4f, relief:vec4f, }
fn escarpment(uv:vec2f)->ShoreSample{
  let dx=dpdx(uv);let dy=dpdy(uv);
  return ShoreSample(textureSampleGrad(tex0,rep,uv,dx,dy),textureSampleGrad(tex1,rep,uv,dx,dy));
}
fn architecture(i: SurfaceIn)->Surface{
  var s=newSurface(i);
  let N=normalize(i.normal);
  let world=i.world;
  let h=i.local.y;
  let wind=frame.flags.x;
  let detail=i.finish;
  let rock=step(.5,detail.z)*(1.-step(1.5,detail.z));
  let bark=step(1.5,detail.z)*(1.-step(2.5,detail.z));
  // Project weathering across all three planes. A pitched sediment plane
  // gives exposed walls a continuous bedding direction around corners.
  let a=abs(N);
  let p4=a*a*a*a;
  let w=p4/max(.0001,p4.x+p4.y+p4.z);
  let u=vec3f(world.x,world.y+.154*world.x-.091*world.z,world.z);
  let east=escarpment(u.zy*vec2f(.096,.161));
  let up=escarpment(world.xz*.118);
  let front=escarpment(u.xy*vec2f(.096,.161));
  let fine=east.fine*w.x+up.fine*w.y+front.fine*w.z;
  let relief=east.relief*w.x+up.relief*w.y+front.relief*w.z;
  let wide=textureSample(tex0,rep,(world.xz+world.y*vec2f(.294,.481))*.0197);
  let broad=textureSample(tex0,rep,vec2f(u.x+u.z*.548,u.y)*vec2f(.037,.048));
  let micro=textureSample(tex0,rep,world.xz*.843+world.y*vec2f(.63,.39));
  let e=east.relief.rg*2.-1.;let t=up.relief.rg*2.-1.;let f=front.relief.rg*2.-1.;
  let gradient=vec3f(0.,e.y,e.x)*w.x+vec3f(t.x,0.,t.y)*w.y+vec3f(f,0.)*w.z;
  if(detail.z>3.5){
    // Tide and splash act on height above chart datum. The surf can
    // climb a low beach while retaining a narrow wet line on a steep spit.
    let trough=sin(.386*world.x+.284*world.z-frame.clock.x*1.16);
    let level=h-.023*trough-.051*(fine.b-.447)-.106*(wide.r-.5);
    let wet=1.-smoothstep(.204,.397,level);
    let saltBand=1.-smoothstep(.003,.071,abs(level-.022-.026*broad.r));
    let shoreTone=smoothstep(.353,.669,.479*wide.r+.349*detail.w+.172*broad.b);
    let dune=mix(vec3f(.379,.311,.217),vec3f(.674,.538,.356),shoreTone);
    let pebble=smoothstep(.53,.72,.47*fine.b+.33*micro.a+.20*broad.g);
    let ridges=sin(144.*detail.y+world.z*1.942+.947*wide.a+fine.r*1.16);
    let wavelet=1.-smoothstep(.027,.113,fwidth(detail.y));
    let sand=dune*(.804+.384*wide.r+.318*(micro.a-.5)+.024*ridges*wavelet)*(1.-.39*pebble);
    let drift=smoothstep(.401,.672,.527*wide.r+.236*fine.b+.237*detail.w);
    let wetSand=mix(sand*vec3f(.531,.489,.448),vec3f(.138,.106,.077),.592*drift);
    let foam=saltBand*(.136+.426*micro.b)*smoothstep(.31,.664,fine.a+.231*broad.r);
    s.albedo=mix(sand,wetSand,wet)*(.383+.617*detail.x)+foam*vec3f(.295,.338,.362);
    let skin=N+vec3f(fine.b-.5,0.,micro.r-.5)*mix(.201,.064,wet);
    s.normal=normalize(mix(skin,vec3f(0.,1.,0.),wet*.324));
    s.roughness=mix(.818,.095+.081*fine.g,wet)+.074*pebble;
    if(detail.z>4.5){
       let loss=.198+.317*(fine.b-.5)+.338*(micro.a-.5)+.108*(wide.r-.5);
       s.alpha=step(max(.033,loss),detail.y);
       s.normal=normalize(mix(s.normal,N,.563));
    }
    s.metallic=0.;s.kind=7.;s.ao=detail.x;
    return s;
  }
  if(detail.z>2.5){
    // Soft directional clumps and self-occlusion from the true shell.
    let leaf=textureSample(tex0,rep,world.xz*.137+world.y*vec2f(.083,.147));
    let pockets=smoothstep(.324,.64,.62*leaf.b+.23*micro.b+.15*fine.a);
    let gleam=smoothstep(.437,.821,micro.a+.197*leaf.b);
    let lit=detail.y*.59+.38*pockets+.173*gleam;
    let chroma=mix(vec3f(.679,.882,.996),vec3f(1.224,1.174,.731),lit);
    let hue=i.vertexColor.rgb*chroma*(.59+.461*pockets+.438*detail.y+.132*gleam);
    s.albedo=clamp(hue,vec3f(.005),vec3f(.814));
    s.normal=normalize(N*.561+vec3f(0.,.586,0.)+gradient*.739);
    s.ao=clamp(detail.x*(.861+.139*pockets),.686,1.);
    s.emission=i.vertexColor.rgb*vec3f(.117,.152,.132)*(1.-frame.clock.y)*(1.-detail.y);
    s.roughness=.847;
    s.metallic=0.;
    s.kind=7.;
    s.alpha=1.;
    return s;
  }
  let wall=1.-smoothstep(.42,.84,N.y);
  let d=length(frame.eye.xyz-world);
  let close=1.-smoothstep(48.,207.,d);
  let breakup=.417*wide.r+.349*broad.a+.234*fine.b;
  let veinMask=1.-smoothstep(.061,.228,abs(breakup-.465));
  let bed=smoothstep(.262,.748,breakup);
  let short=1.-smoothstep(.126,1.638,fwidth(u.y));
  let warmth=smoothstep(.282,.736,.49*detail.w+.31*broad.b+.2*wide.r);
  let baseline=mix(vec3f(.132,.167,.194),vec3f(.417,.375,.287),warmth);
  let bedrock=baseline*(.834+.289*bed-.167*veinMask*wall*short);
  let contrast=.826+.719*(fine.r-.35)+.32*(micro.a-.5)*close;
  let vein=.081*smoothstep(.656,.837,fine.b)*close;
  var stone=bedrock*(contrast-.478*fine.g)+vec3f(.87,.899,.8)*vein;
  let lush=smoothstep(.163,.86,.413*wide.b+.417*detail.y+.17*micro.r);
  let grass=mix(vec3f(.098,.198,.064),vec3f(.017,.097,.058),lush);
  let tufts=grass*(.717+.432*wide.r+.363*(fine.b-.418)+.164*detail.w);
  let moist=mix(vec3f(.157,.211,.091),vec3f(.039,.139,.078),wide.b);
  let highWater=h+.447*(fine.r-.5)+.157*(micro.g-.5);
  let turf=smoothstep(.38,.818,N.y+.316*(wide.b-.51)+.223*(fine.r-.5)+detail.y*.17)
          *smoothstep(.993,2.44,highWater)*(1.-rock*.821);
  let moss=smoothstep(.544,.723,.56*wide.b+.42*fine.b+.27*detail.y)
          *smoothstep(.044,.722,N.y)*smoothstep(.568,1.62,highWater);
  let sand=smoothstep(.764,.921,N.y)*(1.-smoothstep(1.19,2.67,highWater))*(1.-rock);
  stone=mix(stone,moist,.687*moss);
  stone=mix(stone,vec3f(.438,.353,.213)*(.667+.597*fine.a),sand);
  let wet=(1.-smoothstep(.168,.794,highWater));
  let spatter=highWater+.216*(fine.b-.491)+.137*(wide.r-.512);
  let salt=smoothstep(.122,.256,spatter)*(1.-smoothstep(.311,.502,spatter));
  let lichen=smoothstep(.45,.719,wide.r+.411*fine.g)*wall;
  let cover=smoothstep(.028,.792,detail.y)*smoothstep(.46,.706,N.y)*smoothstep(.316,2.6,highWater);
  let under=mix(vec3f(.012,.052,.038),vec3f(.052,.119,.059),smoothstep(.279,.785,breakup+.141*detail.w));
  var c=mix(stone,mix(tufts,under,.984*cover),max(turf,cover)*(1.-.771*rock));
  c=mix(c,c*vec3f(.643,.785,.739),lichen*.728);
  c=mix(c,c*vec3f(.431,.603,.641),wet);
  let mineral=clamp((wall*.838+rock*(1.-.39*wall))*(1.-bark),.0,1.)*close;
  let grainAxis=dot(world,vec3f(.19,.663,-.233))+micro.b*.037+fine.r*.215;
  let cycle=grainAxis*4.81+.129*broad.b;
  let phase=abs(fract(cycle)-.5);
  let ice=1.-smoothstep(.018,.128,phase);
  let chip=smoothstep(.285,.721,.452*micro.r+.441*fine.b+.107*broad.a);
  let seamFade=1.-smoothstep(.043,.346,fwidth(cycle));
  let shale=(ice-.136)*seamFade*chip;
  let seamColor=mix(vec3f(.029,.041,.051),vec3f(.213,.187,.14),smoothstep(.443,.646,broad.b));
  let glaze=smoothstep(.08,.216,spatter)*(1.-smoothstep(.234,.574,spatter));
  let algae=mix(vec3f(.138,.214,.109),vec3f(.072,.129,.067),chip);
  c=mix(c,algae,min(.586,glaze*(.159+.684*chip))*mineral);
  c+=seamColor*shale*mineral;
  c*=1.+mineral*(.318*(micro.b-.51)+.31*(fine.r-.473)-.361*fine.g);
  c+=salt*vec3f(.076,.077,.061)*(.244+.711*micro.r);
  c*=1.-wind*.082;
  c=mix(c,i.vertexColor.rgb*(.611+.696*fine.r),bark);
  let occlusion=clamp(detail.x*(1.-.269*fine.g),.219,1.);
  s.albedo=clamp(c*(.644+.356*occlusion),vec3f(.002),vec3f(.912));
  s.ao=occlusion;
  s.roughness=clamp(mix(relief.a,.852,turf)-.473*wet-.077*wind,.224,.927);
  s.metallic=.018;
  let amplitude=(.631-.277*turf+.271*mineral)*(.363+.637*close);
  s.normal=normalize(N+(gradient-N*dot(gradient,N))*amplitude);
  s.kind=7.;
  s.alpha=1.;
  return s;
}
`
