import * as T from 'three'
import {createAsset,assetInfo,materials} from '../assets/index.js'

// This viewer is a separate consumer of the public recipes. It only takes a
// posed snapshot into a transient vertex/index buffer, never a city chunk.
export function instantiate(key,params={}){
 const spec=assetInfo(key)
 if(!spec||spec.requiresTemplate)throw Error('请选择独立资产')
 const result=createAsset(key,params)
 if(spec.family==='surface'){
   const g=new T.SphereGeometry(.92,144,96)
   // Avoid stretching the metric base maps round the full circumference.
   const root=new T.Mesh(g,result)
   return {root,dispose:()=>{g.dispose();materials.clearSurfaces()}}
 }
 if(spec.category==='footwear'){
   const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.49})
   return {root:new T.Mesh(result,m),dispose:()=>{result.dispose();m.dispose()}}
 }
 if(spec.family==='character'){
    const running=spec.id==='motion.jog'
    const moving=spec.category==='motion'||spec.id==='resident.courier'
    const control={mode:moving?(running?'run':'walk'):'idle',forward:moving?(running?3.7:1.38):0,lod:params.lod??0}
    for(let k=0;k<(running?32:18);k++)result.update(1/60,control)
    result.present(1/60)
 }
 if(result.lod?.levels)result.lod.levels.forEach((v,i)=>v.object.visible=i===0)
 result.root.updateMatrixWorld(true)
 return result
}

