import {nativeGarment} from './elastic-kernel.js'
import {BufferGeometry,Matrix4} from 'three'
import {elasticPanel} from '@arcforge2/physics'
import {smoothstep} from '@arcforge2/core'

// The suit is shared by many actors. Keep the original weights, topology,
// rest buffers and original mesh bindings immutable. One active hero gets
// local position/normal streams via the existing partial GPU upload path.
function isolate(root,shell){
 const geometry=new BufferGeometry()
 geometry.name=shell.name+' / active'
 geometry.setIndex(shell.index)
 for(const [key,a] of Object.entries(shell.attributes))
   geometry.setAttribute(key,key==='position'||key==='normal'?a.clone():a)
 const bindings=[]
 root.traverse(o=>{
    if(o.geometry===shell){o.geometry=geometry;bindings.push(o)}
 })
 return {geometry,restore(){
   for(const o of bindings)if(o.geometry===geometry)o.geometry=shell
   geometry.dispose()
 }}
}
function components(source,bones){
 const {skinWeight:w,skinIndex:j}=source.attributes
 const n=w.count,sets=Int32Array.from({length:n},(_,i)=>i),types=new Int8Array(n)
 const indices=source.index.array
 function head(i){while(sets[i]!==i){sets[i]=sets[sets[i]];i=sets[i]}return i}
 function join(i,j){const a=head(i),b=head(j);if(a!==b)sets[a]=b}
 for(let i=0;i<indices.length;i+=3){join(indices[i],indices[i+1]);join(indices[i],indices[i+2])}
 const families=bones.map(b=>/HipFold/.test(b.name)?1:/Deltoid/.test(b.name)?2:0)
 const count=new Uint32Array(n)
 for(let i=0;i<n;i++){
    const s=head(i)
    count[s]++
    for(let a=0;a<4;a++)if(w.getComponent(i,a)>0)types[s]|=families[j.getComponent(i,a)]
 }
 const main=[],trim=[],groups=[]
 for(let i=0;i<n;i++){
    const s=head(i)
    if(!types[s])continue
    if(count[s]>450){main.push(i);groups.push(types[s])}
    else if(types[s]===1)trim.push(i)
 }
 return {main,groups,trim}
}
function layout(source,bones){
 const {position:p}=source.attributes
 const rest=p.array,indices=source.index.array
 const {main,groups,trim}=components(source,bones)
 const {seams:raw=[],start=0,end=0}=source.userData.pattern||{}
 const attached=new Set(raw.map(q=>q.index))
 const ids=Uint32Array.from(new Set([...main,...trim,...attached]))
 
 const n=ids.length,joints=new Int32Array(p.count).fill(-1)
 const model=new Float32Array(n*3),weights=new Float32Array(n),coarse=new Uint8Array(n),tri=[]
 const grid=new Map()
 const key=(x,y,z)=>x*1000000+y*1000+z
 const cell=a=>Math.floor(a*45)
 for(let i=0;i<n;i++){
   const index=ids[i]
   joints[index]=i
   const x=p.getX(index),y=p.getY(index),z=p.getZ(index)
   model[3*i]=x;model[3*i+1]=y;model[3*i+2]=z
   if(attached.has(index)||index>=start&&index<end)continue
   if(i>=main.length){weights[i]=.86;continue}
   if(groups[i]===1){
      coarse[i]=1
      weights[i]=(.275+.725*smoothstep(.932,1.023,y))*smoothstep(1.164,1.118,y)
      const h=key(cell(x),cell(y),cell(z))
      let bag=grid.get(h)
      if(!bag){bag=[];grid.set(h,bag)}
      bag.push(3*i)
   }else weights[i]=.76*smoothstep(1.326,1.365,y)
 }
 for(let k=0;k<indices.length;k+=3)if(joints[indices[k]]>=0&&joints[indices[k+1]]>=0&&joints[indices[k+2]]>=0){
    tri.push(joints[indices[k]],joints[indices[k+1]],joints[indices[k+2]])
 }
 // Sew piping, pocket flaps and side returns to the same moving panel.
 // Repeated coordinates on either side of a colour seam share a driver.
 const seams=[]
 const costs=[0,0,0],order=[0,0,0]
 for(let i=0;i<trim.length;i++){
    if(attached.has(trim[i]))continue
    const index=trim[i]*3,x=rest[index],y=rest[index+1],z=rest[index+2]
    const X=cell(x),Y=cell(y),Z=cell(z)
    costs.fill(Infinity)
    for(let a=X-1;a<=X+1;a++)for(let b=Y-1;b<=Y+1;b++)for(let c=Z-1;c<=Z+1;c++){
       const list=grid.get(key(a,b,c))
       if(!list)continue
       for(let k=0;k<list.length;k++){
          const j=list[k],r=(x-model[j])**2+(y-model[j+1])**2+(z-model[j+2])**2
          if(r>=costs[2])continue
          const rank=r<costs[0]?0:r<costs[1]?1:2
          for(let s=2;s>rank;s--){order[s]=order[s-1];costs[s]=costs[s-1]}
          order[rank]=j;costs[rank]=r
       }
    }
    for(let k=0;k<3;k++)if(costs[k]<.019**2){
       seams.push(i+main.length,order[k]/3)
    }
 }
 const stitch=[]
 for(const q of raw){
    const index=3*joints[q.index],indices=q.weights.map(([i])=>3*joints[i])
    if(indices.some(k=>k<0))continue
    const weight=q.weights.map(([,w])=>w)
    let thickness=q.depth||0
    if(thickness){
       const [a,b,c]=indices
       const z=(model[b]-model[a])*(model[c+1]-model[a+1])-(model[b+1]-model[a+1])*(model[c]-model[a])
       thickness*=Math.sign(z)
    }
    if(q.type==='edge'){
       const inside=joints[q.index+2*q.width]
       if(inside>=0)for(let j=0;j<indices.length;j++)if(weight[j]>.45)seams.push(indices[j]/3,inside)
    }
    if(q.type==='lining'){
       const a=joints[q.index-q.width],b=joints[q.index+q.width]
       if(a>=0&&b>=0){
          const length=k=>Math.hypot(model[k]-model[index],model[k+1]-model[index+1],model[k+2]-model[index+2])
          const own=length(3*a),inner=length(3*b)
          stitch.push({index,indices:[3*a,3*b],weight:[inner/(own+inner),own/(own+inner)],type:'lining'})
          continue
       }
    }
    stitch.push({index,indices,weight,thickness,type:q.type})
 }
 const ranges=[]
 let a=0
 for(let i=1;i<=ids.length;i++){
    if(i<ids.length&&ids[i]-ids[i-1]<128&&ids[i]>ids[i-1])continue
    ranges.push([ids[a]*3,(ids[i-1]-ids[a]+1)*3])
    a=i
 }
 return {n,ids,model,weights,coarse,stitch,seams:Uint32Array.from(seams),triangles:Uint32Array.from(tri),ranges,trim:trim.length}
}

