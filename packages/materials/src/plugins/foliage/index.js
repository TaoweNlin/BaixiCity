import { disposeCachedMaps } from './kit.js'
import { disposeFallen } from './fallen.js'

export { sapwood, loam } from './bark.js'
export { crownField, proxyNormal, shootCard, solidBlade, rosette } from './crowns.js'
export { scatter, soil } from './fallen.js'
export { hydrangeaMask, corymb } from './hydrangea.js'
export { limbBuilder, buildLimb, oldCuts } from './limbs.js'

// Follow the existing branch chart around each ring. The colour texture,
// height-derived normals and roughness/occlusion masks are baked together.
// A continuous offset per trunk breaks repetition without a UV seam.
export const barkWGSL = /* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var wood=newSurface(i);
 let phase=dot(i.instanceColor,vec3f(.47,.53,.311));
 let foot=1.-smoothstep(.046,.743,i.local.y);
 let chart=i.uv+vec2f(phase+.0071*sin(i.local.y*1.73+phase),phase*.81);
 let colour=textureSample(tex0,rep,chart).rgb;
 let ridge=textureSample(tex1,rep,chart).rgb*2.-1.;
 let rma=textureSample(tex2,rep,chart);
 let scale=max(fwidth(chart)*vec2f(textureDimensions(tex1)),vec2f(.001));
 let resolved=1.-smoothstep(1.4,17.,min(scale.x,scale.y));
 let fissure=smoothstep(.047,.299,1.-rma.r);
 let grain=clamp(dot(colour,vec3f(.34,.51,.15)),0.,1.);
 let flake=smoothstep(.322,.581,grain)*resolved;
 let highlight=1.-smoothstep(.036,.11,colour.r-colour.g);
 let lichen=highlight*smoothstep(.21,.44,grain)*(1.-fissure);
 let root=foot*(.57+.43*fissure);
 let tint=mix(vec3f(1.014,.994,.971),vec3f(.77,1.041,.845),lichen*.736);
 wood.albedo*=colour*tint*(1.+.063*flake-.197*fissure-.168*root);
 wood.ao=clamp(rma.r*(1.-.138*root-.129*fissure),.314,1.);
 let micro=ridge.xy*mat.extra[0].xy*(.846+.223*fissure)*(.561+.439*resolved);
 wood.normal=tangentNormal(i,chart,normalize(vec3f(micro,max(.43,ridge.z))));
 wood.roughness=clamp(.907*rma.g+.086*fissure+.074*lichen-.086*flake+.041*(1.-resolved),.538,.983);
 wood.metallic=0.;
 return wood;
}`

// Native leaf optics. All light is in linear colour and goes into the
// existing deferred resolve. No new g-buffer target, atlas or pass.
export const leafSurfaceWGSL = /* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var leaf=newSurface(i);
 let atlas=textureSample(tex0,edge,i.uv);
 let dimensions=vec2f(textureDimensions(tex0));
 let dx=dpdx(i.uv)*dimensions;
 let dy=dpdy(i.uv)*dimensions;
 let minor=sqrt(max(.001,min(dot(dx,dx),dot(dy,dy))));
 let small=smoothstep(2.,33.,minor);
 let spray=1.-step(.5,i.uv.y);
 let blossom=smoothstep(.018,.114,leaf.albedo.b-.56*leaf.albedo.g);
 // The atlas is composed over transparent black. After mip filtering
 // the RGB is coverage-weighted at narrow tips. Return the covered colour
 // while preserving the original alpha used by the shadow silhouette.
 let coverage=clamp(atlas.a,.314,1.);
 let restore=(.521+.347*small)*(1.-.471*blossom);
 let ink=min(vec3f(1.03),atlas.rgb/mix(1.,coverage,restore));
 let average=vec3f(.524,.502,.399);
 let pin=mix(ink,average,(.115+.241*small)*spray*(1.-blossom));
 let dye=mix(pin,sqrt(max(vec3f(.0),pin))*.756,vec3f(.258,.331,.242)*(1.-blossom));
 // Mature interior sprays carry a cooler chlorophyll response. The
 // authored vertex tint already contains shoot occupancy and crown age.
 let age=1.-smoothstep(.146,.418,leaf.albedo.g);
 let green=1.-smoothstep(-.079,.104,leaf.albedo.r-leaf.albedo.g);
 let mature=age*green*(1.-blossom);
 leaf.albedo*=dye*mix(vec3f(1.),vec3f(.886,.991,1.177),mature);
 let pearl=dot(leaf.albedo,vec3f(.29,.546,.164));
 leaf.albedo=mix(leaf.albedo,pearl*vec3f(1.118,.934,1.009),.192*blossom);
 leaf.albedo=mix(leaf.albedo,pearl*vec3f(.932,1.086,.761),.179*green);
 leaf.alpha*=atlas.a;

 // Recover the planted yaw from the normal pair already in SurfaceIn.
 // This avoids a per-instance orientation attribute. Almost vertical
 // blades fade to up instead of normalising an unstable horizontal vector.
 let src=i.localNormal.xz;
 let dst=i.normal.xz;
 let yaw=vec2f(dot(src,dst),src.x*dst.y-src.y*dst.x)/max(.075,dot(src,src));
 let p=i.local;
 let outward=vec2f(p.x+.136*p.z,p.z-.136*p.x);
 let radial=vec2f(outward.x*yaw.x-outward.y*yaw.y,outward.x*yaw.y+outward.y*yaw.x);
 let high=smoothstep(2.31,7.41,p.y);
 let cluster=normalize(vec3f(radial.x,.537+high*.816,radial.y)+vec3f(0.,.156,0.));
 let influence=.049+.037*spray+.067*small;
 let normal=normalize(mix(i.normal,cluster,influence)+vec3f(.0,.067,.0));
 // Build a bounded, metric surface gradient from the painted veins.
 // Covered colour supplies relief. The alpha edge remains a cutout.
 let greenPlate=clamp(atlas.g/max(.314,atlas.a),0.,1.);
 let vein=1.-smoothstep(.126,.478,greenPlate);
 let relief=greenPlate*.00072;
 let dxW=dpdx(i.world);let dyW=dpdy(i.world);
 let a=cross(dyW,normal);let b=cross(normal,dxW);
 let area=dot(dxW,a);
 let grad=(dpdx(relief)*a+dpdy(relief)*b)*sign(area)/max(.00000001,abs(area));
 let reliefWeight=smoothstep(.524,.939,coverage)*(1.-smoothstep(1.17,6.31,minor));
 let tilt=grad*(reliefWeight/(1.+7.9*length(grad)));
 let thickness=clamp(.154+.332*pin.g+.216*coverage+.123*vein+.082*mature-.054*high-.073*blossom,.106,.958);
 leaf.normal=normalize(normal-tilt);
 leaf.roughness=.61+.256*thickness;
 leaf.ao=.813+.146*high+.036*blossom;
 leaf.metallic=.0;leaf.kind=1.;
 return leaf;
}`

// Insert inside the shading kind==1 branch. Uses the real
// incident irradiance, volume colour and PCF visibility read for this pixel.
export const foliageLighting = /* wgsl */`
 let thickness=sat((rough-.61)*3.90625);
 let facing=dot(N,L);
 let viewDot=dot(N,V);
 let reverse=smoothstep(-.078,.562,-viewDot*facing);
 let grazing=pow(1.-sat(abs(viewDot)),2.8);
 let align=sat(dot(-V,L));
 let forward=align*align*align*align;
 let blossom=smoothstep(.008,.092,albedo.b-.526*albedo.g);
 let amber=smoothstep(.006,.162,albedo.r-albedo.g)*(1.-blossom);
 let wrap=sat((facing+.386)*.7215);
 let inside=sat((1.-S)*(.104+.152*thickness+.088*forward));
 let sunPass=mix(S,sqrt(S),.28)+inside;
 let incidence=wrap*.68+.263*abs(facing)+.057;
 let reflected=kd*(frame.key.rgb*.31831)*(incidence*sunPass);
 // Finite broad scattering through the first layers of the crown. Light
 // softens in cast shadow but keeps the direction of the brighter dome.
 let towardSky=sat(.576+.384*N.y);
 let diffuseSky=mix(ground,skyColor,towardSky);
 let indirectLeaf=kd*diffuseSky*(.619+.412*t.a);
 let coolInterior=mix(vec3f(1.026,1.223,1.102),vec3f(1.164,1.271,.924),smoothstep(.04,.887,S));
 let greenTint=mix(coolInterior,vec3f(1.128,1.162,.918),amber);
 let tint=mix(greenTint,vec3f(1.117,1.136,1.029),blossom);
 // A longer path through a vein or a grazing leaf loses more red and
 // blue light. Petals retain their warmer transmission at the same angle.
 let opticalPath=(.163+.863*thickness)/(1.-.41*grazing);
 let absorption=mix(vec3f(.641,.258,1.247),vec3f(.297,.783,.437),blossom);
 let filterTint=exp(-absorption*opticalPath);
 let sunlight=mix(vec3f(1.673,1.219,.946),vec3f(1.712,.948,.857),frame.clock.z);
 let throughColour=filterTint*mix(sunlight,vec3f(1.451,1.302,1.036),blossom);
 let lobe=.043+.078*reverse+.471*forward+.081*grazing;
 let thin=(1.18-.268*thickness)*(.168+.832*S);
 let trans=kd*throughColour*lobe*thin*dayAmt*(.62+.38*sat(t.a));
 let rim=(.221+.779*S)*grazing*(.472+.528*forward);
 let wax=mix(vec3f(.010,.018,.006),vec3f(.023,.017,.022),blossom);
 let silver=frame.sky.xyz*(.0018+.019*grazing+.005*reverse)*(.34+.66*sat(N.y));
 let ambientEdge=silver*(frame.clock.y+.142*dayAmt*(1.-S));
 // A sky-facing secondary lobe opens up unlit petal cups. Warm front
 // scattering is bounded, and only colours the petals opposite the sun.
 let pinkLight=mix(vec3f(.84,.893,1.139),vec3f(1.176,.931,.797),frame.clock.z);
 let milky=kd*pinkLight*blossom*(.119+.082*reverse+.145*forward)*(.269+.731*dayAmt);
 lit=(reflected+indirectLeaf)*tint+trans+specular*.081+wax*rim*dayAmt+ambientEdge+milky;
`

