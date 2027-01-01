import {createNative} from './native/index.js'

// Device-owned state can be replaced without rebuilding the city or moving
// its actors. Retain object identity for the camera, options and scene.
export async function createDisplay(canvas,params={}){
 let generation=0,stopped=false,rebuilding
 const open=async options=>{
    const expected=++generation
    const gpu=await createNative(canvas,{...options,onLost(reason){
       if(expected===generation&&!stopped)params.onLost?.(reason)
    }})
    if(stopped||expected!==generation||gpu.native.errors.length){
       gpu.dispose()
       throw Error(gpu.native.errors[0]||'图形设备已关闭')
    }
    return gpu
 }
 let live=await open(params)
 const {scene,cam,options}=live
 function restore(){
    if(stopped)throw Error('绘制已停止')
    if(rebuilding)return rebuilding
    const next={...params,night:live.grade,quality:live.quality,resume:{scene,cam,options}}
    live.dispose()
    rebuilding=open(next).then(replacement=>{live=replacement}).finally(()=>{rebuilding=null})
    return rebuilding
 }
 return {
   scene,cam,canvas,options,backend:'webgpu',renderer:live.renderer,
   get native(){return live.native},get night(){return live.night},get grade(){return live.grade},
   get quality(){return live.quality},get frame(){return live.frame},
   draw(city,hero,a,t){live.draw(city,hero,a,t)},
   resize(w,h,fixed){live.resize(w,h,fixed)},
   choose:(q,lite)=>live.choose(q,lite),stats:()=>live.stats(),switchTime:t=>live.switchTime(t),
   dispose(){stopped=true;generation++;live.dispose()},restore
 }
}
