import {compileHLOD} from '@arcforge2/streaming/hlod'

// Only static, opaque DetailBatch leaves enter the hierarchy. Labels, signs
// with their own atlas, moving lights and independent overlays stay put.
// The radial selector or frustum still owns each original lot's visibility.
export function districtPages(parent,name){
 const leaves=[]
 return {
   add(group,owner=group,cast){
     for(const source of group.children)if(source.isInstancedMesh&&source.userData.afTrim){
       leaves.push({source,owner,casts:cast?cast(source):source.castShadow})
     }
   },
   finish(){
     // Keep street turns local. A 6K page keeps the usual first upload
     // below 480 KiB; a single larger source retains its own exact span.
     const table=compileHLOD(leaves,{name,maxInstances:6144})
     // All pages and their bounds now exist. Release duplicate instance
     // arrays before the first renderer traversal. Mesh assets are shared.
     for(const {source} of leaves)source.removeFromParent()
     leaves.length=0
     parent.add(table.root)
     return table
   }
 }
}
