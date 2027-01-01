import {contactCode} from './contact-binary.js'

// Bake immutable skin data by the exact ordered set of contributing joints.
// Spatially adjacent pairs then run in SIMD without fetching bone indices at
// every point. Blending order is part of the authoring contract.
export function bakeContactCloud(rows){
 const groups=new Map(),bones=new Map(),tiles=[]
 let pairs=0
 for(const row of rows){
   const [x,y,z,weights]=row
   if(!Number.isFinite(x+y+z))throw RangeError('Invalid contact position')
   const keys=Object.keys(weights).filter(k=>weights[k]>1e-7)
   if(!keys.length||keys.length>4||keys.some(k=>!Number.isFinite(weights[k])))throw RangeError('Invalid skin weights')
   const ids=keys.map(k=>{
     if(!bones.has(k))bones.set(k,bones.size)
     return bones.get(k)
   })
   const code=ids.join(',')
   if(!groups.has(code))groups.set(code,{ids,keys,points:[]})
   groups.get(code).points.push(row)
 }
 for(const {ids,keys,points} of groups.values()){
   points.sort((a,b)=>Math.floor(a[1]*18)-Math.floor(b[1]*18)||a[2]-b[2])
   for(let i=0;i<points.length;i+=16){
     const block=points.slice(i,i+16)
     if(block.length&1)block.push(block[block.length-1])
     tiles.push({ids,keys,block,first:pairs})
     pairs+=ids.length*block.length/2
   }
 }
 return {count:rows.length,bones:[...bones.keys()],pairs,tiles}
}

