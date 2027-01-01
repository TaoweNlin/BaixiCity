// Static artwork is unpacked once per requested model. Only the two rigid
// transforms and a small appearance uniform change during play.
import {Box3,BufferAttribute,BufferGeometry,DataTexture,Group,Mesh,
  MeshStandardMaterial,Quaternion,Sphere,Vector3} from 'three'
import {sections} from './clearance.js'
import {masters,grain,paints} from './bank/masters.js'

// Side-art landmarks. Signed art-to-actor scale also accounts for the
// reversed orientation of the compact prop. Every child has +Z forward.
const sockets={
 // [scale, grip, shoulder, support, end, magazine, rim, side emblem]
 '02':[.00043,[758,472],[109,280],[1470,393],[2114,299],[1145,532],[1107,435],[913,235,72]],
 '08':[.00038,[827,704],[103,539],[1698,546],[2622,462],[1325,754],[1300,606],[1215,455,70]],
 '09':[.000336,[925,582],[101,448],[1839,433],[3052,338],[1416,680],[1364,465],[1280,314,83]],
 '36':[.00048,[735,685],[107,605],[1350,621],[2605,542],[1021,683],[1021,653],[965,523,47]],
 '41':[-.00016,[1060,648],[1298,390],[920,755],[66,267],[1141,963],[1120,934],[677,223,109]]
}
const clamp=t=>Math.max(0,Math.min(1,t))

