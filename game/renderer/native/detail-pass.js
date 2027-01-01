import {bakeWGSL} from '../baker/charts.js'
import {surfaceWGSL,recipeId} from '../materials/index.js'

const byId={
 'arbor.sapwood':'bark','leaves.bay.1':'leaf','street.enamel':'metal',
 'architecture.office':'cladding','baixi.metro':'cladding','baixi.trim':'metal',
 'vehicle.finish':'metal','fleet.district':'metal','zx02.shell':'metal',
 'baixi.ecology.imprint':'concrete', 'architecture.stone':'concrete',
 'architecture.interior':'cladding'
}
const metal=new Set(['metal','ribs','brass','coat','paint','steel','street.enamel'])
const masonry=new Set(['stucco','ceramic','concrete','stone','cement','plaster','tiles'])
export function surfaceRecipe(desc,m){
 if(desc.transparent||desc.customVertex)return 0
 let recipe=byId[desc.id]
 if(desc.id==='mineral')recipe=desc.params[3]===1?'asphalt':desc.params[3]===6?'concrete':'tile'
 if(desc.id==='standard'){
    const kind=m.userData.surface||m.name
    if(metal.has(kind)||m.metalness>=.28||m.userData.zx)recipe='metal'
    else if(kind==='rubber'||kind==='leather')recipe=kind
    else if(kind==='textile'||kind==='cloth')recipe='cloth'
    else if(masonry.has(kind))recipe='concrete'
    else if(!m.isMeshBasicMaterial&&m.roughness>=.51)recipe='cladding'
 }
 if(desc.id==='baixi.metro'&&(desc.earth||desc.params?.[3]))return 0
 return recipeId(recipe)
}

export const detailBindings=bakeWGSL(2,0,'edge')+surfaceWGSL(2,5,'rep',true)+/* wgsl */`
struct BxPatch { atlas:vec4f, region:vec4f }
@group(2) @binding(3) var<uniform> bxPatch:BxPatch;
@group(2) @binding(4) var<storage,read> bxFrames:array<vec2u>;
`
// The low model owns tangents independent of its material UVs. The first
// original vertices of a partially stamped assembly keep their native UVs.
export const detailVertex=/* wgsl */`
 var plate=vec3f(0.);
 var tangent=vec4f(0.);
 let k=corner-u32(bxPatch.region.x);
 if(k<u32(bxPatch.region.y)&&bxPatch.region.z>0.){
   let e=bxFrames[k];
   let ts=vec4f(unpack2x16snorm(e.x),unpack2x16snorm(e.y));
   let t=worldM*(m*ts.xyz);
   tangent=vec4f(afBakeUnit(t-dot(t,n)*n,vec3f(0.)),ts.w*sign(determinant(m)*determinant(worldM)));
   plate=vec3f(afBakeVertex(k,bxPatch.atlas),bxPatch.region.z);
 }
`

