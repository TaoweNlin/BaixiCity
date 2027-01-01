import {compile,writeOutput,scanHtmlExternalUrls} from '@arcforge2/bundler'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
const root=fileURLToPath(new URL('../',import.meta.url))
const dir=path.join(root,'anatomy')
const fast=process.argv.includes('--gzip')
const {project,output,stats,inputs}=await compile(dir,{strictWebGPU:true,workspaceRoot:root,lzma:!fast,gzip:fast})
const file=fast?'work/stage.html':'dist/'+project.output
if(scanHtmlExternalUrls(output).length)throw Error('External dependencies')
writeOutput(path.join(root,file),output)
writeOutput(path.join(root,'check',fast?'stage.preview.report.json':'stage.report.json'),JSON.stringify({file,stats,inputs},null,2))
console.log(file,stats.html,stats.sha256)