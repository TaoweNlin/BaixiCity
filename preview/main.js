import {EngineDevice} from '@arcforge2/gpu'
import bytes from '@arcforge2/wasm/kernels/stream.wasm'
import {prepareGeometry} from '../assets/index.js'
import {createExhibit} from './draw.js'
import {mountUI} from './ui.js'

const ui=mountUI()
const report=message=>{
 const error=String(message?.message??message)
 document.body.dataset.error=error.slice(0,160)
 ui.fail(error)
 console.error(error)
}
async function init(){
 const [engine]=await Promise.all([
   EngineDevice.create(ui.canvas,{label:'AF2 · Urban Kit',onError:report,onLost:()=>report('图形设备已断开，请重新打开预览。')}),
   prepareGeometry(bytes)
 ])
 engine.device.pushErrorScope('validation')
 const app=createExhibit(engine,ui)
 const issue=await engine.device.popErrorScope()
 if(issue)throw Error(issue.message)
 ui.bind(app)
 await engine.device.queue.onSubmittedWorkDone()
 document.body.dataset.ready='yes'
 if(location.hash==='#audit')window.workbench={app,ui,engine}
 addEventListener('pagehide',ev=>{if(!ev.persisted){app.dispose();engine.dispose()}})
}
init().catch(report)
