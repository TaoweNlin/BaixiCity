import {BufferAttribute,Matrix4} from 'three'

let base
export let pattern
export function foundation(){return base}
export function installReference(data){
 const part=({position,color,index,keys=[],start=0})=>({
    attributes:{position:new BufferAttribute(position,3),color:new BufferAttribute(color,3)},
    morphAttributes:{position:keys.map(array=>({array}))},index:{array:index},start
 })
 const loops=[]
 for(let i=0;i<data.loops.length;i+=4)loops.push(data.loops.subarray(i,i+4))
 const face=part(data.face)
 face.userData={faceloops:{all:loops}}
 base={face,eyes:part(data.eyes),ear:part(data.ear),joints:data.joints.map(a=>({rest:new Matrix4().fromArray(a)}))}
 pattern=data.pattern
}
