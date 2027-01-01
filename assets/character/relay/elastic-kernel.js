import {Matrix4} from 'three'
import {elasticPanel} from '@arcforge2/physics'
import {moduleForCloth,compileClothFans,bakeStableNormals} from '@arcforge2/wasm/cloth'

const U=Uint32Array,F=Float32Array,D=Float64Array
function workspace(base){
 const initial=[]
 let end=base
 function alloc(T,count,values){
    const offset=(end+15)&~15
    end=offset+T.BYTES_PER_ELEMENT*count
    if(values)initial.push([offset,T,values])
    return offset
 }
 const copy=src=>alloc(src.constructor,src.length,src)
 function commit(wasm){
    const mem=wasm.memory
    const pages=Math.ceil((end-mem.buffer.byteLength)/65536)
    if(pages>0)mem.grow(pages)
    for(const [offset,T,src] of initial)new T(mem.buffer,offset,src.length).set(src)
    return mem.buffer
 }
 return {alloc,copy,commit}
}

// Deduplicate identical, ordered bone influences, not positions. Every
// vertex is still projected separately. A zero weight contributes nothing.
function clusters(data,skin,weights){
 const {ids}=data
 const clusters=new U(ids.length),keys=new Map(),bones=[],values=[]
 for(let i=0;i<ids.length;i++){
    const k=4*ids[i]
    let key=''
    for(let j=k;j<k+4;j++)if(weights[j])key+=skin[j]+'/'+weights[j]+';'
    let slot=keys.get(key)
    if(slot===undefined){
       slot=keys.size;keys.set(key,slot)
       for(let j=k;j<k+4;j++){
          bones.push(skin[j]*16)
          values.push(weights[j]/255)
       }
    }
    clusters[i]=slot
 }
 return {clusters,size:keys.size,bones:U.from(bones),values:D.from(values)}
}
const codes={surface:0,edge:1,binding:2,lining:3}
function pattern(list){
 const rules=new U(5*list.length),values=new D(4*list.length)
 for(let j=0;j<list.length;j++){
    const {type,index,indices,weight,thickness}=list[j]
    const code=codes[type]
    if(code===undefined)throw Error('Unknown garment stitch '+type)
    rules.set([code,index,indices[0],indices[1]??0,indices[2]??0],5*j)
    values.set([weight[0]??0,weight[1]??0,weight[2]??0,thickness??0],4*j)
 }
 return {rules,values}
}

