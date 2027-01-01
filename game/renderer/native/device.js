import {EngineDevice} from '@arcforge2/gpu'

// The engine owns the context, lifetime guard, GPU errors, resource tracker and
// timestamp ring. The city keeps its existing hardware and snapshot contracts.
export {
  shader, fixed, upload, set, passColor, passDepth, dispatch, screenVtx,
  triangle, kernel, tex, FrameTimer
} from '@arcforge2/gpu'

export async function openDevice(canvas,{onLost,measure=false,indirect=true,alpha=false}={}){
 if(!globalThis.isSecureContext)throw Error('请从本地文件或安全连接打开白汐市')
 if(!globalThis.navigator?.gpu)throw Error('当前浏览器未提供 WebGPU，请启用图形加速或换用支持 WebGPU 的浏览器')
 try {
   return await EngineDevice.create(canvas,{
     label:'白汐 · 图形设备',measure,onLost,alpha,
     requireIndirectFirstInstance:indirect,canvasCopySrc:true,
     onError:message=>console.error('WebGPU',message)
   })
 }catch(error){
   const reason=String(error?.message??'')
   if(reason.includes('No suitable WebGPU adapter'))throw Error('未找到可用的 WebGPU 显卡，请检查浏览器图形加速和显卡驱动',{cause:error})
   if(reason.includes('software fallback'))throw Error('当前只检测到软件绘图设备，需要支持 WebGPU 的硬件加速',{cause:error})
   if(reason.includes('indirect-first-instance'))throw Error('此设备未开放 WebGPU 间接实例起点，无法绘制全城',{cause:error})
   if(reason.includes('WebGPU canvas context'))throw Error('无法创建 WebGPU 显示表面',{cause:error})
   throw error
 }
}