export function selectFoliage(o, m = o?.material) {
  const tag = m?.userData?.foliage
  const isBark = tag === 'bark' || m?.name === 'foliage.bark' || m?.name === 'arbor/sapwood'
  if (isBark && m.map && m.normalMap && m.roughnessMap) {
    return {
      id: 'foliage.bark',
      wgsl: barkWGSL,
      mode: 2,
      shade: 0,
      masks: 7,
      textures: [m.map, m.normalMap, m.roughnessMap],
      params: [m.normalScale?.x ?? 1, m.normalScale?.y ?? 1],
      transparent: false
    }
  }
  const isCanopy = tag === 'canopy' || m?.name === 'foliage.canopy' || m?.name === 'grove/cape'
  if (!m?.map || !isCanopy) return null
  return {
    id: 'foliage.canopy',
    wgsl: leafSurfaceWGSL,
    mode: 1,
    shade: 1,
    masks: 1,
    textures: [m.map],
    transparent: false
  }
}

export function createFoliagePlugin(options = {}) {
  return {
    id: options.id ?? 'foliage',
    priority: options.priority ?? 50,
    wgslChunks: {
      'lighting.foliage': foliageLighting,
      'surface.foliage.bark': barkWGSL,
      'surface.foliage.canopy': leafSurfaceWGSL
    },
    match(object, material) {
      return selectFoliage(object, material ?? object?.material)
    },
    dispose() {
      disposeCachedMaps()
      disposeFallen()
    }
  }
}