// Existing native opaque G-buffer, depth, velocity, tide and shadow passes.
// The finish stream is a flat palette selector (no mixed faces). The atlas
// carries pigment, roughness and tangent XY at the original texel density.
const wgsl=/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let key=u32(round(i.finish.x));
 let tile=key&7u;
 let col=i32(key>>3u);
 let hi=textureLoad(tex0,vec2i(col,0),0);
 let lo=textureLoad(tex0,vec2i(col,1),0);
 let paint=(hi*256.+lo)/257.;
 let a=vec2f(f32(tile&3u),f32(tile>>2u));
 let u=i.uv*4.;
 let du=dpdx(u);let dv=dpdy(u);
 let stepUV=vec2f(.125,.25);
 let texel=textureSampleGrad(tex0,edge,(a*2.+.5+fract(u))*stepUV,du*stepUV,dv*stepUV);
 // A neutral, prefiltered response beyond the padded mip footprint.
 let level=max(dot(du,du),dot(dv,dv));
 let neutral=vec4f(.93725,.85490,.5,.5);
 let t=select(vec4f(1.,1.,.5,.5),mix(texel,neutral,smoothstep(.016,.32,level)),tile!=0u);
 let X=dpdx(i.world);let Y=dpdy(i.world);
 let tangent=cross(Y,s.normal);let bitangent=cross(s.normal,X);
 let tx=tangent*du.x+bitangent*dv.x;let ty=tangent*du.y+bitangent*dv.y;
 let norm=inverseSqrt(max(1.e-19,max(dot(tx,tx),dot(ty,ty))));
 let h=(2.*t.zw-1.)*paint.z;
 s.normal=normalize(s.normal+(tx*h.x-ty*h.y)*norm);
 s.metallic=paint.y;
 s.roughness=clamp(paint.x*t.y,.069,1.);
 s.alpha=1.;
 s.ao=pow(max(.001,i.vertexColor.a),1.42);
 s.emission=s.albedo*(paint.w*2.);
 s.albedo*=pow(max(.01,t.x),2.2);
 // Flash reflection and a much slower thermal decay on the metal at
 // the actual muzzle. Both stay on the mesh in a moving close-up.
 let h0=mat.extra[1];
 let front=h0.x-i.local.z;
 let axial=1.-smoothstep(.012,.149,abs(front));
 let radius=length(i.local.xy-vec2f(0.,h0.y));
 let vent=axial*(1.-smoothstep(.019,.058,radius));
 let catchLight=.14+.86*pow(max(.0,1.-abs(dot(s.normal,normalize(frame.eye.xyz-i.world)))),2.);
 s.emission+=vec3f(1.,.284,.042)*(vent*(h0.z*.42+h0.w*h0.w*.127)*catchLight);
 // A local-space scan with a narrow cyan edge, fixed to the triangles even
 // while the arm and camera move. No transparent pass or duplicate shell.
 let q=mat.extra[0];
 if(q.x<1.){
    let p=floor(i.local*vec3f(162.,147.,164.));
    let salt=hashScalar(p.yz+p.xx*vec2f(.193,.417));
    let sweep=(i.local.z-q.y)*q.z;
    let gap=q.x*1.20-.10-sweep+(salt-.5)*.113;
    s.alpha=step(0.,gap);
    let band=1.-smoothstep(.0,.130,gap);
    let line=1.-smoothstep(.0,.025,gap);
    s.emission+=vec3f(.071,.709,1.)*(band*(.28+.57*salt)+line*.88);
 }
 return s;
}
`

async function inflate(encoded){
 const bytes=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(encoded):legacyBytes(encoded)
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
 return new Uint8Array(await new Response(stream).arrayBuffer())
}
function legacyBytes(text){
 const raw=atob(text),a=new Uint8Array(raw.length)
 for(let i=0;i<a.length;i++)a[i]=raw.charCodeAt(i)
 return a
}

// Give input/animation a turn while preparing a previously unseen prop.
// A warm load only looks up a cached promise and bypasses these slices.
function decodeBudget(){
 let since=performance.now()
 return async()=>{
   if(performance.now()-since<2.6)return
   if(globalThis.scheduler?.yield)await globalThis.scheduler.yield()
   else await new Promise(done=>setTimeout(done,0))
   since=performance.now()
 }
}

// A 4 x 2 bank with a half-period wrap border on each side. The unused
// plain cell stores the precise roughness, metal, relief and emission lookup.
async function textureBank(){
 const src=await inflate(grain),dst=new Uint8Array(1024*512*4)
 const pause=decodeBudget()
 for(let k=1;k<8;k++){
   const ox=(k&3)*256,oy=(k>>2)*256,src0=(k-1)*65536
   for(let y=0;y<256;y++){
     const srcY=src0+((y+64)&127)*128
     let o=((oy+y)*1024+ox)*4
     for(let x=0;x<256;x++){
       const at=srcY+((x+64)&127)
       dst[o++]=src[at];dst[o++]=src[at+16384];dst[o++]=src[at+32768];dst[o++]=src[at+49152]
     }
   }
   await pause()
 }
 for(let i=0;i<paints.length;i++)for(let k=0;k<4;k++){
   const q=Math.round(65535*paints[i][k]*(k===3?.5:1))
   dst[i*4+k]=q>>>8;dst[i*4+k+4096]=q&255
 }
 const map=new DataTexture(dst,1024,512)
 map.name='青岚 / 纤维·金属·皮革'
 map.generateMipmaps=true
 map.needsUpdate=true
 return map
}

// Signed deltas use two byte planes. The first reference into each rigid
// batch has its own predictor and all source winding is retained.
function indices(bytes,start,length,vertices){
 const out=vertices<65536?new Uint16Array(length):new Uint32Array(length)
 let ref=0
 for(let i=0;i<length;i++){
   const d=(bytes[start+i]|(bytes[start+i+length]<<8))<<16>>16
   out[i]=ref+=d
 }
 return out
}
async function unpack(id,bytes){
 const pause=decodeBudget()
 const m=masters[id],n=m.vertices,[v0,i0]=m.sizes
 const [scale,grip]=sockets[id],sign=Math.sign(scale),dim=Math.abs(scale)
 const dx=(m.width*.5-grip[0])*scale,dy=(grip[1]-m.height*.5)*dim
 const a=dim*m.width*.25,b=a*sign
 const p=new Float32Array(n*3),normal=new Int8Array(n*3),uv=new Float32Array(n*2)
 const color=new Uint16Array(n*4),finish=new Uint16Array(n)
 let start=0
 // Decode exact float32 bits per axis. Every seam shares the same source
 // coordinates as its matching corner, including the negative zero cases.
 for(let axis=0;axis<3;axis++){
   const count=m.axes[axis],bits=new Uint32Array(count)
   const values=new Float32Array(bits.buffer)
   let prev=0
   for(let i=0;i<count;i++){
     const j=start+i
     bits[i]=prev+=bytes[j]|bytes[j+count]<<8|bytes[j+2*count]<<16|bytes[j+3*count]<<24
   }
   start+=count*4
   let ref=0
   for(let i=0;i<n;i++){
      const j=start+i
      ref=(ref+bytes[j]+(bytes[j+n]<<8))&65535
      p[3*i+axis]=values[ref]
   }
   start+=2*n
   await pause()
 }
 const sn=new Int8Array(bytes.buffer,bytes.byteOffset+start,4*n)
 const palette=m.paints.map(([r,g,b,tag,period])=>[Math.round(r*65535),Math.round(g*65535),Math.round(b*65535),tag,1/period])
 let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity
 const boxes=[]
 const bounds=()=>new Box3(new Vector3(minX,minY,minZ),new Vector3(maxX,maxY,maxZ))
 // Keep the tight conversion loop synchronous inside each slice.
 function corners(first,end){
   for(let i=first;i<end;i++){
     const j=i*3,x=p[j],y=p[j+1],z=p[j+2]
     const paint=palette[bytes[start+4*n+i]],chart=bytes[start+5*n+i]
     uv[2*i]=(chart===0?-z:x)*paint[4]
     uv[2*i+1]=1-(chart===2?-z:y)*paint[4]
     const X=p[j]=-z*b,Y=p[j+1]=y*a+dy,Z=p[j+2]=x*b+dx
     minX=Math.min(X,minX);minY=Math.min(Y,minY);minZ=Math.min(Z,minZ)
     maxX=Math.max(X,maxX);maxY=Math.max(Y,maxY);maxZ=Math.max(Z,maxZ)
     normal[j]=-sn[2*n+i]*sign;normal[j+1]=sn[n+i];normal[j+2]=sn[i]*sign
     color[4*i]=paint[0];color[4*i+1]=paint[1];color[4*i+2]=paint[2]
     color[4*i+3]=Math.round(sn[3*n+i]*(65535/127))
     finish[i]=paint[3]
     if(i===v0-1){
       boxes.push(bounds())
       minX=minY=minZ=Infinity;maxX=maxY=maxZ=-Infinity
     }
   }
 }
 for(let i=0;i<n;i+=8192){
   corners(i,Math.min(n,i+8192))
   await pause()
 }
 boxes.push(bounds())
 start+=6*n
 if(bytes.length!==start+m.indices*2)throw Error('青岚外观包损坏 '+id)
 function geometry(offset,vcount,indexOffset,indexCount,section){
   const g=new BufferGeometry()
   const add=(key,src,k,norm=false)=>g.setAttribute(key,new BufferAttribute(
     src.subarray(offset*k,(offset+vcount)*k),k,norm))
   add('position',p,3);add('normal',normal,3,true);add('color',color,4,true);add('uv',uv,2);add('finish',finish,1)
   g.setIndex(new BufferAttribute(indices(bytes,start+indexOffset*2,indexCount,vcount),1))
   g.name='青岚 / '+id+(section?' / Magazine':' / Body')
   g.boundingBox=boxes[section]
   g.boundingSphere=boxes[section].getBoundingSphere(new Sphere())
   const parts=section?m.parts.slice(-1):m.parts.slice(0,-1)
   let v=0,j=0
   g.userData.parts=parts.map(([name,nv,ni])=>{
     const obj={name,vertex:v,vertices:nv,start:j,count:ni}
     g.addGroup(j,ni,0)
     j+=ni;v+=nv
     return obj
   })
   return g
 }
 const body=geometry(0,v0,0,i0,0)
 const mag=geometry(v0,n-v0,i0,m.indices-i0,1)
 return {body,mag}
}

// 41 was modelled with a separate heel emblem. During the hand-off a
// small, glowing faceted insert travels with that emblem. It is invisible
// on the assembled prop so its original silhouette and all 77 source parts
// are left untouched.
function nightToken(origin,material){
 const palette=masters['41'].paints
 const dark=palette[11],silver=palette[13]
 const glow=palette.find(q=>paints[q[3]>>3][3]>1)||silver
 const pos=[],colors=[],tags=[],uv=[]
 function face(paint,...vertices){
   for(const v of vertices){
     pos.push(...v);colors.push(paint[0],paint[1],paint[2],1)
     tags.push(paint[3]);uv.push((v[0]+v[2])*6,v[1]*6)
   }
 }
 const contour=[[-.72,-1],[.72,-1],[1,-.75],[1,.75],[.72,1],[-.72,1],[-1,.75],[-1,-.75]]
 let prev
 for(const [y,w,paint] of [[.003,1,dark],[.009,1,dark],[.012,.92,silver],[.015,.92,glow],
   [.018,.95,dark],[.052,.95,dark],[.054,.95,silver],[.058,.89,glow],[.060,.725,dark]]){
   const center=[origin.x,origin.y+y,origin.z+y*.22]
   const ring=contour.map(([x,z])=>[center[0]+x*.011*w,center[1],center[2]+z*.018*w])
   for(let k=0;k<8;k++){
     const j=(k+1)&7
     if(prev)face(paint,prev[k],ring[k],ring[j],prev[k],ring[j],prev[j])
     else face(dark,center,ring[k],ring[j])
     if(y===.060)face(dark,center,ring[j],ring[k])
   }
   prev=ring
 }
 const g=new BufferGeometry()
 for(const [key,values,count] of [['position',pos,3],['uv',uv,2],['color',colors,4],['finish',tags,1]])
   g.setAttribute(key,new BufferAttribute(new Float32Array(values),count))
 g.computeVertexNormals();g.computeBoundingSphere()
 const mesh=new Mesh(g,material)
 mesh.name='夜泊 / 光签';mesh.visible=false;mesh.receiveShadow=true
 return mesh
}

function assemble(id,data,material){
 const [s,grip,stock,support,muzzle,magazine,magSocket,casing]=sockets[id]
 const marker=([x,y,d=0])=>new Vector3(-Math.abs(s)*d,(grip[1]-y)*Math.abs(s),(x-grip[0])*s)
 const root=new Group(),body=new Mesh(data.body,material),mag=new Mesh(data.mag,material)
 root.name='青岚 / '+id
 body.name='Body';mag.name='Magazine'
 for(const obj of [body,mag]){
   obj.castShadow=true;obj.receiveShadow=true
   root.add(obj)
 }
 const range=data.body.boundingBox.clone().union(data.mag.boundingBox)
 const centre=marker(magazine),token=id==='41'?nightToken(centre,material):null
 if(token)mag.add(token)
 // Keep the magazine and receiver in separate sections to preserve
 // negative space around the trigger guard.
 const shell=Float32Array.of(...sections(data.body),...sections(data.mag))
 return {id,root,body,mag,token,shell,stock:marker(stock),support:marker(support),muzzle:marker(muzzle),
    magazine:centre,magSocket:marker(magSocket),casing:marker(casing),range}
}

export function makeProps(hero){
 const root=new Group(),cache=new Map()
 root.name='青岚 / 数字装备'
 root.visible=false
 hero.root.add(root)
 const mat=new MeshStandardMaterial({vertexColors:true})
 mat.name='青岚 / 烤蓝与纤维'
 const sweep=new Float32Array([1,0,1,0,0,0,0,0])
 const pass=mat.userData.zxProgram={id:'qinglan.props',wgsl,textures:[],
    dynamic(data){data.set(sweep,16)}}
 const inverse=new Quaternion(),pivot=new Vector3()
 const prepared=new Map()
 let bank,current=null,serial=0,disposed=false
 function preload(id){
   if(disposed||!Object.hasOwn(sockets,id))return Promise.reject(Error('未找到青岚装备 '+id))
   let task=cache.get(id)
   if(!task){
     bank??=textureBank().then(map=>pass.textures[0]=map).catch(e=>{bank=null;throw e})
     task=Promise.all([inflate(masters[id].data),bank])
       .then(([bytes])=>unpack(id,bytes))
       .then(data=>assemble(id,data,mat))
       .then(prop=>{if(!disposed)prepared.set(id,prop);return prop})
       .catch(e=>{cache.delete(id);throw e})
     cache.set(id,task)
   }
   return task
 }
 function reset(prop){
   prop.mag.position.set(0,0,0);prop.mag.quaternion.identity()
   if(prop.token)prop.token.visible=false
 }
 function calibrate(prop){
    sweep[0]=1;sweep[1]=prop.range.min.z;sweep[2]=1/(prop.range.max.z-sweep[1])
    sweep[4]=prop.muzzle.z;sweep[5]=prop.muzzle.y;sweep[6]=0;sweep[7]=0
 }
 // A training session borrows the cached asset synchronously. The
 // live loadout, its pending swap token and magazine never change.
 function preview(prop){
   const last=current,visible=last?.root.visible,common=prop===last
   const saved=sweep.slice(),object=prop.root
   const position=object.position.clone(),rotation=object.quaternion.clone()
   const mag=prop.mag.position.clone(),orientation=prop.mag.quaternion.clone(),was=object.visible
   if(!common){
      if(last)last.root.visible=false
      root.add(object)
   }
   calibrate(prop)
   let done=false
   return {
     draw(state){if(!done)tick(state,prop)},
     dispose(){
       if(done)return
       done=true
       if(!common)root.remove(object)
       object.position.copy(position);object.quaternion.copy(rotation);object.visible=was
       prop.mag.position.copy(mag);prop.mag.quaternion.copy(orientation)
       if(last)last.root.visible=visible
       sweep.set(saved)
     }
   }
 }
 function install(prop,version){
   if(!disposed&&version===serial){
     if(current!==prop){
       if(current)root.remove(current.root)
       root.add(prop.root)
       current=prop
     }
     reset(prop);prop.root.visible=true
     calibrate(prop)
   }
   return prop
 }
 function claim(id){
   // Swapping an already issued gun happens on the exact stow tick.
   const prop=prepared.get(id)
   return prop&&!disposed?install(prop,++serial):null
 }
 async function show(id){
   const version=++serial
   return install(await preload(id),version)
 }
 function hide(){
   serial++;root.visible=false
   if(current)reset(current)
 }
 function tick(state,p=current){
   if(!p)return
   sweep[6]*=Math.exp(-25*(state.dt||0))
   sweep[7]*=Math.exp(-2.68*(state.dt||0))
   const t=sweep[0]=clamp(state.forming??1)
   p.root.visible=t>.0001
   p.body.castShadow=p.mag.castShadow=t>.89
   // Pose supplies hero-local contacts. Keep the original art-space pivot
   // for uninterrupted surface sampling while the magazine is in the hand.
   if(state.magHand&&state.reload>=0&&state.reload<=1){
     inverse.copy(p.root.quaternion).invert()
     if(state.magRotation)p.mag.quaternion.copy(inverse).multiply(state.magRotation)
     else p.mag.quaternion.identity()
     pivot.copy(p.magazine).applyQuaternion(p.mag.quaternion)
     p.mag.position.copy(state.magHand).sub(p.root.position).applyQuaternion(inverse).sub(pivot)
     if(p.token)p.token.visible=p.mag.position.lengthSq()>.000001
   }else reset(p)
 }
 function release(prop){prop.body.geometry.dispose();prop.mag.geometry.dispose();prop.token?.geometry.dispose()}
 function dispose(){
   if(disposed)return
   hide();disposed=true
   root.removeFromParent();root.clear()
   for(const task of cache.values())task.then(release,()=>{})
   prepared.clear();cache.clear();current=null;mat.dispose()
   bank?.then(tex=>tex.dispose(),()=>{})
 }
 function flash(strength){
   sweep[6]=Math.min(1.3,.65+.34*strength)
   sweep[7]=Math.min(1,sweep[7]+.28*strength)
 }
 return {root,show,claim,preload,preview,hide,tick,flash,dispose,get current(){return current}}
}

