import * as T from 'three'
import {StaticWorldCompiler} from '@arcforge2/compiler/world'
import {Build,streetPrimitives,disposeBuilt} from '../assets/street/kit.js'
import {propMaterial} from '../assets/surfaces/surfaces.js'
import {withPrintProofs,printStock} from '../assets/street/print.js'
import {press} from '../assets/street/press.js'
import {worldSchema} from '../game/pipeline/offline.js'
import {avenues} from '../game/estuary/avenues.js'
import {drawing} from '../game/estuary/plan.js'
import {house} from '../game/estuary/frontage.js'
import {suite} from '../game/estuary/architecture/glazing.js'
import {shopGlass as showroom} from '../game/estuary/architecture/showroom.js'
import {shopSteps} from '../game/shops/avenue/building.js'
import {shopfit} from '../game/estuary/xinghua/room.js'
import {shelfSignId} from '../game/shops/avenue/reading.js'
import {landmarkFactories,landmarkSurfaces} from '../game/pipeline/offline-landmarks.js'
import {recordRoofFaces} from '../game/estuary/north/upper-skin.js'

// Shapes dependent on installed typefaces remain *references*. The compiler
// records their transforms, but never substitutes a font or exports a bitmap.
export function clientAssets(){
 const glyphs=new Map(),deferred=new WeakMap()
 function glyph(text,{vertical=false,font='Microsoft YaHei',weight=900}={},relief=false){
    const ref=[text,{vertical,font,weight},relief],key=JSON.stringify(ref)
    if(!glyphs.has(key)){
       const shape=new T.BoxGeometry(1,1,1)
       shape.worldGlyph=ref
       glyphs.set(key,shape)
    }
    return glyphs.get(key)
 }
 return {glyph,deferred,defer:(mat,recipe)=>deferred.set(mat,recipe),screen:new T.MeshBasicMaterial({name:'转角立屏与环屏'}),
   nursery:{leaves:new T.MeshLambertMaterial({name:'枝梢 · 透射与散射'})}}
}
export function recipe(h,lod,assets,reading=false){
 const site=avenues.lookup(h)?.site
 const b=site&&!reading?Build.buffered():new Build()
 let roof=null,custom=false
 b.root.afWorld=assets
 if(reading)shopfit(b,site,lod)
 else if(site){for(const _ of shopSteps(b,site,lod)){}}
 else custom=!recordRoofFaces((id,tier)=>{
    if(h.id!==id||tier!==lod)throw Error('Inconsistent roof binding '+id+' / '+tier)
    if(roof)return ()=>{}
    roof=[]
    return (a,b,c,d)=>{roof.push(...a,...b,...c);if(d)roof.push(...a,...c,...d)}
 },()=>house(b,h,lod))
 const key=(reading?'harumi.reading':h.id)+'/'+lod
 const name=(reading?'晴海书房 · 阅览室':h.id+' · '+h.name)+' / '+lod
 const model=b.finish({name})
 delete model.root.afWorld
 if(reading)model.root.afSurvey=true
 return {model,site,key,roof,custom}
}
const originalMaterials=new Map(Object.entries(landmarkSurfaces).map(([key,mat])=>[mat,[key]]))
const mapped=new Map([
 ['浮蓝 · 夹层护板','balustrade'],['湾道 · 灌木和海滨小花','shrub'],
 ['街屋 / 窗洞与实墙','blockWall'],['街屋 / 橱窗玻璃','shopGlass'],
 ['转角吉祥物 / 琉璃釉面','coating'],['海角电玩港 · 周赛','weeklyScreen'],
 ['书房 · 收银屏','checkoutScreen'],['signage.channel','channelFace'],
 ['signage.neon','glowTube'],['沿线速写 / 旅人相簿','postcardAtlas'],
 ['arbor/soil','loam'],['soft.occlusion','shadowPatch']
])
function materialKey(mat,site,assets){
 if(originalMaterials.has(mat))return originalMaterials.get(mat)
 if(assets.deferred.has(mat))return assets.deferred.get(mat)
 if(mat===assets.screen)return 'screen'
 if(mat===assets.nursery.leaves)return 'leaves'
 const name=mat.name
 if(Object.hasOwn(landmarkFactories,name)&&landmarkFactories[name]()===mat)return [name]
 if(name==='双帆 · 转角夹层玻璃')return ['panel',mat.userData.bxEstuarySurface.params[0]]
 if(name.startsWith('estuary.museum.print.'))return ['artwork',Number(name.split('.').at(-1))]
 if(name.startsWith('estuary.wall.art.'))return ['caption',Number(name.split('.').at(-1))]
 if(name.startsWith('白帆游客厅 '))return ['fascia',Number(name.split(' ').at(-1))]
 if(name==='glass.curtain'){
    if(mat===landmarkFactories.east())return ['east']
    if(mat===landmarkFactories.west())return ['west']
 }
 if(name==='街屋 / 橱窗玻璃'&&mat===landmarkFactories.clearGlass())return ['clearGlass']
 if(!name&&mat===showroom())return 'showroom'
 if(name.startsWith('Baixi.street.labels.'))return 'streetLabels'
 if(name.startsWith('街区印务 / ')&&site&&mat===printStock(site))return 'printStock'
 if(name.startsWith('bx.')&&mat.userData.finish)return ['finish',mat.userData.finish]
 if(name.startsWith('潮光 · ')){
   const kind=name.slice('潮光 · '.length)
   for(const style of [0,1,2])if(mat===suite(kind,style))return ['suite',kind,style]
 }
 if(name.startsWith('架标 / ')&&shelfSignId(mat)>=0)return ['shelf',shelfSignId(mat)]
 if(mapped.has(name))return mapped.get(name)
 if(name===press().feature+' / 初版书衣')return 'covers'
 if(name===press().programme)return 'programmeAtlas'
 if(name&&mat===propMaterial(name))return ':'+name
 if(name&&mat.vertexColors&&mat===landmarkFactories.painted(name))return ['painted',name]
 throw Error('Unregistered static material '+name)
}
function volume(v){
 if(!v.boundingSphere)v.computeBoundingSphere()
 if(!v.boundingBox)v.computeBoundingBox()
 const {min,max}=v.boundingBox,{center,radius}=v.boundingSphere
 return [center.x,center.y,center.z,radius,min.x,min.y,min.z,max.x,max.y,max.z]
}
function geometryKey(g,shapes){
 if(g.worldGlyph)return g.worldGlyph
 if(shapes.has(g))return shapes.get(g)
 if(Object.keys(g.userData).length||Object.keys(g.morphAttributes).length||g.drawRange.start||g.drawRange.count!==Infinity)
   throw Error('Unsupported authored geometry metadata '+g.name)
 const channels=Object.create(null)
 for(const [key,value] of Object.entries(g.attributes)){
    if(!value.isBufferAttribute||value.isInterleavedBufferAttribute||value.usage!==T.StaticDrawUsage)
      throw Error('Unsupported authored attribute '+key)
    channels[key]={array:value.array,itemSize:value.itemSize,normalized:value.normalized}
 }
 const groups=g.groups.map(({start,count,materialIndex})=>[start,count,materialIndex])
 const result={attributes:channels,index:g.index?.array,meta:[g.name,g.type,!!g.afRigid,groups,volume(g)]}
 shapes.set(g,result)
 return result
}
export function authorWorld(source){
 const compiler=new StaticWorldCompiler({schema:worldSchema,source}),assets=clientAssets()
 const shapes=new WeakMap(Object.entries(streetPrimitives).map(([key,g])=>[g,key]))
 const materials=new WeakMap()
 const stats={buildings:0,shops:0,rooms:0,landmarks:0,roofTriangles:0,levels:[0,0,0],streetInstances:0}
 const arrival=[],warmed=new Set(),bookshop=avenues.byId.get('DY050').site.h
 function prepare(h,batches,site){
    if(!site&&Math.hypot(h.x-bookshop.x,h.z-bookshop.z)>203)return
    const shapes=[],surfaces=[]
    for(const {geometry,material} of batches){
       if(Array.isArray(geometry)&&!warmed.has(geometry)){
          shapes.push(geometry);warmed.add(geometry)
       }
       // Only painters used by the authored walking street. Endpoint canvas
       // updates and animated surfaces remain live in their original owners.
       if(!site||!['printStock','screen','weeklyScreen','programmeAtlas','postcardAtlas','covers'].includes(material))continue
       const key=material==='printStock'?h.id:material
       if(!warmed.has(key)){surfaces.push(material);warmed.add(key)}
    }
    if(shapes.length||surfaces.length)arrival.push([h.id,shapes,surfaces])
 }
 function emit(h,lod,reading=false){
   const authored=recipe(h,lod,assets,reading)
   const {site,key,model,roof,custom}=authored
   const {root,anchors,colliders}=model
   try{
      const batches=root.children.map(m=>{
         if(!m.isInstancedMesh||m.children.length||!m.instanceColor||!m.matrix.equals(identity))throw Error('Dynamic child '+m.name)
         const mat=m.material,g=m.geometry
         if(!materials.has(mat))materials.set(mat,materialKey(mat,site,assets))
         stats.levels[lod]+=m.count
         if(site)stats.streetInstances+=m.count
         return {geometry:geometryKey(g,shapes),material:materials.get(mat),matrices:m.instanceMatrix.array,
            colors:m.instanceColor.array,bounds:g.worldGlyph?null:volume(m)}
      })
      const meta={name:root.name,colliders,anchors,id:h.id,lod,reading,street:!!site,custom}
      prepare(h,batches,site)
      compiler.addCell(key,batches,meta,roof?[new Float64Array(roof)]:[])
      if(roof)stats.roofTriangles+=roof.length/9
   }catch(error){throw new Error('Compiling '+key+': '+error.stack)}
   finally{disposeBuilt(root)}
   return custom
 }
 const identity=new T.Matrix4()
 withPrintProofs(()=>{
    for(const h of drawing.houses){
       if(['NW054','DY075','DY079','DY081'].includes(h.id))continue
       const custom=emit(h,2)
       if(emit(h,1)!==custom||emit(h,0)!==custom)throw Error('Incompatible LOD family '+h.id)
       if(avenues.lookup(h))stats.shops++
       else if(custom)stats.landmarks++
       else stats.buildings++
    }
    emit(bookshop,1,true);emit(bookshop,0,true);stats.rooms++
 })
 const data=compiler.finish({...stats,arrival})
 return {data,stats:{...compiler.counts,...stats}}
}
