import {Sphere,Vector3} from 'three'
import {maxLights} from '@arcforge2/lighting'
import {LocalCasters,articulate,holdsLight,capsuleShape} from './local-shadow-casters.js'
import {set,tex,upload,shader,passDepth} from './device.js'

const slots=16,rowsPerLight=384,stride=20
const profiles={off:[1,1],high:[4,512],medium:[3,384],low:[2,256]}
const usage=globalThis.GPUBufferUsage??{STORAGE:128,INDEX:16,VERTEX:32}
// The same lens data is read by rasterisation and the deferred BRDF.
// A remap follows the sorted tile light IDs; zero denotes no projection.
const layout=/* wgsl */`
struct LocalLens {
 origin:vec4f,forward:vec4f,right:vec4f,up:vec4f,tile:vec4f,
}
struct LocalViews {
 byLight:array<u32,${maxLights}>,lens:array<LocalLens,${slots}>,
}
`
export const localShadowWGSL=layout+/* wgsl */`
@group(0) @binding(25) var localDepth:texture_depth_2d;
@group(0) @binding(26) var<storage,read> localViews:LocalViews;
@group(0) @binding(27) var localPoint:sampler;
`
export const localCasterWGSL=layout+/* wgsl */`
@group(0) @binding(0) var<storage,read> localViews:LocalViews;
@vertex fn vert(@location(0) p:vec3f,@location(1) a:vec4f,@location(2) b:vec4f,
                @location(3) c:vec4f,@location(4) info:vec4f)->@builtin(position) vec4f{
 var wp:vec3f;
 if(info.y>.5){
   let line=b.xyz-a.xyz;
   let axis=normalize(select(line,vec3f(0.,1.,0.),dot(line,line)<1.e-9));
   let ortho=select(vec3f(0.,1.,0.),vec3f(1.,0.,0.),abs(axis.y)>.81);
   let x=normalize(cross(axis,ortho));
   let end=select(a,b,p.z>0.);
   wp=end.xyz+end.w*(x*p.x+cross(axis,x)*p.y+axis*(p.z-sign(p.z)*.5));
 }else{
   let h=vec4f(p,1.);
   wp=vec3f(dot(h,a),dot(h,b),dot(h,c));
 }
 let lens=localViews.lens[u32(info.x)];
 let delta=wp-lens.origin.xyz;
 let z=dot(delta,lens.forward.xyz);
 // Infinite far perspective; the actual light radius clips at shading.
 return vec4f(dot(delta,lens.right.xyz),dot(delta,lens.up.xyz),z-lens.forward.w,z);
}
`
const forward=new Vector3(),right=new Vector3(),up=new Vector3()
const focus=new Vector3(),bound=new Sphere()
const compareScore=(a,b)=>b.shadowScore-a.shadowScore
const compareDemand=(a,b)=>b.demand-a.demand
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
function ramp(a,b,v){
 const t=clamp((v-a)/(b-a),0,1)
 return t*t*(3-2*t)
}
const unitBox={
 vertices:new Float32Array([-1,-1,-1,1,-1,-1,1,1,-1,-1,1,-1,-1,-1,1,1,-1,1,1,1,1,-1,1,1]),
 indices:new Uint16Array([0,1,2,0,2,3,4,5,6,4,6,7,0,1,5,0,5,4,3,2,6,3,6,7,1,2,6,1,6,5,0,3,7,0,7,4])
}

