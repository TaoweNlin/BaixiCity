// Optional worker boundary. Only typed-array backing stores cross threads.
// The geometry and sampler are recreated on the device-owning thread.
import * as T from 'three'
import {bakeCrown} from './shell.js'
import {makeAtlas} from './raster.js'
export function bakeCrownPacket(kind,variant=0){
 const {geometry:g,texture:t,stats}=bakeCrown(kind,variant|0)
 const packet={kind:stats.id,variant:stats.variant,stats,
    position:g.attributes.position.array,normal:g.attributes.normal.array,
    color:g.attributes.color.array,uv:g.attributes.uv.array,index:g.index.array,pixels:t.image.data}
 const transfer=['position','normal','color','uv','index','pixels'].map(k=>packet[k].buffer)
 return {packet,transfer}
}
export function restoreCrown(packet){
 const {kind,variant,stats,position,normal,color,uv,index,pixels}=packet
 const n=stats.vertices
 if(position.length!==n*3||normal.length!==n*3||color.length!==n*3||uv.length!==n*2||
   index.length!==stats.triangles*3||pixels.length!==stats.tileWidth*stats.tileHeight*4||
   stats.id!==kind||stats.variant!==variant)throw Error('Invalid crown payload')
 const g=new T.BufferGeometry()
 g.name='canopy/'+kind+'.'+variant
 g.setAttribute('position',new T.BufferAttribute(position,3))
 g.setAttribute('normal',new T.BufferAttribute(normal,3,true))
 g.setAttribute('color',new T.BufferAttribute(color,3,true))
 g.setAttribute('uv',new T.BufferAttribute(uv,2,true))
 g.setIndex(new T.BufferAttribute(index,1));g.computeBoundingSphere()
 g.boundingSphere.radius+=.14
 return {geometry:g,texture:makeAtlas(pixels,g.name),stats}
}