// Specialise per pipeline. The 2D array slots and vertex layout stay
// identical, but leaves and cloth never compile a relief loop. Metal keeps
// its moving local chart and only uses the brushed finish.
export function finishPath(desc,m){
 // Dedicated ORMH programs apply their own height and finish. Preserve
 // the relightable high-to-low bake, without a second micro layer.
 if(desc.id==='standard.ormh'&&!desc.transparent)return 1
 const id=surfaceRecipe(desc,m)
 if(!id)return 0
 if(id>5)return 1
 return id===5?2:3
}
export function finishCode(path=3,canopy=false,compact=false){return /* wgsl */`
// The metropolis batch carries several materials in the same draw. Match
// architecture() in metropolis.js, including its half-open UV bands. Zero
// is the neutral recipe and leaves any later baked form lighting intact.
fn bxDistrictRecipe(v:f32,kind:u32,up:f32,glass:bool)->u32{
 if(v>=.0){
   if(glass){return 0u;}
   return select(4u,3u,kind==12u);  // masonry and punched residential walls
 }
 if(v> -.83){return 0u;}          // rippled water
 if(v> -1.5){
   if(v< -1.141&&v> -1.266){return 0u;}  // authored timber grain
   if((v< -1.111&&v> -1.116)||(v< -1.118&&v> -1.137&&up<.477)){return 5u;}
   let masonry=v< -1.141||up>.59||abs(v+1.09)<.002||(v< -1.106&&v>= -1.111);
   return select(4u,3u,masonry);  // ashlar, roof membrane and clay tile
 }
 if(v> -2.5){return 0u;}         // luminaire
 if(v> -3.5){return 3u;}         // districtStone plaza
 if(v> -4.5){return 0u;}         // water
 if(v> -5.5){return 1u;}         // flyover
 if(v> -7.){return 3u;}          // districtStone sidewalk
 return 1u;                      // avenue
}

// Interpret one source vertex consistently in camera motion, day and night.
// Local coordinates on vehicles and props prevent sliding. A major-axis
// projection is sufficient here because high-curvature pixels carry only
// micro-roughness; the full shading normal comes from the baked TBN.
fn bxFinish(i:Hit,m:SurfaceIn,input:Surface)->Surface{
 var s=input;
 ${canopy?'const id:u32=7u;':compact?'const id:u32=6u;':'let id=(u32(mat.features.x+.5)>>11u)&15u;'}
 ${canopy?'const classId:u32=1u;':compact?'const classId:u32=0u;':'let classId=u32(round(max(0.,s.kind)))&15u;'}
 let glass=classId==2u||classId==9u||classId==11u;
 let albedo=s.albedo;
 let distanceM=distance(frame.eye.xyz,i.world);
 let worldX=dpdx(i.world);let worldY=dpdy(i.world);
 let footprint=max(length(worldX),length(worldY));
 if(classId==3u||classId==4u||classId==8u||classId==7u||distanceM>914.){return s;}
 let n=m.normal;
 if(id!=0u&&footprint<.47){
    var recipe=id;
    ${canopy||compact?'const tag:u32=0u;':'let tag=(u32(mat.features.x+.5)>>8u)&7u;'}
    if(tag==5u){recipe=bxDistrictRecipe(m.uv.y,classId,abs(n.y),glass);}
    let badge=${compact?'0.':'i.finish.x'};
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
    // Existing hand-authored charts define the grain direction.
    if(id==6u){p=vec2f(m.uv.x*.93,m.uv.y);}
    if(id==7u){p=m.uv*vec2f(.114,.183);}
    let dx=dpdx(p);let dy=dpdy(p);
    ${path===3?/* wgsl */`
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
    `:path===2?/* wgsl */`
    // Material tags come from the street prop batch, including mixed
    // wood, rubber, canvas and printed faces on one piece of furniture.
    if(tag==3u){
       let family=u32(max(.0,floor(i.finish.w+.001)));
       recipe=array<u32,8>(0u,5u,5u,10u,0u,3u,8u,0u)[min(family,7u)];
    }
    var f=afPbrRead(recipe,p,dx,dy);
    if(recipe==5u&&!glass&&classId!=1u&&classId!=5u&&frame.surfaceFX.y>.0){
       f=afPbrLayers(f,5u,p,dx,dy,distanceM,frame.surfaceFX.y);
    }
    `:`let f=afPbrRead(recipe,p,dx,dy);`}
    let amplitude=select(select(.56,.81,recipe==3u||recipe==4u),.22,glass);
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
 ${compact?'':/* wgsl */`if(i.plate.z>.0&&frame.optics.x>.5){
    let b=afBakeRead(i.plate.xy,bxPatch.atlas);
    let strength=i.plate.z*smoothstep(.09,.88,b.hit)*(1.-smoothstep(240.,900.,distanceM));
    if(strength>.001){
       let t=afBakeUnit(i.tangent.xyz-n*dot(i.tangent.xyz,n),vec3f(0.));
       let bts=cross(n,t)*sign(i.tangent.w);
       let tbn=mat3x3f(t,bts,n);
       let delta=tbn*vec3f(b.normal.xy,0.);
       let amount=strength*select(.85,.41,glass);
       let edgePoint=clamp(b.curvature,-1.,1.)*amount;
       let crevice=max(-edgePoint,0.);
       let relief=clamp(1.-b.thickness/max(.0001,bxPatch.atlas.w),0.,1.);
       s.normal=normalize(s.normal+delta*amount*.82);
       s.roughness+=.062*crevice-.043*max(edgePoint,.0)+.018*amount*(1.-b.ao);
       let indirectOcclusion=1.-amount*(1.-b.ao)*select(.77,.43,glass);
       // Take only the missing self occlusion. The analytic section and the
       // asset page are two estimates of the same visibility, never products.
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
 }`}
 return s;
}
`}
export const detailFinish=finishCode()
