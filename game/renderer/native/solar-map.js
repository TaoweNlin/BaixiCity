// Static city occlusion in sun space. The outer view covers the entire map.
// Two smaller orthographic projections snap in the same world coordinates as
// the receiver. They only change when a grid boundary or grade is crossed.
// The moving character still uses the three sub-metre dynamic cascades.
import {set,shader,passDepth,fixed,triangle,passColor} from './device.js'
import {districtOccluders,solarRoots} from '../../pipeline/district-occlusion.js'
import {sunBounds,eachRun} from '../../pipeline/mesh-ranges.js'
import {surveySlope} from './landform.js'
import {viewHeader} from './abi.js'
const sizes=[1024,4096]
import {createSolarCoordinatesWGSL,createFarShadeWGSL} from '@arcforge2/lighting'
import {solarProjection} from './sky-view.js'
export const coordinates=createSolarCoordinatesWGSL(solarProjection)
export const farShade=createFarShadeWGSL(solarProjection,sizes)
const depthShader=viewHeader+coordinates+/* wgsl */`
@group(0) @binding(1) var<uniform> domain:vec4f;
fn projectSun(p:vec3f)->vec4f{
 var q=projectedMetres(p);
 if(domain.x>1.){q=blockSun(p,domain.x);}
 if(domain.x<0.){q=vec3f((p.xz-vec2f(512.,-1920.))/vec2f(4608.,3456.),(1330.-p.y)/1536.);}
 return vec4f(q.x,-q.y,q.z,1.);
}
@vertex fn main(@location(0) p:vec3f)->@builtin(position) vec4f{
 return projectSun(p);
}
struct Sprig {
 @builtin(position) clip:vec4f, @location(0) uv:vec2f,
}
@vertex fn canopy(@location(0) p:vec3f,@location(1) uv:vec2f,
 @location(2) a:vec4f,@location(3) b:vec4f,@location(4) c:vec4f,@location(5) d:vec4f)->Sprig{
 return Sprig(projectSun((mat4x4f(a,b,c,d)*vec4f(p,1.)).xyz),uv);
}
@group(1) @binding(0) var leaves:texture_2d<f32>;
@group(1) @binding(1) var bilinear:sampler;
@fragment fn perforation(s:Sprig){
 let v=textureSampleLevel(leaves,bilinear,s.uv,2.11).a;
 if(v<.255){discard;}
}
`
export class SolarMap{
 constructor(device,quality){
   this.d=device
   const small=quality==='low',w=small?3072:5632,h=small?2304:4224
   const local=small?2048:quality==='high'?4096:3328
   const allocate=(label,width,height,n=1)=>device.createTexture({label,size:[width,height,n],format:'depth16unorm',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING})
   this.map=allocate('白汐 · 城市投影',w,h)
   this.near=allocate('白汐 · 分区日照缓存',local,local,2)
   this.view=this.map.createView()
   this.cacheView=this.near.createView({dimension:'2d-array'})
   const module=shader(device,'城市日照烘焙',depthShader)
   const normal=[{shaderLocation:0,format:'float32x3',offset:0}]
   const base={layout:'auto',primitive:{topology:'triangle-list',cullMode:'none'},depthStencil:{format:'depth16unorm',depthWriteEnabled:true,depthCompare:'less'}}
   this.pipeline=device.createRenderPipeline({...base,label:'城域静态日照',
     vertex:{module,entryPoint:'main',buffers:[{arrayStride:32,attributes:normal}]}})
   this.district=device.createRenderPipeline({...base,label:'沿海街区与桥面 · 静态遮阳',
     vertex:{module,entryPoint:'main',buffers:[{arrayStride:12,attributes:normal}]}})
   const instance=Array.from({length:4},(_,i)=>({shaderLocation:i+2,format:'float32x4',offset:i*16}))
   this.leaf=device.createRenderPipeline({...base,label:'树冠远距透光',
     vertex:{module,entryPoint:'canopy',buffers:[
       {arrayStride:32,attributes:normal.concat({shaderLocation:1,format:'float32x2',offset:16})},
       {arrayStride:64,stepMode:'instance',attributes:instance}]},
     fragment:{module,entryPoint:'perforation',targets:[]}})
   // A vertical survey contains real roof offsets, dense forest, upper
   // decks and the terrain. Downsample it only on changes to the city.
   const pitch=small?2048:4096
   this.survey=allocate('全城垂直深度',pitch,pitch*3/4)
   this.elevation=device.createTexture({label:'楼群遮挡 · 高度金字塔',size:[pitch,pitch*3/4,1],mipLevelCount:7,
      format:'r16float',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING})
   this.heightView=this.elevation.createView()
   this.top=this.elevation.createView({baseMipLevel:0,mipLevelCount:1})
   this.extract=triangle(device,'相对地面高度',`
     @group(0) @binding(0) var atlas:texture_depth_2d;
     @fragment fn pixel(i:Quad)->@location(0) vec4f{
       let h=textureLoad(atlas,vec2i(i.pos.xy),0);
       return vec4f(max(-7.,1330.-1536.*h),0.,0.,1.);
     }
   `,'r16float')
   const width=small?768:1280
   this.slopes=device.createTexture({label:'山河 · 山脊法向与谷地开度',size:[width,width*3/4,1],format:'rgba8unorm',
      usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING})
   this.slopeView=this.slopes.createView()
   this.relief=triangle(device,'日照 · 山坡测量',surveySlope,'rgba8unorm')
   this.regions=[...sizes,0,-1].map((span,i)=>({span,
     view:span<0?this.survey.createView():span?this.near.createView({dimension:'2d',baseArrayLayer:i,arrayLayerCount:1}):this.view,
     setting:fixed(device,'日照覆盖',new Float32Array([span,0,0,0]),GPUBufferUsage.UNIFORM),key:null}))
   this.batches=[]
   this.counters={reliefBytes:width*width*3,reliefUpdates:0,raster:[0,0,0,0],local,city:[w,h],trees:0}
 }
 bakeDistrict(world){
   this.cityShell?.vertex.destroy()
   this.cityShell?.index.destroy()
   this.cityShell=null
   const q=districtOccluders(solarRoots(world))
   if(!q)return
   this.cityShell={pages:q.pages,count:q.ix.length,
     vertex:fixed(this.d,'沿海街区 · 日照顶点',q.xyz,GPUBufferUsage.VERTEX),
     index:fixed(this.d,'沿海街区 · 日照面',q.ix,GPUBufferUsage.INDEX)}
   this.counters.buildings={instances:q.instances,triangles:q.ix.length/3,pages:q.pages.length,bytes:q.xyz.byteLength+q.ix.byteLength}
 }
 forest(streams,city){
   const groups=new Map()
   for(const b of this.batches)b.mat.destroy()
   this.batches.length=0
   this.counters.trees=0
   for(const [m,asset] of city?.forest?.shapes||[]){
      if(!groups.has(asset))groups.set(asset,{total:0,sources:[]})
      const group=groups.get(asset)
      group.total+=m.count;group.sources.push(m)
   }
   const bank=streams.materials.bank
   for(const [asset,group] of groups){
     const transforms=new Float32Array(group.total*16)
     let at=0
     const ranges=[]
     for(const m of group.sources){
       if(!m.boundingSphere)m.computeBoundingSphere()
       ranges.push({sphere:m.boundingSphere,start:at/16,count:m.count})
       transforms.set(m.instanceMatrix.array,at);at+=16*m.count
     }
     const mat=fixed(this.d,'日照 · 树种实例',transforms,GPUBufferUsage.VERTEX)
     const bind=set(this.d,this.leaf.getBindGroupLayout(1),[bank.get(asset.material.map),bank.edge])
     this.batches.push({mat,ranges,count:group.total,bind,g:streams.resources(asset.horizon)})
     this.counters.trees+=group.total
   }
 }
 encode(e,streams,frame,world){
   const city=world?.district?.metro,root=city?.root
   const next=root!==this.root||!this.primed
   if(next){this.bakeDistrict(world);this.forest(streams,city);this.root=root;this.primed=true}
   for(const [i,t] of this.regions.entries()){
     const span=Math.max(0,t.span*.25)
     const cx=span?Math.floor(frame.eye.x/span+.5)*span:0
     const cz=span?Math.floor(frame.eye.z/span+.5)*span:0
     const key=t.span<0?'permanent':frame.grade+':'+cx+':'+cz
     if(!next&&key===t.key)continue
     t.key=key;this.counters.raster[i]++
     const see=sunBounds(frame.sun,cx,cz,t.span)
     let solids=0,crowns=0
     const pass=e.beginRenderPass({label:'全域投影 '+i,colorAttachments:[],depthStencilAttachment:passDepth(t.view,1)})
     const args=[frame.uniform,t.setting]
     t.bind??=set(this.d,this.pipeline.getBindGroupLayout(0),args)
     pass.setPipeline(this.pipeline);pass.setBindGroup(0,t.bind)
     if(root)for(const mesh of root.children){
       if(mesh.userData.flat||mesh.userData.local||!mesh.isMesh)continue
       const geo=mesh.geometry
       if(see&&!see(geo.boundingSphere))continue
       const g=streams.resources(geo)
       pass.setVertexBuffer(0,g.vb);pass.setIndexBuffer(g.ib,g.format)
       if(see&&geo.afSlices){
         eachRun(geo.afSlices,see,(start,n)=>{pass.drawIndexed(n,1,start);solids+=n})
       }else{pass.drawIndexed(g.count);solids+=g.count}
     }
     const shell=this.cityShell
     if(shell){
       t.architecture??=set(this.d,this.district.getBindGroupLayout(0),args)
       pass.setPipeline(this.district);pass.setBindGroup(0,t.architecture)
       pass.setVertexBuffer(0,shell.vertex);pass.setIndexBuffer(shell.index,'uint32')
       if(see)eachRun(shell.pages,see,(start,count)=>{pass.drawIndexed(count,1,start);solids+=count})
       else{pass.drawIndexed(shell.count);solids+=shell.count}
     }
     if(this.batches.length){
       t.leaves??=set(this.d,this.leaf.getBindGroupLayout(0),args)
       pass.setPipeline(this.leaf);pass.setBindGroup(0,t.leaves)
       for(const {mat,ranges,count,bind,g} of this.batches){
          pass.setBindGroup(1,bind)
          pass.setVertexBuffer(0,g.vb);pass.setVertexBuffer(1,mat);pass.setIndexBuffer(g.ib,g.format)
          if(see)eachRun(ranges,see,(start,n)=>{pass.drawIndexed(g.count,n,0,0,start);crowns+=n})
          else{pass.drawIndexed(g.count,count);crowns+=count}
       }
     }
     pass.end()
     this.counters['region'+i]={triangles:solids/3,crowns}
     if(t.span<0){
       const extract=e.beginRenderPass({label:'地表高度层',colorAttachments:[passColor(this.top)]})
       extract.setPipeline(this.extract)
       this.source??=set(this.d,this.extract.getBindGroupLayout(0),[t.view])
       extract.setBindGroup(0,this.source);extract.draw(3);extract.end()
       const bank=streams.materials.bank
       bank.pending.push(this.elevation);bank.prepare(e)
       const grade=e.beginRenderPass({label:'地形法向烘焙',colorAttachments:[passColor(this.slopeView)]})
       this.atlas??=set(this.d,this.relief.getBindGroupLayout(0),[this.heightView,bank.regular])
       grade.setPipeline(this.relief);grade.setBindGroup(0,this.atlas);grade.draw(3);grade.end()
       this.counters.reliefUpdates++
     }
   }
 }
 dispose(){
   this.cityShell?.vertex.destroy();this.cityShell?.index.destroy()
   this.map.destroy();this.near.destroy();this.elevation.destroy();this.survey.destroy();this.slopes.destroy()
   for(const t of this.regions)t.setting.destroy()
   for(const b of this.batches)b.mat.destroy()
 }
}