// The immutable plan is keyed by the source geometry's layout. Rebinding
// after a vehicle or outfit change must not rebuild 20k edge connections.
// Live instances receive private memory, even when sharing the same plan.
const plans=new WeakMap()
function prepare(base,boneCount,data,geometry,secondary,mainOptions,edgeOptions){
 const {alloc,copy,commit}=workspace(base)
 const {n,ids,model,triangles,stitch}=data
 const count=n*3
 function panel({N,ordinary,A,B,low,high,short,long,compliant,mobility,max,options},secondaryOnly=false){
    // The main history also feeds attachment rules outside its edge list.
    // Only the secondary solve can omit unrelated, permanently zero slots.
    const fan=compileClothFans(n,A,B)
    const begin=secondaryOnly?fan.begin:0,end=secondaryOnly?fan.end:count
    let coarse=N
    while(coarse>0&&low[coarse-1]===0&&high[coarse-1]>1.e-15)coarse--
    const cells=new U(N*8),floats=new F(cells.buffer)
    const limits=new D(ordinary*4)
    const guard=options.guard??1.36
    for(let k=0;k<N;k++){
       const i=k*8
       cells[i]=A[k];cells[i+1]=B[k]
       floats[i+2]=low[k];floats[i+3]=high[k]
       floats[i+4]=short[k];floats[i+5]=long[k]
       floats[i+6]=compliant[k]
       if(k<ordinary){
          limits[k*4]=low[k]*.58
          limits[k*4+1]=high[k]*guard*guard/(max*max)
          limits[k*4+2]=short[k]*.7616
          limits[k*4+3]=long[k]*guard/max
       }
    }
    const move=new F(count)
    for(let i=0;i<n;i++)move[i*3]=mobility[i]
    const history=alloc(F,count)
    const address=copy(new U([N,ordinary,copy(cells),copy(move),alloc(F,count),history,
      copy(limits),copy(fan.words),copy(fan.extra),alloc(Uint8Array,(N+7)>>>3),begin,end,0,coarse]))
    return {address,history,length:N}
 }
 const main=elasticPanel(model,triangles,data.weights,mainOptions,panel)
 const edges=elasticPanel(model,triangles,secondary,edgeOptions,row=>panel(row,true))
 const {position,normal,skinIndex,skinWeight}=geometry.attributes
 const packedNormals=new F(count),vertices=new U(n)
 for(let i=0;i<n;i++){
    const j=vertices[i]=3*ids[i],k=3*i
    packedNormals[k]=normal.array[j]
    packedNormals[k+1]=normal.array[j+1]
    packedNormals[k+2]=normal.array[j+2]
 }
 const groups=clusters(data,skinIndex.array,skinWeight.array)
 const steps=pattern(stitch)
 const matrix=alloc(D,16*boneCount)
 const pos=alloc(F,position.array.length),norm=alloc(F,normal.array.length)
 const stable=bakeStableNormals(model,packedNormals)
 const job=copy(new U([n,groups.size,triangles.length,stitch.length,
   copy(vertices),copy(groups.clusters),copy(groups.bones),copy(triangles.map(i=>i*3)),copy(steps.rules),
   copy(groups.values),matrix,alloc(D,12*groups.size),copy(steps.values),
   copy(model),copy(packedNormals),pos,norm,alloc(F,9*groups.size),alloc(F,count),
   alloc(F,count),alloc(F,count*2),alloc(F,count*2),main.address,edges.address,copy(stable)]))
 // Resolve only bones actually referenced by this garment. Hair, detached
 // accessories and fingers remain fully animated in the actor's skeleton.
 const used=U.from(new Set(groups.bones.filter((_,i)=>groups.values[i]!==0).map(offset=>offset/16)))
 return {commit,job,base,boneCount,pos,norm,matrix,count,main,edges,groups:groups.size,used}
}
export function nativeGarment(rig,data,geometry,secondary,mainOptions,edgeOptions){
 if(!(geometry.attributes.position.array instanceof Float32Array)||
    !(geometry.attributes.normal.array instanceof Float32Array)||
    data.stitch.some(entry=>codes[entry.type]===undefined)||
    mainOptions.guard<mainOptions.max||edgeOptions.guard<edgeOptions.max)return null
 const mod=moduleForCloth()
 if(!mod)return null
 const wasm=new WebAssembly.Instance(mod).exports
 const base=wasm.__heap_base.value,bones=rig.skeleton.boneInverses
 let plan=plans.get(data)
 if(!plan||plan.boneCount!==bones.length||plan.base!==base){
    plan=prepare(base,bones.length,data,geometry,secondary,mainOptions,edgeOptions)
    plans.set(data,plan)
 }
 const {commit,job,pos,norm,matrix,count,main,edges,groups}=plan
 const buffer=commit(wasm)
 const {position,normal}=geometry.attributes
 const positions=new F(buffer,pos,position.array.length),normals=new F(buffer,norm,normal.array.length)
 positions.set(position.array);normals.set(normal.array)
 position.array=positions;normal.array=normals
 const palette=new D(buffer,matrix,16*bones.length)
 const a=new F(buffer,main.history,count),b=new F(buffer,edges.history,count)
 const temp=new Matrix4()
 function update(dt,present){
    for(let slot=0;slot<plan.used.length;slot++){
       const i=plan.used[slot]
       temp.multiplyMatrices(rig.world[i],bones[i])
       palette.set(temp.elements,i*16)
    }
    const h=Math.min(1/48,Math.max(1/120,dt))
    wasm.dress(job,Math.exp(-dt*mainOptions.returnRate),mainOptions.compliance/(h*h),mainOptions.travel,
       Math.exp(-dt*edgeOptions.returnRate),edgeOptions.compliance/(h*h),edgeOptions.travel,+!!present)
 }
 return {update,reset(){a.fill(0);b.fill(0)},edges:main.length,groups,bytes:buffer.byteLength}
}
