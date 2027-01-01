import {spawnSync} from 'node:child_process'
import {withBrowserLock,checkSystemMemory} from '../authoring/sdk-qa/src/browser-runner.js'
const play=async()=>{
 const m=checkSystemMemory()
 if(!m.ok)throw Error(m.message)
 console.log(m.message)
 const child=spawnSync('python',['-B','-X','utf8','-u',...process.argv.slice(2)],{stdio:'inherit',windowsHide:true})
 if(child.error)throw child.error
 process.exitCode=child.status??1
}
const start=Date.now()
while(true){
 try{await withBrowserLock(play,{label:'Baixi 19.6 · Outer Harbor / offline WebGPU'});break}
 catch(e){
   if(e.code!=='QA_BROWSER_LOCK_BUSY'||Date.now()-start>600000)throw e
   await new Promise(resolve=>setTimeout(resolve,500))
 }
}