export function putLens(out,slot,v,grid,size,fade){
 const at=maxLights+slot*stride
 const kind=v[7],area=kind>2,beam=kind===2
 forward.fromArray(v,8).normalize()
 if(area)right.fromArray(v,12).normalize()
 else if(Math.abs(forward.y)>.995)right.set(1,0,0)
 else right.set(forward.z,0,-forward.x).normalize()
 up.crossVectors(forward,right).normalize()
 right.crossVectors(up,forward)
 // Reserve the outer 6% for feathering. Tighter beam coordinates keep
 // headlight depth dense along the road. Point lamps look down over the
 // pavement; the short screen trace still covers the other directions.
 const tangent=beam?.827:kind===1?clamp(1.08*Math.sqrt(1-v[11]*v[11])/v[11],.61,3.3):kind===0?3.61:2.89
 const height=beam?.533:tangent
 const rx=area?clamp(v[11]*.61,.064,.98):beam?.083:kind===1?.159:.113
 const ry=area?clamp(v[15]*.68,.038,.57):beam?.048:rx
 out[at]=v[0];out[at+1]=v[1];out[at+2]=v[2];out[at+3]=fade
 forward.toArray(out,at+4);out[at+7]=beam?.109:.071
 right.multiplyScalar(1/tangent).toArray(out,at+8);out[at+11]=rx/tangent
 up.multiplyScalar(1/height).toArray(out,at+12);out[at+15]=ry/height
 right.margin=Math.sqrt(1+right.lengthSq())
 up.margin=Math.sqrt(1+up.lengthSq())
 out[at+16]=(slot%grid+.5)/grid
 out[at+17]=(Math.floor(slot/grid)+.5)/grid
 out[at+18]=.5/grid
 out[at+19]=1/(grid*size)
}

// Convert the lamp's metric lens to the character pass' regular-Z clip
// convention. A point has identical coordinates in both depth pipelines.
export function writeView(matrix,start,data,slot){
 const i=maxLights+stride*slot
 for(let row=0;row<4;row++){
   const k=i+(row===0?8:row===1?12:4)
   const x=data[k],y=data[k+1],z=data[k+2]
   matrix[start+row]=x;matrix[start+row+4]=y;matrix[start+row+8]=z
   matrix[start+row+12]=-x*data[i]-y*data[i+1]-z*data[i+2]-(row===2?data[i+7]:0)
 }
}

// Approximate direct irradiance using the same emitter area, falloff and
// finite cutoff as evalLightIntensity. A ceiling, road and dipped beam
// can overlap, so the nearest source is not always the strongest one.
function illumination(v,p,height){
 const x=p.x-v[0],y=p.y+height-v[1],z=p.z-v[2],d=x*x+y*y+z*z
 const ratio=d/(v[3]*v[3]),kind=v[7]
 if(ratio>=1||d<.01)return 0
 const mu=(v[8]*x+v[9]*y+v[10]*z)/Math.sqrt(d)
 let power=Math.max(v[4],v[5],v[6])*(1-ratio*ratio)**2
 if(kind>2){
   const area=4*v[11]*v[15]
   return power*Math.max(0,mu)*area/(.337*area+d)
 }
 if(kind>0){
   if(mu<=v[11])return 0
   power*=ramp(v[11],v[12],mu)
   if(kind===2){
     const scale=1/(Math.sqrt(d)*mu)
     const across=(x*v[10]-z*v[8])*scale/v[14]
     const vertical=(y*scale-v[9])/v[15]
     power*=Math.pow(2,-.84*across*across-.68*(vertical+.29)**2)
   }
 }
 return power/(d+(kind===2?2.8:.356))
}

// World-space sphere against the light's own frustum, never the camera's.
function touches(v,o){
 const q=o.center,x=q.x-v[0],y=q.y-v[1],z=q.z-v[2],r=o.radius
 if(x*x+y*y+z*z>(v[3]+r)**2)return false
 const d=x*forward.x+y*forward.y+z*forward.z
 return d+r>.07&&Math.abs(x*right.x+y*right.y+z*right.z)<d+right.margin*r&&
   Math.abs(x*up.x+y*up.y+z*up.z)<d+up.margin*r
}
function touchesWall(v,wall){
 if(!touches(v,wall)||holdsLight(wall.b,v))return false
 // A sphere is excessively loose for a long wall. Test the surveyed
 // bounds against the finite light sphere as well.
 const {lo,hi}=wall.b
 const x=Math.max(0,lo[0]-v[0],v[0]-hi[0])
 const y=Math.max(0,lo[1]-v[1],v[1]-hi[1])
 const z=Math.max(0,lo[2]-v[2],v[2]-hi[2])
 return x*x+y*y+z*z<=v[3]*v[3]
}
function writeMatrix(out,i,m){
 out[i]=m[0];out[i+1]=m[4];out[i+2]=m[8];out[i+3]=m[12]
 out[i+4]=m[1];out[i+5]=m[5];out[i+6]=m[9];out[i+7]=m[13]
 out[i+8]=m[2];out[i+9]=m[6];out[i+10]=m[10];out[i+11]=m[14]
}