// Transport the change in the area-weighted surface normal back into
// bind space. Preserve the painted textile normal and its hard seams.
function localNormals(tri,v,n){
 n.fill(0)
 for(let i=0;i<tri.length;i+=3){
    const a=tri[i]*3,b=tri[i+1]*3,c=tri[i+2]*3
    const s=v[b]-v[a],t=v[b+1]-v[a+1],u=v[b+2]-v[a+2]
    const d=v[c]-v[a],e=v[c+1]-v[a+1],f=v[c+2]-v[a+2]
    const x=t*f-u*e,y=u*d-s*f,z=s*e-t*d
    n[a]+=x;n[a+1]+=y;n[a+2]+=z
    n[b]+=x;n[b+1]+=y;n[b+2]+=z
    n[c]+=x;n[c+1]+=y;n[c+2]+=z
 }
 for(let j=0;j<n.length;j+=3){
    const x=n[j],y=n[j+1],z=n[j+2]
    const scale=1/Math.max(1e-8,Math.sqrt(x*x+y*y+z*z))
    n[j]*=scale;n[j+1]*=scale;n[j+2]*=scale
 }
}
// Re-evaluate sewn samples with their original barycentric pattern
// coordinates. Embroidery keeps its stand-off from the deformed panel.
// The lining is attached to the cloth at one rim and the leg at the other.
function joinTrims(stitch,target,offset,x){
 for(let r=0;r<stitch.length;r++){
   const {index:k,indices:i,weight:w,thickness:t,type}=stitch[r]
   if(type==='surface'){
      const a=i[0],b=i[1],c=i[2]
      const p=x[b]-x[a],q=x[b+1]-x[a+1],s=x[b+2]-x[a+2]
      const d=x[c]-x[a],e=x[c+1]-x[a+1],f=x[c+2]-x[a+2]
      const u=q*f-s*e,v=s*d-p*f,z=p*e-q*d
      const scale=t/Math.max(1e-8,Math.sqrt(u*u+v*v+z*z))
      x[k]=w[0]*x[a]+w[1]*x[b]+w[2]*x[c]+scale*u
      x[k+1]=w[0]*x[a+1]+w[1]*x[b+1]+w[2]*x[c+1]+scale*v
      x[k+2]=w[0]*x[a+2]+w[1]*x[b+2]+w[2]*x[c+2]+scale*z
   }else for(let j=0;j<3;j++){
      const a=i[0]+j,b=i[1]+j
      if(type==='edge')x[k+j]=x[a]*w[0]+x[b]*w[1]
      if(type==='binding')x[k+j]=target[k+j]+offset[a]
      if(type==='lining'){
         const point=x[a]*w[0]+target[b]*w[1]
         // Use the actual two facing lengths. A straight projection
         // alone would erase the material's natural turned-in ridge.
         x[k+j]=.87*point+.13*target[k+j]
      }
   }
   for(let j=0;j<3;j++)offset[k+j]=x[k+j]-target[k+j]
 }
}
const cache=new WeakMap()
export function liveGarment(actor,{backend='auto'}={}){
 const {root,rig}=actor,{bones,boneInverses}=rig.skeleton
 let mesh
 root.traverseVisible(o=>{
    if(o.name==='relay.Q07.paint'&&o.isSkinnedMesh&&!o.geometry.morphAttributes.position)mesh=o
 })
 if(!mesh)return null
 const source=mesh.geometry
 let data=cache.get(source)
 if(!data){data=layout(source,bones);cache.set(source,data)}
 if(!data.n)return null
 const {n,ids,model,weights,seams,triangles,ranges}=data
 const {geometry,restore}=isolate(root,source)
 const original=source.attributes.position.array
 const {position:p,skinIndex:j,skinWeight:w}=geometry.attributes
 const secondary=new Float32Array(n)
 for(const item of data.stitch)secondary[item.index/3]=item.type==='surface'?.42:0
 const edgeOptions={compliance:.000019,travel:.0048,returnRate:38,min:.67,max:1.246,guard:1.36}
 const mainOptions={seams,coarse:data.coarse,compliance:.0000055,returnRate:8.9,min:.7,max:1.163,travel:.046,guard:1.316}
 const native=backend==='js'?null:nativeGarment(rig,data,geometry,secondary,mainOptions,edgeOptions)
 if(native)return {
    backend:'wasm',points:n,trim:data.trim,edges:native.edges,groups:native.groups,bytes:native.bytes,ranges,
    update(dt,present=true){native.update(dt,present);if(present)publish()},
    reset:native.reset,dispose:restore
 }
 const skin=j.array,weight=w.array,out=p.array
 const basis=bones.map(()=>new Matrix4())
 const seamsFit=elasticPanel(model,triangles,secondary,edgeOptions)
 const panel=elasticPanel(model,triangles,weights,mainOptions)
 const target=new Float32Array(model.length)
 const before=new Float32Array(model.length),after=new Float32Array(model.length)
 const shaped=new Float32Array(model.length)
 const normals=geometry.attributes.normal,baseNormal=source.attributes.normal.array,outputNormal=normals.array
 const inverse=new Float32Array(9*ids.length)
 const A=new Float64Array(12)
 function project(){
    for(let i=0;i<bones.length;i++)basis[i].multiplyMatrices(rig.world[i],boneInverses[i])
    for(let i=0;i<ids.length;i++){
       const index=ids[i],u=index*3
       A.fill(0)
       for(let b=4*index;b<4*index+4;b++){
          if(weight[b]===0)continue
          const m=basis[skin[b]].elements,k=weight[b]/255
          A[0]+=m[0]*k;A[1]+=m[4]*k;A[2]+=m[8]*k;A[3]+=m[12]*k
          A[4]+=m[1]*k;A[5]+=m[5]*k;A[6]+=m[9]*k;A[7]+=m[13]*k
          A[8]+=m[2]*k;A[9]+=m[6]*k;A[10]+=m[10]*k;A[11]+=m[14]*k
       }
       if(i<n){
          const x=original[u],y=original[u+1],z=original[u+2]
          target[3*i]=x*A[0]+y*A[1]+z*A[2]+A[3]
          target[3*i+1]=x*A[4]+y*A[5]+z*A[6]+A[7]
          target[3*i+2]=x*A[8]+y*A[9]+z*A[10]+A[11]
       }
       // The vertex shader still owns the actual skin. Convert just
       // the material correction by the local inverse 3 by 3 matrix.
       const a=A[0],b=A[1],c=A[2],d=A[4],e=A[5],f=A[6],g=A[8],h=A[9],k=A[10]
       const x=e*k-f*h,y=f*g-d*k,z=d*h-e*g
       const det=a*x+b*y+c*z
       const t=Math.abs(det)>.025?1/det:0,B=9*i
       inverse[B]=x*t;inverse[B+1]=(c*h-b*k)*t;inverse[B+2]=(b*f-c*e)*t
       inverse[B+3]=y*t;inverse[B+4]=(a*k-c*g)*t;inverse[B+5]=(c*d-a*f)*t
       inverse[B+6]=z*t;inverse[B+7]=(b*g-a*h)*t;inverse[B+8]=(a*e-b*d)*t
    }
 }
 function update(dt,present=true){
    project()
    const offset=panel.relax(target,dt)
    for(let j=0;j<shaped.length;j++)shaped[j]=target[j]+offset[j]
    joinTrims(data.stitch,target,offset,shaped)
    const sew=seamsFit.relax(shaped,dt,4)
    for(let j=0;j<shaped.length;j++){shaped[j]+=sew[j];offset[j]+=sew[j]}
    if(!present)return
    localNormals(triangles,target,before);localNormals(triangles,shaped,after)
    for(let i=0;i<ids.length;i++){
       const x=offset[3*i],y=offset[3*i+1],z=offset[3*i+2]
       const B=9*i,id=3*ids[i]
       out[id]=original[id]+x*inverse[B]+y*inverse[B+1]+z*inverse[B+2]
       out[id+1]=original[id+1]+x*inverse[B+3]+y*inverse[B+4]+z*inverse[B+5]
       out[id+2]=original[id+2]+x*inverse[B+6]+y*inverse[B+7]+z*inverse[B+8]
       const q=i*3
       const dx=after[q]-before[q],dy=after[q+1]-before[q+1],dz=after[q+2]-before[q+2]
       const f=Math.min(.59,.341/Math.max(.01,Math.sqrt(dx*dx+dy*dy+dz*dz)))
       const u=baseNormal[id]+f*(dx*inverse[B]+dy*inverse[B+1]+dz*inverse[B+2])
       const v=baseNormal[id+1]+f*(dx*inverse[B+3]+dy*inverse[B+4]+dz*inverse[B+5])
       const w=baseNormal[id+2]+f*(dx*inverse[B+6]+dy*inverse[B+7]+dz*inverse[B+8])
       const k=1/Math.max(.00001,Math.sqrt(u*u+v*v+w*w))
       outputNormal[id]=k*u;outputNormal[id+1]=k*v;outputNormal[id+2]=k*w
    }
    publish()
 }
 function publish(){
    for(const attr of [p,geometry.attributes.normal]){
       attr.clearUpdateRanges()
       for(const [start,count] of ranges)attr.addUpdateRange(start,count)
       attr.needsUpdate=true
    }
 }
 return {backend:'js',update,dispose:restore,reset(){panel.reset();seamsFit.reset()},points:n,trim:data.trim,edges:panel.length,ranges}
}
