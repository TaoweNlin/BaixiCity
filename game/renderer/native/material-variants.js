// A variant changes compile-time constants only. It never changes the
// logical material key used to order coplanar surfaces, or mirror shaders.
const option=typeof location==='undefined'?'':/(?:[?#&])mat21=(0|1|road|plain)(?=[&#]|$)/.exec((location.search||'')+(location.hash||''))?.[1]
const mode=option==='0'?'':option||'1'
const families=new WeakMap()
export function variantOrder(programs,key,order){
 if(!mode)return order
 let map=families.get(programs)
 if(!map)families.set(programs,map=new Map())
 if(!map.has(key))map.set(key,order)
 return map.get(key)
}
export function materialVariant(desc,m,channels,path,recipeFor,setting=mode){
 if(!setting||setting==='0'||desc.transparent||desc.customVertex||desc.dynamic||m.userData?.dynamicColor||!desc.params)return null
 const mineral=desc.id==='mineral'
 if(mineral?setting==='plain':setting==='road'||desc.id!=='standard'||m.userData?.zx||path<2)return null
 const recipe=path?recipeFor(desc,m):0
 if(mineral){
   if(!desc.mineral||desc.params.length!==8||desc.params[6]!==0||desc.mode||desc.shade||desc.masks)return null
   const id=desc.params[3]
   if(!Number.isInteger(id)||id<1||id>9)return null
   const seaside=id===1&&desc.params[4]>.5,highway=(id===1||id===9)&&desc.params[7]>.5
   return {key:'rock'+id+(highway?'h':'')+(seaside?'s':''),mineral,id,seaside,highway,recipe,path}
 }
 // The shared asset factory produces repeating colour/normal/roughness
 // triples (1|2|4|32). Custom textures and authored charts stay dynamic.
 const masks=desc.masks||0
 if((masks!==0&&masks!==39)||desc.mode||desc.shade||desc.params.length!==5||desc.params[3]!==0||desc.params[4]!==0)return null
 return {key:(masks?'pbr':'dry')+recipe,mineral:false,channels,recipe,path,masks}
}
// Seed constants at the original WGSL definitions. No alternative copy of
// the lighting equations, chart transforms or texture taps to keep in sync.
// Unrecognized declarations continue reading the original uniform.
export function specializeSurface(code,{mineral,id,seaside,highway,channels,recipe,path,masks}){
 const start=code.indexOf('fn architecture(i:SurfaceIn)->Surface{')
 const end=code.indexOf('@group(1) @binding(11) var formAtlas',start)
 if(start<0||end<0)return code
 let head=code.slice(0,start),material=code.slice(start,end),finish=code.slice(end)
 if(mineral){
   material=material.replace('let id=i32(mat.extra[0].w+.5);','const id:i32='+id+';')
      .replace('let highway=mat.extra[1].w>.5;','const highway='+highway+';')
      .replace('if(ribs||mat.extra[1].z>.5){','if(ribs){')
      .replace('if(mat.extra[1].x>.5&&asphalt){','if('+seaside+'&&asphalt){')
   if(!highway)material=material.replace('let track=tireProfile(laneX,parallel,fwidth(i.uv.x)*2.)*select(.0,up,highway);','let track=vec3f(0.);')
 }else{
   material=material.replace('let options=u32(mat.features.x+.5);','const options:u32='+masks+'u;')
      .replace('let code=mat.features.z;','const code:f32=0.;')
      .replace('if(mat.features.w==1.){','if(false){')
      .replace('if(mat.extra[1].x>.5){','if(false){')
   // The 0/1-channel vertex layouts always supply zero in finish.zw.
   if(channels===0||channels===1)material=material.replace('if(i.finish.z<0.&&i.finish.w==0.){','if(false){')
 }
 const tag='let tag=(u32(mat.features.x+.5)>>8u)&7u;'
 // The only remaining standard formTag is 4, which must still reach
 // bakedForm. In bxFinish tags 0 and 4 both use unmodified world charts.
 if(mineral)finish=finish.replace(tag,'const tag:u32=0u;')
 const begin=finish.indexOf('fn bxFinish(')
 if(path&&begin>=0){
   const kind=mineral?id:0
   const resolved=recipe===2&&kind>=5&&kind<=9?(kind===9?1:3):recipe
   // Match the exact zero of each smoothstep. The original falloff,
   // weight thresholds, relief search and sampling sequence are unchanged.
   if(head.includes('strength*(1.-smoothstep(18.,62.,distanceM))')){
     head=head.replace('recipe>5u||strength<=0.){return base;}','recipe>5u||strength<=0.||distanceM>=62.){return base;}')
   }
   if(path===3&&resolved<4&&head.includes('let radius=select(select(15.,10.,chip),22.,panel);')&&
       head.includes('let proximity=1.-smoothstep(radius*.32,radius,distanceM);')){
     head=head.replace('controls.x>.0&&distanceM<22.&&viewTS.z>.075','controls.x>.0&&distanceM<'+(resolved===1?'10.':'15.')+'&&viewTS.z>.075')
   }
   finish=finish.slice(0,begin)+finish.slice(begin)
     .replace(tag,'const tag:u32=0u;')
     .replace('let id=(u32(mat.features.x+.5)>>11u)&15u;','const id:u32='+recipe+'u;')
     .replace('let mode=u32(max(.0,mat.extra[0].w+.5));','const mode:u32='+kind+'u;')
     .replace('let f=afPbrWorld(recipe,p,','let f=afPbrWorld('+resolved+'u,p,')
     .replace('var f=afPbrRead(recipe,p,','var f=afPbrRead('+resolved+'u,p,')
 }
 return head+material+finish
}