export class LocalShadowAtlas{
 constructor(device,quality,resources){
   this.device=device;this.resources=resources
   // A depth gather requires a non-filtering sampler. Keep the linear
   // sky sampler and the comparison sampler dedicated to their own uses.
   this.point=device.createSampler({label:'Local depth gather',minFilter:'nearest',magFilter:'nearest',mipmapFilter:'nearest'})
   this.data=new Float32Array(maxLights+slots*stride)
   this.remap=new Uint32Array(this.data.buffer,0,maxLights)
   this.rows=new Float32Array(slots*rowsPerLight*16)
   this.live=new Set();this.meshes=new Map()
   this.casters=new LocalCasters()
   this.ranking=[];this.draws=[];this.serial=0;this.history=new Map()
   this.preciseSlots=new Uint32Array(2)
   this.matrices=new Float32Array(32)
   const module=shader(device,'灯光 / 动态遮挡轮廓',localCasterWGSL)
   this.pipeline=device.createRenderPipeline({
     label:'Local light depth atlas',layout:'auto',
     vertex:{module,entryPoint:'vert',buffers:[
       {arrayStride:12,attributes:[{shaderLocation:0,format:'float32x3',offset:0}]},
       {arrayStride:64,stepMode:'instance',attributes:[0,1,2,3].map(i=>({shaderLocation:i+1,format:'float32x4',offset:i*16}))}
     ]},
     primitive:{topology:'triangle-list',cullMode:'none'},
     depthStencil:{format:'depth32float',depthWriteEnabled:true,depthCompare:'less'}
   })
   this.views=this.buffer('local-views',this.data.byteLength,usage.STORAGE)
   this.instances=this.buffer('local-poses',this.rows.byteLength,usage.VERTEX)
   this.binding=set(device,this.pipeline.getBindGroupLayout(0),[this.views])
   this.capsule=this.geometry(capsuleShape())
   this.box=this.geometry(unitBox)
   this.resize(quality)
 }
 track(type,obj,size,label){
   this.live.add(obj)
   this.resources?.track(type,obj,size,'local-shadow',label)
   return obj
 }
 release(obj){
   if(!this.live.delete(obj))return
   if(this.resources)this.resources.release(obj)
   else obj.destroy()
 }
 buffer(label,bytes,type){
   return this.track('buffer',upload(this.device,label,bytes,type),bytes,label)
 }
 geometry({vertices,indices}){
   const vb=this.buffer('local-hull',vertices.byteLength,usage.VERTEX)
   const ib=this.buffer('local-index',(indices.byteLength+3)&~3,usage.INDEX)
   this.device.queue.writeBuffer(vb,0,vertices)
   if(indices.byteLength%4){
     const aligned=new Uint16Array(indices.length+1)
     aligned.set(indices);this.device.queue.writeBuffer(ib,0,aligned)
   }else this.device.queue.writeBuffer(ib,0,indices)
   return {vb,ib,type:indices.BYTES_PER_ELEMENT===4?'uint32':'uint16',count:indices.length}
 }
 hull(g){
   let item=this.meshes.get(g)
   if(!item){
     item=this.geometry({vertices:g.attributes.position.array,indices:g.index.array})
     this.meshes.set(g,item)
   }
   item.seen=this.serial
   return item
 }
 resize(quality){
   const [grid,size]=profiles[quality]??profiles.medium
   if(this.grid===grid)return
   this.grid=grid;this.size=size
   this.release(this.depth)
   const label='局部灯光 / 透视深度',side=grid*size
   this.depth=this.track('texture',tex(this.device,label,side,side,'depth32float'),side*side*4,label)
   this.view=this.depth.createView()
   this.history.clear()
 }
 attachCharacter(source){
   // Called only by the current frame's character prepare step. Consume
   // once in update so a device reset or wardrobe change cannot reuse a
   // stale packet or its old skinning buffer.
   this.pendingLead=source
 }
 eligible(item){
   const v=item.v,{people,cars,fixed}=this.casters
   putLens(this.data,0,v,this.grid,this.size,1)
   for(const p of people)if(touches(v,p))return true
   for(const c of cars)if(item.owner!==c.sockets&&touches(v,c))return true
   for(const wall of fixed)if(touchesWall(v,wall))return true
   return false
 }
 rank(frame,lights,count,city,pairs,living,world){
   const {eye,axis}=frame,list=this.ranking,u=frame.data
   list.length=0
   if(!frame.history)this.history.clear()
   focus.copy(eye)
   if(axis)focus.addScaledVector(axis,4.9)
   // Centre the working set near the actual receiver, including third
   // person views. Do not drag the light budget to a remote player while
   // using a map or inspection camera.
   if(u?.[195]>0&&(u[192]-eye.x)**2+(u[193]-eye.y)**2+(u[194]-eye.z)**2<13**2){
     focus.set(u[192],u[193]+.74,u[194])
   }
   for(let i=0;i<count;i++){
     const item=lights[i],v=item.v,kind=v[7],range=v[3]
     bound.center.fromArray(v)
     const d=bound.center.distanceToSquared(eye)
     if(d>(24+range)**2)continue
     bound.radius=range+.58
     if(frame.frustum&&!frame.frustum.intersectsSphere(bound))continue
     const watts=Math.max(v[4],v[5],v[6])*(kind>2?4*v[11]*v[15]:1)
     const target=focus.distanceToSquared(bound.center)
     let cone=1
     if(kind>0){
       const f=((focus.x-v[0])*v[8]+(focus.y-v[1])*v[9]+(focus.z-v[2])*v[10])/Math.sqrt(.001+target)
       const cutoff=kind>2?0:v[11]
       cone=.21+.79*clamp((f-cutoff)/(.02+1-cutoff),0,1)
     }
     const influence=cone*clamp(1.2-target/(range*range),0,1)
     const weight=(.14+influence)/(6+target)+.147/(4+d)
     const key=item.key??(v[0]*397+v[1]*137+v[2])
     item.shadowID=i;item.shadowKey=key
     item.shadowScore=weight*Math.sqrt(watts)*(this.history.has(key)?1.086:1)
     list.push(item)
   }
   if(!list.length)return
   this.casters.collect(frame,city,pairs,living,world)
   list.sort(compareScore)
   // Evaluate actual casters before deciding the boundary. An empty lamp
   // must never evict a light that is casting a visible shadow.
   const max=this.grid**2
   let n=0
   for(const item of list){
     if(n>max&&!this.history.has(item.shadowKey))continue
     if(this.eligible(item))list[n++]=item
   }
   list.length=n
   const snap=!frame.history||!this.history.size,step=frame.dt>0?Math.min(1,frame.dt*7.62):1
   const edge=list[max]?.shadowScore??0
   const reserve=this.grid===4?3:this.grid===3?2:1
   for(let i=0;i<n;i++){
     const item=list[i],past=this.history.get(item.shadowKey)
     // Keep dominant lights at full weight. At the budget edge fade by
     // relative irradiance AND rank, with the last few slots available
     // to retiring lamps while their replacements wait to acquire them.
     const main=i<max-reserve
     const tail=!edge||main?0:ramp(max-reserve-1,max,i)*(1-ramp(1,1.54,item.shadowScore/edge))
     const target=i>=max?0:1-.93*tail
     const old=past?.opacity??0
     item.opacity=snap?target:old+clamp(target-old,-step,step)
     item.demand=main?3-i/max:(past?1:0)+item.opacity*.8+(n-i)/n*.15
   }
   if(n>max)list.sort(compareDemand)
 }
 selectLead(){
   const lead=this.lead
   if(!lead||!lead.triangles||lead.triangles>96000||this.grid<3)return
   const subject=this.casters.people.find(p=>p.rig===lead.rig)
   if(!subject||subject.distance>18**2)return
   let first=null,second=null
   const {ranking}=this
   for(let i=0;i<Math.min(this.stats.capacity,ranking.length);i++){
     const item=ranking[i],v=item.v
     if(item.opacity<=0)continue
     const e=Math.max(illumination(v,subject.center,0),illumination(v,subject.center,-.84))
     if(e<.035)continue
     item.leadPower=e*item.opacity*(this.history.get(item.shadowKey)?.exact?1.22:1)
     if(!first||item.leadPower>first.leadPower){second=first;first=item}
     else if(!second||item.leadPower>second.leadPower)second=item
   }
   if(first)first.precise=this.serial
   if(second&&this.grid===4&&2*lead.triangles<=110000&&second.leadPower>.084*first.leadPower){
     second.precise=this.serial
   }
 }
 send(slot,geometry,first){
   if(first===this.rowCount)return
   const i=this.drawCount++,draw=this.draws[i]??(this.draws[i]={})
   draw.slot=slot;draw.mesh=geometry;draw.first=first;draw.count=this.rowCount-first
   this.stats.triangles+=draw.count*geometry.count/3
 }
 append(item,slot,fade){
   const {people,cars,fixed}=this.casters,{rows,stats}=this,v=item.v
   const base=this.rowCount
   putLens(this.data,slot,v,this.grid,this.size,fade)
   let detailed=false
   // One instanced draw for all poses under this light. Resolve each
   // palette once even if the body straddles several pools of light.
   for(const person of people){
     if(!touches(v,person))continue
     if(this.rowCount-base+person.links.length>rowsPerLight-78)break
     if(person.last!==this.serial){person.last=this.serial;stats.people++}
     if(item.precise===this.serial&&person.rig===this.lead.rig){
       detailed=true
       this.preciseSlots[stats.leadLamps]=slot
       writeView(this.matrices,16*stats.leadLamps++,this.data,slot)
       stats.leadTriangles+=this.lead.triangles
       stats.triangles+=this.lead.triangles
       continue
     }
     if(!person.ready)articulate(person)
     rows.set(person.shape,this.rowCount*16)
     for(let j=0;j<person.links.length;j++)rows[16*(this.rowCount++)+12]=slot
     stats.limbs+=person.links.length
   }
   this.send(slot,this.capsule,base)
   for(const car of cars){
     if(item.owner===car.sockets||!touches(v,car))continue
     if(this.rowCount-base>=rowsPerLight-52)break
     const first=this.rowCount++,i=16*first
     writeMatrix(rows,i,car.mesh.matrixWorld.elements)
     rows[i+12]=slot;rows[i+13]=0
     this.send(slot,this.hull(car.mesh.geometry),first)
     stats.vehicleCasts++
   }
   const start=this.rowCount
   for(const wall of fixed){
     if(!touchesWall(v,wall))continue
     if(this.rowCount-base>=rowsPerLight)break
     rows.set(wall.shape,16*this.rowCount)
     rows[16*(this.rowCount++)+12]=slot
   }
   stats.staticCasts+=this.rowCount-start
   this.send(slot,this.box,start)
   return detailed||this.rowCount!==base
 }
 update(frame,city,pairs,living,world,lights,count){
   const enabled=!frame.lite&&!!frame.settings.shadows&&frame.settings.localShadows!==false
   const stats=this.stats={enabled,maps:0,capacity:this.grid**2,resolution:this.size,
     atlasBytes:(this.grid*this.size)**2*4,people:0,limbs:0,vehicleCasts:0,staticCasts:0,
     headlamps:0,road:0,area:0,points:0,draws:0,triangles:0,leadLamps:0,leadTriangles:0}
   this.lead=this.pendingLead
   this.pendingLead=null
   this.drawCount=this.rowCount=0
   this.serial++
   if(!(this.serial%90)){
     for(const [g,h] of this.meshes)if(this.serial-h.seen>180){
       this.release(h.vb);this.release(h.ib);this.meshes.delete(g)
     }
   }
   if(enabled&&count)this.rank(frame,lights,count,city,pairs,living,world)
   else this.ranking.length=0
   this.remap.fill(0)
   if(this.ranking.length){
     this.selectLead()
     const max=stats.capacity
     for(let i=0;i<this.ranking.length&&stats.maps<max;i++){
       const item=this.ranking[i],key=item.shadowKey
       if(item.opacity<=0||!this.append(item,stats.maps,item.opacity))continue
       const record=this.history.get(key)??{}
       record.opacity=item.opacity;record.seen=this.serial;record.exact=item.precise===this.serial
       this.history.set(key,record)
       this.remap[item.shadowID]=++stats.maps
       const kind=item.v[7]
       if(kind===1)stats.road++
       else if(kind===2)stats.headlamps++
       else if(kind>2)stats.area++
       else stats.points++
     }
   }
   for(const [key,item] of this.history)if(item.seen!==this.serial)this.history.delete(key)
   if(stats.maps||this.uploaded){
     this.device.queue.writeBuffer(this.views,0,this.data,0,maxLights+stride*stats.maps)
   }
   this.uploaded=stats.maps
   if(this.rowCount)this.device.queue.writeBuffer(this.instances,0,this.rows,0,16*this.rowCount)
   if(stats.leadLamps)this.lead.matrices(this.matrices)
   stats.draws=this.drawCount+stats.leadLamps*(this.lead?.draws??0)
   return stats
 }
 encode(encoder,timer){
   if(!this.stats?.draws)return
   const p=encoder.beginRenderPass({label:'Local lights / articulated shadows',colorAttachments:[],
     depthStencilAttachment:passDepth(this.view,1),timestampWrites:timer?.stamp('localShadow')})
   p.setPipeline(this.pipeline)
   p.setBindGroup(0,this.binding)
   p.setVertexBuffer(1,this.instances)
   let lastSlot=-1,lastMesh=null
   for(let i=0;i<this.drawCount;i++){
     const {slot,mesh,first,count}=this.draws[i]
     if(lastSlot!==slot){
       const s=this.size,x=(slot%this.grid)*s,y=Math.floor(slot/this.grid)*s
       p.setViewport(x,y,s,s,0,1);p.setScissorRect(x,y,s,s)
       lastSlot=slot
     }
     if(mesh!==lastMesh){
       p.setVertexBuffer(0,mesh.vb);p.setIndexBuffer(mesh.ib,mesh.type)
       lastMesh=mesh
     }
     p.drawIndexed(mesh.count,count,0,0,first)
   }
   for(let i=0;i<this.stats.leadLamps;i++){
     const s=this.size,slot=this.preciseSlots[i],x=(slot%this.grid)*s,y=Math.floor(slot/this.grid)*s
     p.setViewport(x,y,s,s,0,1);p.setScissorRect(x,y,s,s)
     this.lead.draw(p,i)
   }
   p.end()
 }
 dispose(){
   for(const obj of this.live)this.release(obj)
   this.pendingLead=this.lead=null
   this.meshes.clear();this.history.clear();this.draws.length=0
 }
}
