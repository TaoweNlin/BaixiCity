// Authoring only. Convert the same survey and recipes used by the game to
// ArcForge 2 prefab and world documents. The SDK never enters the runtime.
import {AssetRegistryV2} from '@arcforge2/sdk-prefab'
import {createWorldProject,createWorldBuildDag,compileWorld,regenerateWorld} from '@arcforge2/sdk-world'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
import {parcel} from '../assets/street/layout.js'
import {aperture,overlap} from '../assets/street/threshold.js'
import {tenants} from '../game/estuary/xinghua/shops.js'
import {arrival} from '../game/estuary/xinghua/arrival.js'
import {furnishing} from '../game/estuary/xinghua/furnishing.js'
import drawing from '../game/estuary/drawing.json' with {type:'json'}

const fields=['base','accent','wall','structure']
const hex=x=>'#'+x.toString(16).padStart(6,'0')
const paletteOf=brand=>Object.fromEntries(fields.map(k=>[k,hex(brand[k])]))
const prefabId=id=>'shop.'+id.toLowerCase()
const commerce={books:'bookshop',bakery:'bakery',hotel:'hotel'}
const reason='Approved walk-in, preserve both surveyed openings and the interior'

// The SDK reads CCW outlines, whereas the geometry builder faces +Z outward
// on clockwise outlines. Reverse both the edge index and its offset.
function record(p,districtId){
 const h=p.h
 const outline=p.ring.slice().reverse()
 const n=outline.length
 const doors=p.edges.filter(e=>e.open).map(e=>({
   id:h.id+'.'+e.dir,edgeIndex:(2*n-e.i-2)%n,offset:.5-e.center/e.L,
   width:2*(aperture(e)-overlap),height:2.714,kind:'double'
 }))
 return {id:h.id,name:h.name,parcelId:'lot.'+h.id,districtId,prefabRef:prefabId(h.id),
   outline,floors:h.floors,floorHeight:h.h/h.floors,baseElevation:h.y,roof:h.roof,
   use:commerce[p.brand.trade]??'shop',walkIn:!!p.brand.walkIn,
   palette:paletteOf(p.brand),doors}
}

function makeRegistry(sites,seed){
 const prefabs={'shop.base':{id:'shop.base',name:'Shopfront',category:'shopfront',origin:'center-front',
   levels:3,defaults:{walkIn:false,awning:'beam',trim:'sill'},tags:['storefront','commercial']}}
 for(const p of sites){
   const {base,accent,wall,structure,...style}=p.brand
   const id=prefabId(p.h.id)
   prefabs[id]={id,name:p.name,extends:'shop.base',tags:[style.trade],palette:paletteOf(p.brand),
     seed:p.seed,defaults:{...style,streetId:p.h.id,width:p.main.L,height:p.base,entry:p.main.center,
       levels:p.levels,elevation:p.h.h,faceIndex:p.main.i,spine:p.brand.trade==='books'}}
 }
 const r=new AssetRegistryV2({name:'shopfront',seed,prefabs})
 for(const p of sites)if(p.brand.walkIn)r.lock(prefabId(p.h.id),{reason})
 return r
}

// The resolved recipe goes straight into createStreetAsset('storefront', …).
// The original irregular parcel is intentionally not replaced by its preview.
export function storefrontOptions(registry,id){
 const {name,palette,defaults,seed}=registry.resolve(id)
 const {trade,en,width,height,entry,streetId,levels,elevation,faceIndex,...style}=defaults
 const rgb=fields.map(key=>{
   if(!/^#[a-f0-9]{6}$/i.test(palette[key]))throw Error('Invalid storefront colour '+key)
   return parseInt(palette[key].slice(1),16)
 })
 return {name,trade,en,seed,width,height,entry,streetId,levels,elevation,faceIndex,palette:rgb,style}
}

export function openStreet({houses=drawing.houses,ways=drawing.ways,brands=tenants,props=furnishing,
  street='R034',cross='R036',start=arrival,seed=171}={}){
 const sites=houses.filter(h=>brands.has(h.id)).map(h=>parcel(h,brands.get(h.id)))
 if(!sites.length||sites.length!==brands.size)throw Error('A tenant is missing its surveyed lot')
 const registry=makeRegistry(sites,seed)
 const buildings=sites.map(p=>record(p,street))
 const roads=ways.filter(w=>w.id===street||w.id===cross).map(w=>({
    id:w.id,name:w.name,kind:'local',width:w.w,points:w.points,walkWidth:3.4,lanes:2
 }))
 const main=roads.find(r=>r.id===street)
 if(!main)throw Error('Missing street centreline '+street)
 const parcels=buildings.map(b=>({id:b.parcelId,districtId:street,outline:b.outline}))
 const ecology=props.filter(([type])=>type==='tree').map(([,x,z,degrees,kind,size],i)=>({
    id:'tree.'+i,kind:'tree',x,z,yaw:degrees*Math.PI/180,radius:1.6*size,scale:size,prefabRef:'tree.'+kind
 }))
 const points=[...parcels.flatMap(p=>p.outline),...roads.flatMap(r=>r.points),...ecology.map(t=>[t.x,t.z])]
 const xs=points.map(v=>v[0]),zs=points.map(v=>v[1])
 const minX=Math.floor(Math.min(...xs))-5,minZ=Math.floor(Math.min(...zs))-5
 const maxX=Math.ceil(Math.max(...xs))+5,maxZ=Math.ceil(Math.max(...zs))+5
 const locks=buildings.filter(b=>b.walkIn).flatMap(b=>[b.id,b.parcelId].map(targetId=>({targetId,reason})))
 const world=createWorldProject({
   id:street.toLowerCase(),title:main.name,seed,bounds:{minX,minZ,maxX,maxZ},roads,parcels,buildings,ecology,locks,
   districts:[{id:street,name:main.name,purpose:'commercial',outline:[[minX,minZ],[maxX,minZ],[maxX,maxZ],[minX,maxZ]]}],
   nav:{unit:.5,seed:{x:start.x,z:start.z}},streaming:{sectorSize:36,lodDistances:[36,151,214]}
 })
 const dag=createWorldBuildDag({verifyRoutes:true})
 return {
    registry,world,sites,
    regenerate:next=>regenerateWorld(world,next).doc,
    compile:(current=world)=>compileWorld(current,{dag})
 }
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const street=openStreet()
 const {collision,navigation,manifest,rebuilt}=await street.compile()
 if(!navigation.stats.allWalkInsReachable)throw Error('Unreachable shop in the generated exterior')
 const out=process.argv.indexOf('--out')
 if(out!==-1){
    const snapshot={world:street.world,prefabs:street.registry.bundle,manifest,
       storefronts:street.world.buildings.map(b=>storefrontOptions(street.registry,b.prefabRef))}
    writeFileSync(process.argv[out+1],JSON.stringify(snapshot,null,2)+'\n',{flag:'wx'})
 }
 console.log(JSON.stringify({id:street.world.id,shops:street.world.buildings.length,trees:street.world.ecology.length,
   sectors:manifest.sectors.length,openings:collision.shells.flatMap(s=>s.openings).filter(Boolean),
   routes:navigation.routeChecks,rebuilt},null,2))
}
