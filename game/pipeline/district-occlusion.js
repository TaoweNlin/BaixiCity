import * as T from 'three'

// The original coastal neighbourhoods and viaduct live outside the regional
// terrain graph. The sun needs them even when a tower behind the observer is
// absent from the colour pass. Use their own persistent architectural shell,
// independent of street props, animated mechanisms and temporary shop interiors.
export function solarRoots(world){
 const roots=new Set(world?.ring?.solarRoots||[])
 for(const group of world?.roots||[])if(group!==world.streets)roots.add(group)
 for(const c of world?.district?.cells?.cells||[]){
   if(c.run||!c.skyline&&!c.solar)continue
   const v=c.versions[c.base]
   if(v&&!v.update&&(c.base>0||c.solar))roots.add(v.root||v)
 }
 return roots
}

// Pack positions only, in nearby spatial ranges. Preserve sloping roofs,
// rounded facades, archways and all actual holes in the source indices.
export function districtOccluders(roots){
 const buckets=new Map(),matrix=new T.Matrix4(),local=new T.Matrix4()
 const point=new T.Vector3(),extent=new T.Vector3()
 const unit=176
 let vertices=0,indices=0,instances=0
 function add(m){
   if(!m.isMesh||m.isSkinnedMesh||m.userData.shadowOnly)return
   const g=m.geometry,mat=m.material
   if(!g.attributes.position||g.afGrowth||Array.isArray(mat)||mat.visible===false||
       mat.alphaTest>0||mat.transparent||mat.isMeshBasicMaterial&&mat.depthWrite===false)return
   if(!g.boundingBox)g.computeBoundingBox()
   const box=g.boundingBox
   if(box.isEmpty())return
   box.getSize(extent)
   const pos=g.attributes.position,idx=g.index?.array
   const first=g.drawRange.start,count=Math.min((idx?.length??pos.count)-first,g.drawRange.count)
   if(count<3)return
   const total=m.isInstancedMesh?m.count:1
   for(let i=0;i<total;i++){
     if(m.isInstancedMesh){m.getMatrixAt(i,local);matrix.multiplyMatrices(m.matrixWorld,local)}
     else matrix.copy(m.matrixWorld)
     const e=matrix.elements
     const w=extent.x*Math.sqrt(e[0]*e[0]+e[1]*e[1]+e[2]*e[2])
     const h=extent.y*Math.sqrt(e[4]*e[4]+e[5]*e[5]+e[6]*e[6])
     const d=extent.z*Math.sqrt(e[8]*e[8]+e[9]*e[9]+e[10]*e[10])
     // Minor fittings already have close-range, sub-metre shadow maps.
     if(Math.max(w*h,h*d,w*d)<6)continue
     box.getCenter(point).applyMatrix4(matrix)
     const dy=.5*(Math.abs(e[1])*extent.x+Math.abs(e[5])*extent.y+Math.abs(e[9])*extent.z)
     if(point.y+dy<1.1)continue
     const key=Math.floor(point.x/unit)+Math.floor(point.z/unit)*1024
     let batch=buckets.get(key)
     if(!batch)buckets.set(key,batch=[])
     batch.push({xf:matrix.clone(),pos,idx,first,count})
     vertices+=pos.count;indices+=count;instances++
   }
 }
 for(const root of roots){root.updateWorldMatrix(true,true);root.traverse(add)}
 if(!indices)return null
 const xyz=new Float32Array(vertices*3),ix=new Uint32Array(indices),pages=[]
 let v=0,k=0
 for(const [,list] of [...buckets].sort((a,b)=>a[0]-b[0])){
   const start=k,volume=new T.Box3()
   for(const {pos,idx,first,count,xf} of list){
     for(let j=first;j<first+count;j++)ix[k++]=v+(idx?idx[j]:j)
     for(let j=0;j<pos.count;j++){
       point.fromBufferAttribute(pos,j).applyMatrix4(xf)
       point.toArray(xyz,3*v++)
       volume.expandByPoint(point)
     }
   }
   const sphere=volume.expandByScalar(.012).getBoundingSphere(new T.Sphere())
   pages.push({sphere,start,count:k-start})
 }
 return {xyz,ix,pages,instances}
}
