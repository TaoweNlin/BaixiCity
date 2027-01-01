import { bakeWGSL } from '@arcforge2/baker';
import { surfaceWGSL, recipeId } from './procedural/index.js';

const DEFAULT_RECIPE_BY_ID = Object.freeze({
  'arbor.sapwood': 'bark',
  'leaves.bay.1': 'leaf',
  'foliage.canopy': 'leaf',
  'foliage.bark': 'bark',
  'street.enamel': 'metal',
  'arch.enamel': 'metal',
  'architecture.office': 'cladding',
  'arch.office': 'cladding',
  'arch.metro': 'cladding',
  'arch.trim': 'metal',
  'vehicle.finish': 'metal',
  'fleet.district': 'metal',
  'ecology.imprint': 'concrete',
  'architecture.stone': 'concrete',
  'arch.stone': 'concrete',
  'architecture.interior': 'cladding',
  'arch.interior': 'cladding',
});

const METAL_SURFACES = new Set(['metal', 'ribs', 'brass', 'coat', 'paint', 'steel', 'street.enamel', 'arch.enamel']);
const MASONRY_SURFACES = new Set(['stucco', 'ceramic', 'concrete', 'stone', 'cement', 'plaster', 'tiles']);

/**
 * Resolve the 1-based procedural surface recipe ID for a material descriptor.
 * Prefers explicit `desc.detailRecipe` (replacing legacy Chinese name matching),
 * then checks known IDs and physical material properties.
 *
 * @param {import('@arcforge2/types').MaterialDescriptor & { earth?: boolean, detailRecipe?: string }} desc
 * @param {Record<string, any>} m
 * @param {Record<string, string>} [extraRecipeMap]
 * @returns {number}
 */
export function surfaceRecipe(desc, m, extraRecipeMap) {
  if (!desc || desc.transparent || desc.customVertex) return 0;

  if (typeof desc.detailRecipe === 'string' && desc.detailRecipe.length > 0) {
    const explicit = recipeId(desc.detailRecipe);
    if (explicit > 0) return explicit;
  }

  let recipe = (extraRecipeMap && extraRecipeMap[desc.id]) || DEFAULT_RECIPE_BY_ID[desc.id];
  if (desc.id === 'mineral' || desc.id === 'arch.mineral') {
    const kind = desc.params?.[3];
    recipe = kind === 1 ? 'asphalt' : kind === 6 ? 'concrete' : 'tile';
  }
  if (desc.id === 'standard') {
    const kind = m?.userData?.surface || m?.name;
    if (METAL_SURFACES.has(kind) || (m?.metalness ?? 0) >= 0.28 || m?.userData?.detailMetal) {
      recipe = 'metal';
    } else if (kind === 'rubber' || kind === 'leather') {
      recipe = kind;
    } else if (kind === 'textile' || kind === 'cloth') {
      recipe = 'cloth';
    } else if (MASONRY_SURFACES.has(kind)) {
      recipe = 'concrete';
    } else if (!m?.isMeshBasicMaterial && (m?.roughness ?? 0.7) >= 0.51) {
      recipe = 'cladding';
    }
  }
  if ((desc.id === 'arch.metro') && (desc.earth || desc.params?.[3])) return 0;
  return recipe ? recipeId(recipe) : 0;
}

export const detailBindings = bakeWGSL(2, 0, 'edge') + surfaceWGSL(2, 5, 'rep', true) + /* wgsl */`
struct AfPatch { atlas:vec4f, region:vec4f }
@group(2) @binding(3) var<uniform> afPatch:AfPatch;
@group(2) @binding(4) var<storage,read> afFrames:array<vec2u>;
`;

/**
 * Vertex-stage snippet that unpacks baked low-mesh tangents and chart UVs.
 * Original vertices of a partially stamped assembly keep their native UVs.
 */
export const detailVertex = /* wgsl */`
  var plate=vec3f(0.);
  var tangent=vec4f(0.);
  let k=corner-u32(afPatch.region.x);
  if(k<u32(afPatch.region.y)&&afPatch.region.z>0.){
    let e=afFrames[k];
    let ts=vec4f(unpack2x16snorm(e.x),unpack2x16snorm(e.y));
    let t=worldM*(m*ts.xyz);
    tangent=vec4f(afBakeUnit(t-dot(t,n)*n,vec3f(0.)),ts.w*sign(determinant(m)*determinant(worldM)));
    plate=vec3f(afBakeVertex(k,afPatch.atlas),afPatch.region.z);
  }
`;

/**
 * Fragment-stage micro-detail & baked form relighting finish (`afFinish`).
 * Reads procedural PBR recipes from `afPbrRead` and optional SAH-BVH baked
 * charts from `afBakeRead` / `afBakeRelight` (`@arcforge2/baker`).
 */
