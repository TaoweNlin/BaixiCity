import {SurfacePages as AtlasPages} from '@arcforge2/streaming/surface-pages'
import meshCompilerWasm from '@arcforge2/wasm/kernels/mesh-compiler.wasm'
import bakeTreeWasm from '@arcforge2/wasm/kernels/bake-tree.wasm'
import workerScript from './compile.worker.js?worker-text'

// Classify optical parts before the engine's general PBR heuristics.
function classify(g,o,m){
 if(g.afRelief)return g.afRelief
 if(g.attributes.partKind){
    if(o.name==='BX base'||o.name==='BX driverDoor'||o.name==='BX door')return 'paint'
    if(o.name==='BX cast wheels'||o.name==='BX tire')return 'wheel'
 }
 const faces=(g.index?.count??g.attributes.position.count)/3
 if(faces>3620||o.userData?.afTrim&&faces<62||m.userData?.curtain||m.userData?.curved)return
 if((g.attributes.faceFinish||g.afRigid)&&faces>36&&
    (m.name==='streetside.plate'||m.name==='streetside.enamel'))return 'street'
 if(m.userData?.zx&&m.roughness<.48&&faces>56&&faces<2440&&!m.emissive?.getHex())return 'paint'
}
export class SurfacePages extends AtlasPages{
 constructor(device,layout,streams,options={}){
    if(!options.library)throw Error('Missing procedural PBR maps')
    super(device,layout,streams,{size:512,layers:16,samples:12,budget:8192,
       cacheNamespace:'baixi.af2.surfaces.18',...options,
       workerScript,meshCompilerWasm,bakeTreeWasm,classify})
 }
}