// The arena grows only when a new high-water mark is reached. Fitted
// offsets remain resident. No typed view into a growable memory escapes.
let kernel,high=0,f64,u32
const free=[]
const limbPrograms=new WeakMap()
function allocate(bytes){
 if(!kernel){
   const bytes=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(contactCode):
     Uint8Array.from(atob(contactCode),ch=>ch.charCodeAt(0))
   kernel=new WebAssembly.Instance(new WebAssembly.Module(bytes),{math:Math}).exports
   high=kernel.base()
 }
 for(let i=0;i<free.length;i++){
   const item=free[i]
   if(item.bytes<bytes)continue
   const at=item.at
   item.at+=bytes;item.bytes-=bytes
   if(!item.bytes)free.splice(i,1)
   return at
 }
 const {memory}=kernel
 const at=high,end=at+bytes
 if(end>memory.buffer.byteLength)memory.grow(Math.ceil((end-memory.buffer.byteLength)/65536))
 if(f64?.buffer!==memory.buffer){
   f64=new Float64Array(memory.buffer)
   u32=new Uint32Array(memory.buffer)
 }
 high=end
 return at
}
function release(at,bytes){
 if(at+bytes===high)high=at
 else{
   free.push({at,bytes})
   free.sort((a,b)=>a.at-b.at)
 }
 for(let i=free.length-1;i>=0;i--){
   const a=free[i],b=free[i+1]
   if(a.at+a.bytes===high){high=a.at;free.pop()}
   else if(b&&a.at+a.bytes===b.at){a.bytes+=b.bytes;free.splice(i+1,1)}
 }
}
// Each record uses eight doubles [px,py,pz,unused,qx,qy,qz,qw]. Local
// records resolve in parent order. Output views stay valid across arena
// growth, including synchronous construction of another skeleton.
export function compilePosePalette(layout,storage,chains=[]){
 const count=layout.length
 if(!Number.isSafeInteger(count)||count<1||count>65535)throw RangeError('Invalid skeleton size')
 if(storage&&(!(storage instanceof Float64Array)||storage.length!==count*8))throw RangeError('Invalid pose storage')
 if(!Array.isArray(chains)||chains.length>count/10)throw RangeError('Invalid chain count')
 const bytes=count*(80+64+64)+chains.length*400,base=allocate(bytes),frame=base+80*count,skin=frame+64*count
 const program=skin+64*count,control=program+352*chains.length
 const dependencies=[],constraints=new Float64Array(chains.length*6)
 const transforms=storage??new Float64Array(count*8),palette=new Float32Array(count*16)
 let active=true,scratch,packed,tracking
 try{
   for(let i=0;i<count;i++){
     const {parent,offset,inverse,mode='absolute'}=layout[i]
     const type=mode==='absolute'?0:mode==='local'?1:mode==='inherit'?2:-1
     if(type<0||!Number.isInteger(parent)||parent>=i||parent< -1||type&&parent===-1)
       throw RangeError('Invalid parent or channel mode at joint '+i)
     if(inverse.length!==16||inverse[15]!==1||inverse[1]||inverse[2]||inverse[3]||inverse[4]||
        inverse[6]||inverse[7]||inverse[8]||inverse[9]||inverse[11])throw RangeError('Expected a diagonal inverse bind')
     const p=(base>>3)+10*i
     f64[p]=offset.x;f64[p+1]=offset.y;f64[p+2]=offset.z
     u32[2*p+6]=parent;u32[2*p+7]=type
     f64[p+4]=inverse[0];f64[p+5]=inverse[5];f64[p+6]=inverse[10]
     f64[p+7]=inverse[12];f64[p+8]=inverse[13];f64[p+9]=inverse[14]
     for(let j=0;j<10;j++)if(j!==3&&!Number.isFinite(f64[p+j]))throw RangeError('Non-finite bind')
     if(!storage)transforms[8*i+7]=1
   }
   const seen=new Set()
   for(let k=0;k<chains.length;k++){
      const row=chains[k],cloud=limbPrograms.get(row.contact)
      if(!cloud||cloud.ids.length>15||!cloud.live()||row.joints.length!==10)throw RangeError('Invalid contact link')
      dependencies.push(cloud)
      for(const id of row.joints){
        if(!Number.isInteger(id)||id<0||id>=count||seen.has(id)||layout[id].mode&&layout[id].mode!=='absolute')
          throw RangeError('Invalid articulated joint')
        seen.add(id)
      }
      for(const id of cloud.ids)if(!Number.isInteger(id)||id<0||id>=count)throw RangeError('Invalid contact source')
      const ptr=program+352*k
      u32.set([...row.joints,cloud.ids.length,cloud.total,cloud.start,cloud.tags,cloud.stream,cloud.field,cloud.base,...cloud.ids],ptr>>2)
      const q=o=>[o.x,o.y,o.z,o.w],a=row.axis
      const values=[row.lengthA,row.lengthB,row.floor,cloud.side,...q(row.spinA),...q(row.spinB),
        ...q(row.rayA),...q(row.rayB),a.x,a.y,a.z,row.twistGain,row.twistLimit,row.initialLimit,row.unwrapLimit,0]
      if(values.some(v=>!Number.isFinite(v))||row.lengthA<=0||row.lengthB<=0)throw RangeError('Invalid chain calibration')
      f64.set(values,(ptr>>3)+16)
      constraints[6*k+5]=1
   }
 }catch(error){release(base,bytes);throw error}
 function solve(articulated=false){
   if(!active)throw Error('Disposed pose stream')
   if(scratch?.buffer!==f64.buffer){
      scratch=new Float64Array(f64.buffer,frame,count*8)
      packed=new Float32Array(f64.buffer,skin,count*16)
      tracking=new Float64Array(f64.buffer,control,constraints.length)
   }
   scratch.set(transforms)
   if(articulated){
     for(let i=0;i<dependencies.length;i++)if(!dependencies[i].live())throw Error('Disposed limb binding')
     tracking.set(constraints)
     kernel.articulate(base,count,frame,skin,program,dependencies.length,control)
     constraints.set(tracking)
   }else kernel.palette(base,count,frame,skin)
   transforms.set(scratch)
   palette.set(packed)
   return palette
 }
 function dispose(){
   if(!active)return
   active=false;release(base,bytes)
 }
 return {count,bytes,transforms,palette,constraints,solve,dispose}
}
const to16=n=>Math.ceil(n/16)*16
// Bind references once per chain. All transient data belongs to the arena,
// including the prior support frame used by the velocity limits.
export function bindReach({
 shoulder,priorShoulder,priorElbow,priorWrist,target,pole,elbow,upper,fore,spinA,spinB,
 lengths,range,turnRate,bendRate,poleRate,jointRate,anchorHeight,liveHeight
}){
 const args=[...lengths,...range,turnRate,bendRate,poleRate,jointRate,anchorHeight,liveHeight]
 if(lengths.length!==2||range.length!==2||args.some(n=>!Number.isFinite(n))||
    lengths.some(n=>n<=0)||range[0]<=0||range[1]<=range[0]||args.slice(4,8).some(n=>n<0))
    throw RangeError('Invalid reach calibration')
 const start=allocate(400),k=start>>3
 f64.set([spinA.x,spinA.y,spinA.z,spinA.w,spinB.x,spinB.y,spinB.z,spinB.w],k+21)
 f64.set(args,k+39)
 let active=true
 function solve(dt,wristSpeed){
   if(!active||!(dt>=0&&wristSpeed>=0))throw RangeError('Inactive or invalid reach solve')
   const a=f64
   a[k]=shoulder.x;a[k+1]=shoulder.y;a[k+2]=shoulder.z
   a[k+3]=priorShoulder.x;a[k+4]=priorShoulder.y;a[k+5]=priorShoulder.z
   a[k+6]=priorElbow.x;a[k+7]=priorElbow.y;a[k+8]=priorElbow.z
   a[k+9]=priorWrist.x;a[k+10]=priorWrist.y;a[k+11]=priorWrist.z
   a[k+12]=target.x;a[k+13]=target.y;a[k+14]=target.z
   a[k+15]=pole.x;a[k+16]=pole.y;a[k+17]=pole.z
   a[k+37]=dt;a[k+38]=wristSpeed
   kernel.reach(start)
   target.set(a[k+12],a[k+13],a[k+14])
   elbow.set(a[k+18],a[k+19],a[k+20])
   upper.set(a[k+29],a[k+30],a[k+31],a[k+32])
   fore.set(a[k+33],a[k+34],a[k+35],a[k+36])
   return elbow
 }
 function dispose(){if(active){active=false;release(start,400)}}
 return {solve,dispose}
}
export function bindContactCloud(chart,bind,capacity=7){
 if(!Number.isSafeInteger(capacity)||capacity<1||capacity>1024)throw RangeError('Invalid probe capacity')
 const {bones,tiles,pairs}=chart
 const refs=bones.map(bind)
 for(const ref of refs){
   if(ref.matrix.length!==16||!Number.isFinite(ref.origin.x+ref.origin.y+ref.origin.z)||
      (ref.scale&&(!Number.isFinite(ref.scale[0]+ref.scale[1]+ref.scale[2]))))throw RangeError('Invalid contact joint')
 }
 const matrices=refs.map(r=>r.matrix)
 const total=tiles.length,bytes=to16(matrices.length*128+total*(32+432)+pairs*64+capacity*40)+352
 const start=allocate(bytes),tags=start+128*matrices.length,stream=tags+total*32,field=stream+pairs*64
 const probes=field+432*total,output=probes+capacity*32
 let live=true,projected=false,limbBound=false
 const result=new Float64Array(capacity)
 try{
   for(let k=0;k<total;k++){
     const {ids,keys,block,first}=tiles[k]
     const ptr=(tags>>2)+k*8
     u32[ptr]=first;u32[ptr+1]=block.length/2;u32[ptr+2]=ids.length
     for(let j=0;j<4;j++)u32[ptr+3+j]=ids[j]??0
     let pos=(stream>>3)+first*8
     for(let i=0;i<block.length;i+=2){
       const a=block[i],b=block[i+1]
       for(let j=0;j<ids.length;j++,pos+=8){
         const {origin,scale}=refs[ids[j]]
         const x=scale?.[0]??1,y=scale?.[1]??1,z=scale?.[2]??1
         f64[pos]=(a[0]-origin.x)*x;f64[pos+1]=(b[0]-origin.x)*x
         f64[pos+2]=(a[1]-origin.y)*y;f64[pos+3]=(b[1]-origin.y)*y
         f64[pos+4]=(a[2]-origin.z)*z;f64[pos+5]=(b[2]-origin.z)*z
         f64[pos+6]=a[3][keys[j]];f64[pos+7]=b[3][keys[j]]
       }
     }
   }
 }catch(error){release(start,bytes);throw error}
 function deform(side=1){
   if(!live||!(side===1||side===-1))throw RangeError('Invalid contact projection')
   for(let i=0;i<matrices.length;i++)f64.set(matrices[i],(start>>3)+i*16)
   kernel.deform(tags,total,start,stream,side,field)
   projected=true
 }
 // probes are contiguous x,y,z,r quads in projected coordinates. A query
 // returns the largest signed X displacement for each sphere.
 function query(spheres,floor=0){
   if(!live||!projected||spheres.length!==4*capacity)throw RangeError('Invalid contact query')
   f64.set(spheres,probes>>3)
   kernel.contacts(field,total,probes,capacity,output,floor)
   for(let i=0;i<capacity;i++)result[i]=f64[(output>>3)+i]
   return result
 }
 function bindLimb({side,upper,fore,reach,lengths,radii,forearm,extension,influence,span,slack=0}){
   if(!live||limbBound||!(side===1||side===-1))throw RangeError('Invalid or already bound contact limb')
   const record=[upper.x,upper.y,upper.z,fore.x,fore.y,fore.z,reach.x,reach.y,reach.z,
     ...lengths,...radii,...forearm,...extension,...influence,...span,slack]
   if(record.length!==29||record.some(v=>!Number.isFinite(v))||lengths.length!==2||radii.length!==7||
      forearm.length!==3||extension.length!==2||influence.length!==3||span.length!==2||
      lengths.some(x=>x<=0)||radii.some(x=>x<0)||influence[2]<=0)throw RangeError('Invalid contact stations')
   const base=start+bytes-352,k=(base>>3)+29
   f64.set(record,base>>3)
   limbBound=true
   function project(shoulder,ax,fy,hand,freedom){
     if(!live)throw Error('Disposed contact field')
     for(let i=0;i<matrices.length;i++)f64.set(matrices[i],(start>>3)+i*16)
     const a=f64
     a[k]=shoulder.x;a[k+1]=shoulder.y;a[k+2]=shoulder.z
     a[k+3]=ax.x;a[k+4]=ax.y;a[k+5]=ax.z;a[k+6]=ax.w
     a[k+7]=fy.x;a[k+8]=fy.y;a[k+9]=fy.z;a[k+10]=fy.w
     a[k+11]=hand.x;a[k+12]=hand.y;a[k+13]=hand.z;a[k+14]=hand.w
     kernel.clearLimb(tags,total,start,stream,side,field,base,freedom)
     ax.set(a[k+3],a[k+4],a[k+5],a[k+6])
     fy.set(a[k+7],a[k+8],a[k+9],a[k+10])
     projected=true
   }
   limbPrograms.set(project,{start,tags,stream,field,base,total,side,ids:refs.map(r=>r.index),live:()=>live})
   return project
 }
 function dispose(){
   if(!live)return
   live=false;release(start,bytes)
 }
 return {count:chart.count,bytes,deform,query,bindLimb,dispose}
}