export const detailFinish = /* wgsl */`
fn afFinish(i:Hit,m:SurfaceIn,input:Surface)->Surface{
  var s=input;
  let id=(u32(mat.features.x+.5)>>11u)&15u;
  let classId=u32(round(max(0.,s.kind)))&15u;
  let glass=classId==2u||classId==9u||classId==11u;
  let albedo=s.albedo;
  let distanceM=distance(frame.eye.xyz,i.world);
  let worldX=dpdx(i.world);let worldY=dpdy(i.world);
  let footprint=max(length(worldX),length(worldY));
  if(classId==3u||classId==4u||classId==8u||classId==7u||distanceM>914.){return s;}
  let n=m.normal;
  if(id!=0u&&footprint<.47){
    var recipe=id;
    let tag=(u32(mat.features.x+.5)>>8u)&7u;
    let badge=i.finish.x;
    if(tag==1u){
      if(abs(badge-18.)<.39){recipe=10u;}
      if(abs(badge-35.)<.39||abs(badge-46.)<.39){recipe=9u;}
      if(abs(badge-33.)<.39||abs(badge-34.)<.39||abs(badge-39.)<.39){recipe=8u;}
    }
    let local=tag==1u||tag==2u||id==5u||id==6u||id==7u;
    let axis=abs(select(n,m.localNormal,local));
    let base=select(m.world,m.local*m.dim,local);
    var p=base.xy;
    if(axis.x>axis.z){p=base.zy;}
    if(axis.y>=max(axis.x,axis.z)){p=base.xz;}
    if(id==6u){p=vec2f(m.uv.x*.93,m.uv.y);}
    if(id==7u){p=m.uv*vec2f(.114,.183);}
    let dx=dpdx(p);let dy=dpdy(p);
    // Curbs, tactile pads and painted lanes already own their large shape.
    // Give them binder detail without stamping a second grid over it.
    let mode=u32(max(.0,mat.extra[0].w+.5));
    let engineered=id==2u&&mode>=5u&&mode<=9u;
    if(engineered){recipe=select(3u,1u,mode==9u);}
    let hard=!glass&&classId!=1u&&classId!=5u;
    let wetFilm=select(1.,smoothstep(.128,.425,s.roughness),classId==6u);
    let applyPom=select(.0,wetFilm,hard&&!local&&!engineered&&recipe<=4u);
    let coats=select(.0,1.,hard&&(!local||recipe==5u));
    let controls=frame.surfaceFX.xy*vec2f(applyPom,coats);
    let eyeDir=(frame.eye.xyz-i.world)/max(.0001,distanceM);
    let keyDir=frame.sun.xyz*(1.-frame.clock.y)*(1.-.79*frame.weather.z);
    let f=afPbrWorld(recipe,p,dx,dy,n,eyeDir,keyDir,distanceM,mode,controls);
    let amplitude=select(select(.56,.81,id==3u||id==4u),.22,glass);
    let breakup=amplitude*(1.-smoothstep(.22,.49,footprint));
    let bump=tangentNormal(m,p,f.normal);
    let pore=clamp(.5-f.height,0.,.5);
    let edgePoint=f.wear*breakup;
    s.normal=normalize(s.normal+(bump-n)*breakup*select(.73,.38,tag==1u));
    s.roughness+=breakup*((f.roughness-.5)*.67+pore*.045)-edgePoint*.033;
    s.albedo=albedo*mix(vec3f(1.),f.tint,breakup)+vec3f(.0082,.0076,.0065)*edgePoint;
    s.ao=min(s.ao,1.-(1.-f.ao)*breakup*.62);
    // A positive fraction stores rain streaks. The dry half stores key
    // visibility. Both keep the same integer tag when rounded from rgba16f.
    if(f.keyLoss>0.&&s.kind==round(s.kind)){s.kind-=.375*f.keyLoss;}
  }
  if(i.plate.z>.0&&frame.optics.x>.5){
    let b=afBakeRead(i.plate.xy,afPatch.atlas);
    let strength=i.plate.z*smoothstep(.09,.88,b.hit)*(1.-smoothstep(240.,900.,distanceM));
    if(strength>.001){
      let t=afBakeUnit(i.tangent.xyz-n*dot(i.tangent.xyz,n),vec3f(0.));
      let bts=cross(n,t)*sign(i.tangent.w);
      let tbn=mat3x3f(t,bts,n);
      let delta=tbn*vec3f(b.normal.xy,0.);
      let amount=strength*select(.85,.41,glass);
      let edgePoint=clamp(b.curvature,-1.,1.)*amount;
      let crevice=max(-edgePoint,0.);
      let relief=clamp(1.-b.thickness/max(.0001,afPatch.atlas.w),0.,1.);
      s.normal=normalize(s.normal+delta*amount*.82);
      s.roughness+=.062*crevice-.043*max(edgePoint,.0)+.018*amount*(1.-b.ao);
      let indirectOcclusion=1.-amount*(1.-b.ao)*select(.77,.43,glass);
      // Take only missing self occlusion rather than double-multiplying.
      s.ao=min(s.ao,indirectOcclusion);
      let sky=frame.sky.xyz;
      let open=dot(tbn*b.bent,vec3f(0.,1.,0.))*.5+.5;
      let key=transpose(tbn)*frame.sun.xyz;
      let stableSky=sky*(.61+.39*open);
      let relit=afBakeRelight(b,key,frame.key.xyz,stableSky);
      let directSky=stableSky*(b.ao*mix(1.,clamp(.5+.5*b.bent.z,.0,1.),b.directionality));
      let bounce=max(vec3f(0.),relit-directSky);
      let scatter=amount*(1.-s.metallic)*(.24+.05*relief);
      s.emission+=min(vec3f(.157),bounce)*s.albedo*scatter;
      s.albedo*=1.+amount*(open-(.5+.5*n.y))*.093-.021*crevice;
    }
  }
  return s;
}
`;
