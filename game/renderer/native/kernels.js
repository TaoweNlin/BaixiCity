import {createWasmRuntime,createStreamKernelAdapter} from '@arcforge2/wasm'
import bytes from '@arcforge2/wasm/kernels/stream.wasm'
import {stampVehicle} from './form-baker.js'
import {mirrorCoordinates} from './rear.js'
import {bindGeometry} from '../../../assets/geometry/index.js'

const plate={auxAttribute:'faceFinish',spanAttribute:'panelUV'}
const finish={auxAttribute:'finish'}
const vehicle={auxAttribute:'partKind',uvAttribute:'partTex'}
const standard={}
export async function loadKernels(){
 const runtime=createWasmRuntime()
 const handle=await runtime.load({id:'stream',bytes})
 const stream=createStreamKernelAdapter(handle,{
   onBindExports:bindGeometry,
   packPostProcessors:[(heap,offset,g,stride)=>{
     if(!g.attributes.partKind)return
     mirrorCoordinates(heap,offset,g,stride,'partKind')
     stampVehicle(heap,offset,g,stride)
   }]
 })
 const encode=stream.pack
 stream.pack=g=>{
    const a=g.attributes
    return encode(g,a.finish?finish:a.partKind?vehicle:a.faceFinish?plate:standard)
 }
 return stream
}