const fleetTints={
 3:0xefefef,4:0xf22124,5:0xff9220,6:0xff9220,7:0xd5faff,8:0xffd587,9:0xf4f6ff,
 14:0x243349,15:0x9a252e,16:0x1b737f,19:0xd5f7ff,21:0x27384b,22:0xd0dbe4,
 23:0xb8d5de,24:0xc62830,25:0xd9e7ee,26:0xb3dfff,27:0xedfcff,28:0xad071b,29:0xff2f38,
 30:0x283348,31:0x506378,32:0x7c8390,33:0x293f71,34:0xc1a57c,35:0x49332f,36:0xd5a27c,37:0xefeae2,
 38:0xf2802f,39:0x414b5b,40:0x686d79,41:0x293346,45:0x13202c,46:0x273644,47:0x30262a,
 48:0xa8b5bd,49:0x1b3146,50:0x1e3747,55:0xb78055,56:0xb29561,57:0xc8bda9,
 58:0xf3f3ed,59:0x2692e0,60:0x949990,61:0xffc275
}
for(const k in fleetTints)fleetTints[k]=new T.Color(fleetTints[k])
const glassTint=new T.Color(0x142740)
const vertexStride=16,white=new T.Color(0xffffff)
const instance=new T.Matrix4(),world=new T.Matrix4(),normal=new T.Matrix3()
const p=new T.Vector3(),w=new T.Vector3(),n=new T.Vector3(),rgb=new T.Color(),dye=new T.Color()
function visibleParts(root){
 root.updateMatrixWorld(true)
 root.traverse(o=>{if(o.isLOD)o.levels.forEach((v,k)=>v.object.visible=k===0)})
 const parts=[]
 root.traverseVisible(m=>{
   if(!m.isMesh||m.userData?.shadowOnly||m.name==='Contact / tyre and body'||!m.geometry?.attributes?.position||m.isInstancedMesh&&!m.count)return
   const g=m.geometry
   const many=Array.isArray(m.material)
   const groups=many?g.groups:[{start:0,count:g.index?.count??g.attributes.position.count,materialIndex:0}]
   const first=g.drawRange.start,last=first+g.drawRange.count
   for(const group of groups){
     const material=many?m.material[group.materialIndex]:m.material
     if(!material?.visible||material.opacity<.025||/contour|shadowPatch|contact shadow/i.test(material.name))continue
     const begin=Math.max(first,group.start)
     const end=Math.min(group.start+group.count,last)
     if(end<=begin)continue
     const inst=m.isInstancedMesh?m.count:1
     const glass=material.transparent&&!(material.alphaTest>.1)
     const driver=material.bxVehicle
     const map=driver?.fleetAtlas?.value??material.map
     parts.push({m,g,inst,material,driver,glass,map,begin,end})
   }
 })
 return parts.sort((a,b)=>a.glass-b.glass)
}
export function snapshot(asset){
 const parts=visibleParts(asset.root)
 let vc=0,ic=0
 for(const {g,inst,begin,end} of parts){vc+=g.attributes.position.count*inst;ic+=(end-begin)*inst}
 if(!vc||!ic)throw Error('当前配置没有可见几何')
 const vertices=new Float32Array(vc*vertexStride),indices=new Uint32Array(ic)
 const batches=[],box=new T.Box3()
 let vtx=0,ix=0
 for(const {m,g,inst,material:mat,driver,glass,map,begin,end} of parts){
   const normalMap=mat.normalMap,packed=mat.roughnessMap
   let batch=batches.at(-1)
   if(!batch||batch.map!==map||batch.glass!==glass||batch.normalMap!==normalMap||batch.packed!==packed){
     batch={start:ix,count:0,map,glass,normalMap,packed};batches.push(batch)
   }
   const {position,normal:ns,color,partKind}=g.attributes,uv=g.attributes.partTex||g.attributes.uv
   const rough=mat.roughness??.64,metal=mat.metalness??0
   const sheet=mat.userData?.surface,flora=!!g.afGrowth||mat.name.includes('crown')||/leaves|leaf|枝梢/i.test(mat.name)
   const lock=mat.alphaTest??0
   const kinds=driver?Object.assign({1:driver.body.value,2:driver.inset.value},fleetTints):null
   const neutral=mat.color||white
   const fancy=mat.isMeshBasicMaterial||mat.emissive?.getHex()>0
   const opacity=driver&&glass?.75:mat.opacity??1
   const carColor=driver&&glass?glassTint:neutral
   if(m.isSkinnedMesh)m.skeleton.update()
   for(let segment=0;segment<inst;segment++){
     if(m.isInstancedMesh){
       m.getMatrixAt(segment,instance)
       world.multiplyMatrices(m.matrixWorld,instance)
       if(m.instanceColor)m.getColorAt(segment,dye);else dye.copy(white)
     }else{world.copy(m.matrixWorld);dye.copy(white)}
     normal.getNormalMatrix(world)
     const base=vtx
     for(let k=0;k<position.count;k++){
       p.fromBufferAttribute(position,k)
       if(ns)n.fromBufferAttribute(ns,k);else n.set(0,1,0)
       if(m.isSkinnedMesh){
         w.copy(p).add(n)
         m.applyBoneTransform(k,p);m.applyBoneTransform(k,w)
         n.subVectors(w,p)
       }
       p.applyMatrix4(world)
       n.applyNormalMatrix(normal)
       const mode=partKind?Math.round(partKind.getX(k)):0
       const ink=driver&&((mode>=10&&mode<=13)||(mode>=51&&mode<=54))
       if(kinds&&kinds[mode]){
         rgb.copy(kinds[mode])
         if(mode===1||mode===2)rgb.multiplyScalar(.77)
       }
       else if(ink)rgb.copy(white)
       else if(color){rgb.fromBufferAttribute(color,k);if(!driver)rgb.multiply(neutral)}
       else rgb.copy(carColor)
       if(driver&&glass&&!ink)rgb.copy(glassTint)
       rgb.multiply(dye)
       const j=vtx++*vertexStride
       vertices[j]=p.x;vertices[j+1]=p.y;vertices[j+2]=p.z
       vertices[j+3]=n.x;vertices[j+4]=n.y;vertices[j+5]=n.z
       vertices[j+6]=rgb.r;vertices[j+7]=rgb.g;vertices[j+8]=rgb.b
       vertices[j+9]=opacity
       const repeats=sheet?2:1
       vertices[j+10]=(uv?.getX(k)??0)*repeats;vertices[j+11]=(uv?.getY(k)??0)*repeats
       vertices[j+12]=driver?(ink?1:0):flora?2:normalMap?3:fancy?4:map?1:0
       vertices[j+13]=lock
       vertices[j+14]=glass?.16:mode===1||mode===2?.195:mode===17?.23:rough
       vertices[j+15]=glass?.19:mode===1||mode===2?.36:mode===17?.81:metal
     }
     for(let i=begin;i<end;i++){
       const index=base+(g.index?g.index.getX(i):i)
       indices[ix++]=index
       box.expandByPoint(p.fromArray(vertices,index*vertexStride))
     }
     batch.count=ix-batch.start
   }
 }
 const center=box.getCenter(new T.Vector3()),extent=box.getSize(new T.Vector3())
 const scale=2/Math.max(extent.x,extent.y,extent.z,.00001)
 for(let i=0;i<vertices.length;i+=vertexStride){
    vertices[i]=(vertices[i]-center.x)*scale
    vertices[i+1]=(vertices[i+1]-center.y)*scale
    vertices[i+2]=(vertices[i+2]-center.z)*scale
 }
 if(!Number.isFinite(scale)||!indices.length)throw Error('无效的几何范围')
 return {vertices,indices,batches,extent:extent.multiplyScalar(scale),floor:-extent.y*.5-.002}
}
