import {mappedFinish,mappedHelpers,mappedBody} from './metric-finish.js'
import {createFormBaker,formTag} from './form-baker.js'
import {curtainData} from './facade.js'
import {undergrowth} from '../../pipeline/ground-cover.js'
import * as T from 'three'
import {selectMetro} from './metropolis.js'
import {selectTower} from './curtains.js'
import {selectEcology} from '../../actors/research/ecology/shader.js'
import {selectEnamel} from './enamel.js'
import {selectVehicle} from '../../fleet/material.js'
import {isOpaqueSurfaceMap} from '../../library/surfaces.js'
import {createOpaqueDepth} from '@arcforge2/materials/opaque-depth'
import {selectFoliage,cutoutLeaf} from '../../actors/research/foliage/index.js'
import {MineralBank} from './mineral.js'
import {selectMineral} from './pavement.js'
import {selectLand} from '../../shops/research/land/index.js'
import {selectFountain} from '../../shops/research/fountain/material.js'
import {selectWater} from '../../fleet/research/water/index.js'
import {selectArchitecture} from '../../shops/research/index.js'
import {upload,fixed,set,shader} from './device.js'
import {geometryFormat,metadata} from './geometry.js'
import {multiDrawWGSL,multiDrawFormat} from '@arcforge2/streaming/multi-draw'
import {PassIndexPool} from '@arcforge2/streaming/pass-indices'
import {surfaceRecipe,finishPath} from './detail-pass.js'
import {materialVariant,specializeSurface,variantOrder} from './material-variants.js'
import {worldWGSL,detailedWorld,canopyProgram,neutralPlantProgram,finishGBuffer,clearOutput,tideOutput} from './mesh.wgsl.js'
import {GFORMATS} from '@arcforge2/gpu'
export {GFORMATS}
export const alphaBlend={color:{srcFactor:'src-alpha',dstFactor:'one-minus-src-alpha'},alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}}
const addBlend={color:{srcFactor:'src-alpha',dstFactor:'one'},alpha:{srcFactor:'one',dstFactor:'one'}}
function standardSurface(mapped){return (mapped?mappedHelpers:'')+/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let rounding=cornerDelta(i);
 let worldPixel=length(fwidth(i.world));
 let options=u32(mat.features.x+.5);
 let code=mat.features.z;
 let m=mat.extra[0];
 let a=abs(i.localNormal);
 var uv=i.uv;
 var metric=i.dim.xy;
 if(a.x>.91){metric=i.dim.zy;}else if(a.y>.91){metric=i.dim.xz;}
 if(m.x>.0){uv=uv*metric/m.x;}
 if(m.x<.0){uv=uv/(-m.x);}
 if(m.w>.5){uv=i.world.xz/abs(m.x);}
 ${mapped?mappedBody:/* wgsl */`
 if((options&1u)>0u){
   var tile=vec4f(1.);
   if((options&32u)>0u){tile=textureSample(tex0,rep,uv);}else{tile=textureSample(tex0,edge,uv);}
   s.albedo*=tile.rgb;s.alpha*=tile.a;
 }
 if((options&2u)>0u){
   let tangent=textureSample(tex1,rep,uv).xyz*2.-1.;
   s.normal=tangentNormal(i,uv,vec3f(tangent.xy*m.yz,tangent.z));
 }
 var relief=vec4f(1.);
 if((options&4u)>0u){
   relief=textureSample(tex2,rep,uv);
   s.roughness*=relief.g;
   if((options&8u)>0u){s.ao=relief.r;s.metallic*=relief.b;}
 }
 `}
 if((options&16u)>0u){s.emission*=textureSample(tex3,edge,uv).rgb;}
 if(mat.features.w==1.){
   s.kind=1.;
   let over=smoothstep(1.,8.,i.local.y);
   s.ao=.832+.168*over;
   s.normal=normalize(s.normal+vec3f(0.,.151,0.));
   s.roughness=.72;
   return s;
 }
 if(code==3.){
   s.kind=3.;s.emission+=s.albedo;s.albedo=vec3f(0.);
   return s;
 }
 if(code==4.){
   s.kind=4.;s.roughness=.12;s.metallic=.04;
   s.albedo=vec3f(.044,.239,.369);return s;
 }
 s.kind=code;
 if(i.finish.z<0.&&i.finish.w==0.){
   s.normal=normalize(s.normal+rounding);
   if(code==0.&&metric.x>1.36&&metric.y>.721&&abs(i.normal.y)<.4){
      let cap=(1.-i.uv.y)*metric.y;
      let feet=max(.0,i.world.y);
      let jamb=min(i.uv.x,1.-i.uv.x)*metric.x;
      s=rainMarks(i,s,feet,cap,cap,jamb,.71,worldPixel);
   }
 }
 if(mat.extra[1].x>.5){
   let wet=frame.flags.x${mapped?'*select(1.,.036,frame.weather.y>.001&&shelterHeight(i.world.xz)>i.world.y+.86)':''};
   let broad=sin(i.world.x*.93+i.world.z*.391)+sin(i.world.z*.677-i.world.x*.763);
   let film=wet*smoothstep(-.791,1.33,broad+relief.a*.73)*smoothstep(.29,.85,i.normal.y);
   s.roughness=clamp(s.roughness-film*.356,.113,.974);
   s.albedo*=1.-.143*film;
 }
 return s;
}`}
const standard=standardSurface(false),mappedStandard=standardSurface(true)
const neonMaterial=/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let head=mat.extra[0].x>.5;
 let front=smoothstep(.625,.931,i.localNormal.z);
 let light=mix(.391,2.411,frame.clock.y)+frame.clock.z*.717;
 let tint=s.albedo;
 let side=vec3f(.026,.034,.044)+.141*tint;
 s.albedo=select(tint*.614,mix(side,tint*.713,front),head);
 s.emission=tint*select(light*1.529+.119,light*front,head);
 s.roughness=.359;s.metallic=select(.128,.415,head);
 return s;
}`
// Laminated floor glass on the outlook. Anti-slip dots are filtered in
// metre space, while the contact darkening follows the walking capsule.
const walkGlass=/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let xz=i.local.xz*i.dim.xz;
 let gap=i.dim.xz*.5-abs(xz);
 let edge=min(gap.x,gap.y);
 let V=normalize(frame.eye.xyz-i.world);
 let facing=abs(dot(V,normalize(i.normal)));
 let ink=1.-smoothstep(.0,.054,edge);
 let dotCell=xz/.051;
 let px=length(fwidth(dotCell));
 let etching=(1.-smoothstep(.049,.104+min(.36,.211*px),length(fract(dotCell)-.5)))*(1.-smoothstep(.16,.85,px));
 let width=abs(fract(xz.x/3.447+.5)-.5);
 let joint=1.-smoothstep(.0,.0019+.021*min(.13,px),abs(width-.5));
 let seam=clamp(ink+joint*.38,.0,1.);
 let wear=frame.sweep[0];
 let ground=i.world.xz-wear.xz;
 let shade=exp(-dot(ground,ground)*6.97)*(1.-smoothstep(.057,.623,abs(i.world.y-wear.y)));
 let slip=etching*(.175+.171*smoothstep(2.6,3.3,abs(xz.x)))*smoothstep(.04,.51,facing);
 let alpha=.045+.098*(1.-facing)+.211*seam+slip;
 s.alpha=clamp(alpha+.449*shade,.0,.881);
 s.albedo=mix(vec3f(.052,.132,.157)+vec3f(.226,.298,.352)*etching,vec3f(.009,.017,.026),shade);
 s.emission=vec3f(.068,.111,.128)*seam*(.623+.378*frame.clock.y);
 s.roughness=.214+.254*etching;
 s.kind=2.;
 return s;
}`
function basic(m){
 if(m.userData.skyWalk)return {id:'baixi.gallery.glass',wgsl:walkGlass,transparent:true}
 if(m.name==='signage.channel'||m.name==='signage.neon')return {id:'neon',wgsl:neonMaterial,params:[+(m.name==='signage.channel')]}

 let shade=0,mode=0
 const finish=m.userData.finish,surface=m.userData.surface
 const hard=m.name==='Baixi · laminated glass'||surface==='glass'
 if(hard)shade=2
 if(m.isMeshBasicMaterial)shade=3
 if(m.name==='枝梢 · 透射与散射')mode=1
 if(m.name==='arbor/sapwood')mode=2
 if(m.userData.grove)mode=8
 if(m.name==='water/coast'||m.name==='water/river'){mode=3;shade=4}
 if(m.name==='coat')shade=6
 let scale=m.userData.repeat??(surface?2:0)
 const masks=(m.map?1:0)|(m.normalMap?2:0)|(m.roughnessMap?4:0)|(finish?8:0)|(m.emissiveMap?16:0)|(m.map?.wrapS===T.RepeatWrapping?32:0)
 const params=[scale,m.normalScale?.x??1,m.normalScale?.y??1,0,+(!!finish||surface==='asphalt'||surface==='stone')]
 if(shade===4)params[0]=m.name==='water/river'?1:0
 const chart=mappedFinish(m)
 if(chart)params.push(...chart)
 return {id:chart?'standard.ormh':'standard',wgsl:chart?mappedStandard:standard,shade,mode,masks,params,textures:[m.map,m.normalMap,m.roughnessMap,m.emissiveMap],transparent:!!m.transparent}
}
export function layouts(d){
 const {VERTEX:V,FRAGMENT:F}=GPUShaderStage
 const uniform=(binding,visibility=F)=>({binding,visibility,buffer:{type:'uniform'}})
 const sampler=(binding)=>({binding,visibility:F,sampler:{type:'filtering'}})
 const image=(binding)=>({binding,visibility:F,texture:{sampleType:'float'}})
 const world=d.createBindGroupLayout({label:'Scene transforms',entries:[uniform(0,V|F),...[1,2,3].map(binding=>({binding,visibility:V,buffer:{type:'read-only-storage'}})),uniform(4,V),{binding:5,visibility:F,texture:{sampleType:'uint'}}]})
 const material=d.createBindGroupLayout({label:'Material atlas',entries:[uniform(0,V|F),image(1),image(2),image(3),image(4),sampler(5),sampler(6),image(7),image(8),image(9),uniform(10),image(11)]})
 const clear=d.createBindGroupLayout({label:'Transmission',entries:[image(0),sampler(1),image(2),
   {binding:3,visibility:F,texture:{sampleType:'float',viewDimension:'2d-array'}},uniform(4),
   {binding:5,visibility:F,texture:{sampleType:'unfilterable-float'}},
   {binding:6,visibility:F,texture:{sampleType:'depth'}},image(7),
   ...[8,9].map(binding=>({binding,visibility:F,buffer:{type:'read-only-storage'}}))]})
 const arrayImage=binding=>({binding,visibility:F,texture:{sampleType:'float',viewDimension:'2d-array'}})
 const detail=d.createBindGroupLayout({label:'Relightable modules',entries:[arrayImage(0),arrayImage(1),arrayImage(2),
   uniform(3,V|F),{binding:4,visibility:V,buffer:{type:'read-only-storage'}},arrayImage(5),arrayImage(6)]})
 const detailedLayout=d.createPipelineLayout({bindGroupLayouts:[world,material,detail]})
 const opaqueLayout=d.createPipelineLayout({bindGroupLayouts:[world,material]})
 const clearLayout=d.createPipelineLayout({bindGroupLayouts:[world,material,clear]})
 return {world,material,clear,opaqueLayout,clearLayout,detail,detailedLayout}
}
const shadowInput=geometryFormat[0][0]
const casterInputs=[{...shadowInput,attributes:shadowInput.attributes.filter(a=>a.shaderLocation===0)}]
function shadowPolicy(){
 // 1 rigid caster, 2 shared sun indices, 4 shared camera prepass indices.
 const setting=typeof location==='object'?new URLSearchParams(location.search).get('shadow21'):null
 return setting==='0'?0:setting==='vertex'||setting==='rigid'?1:setting==='index'?2:setting==='sun'?3:setting==='depth'?4:7
}
export class Materials{
 constructor(d,bank,layout,product=false){
   this.d=d;this.bank=bank;this.layout=layout
   // Dedicated product cameras never bind the city's terrain materials.
   this.rocks=product?{crownView:bank.fallback,dispose(){}}:new MineralBank(d,bank)
   this.sward=product?bank.fallback:bank.get(undergrowth())
   this.forms=createFormBaker(d,bank)
   this.facadeTable=fixed(d,'建筑 · 窗洞模数与分材',curtainData(),GPUBufferUsage.UNIFORM)
   this.seen=new WeakMap();this.pending=[];this.finished=false
   this.map=new Map();this.programs=new Map();this.alloc=0;this.dynamic=new Set()
   this.shadows=shader(d,'光源表面裁剪',worldWGSL[0])
   this.shadowPolicy=product?0:shadowPolicy()
   this.neutralPlants=typeof location!=='object'||new URLSearchParams(location.search).get('leaf21')!=='0'
   this.passIndices=(this.shadowPolicy&6)?new PassIndexPool():null
   this.indexStages={shadow:this.shadowPolicy&2,shell:this.shadowPolicy&4}
   // The same indexed vertices as the visible wall, without the auxiliary
   // stream. A one-unit reverse depth bias leaves exact coplanar ties
   // for the deterministic material order in the colour pass.
   this.depthUniformFree=true
   this.rigidDepth=createOpaqueDepth(d,this.shadows,this.layout.opaqueLayout,geometryFormat[0])
   this.shell=d.createRenderPipeline({
      label:'实体街坊 · 深度预写',layout:this.layout.opaqueLayout,
      vertex:{module:this.shadows,entryPoint:'envelopeDepth',buffers:geometryFormat[0]},
      primitive:{cullMode:'back'},
      depthStencil:{format:'depth32float',depthWriteEnabled:true,depthCompare:'greater',depthBias:-1}
   })
 }
 // Pipeline creation is asynchronous during world construction. Shader
 // variants with the same material family, topology and pass share one
 // compilation regardless of instance tint or texture assignment.
 pipeline(key,build){
   let p=this.programs.get(key)
   if(!p){
     const desc=build()
     p={order:this.programs.size,pipe:null}
     this.programs.set(key,p)
     if(this.warming&&typeof this.d.createRenderPipelineAsync==='function'){
       const task=this.d.createRenderPipelineAsync(desc).then(pipe=>{p.pipe=pipe},e=>{p.failure=String(e.message||e)})
       this.pending.push(task)
     }else p.pipe=this.d.createRenderPipeline(desc)
   }else if(!p.pipe&&!this.warming){
     if(p.failure)throw Error(key+' '+p.failure)
     p.pipe=this.d.createRenderPipeline(build())
   }
   return p
 }
 make(desc,m,culled,cast,clear,channels){
   const buffers=geometryFormat[channels],common=worldWGSL[channels]
   const alpha=!!m.alphaTest,add=m.blending===T.AdditiveBlending
   const path=this.detail&&!clear?finishPath(desc,m):0
   const detailed=path!==0
   const family=[desc.id,culled,+clear,+add,+alpha,channels,path].join('.')
   const variant=materialVariant(desc,m,channels,path,surfaceRecipe)
   const key=variant?family+'.'+variant.key:family
   const source=()=>{
     if(desc.id==='leaves.bay.1'&&desc.mode===1&&path===1&&surfaceRecipe(desc,m)===7)
       return canopyProgram(channels,cutoutLeaf)
     const code=(detailed?detailedWorld[channels]:common)+desc.wgsl+(desc.customVertex?'':clear?clearOutput:finishGBuffer[path])
     return variant?specializeSurface(code,variant):code
   }
   const d=this.d
   const tag='z.'+culled+'.'+alpha
   const shadow=this.pipeline(tag,()=>{
     const module=this.shadows
     return {label:tag,layout:this.layout.opaqueLayout,
      vertex:{module,entryPoint:'shadowVertex',buffers:geometryFormat[0]},
      fragment:{module,entryPoint:alpha?'cutShadow':'fadeShadow',targets:[]},
      primitive:{cullMode:culled},
      depthStencil:{format:'depth32float',depthWriteEnabled:true,depthCompare:'less',depthBias:1,depthBiasSlopeScale:1.354}}
   })
   const fixedMode=!clear&&!desc.dynamic&&!desc.customVertex&&!m.userData.dynamicColor
   const shadowStatic=fixedMode&&!alpha&&!desc.mode
   const shadowLayers=(shadowStatic&&(this.shadowPolicy&1))?
     [0,1,2].map(layer=>{
       const label=tag+'.rigid.'+layer
       return this.pipeline(label,()=>({
         label,layout:this.layout.opaqueLayout,
         vertex:{module:this.shadows,entryPoint:'rigidCaster',buffers:casterInputs,constants:{sunLayer:layer}},
         fragment:{module:this.shadows,entryPoint:'fadeShadow',targets:[]},
         primitive:{cullMode:culled},
         depthStencil:{format:'depth32float',depthWriteEnabled:true,depthCompare:'less',depthBias:1,depthBiasSlopeScale:1.354}
       })).pipe
     }):null
   const buildSurface=(label,code)=>{
     const module=shader(d,label,code)
     return {label,layout:clear?this.layout.clearLayout:detailed?this.layout.detailedLayout:this.layout.opaqueLayout,
       vertex:{module,entryPoint:desc.customVertex||'meshVertex',buffers},
       fragment:{module,entryPoint:'fragment',targets:clear?[{format:'rgba16float',blend:add?addBlend:alphaBlend}]:GFORMATS.map(format=>({format}))},
       primitive:{cullMode:culled},
       depthStencil:{format:'depth32float',depthWriteEnabled:!clear,depthCompare:'greater-equal'}}
   }
   const surface=this.pipeline(key,()=>buildSurface(key,source()))
   const plant=this.neutralPlants&&fixedMode&&channels===0&&path===1
   const leaf=plant&&desc.id==='leaves.bay.1'&&desc.mode===1&&surfaceRecipe(desc,m)===7
   const bark=plant&&desc.id==='arbor.sapwood'&&desc.mode===2&&surfaceRecipe(desc,m)===6
   const neutral=leaf||bark?this.pipeline(key+'.neutral',()=>
     buildSurface(key+'.neutral',neutralPlantProgram(leaf,leaf?cutoutLeaf:desc.wgsl))):null
   // Packed runs are rare outside the original static city. Request the
   // compatible vertex variant only for a qualifying run, without ever
   // synchronously compiling shaders during movement.
   const multi=clear||channels||desc.customVertex?null:()=>{
     if(surface.multiPipe)return surface.multiPipe
     if(surface.multiPending||!d.createRenderPipelineAsync)return null
     const program=multiDrawWGSL(source())
     const module=shader(d,key+' / resident',program)
     surface.multiPending=d.createRenderPipelineAsync({
       label:key+' / resident',
       layout:detailed?this.layout.detailedLayout:this.layout.opaqueLayout,
       vertex:{module,entryPoint:'meshVertex',buffers:multiDrawFormat(buffers,detailed)},
       fragment:{module,entryPoint:'fragment',targets:GFORMATS.map(format=>({format}))},
       primitive:{cullMode:culled},
       depthStencil:{format:'depth32float',depthWriteEnabled:true,depthCompare:'greater-equal'}
     }).then(pipe=>{surface.multiPipe=pipe},e=>{
       surface.multiError=String(e.message||e)
       console.error('Combined material pipeline',key,e)
     })
     return null
   }
   const mirror=()=>{
     if(!surface.tide?.pipe){
       surface.tide=this.pipeline('mirror.'+family,()=>{
         const spark=desc.mirrorGlow
         const module=shader(d,'Tide / '+key,common+desc.wgsl+(spark?'':tideOutput))
         return {label:'Tide / '+key,layout:this.layout.opaqueLayout,
           vertex:{module,entryPoint:desc.customVertex||'meshVertex',buffers},
           fragment:{module,entryPoint:spark?'fragment':'reflectedFragment',targets:[{format:'rgba16float',
             blend:spark?{color:addBlend.color,alpha:{srcFactor:'zero',dstFactor:'one'}}:undefined}]},
           primitive:{cullMode:culled,frontFace:'cw'},
           depthStencil:{format:'depth32float',depthWriteEnabled:!spark,depthCompare:'greater-equal'}}
       })
     }
     return surface.tide.pipe
   }
   // Only use a factory texture whose entire current alpha plane is known.
   // Enamel's vertex alpha is baked AO. In both cases the LOD test remains.
   const enamel=desc.id==='street.enamel'
   const rigid=!clear&&(enamel||desc.id==='standard'&&culled==='back')
   const coverageDepth=rigid?this.rigidDepth(desc,m,culled,!enamel&&isOpaqueSurfaceMap(m.map)):null
   const indexStages=(shadowStatic?2:0)|(coverageDepth?4:0)
   return {mirror,multi,detailed,coverageDepth,auxiliaryAlpha:enamel,reflectable:(!clear||!!desc.mirrorGlow)&&desc.shade!==4&&!m.userData.skipTide,surface:surface.pipe,neutral:neutral?.pipe,order:variantOrder(this.programs,family,surface.order),shadow:shadow.pipe,depthSort:shadow.order,indexStages,shadowLayers}
 }
 prime(root,mirror=true){
   // A combat instance or a new scene can prime a later batch.
   // Previously ready() closed this cache after the initial city pass,
   // making subsequent character and weapon priming calls no-ops.
   if(!root)return
   const one=(o,m)=>{
     if(!m||m.colorWrite===false&&m.depthWrite===false)return
     const channels=metadata(o.geometry),bit=1<<(channels+(o.userData.afTrim?6:0)),seen=this.seen.get(m)||0
     if(seen&bit)return
     this.seen.set(m,seen|bit)
     const facade=selectEnamel(o,m)||selectArchitecture(o,m)
     const desc=this.describe(o,m,facade)
     if(!desc)return
     const side=m.side===T.DoubleSide?'none':m.side===T.BackSide?'front':'back'
     const data=this.make(desc,m,side,false,!!desc.transparent,channels)
     if(mirror&&data.reflectable&&!o.userData.skipTide)data.mirror()
   }
   this.warming=true
   try{
    root.traverse(o=>{
     if(!o.isMesh||o.isSkinnedMesh||!o.geometry.attributes.position?.count)return
     if(Array.isArray(o.material))for(const m of o.material)one(o,m)
     else one(o,o.material)
    })
   }finally{this.warming=false}
 }
 async ready(){
   this.finished=true
   await Promise.all(this.pending)
   for(const [id,p] of this.programs)if(p.failure)throw Error('图形程序 '+id+' '+p.failure)
   this.pending.length=0
 }
 describe(o,m,facade){
   if(m.userData.zxProgram)return m.userData.zxProgram
   if(m.userData.zxFrame)return m.userData.zxFrame(basic(m))
   if(m.userData.bxEstuarySurface)return m.userData.bxEstuarySurface
   return selectMetro(m,o.userData.afTrim)||selectTower(m)||selectEcology(o,m)||selectLand(o,m)||selectFountain(o,m)||selectWater(o,m)||facade||selectFoliage(o,m)||selectMineral(m)||selectVehicle(o,m)||basic(m)
 }
 resolve(o,m){
   const {map,bank,d}=this
   const facade=selectEnamel(o,m)||selectArchitecture(o,m)
   const channels=metadata(o.geometry)
   const key=m.id+'/'+channels+'.'+(facade?.id||'')+(o.userData.afTrim?'.trim':'')+(o.geometry.name==='弧形表皮'?'.curve':'')
   let q=map.get(key)
   if(q)return q
   const desc=this.describe(o,m,facade)
   const clear=!!desc.transparent,cast=!!facade&&!clear
   const culled=m.side===T.DoubleSide?'none':m.side===T.BackSide?'front':'back'
   const data=new Float32Array(32)
   data.set([1,1,1,1,0,0,0,1,m.roughness??.716,m.metalness??0,m.alphaTest||0,0,desc.masks||0,+!!(m.vertexColors||(o.userData.shopChannel&&o.geometry.attributes.color)),desc.shade||0,desc.mode||0])
   data[12]+=256*formTag(o,m,desc)+2048*(this.detail?surfaceRecipe(desc,m):0)
   if(m.color)m.color.toArray(data,0)
   data[3]=m.opacity??1
   if(m.emissive)m.emissive.clone().multiplyScalar(m.emissiveIntensity??1).toArray(data,4)
   if(desc.params)data.set(desc.params,16)
   desc.dynamic?.(data)
   const dynamic=!!(desc.dynamic||m.userData.dynamicColor)
   const buffer=dynamic?upload(d,key,128):fixed(d,key,data,GPUBufferUsage.UNIFORM)
   const texs=[0,1,2,3].map(i=>(desc.earth?this.rocks.soil[i]:desc.mineral?this.rocks.views[i]:desc.streetMaps&&i>=2?this.rocks.views[i-1]:null)??bank.get(desc.textures?.[i]))
   const bind=set(d,this.layout.material,[buffer,...texs,bank.rep,bank.edge,this.rocks.crownView,bank.get(m.bxImprint),this.sward,this.facadeTable,this.forms.view],desc.id)
   q={key,live:true,sortLayer:m.userData.zxLayer,sort:++this.alloc,bind,buffer,clear,cast,...this.make(desc,m,culled,cast,clear,channels)}
   if(dynamic){
    const vehicle=desc.id==='vehicle.finish'
    q.update=tide=>{
      if(desc.dynamic)desc.dynamic(data);else m.color.toArray(data,0)
      if(vehicle)data[11]=+(!!tide?.rear&&(data[31]&1048576)!==0)
      d.queue.writeBuffer(buffer,0,data)
    };this.dynamic.add(q)
   }
   q.dispose=()=>{q.live=false;m.removeEventListener('dispose',q.dispose);buffer.destroy();this.dynamic.delete(q);map.delete(key)}
   m.addEventListener('dispose',q.dispose);map.set(key,q)
   return q
 }
 prepare(tide){for(const entry of this.dynamic)entry.update(tide)}
 dispose(){for(const item of this.map.values())item.dispose();this.programs.clear();this.facadeTable.destroy();this.forms.dispose();this.rocks.dispose()}
}
