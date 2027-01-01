import {compile,writeOutput} from '@arcforge2/bundler'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
const root=fileURLToPath(new URL('../',import.meta.url))
const dir=path.join(root,'preview')
const fast=process.argv.includes('--gzip')
const {project,output,stats,inputs}=await compile(dir,{strictWebGPU:true,workspaceRoot:root,lzma:!fast,gzip:fast})
const files=inputs.filter(i=>!i.startsWith('arc-')).map(f=>path.relative(root,path.resolve(dir,f)).replaceAll('\\','/'))
for(const f of files)if(!/^(preview|assets|packages|node_modules\/three)\//.test(f))throw Error('Non-portable asset import '+f)
const file=fast?'work/catalog.html':'dist/'+project.output
writeOutput(path.join(root,file),output)
writeOutput(path.join(root,'check','viewer.report.json'),JSON.stringify({file,stats,files},null,2))
console.log(file,stats.html,stats.sha256)
