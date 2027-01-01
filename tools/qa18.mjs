import path from 'node:path'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {withBrowserLock,checkSystemMemory,loadNoPointerLockGuard} from '../authoring/sdk-qa/src/browser-runner.js'
const root=fileURLToPath(new URL('../',import.meta.url))
const label=JSON.parse(fs.readFileSync(path.join(root,'game/game.json'))).output
const [file=path.join(root,'dist',label),tag='current',mode='core']=process.argv.slice(2)
if(!/^[\w-]{1,40}$/.test(tag))throw Error('Invalid label')
const target=path.resolve(file)
if(!fs.existsSync(target))throw Error('Expected a local release file '+target)
if(fs.readFileSync(path.join(root,'qa/no-pointer-lock.js'),'utf8').replaceAll('\r\n','\n')!==loadNoPointerLockGuard().replaceAll('\r\n','\n'))throw Error('QA pointer lock guard mismatch')
const pages={wind:['tools/viz.py',target,'flight-shot191'],focus:['tools/viz.py',target,'focus191'],finish:['tools/viz.py',target,'contracts19','finish19'],ride:['tools/viz.py',target,'ride19'],offline:['tools/offline19.py',target,tag],contracts:['tools/viz.py',target,'contracts19'],proof:['tools/check-compare183.py',target,tag],journey:['tools/viz.py',target,'journey183'],tuning:['tools/viz.py',target,'control183'],surface:['tools/viz.py',target,'materials183','surface183'],look:['tools/viz.py',target,'materials183'],comparison:['tools/check-sky-page.py',target,tag],sky:['tools/viz.py',target,'skies'],street:['tools/street-play.py',target,tag],turns:['tools/viz.py',target,'turns'],viewer:['tools/viewer-check.py',target,tag],cost:['tools/viz.py',target,'cost18'],core:['tools/viz.py',target,'localization18','clothcheck','sample18'],perf:['tools/viz.py',target,'sample18'],play:['tools/verify18.py',target,'check/'+tag],boot:['tools/viz.py',target],city:['tools/viz.py',target,'localization18','clothcheck']}
if(!pages[mode])throw Error('Unknown test mode')
await withBrowserLock(async()=>{
 const mem=checkSystemMemory()
 console.log(mem.message)
 if(!mem.ok) throw Error(mem.message)
 const result=spawnSync('python',['-B','-X','utf8','-u',...pages[mode]],{cwd:root,stdio:'inherit',env:{...process.env,PYTHONUTF8:'1',BXSIZE:process.env.BXSIZE??'1440',BXH:process.env.BXH??'810',BXOUT:tag,BXHASH:'#audit'},windowsHide:true})
 if(result.error)throw result.error
 process.exitCode=result.status??1
})
