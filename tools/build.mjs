import path from 'node:path'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {compile,writeOutput,sha256,scanHtmlExternalUrls} from '@arcforge2/bundler'
import {localizedShell} from './site.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const dir=path.join(root,'game')
import {stageClocks} from '../qa/profile21.mjs'
const clocks=process.argv.includes('--clocks')
const symbols=process.argv.includes('--symbols')
const fast=clocks||symbols||process.argv.includes('--gzip')
import {packBlueHour} from './blue-hour.mjs'
const interfaceArt=packBlueHour()
import {ensureWorld21} from './world21.mjs'
const {bytes,source,sha256:worldHash,stats:worldCounts}=await ensureWorld21()
const staticWorld={bytes,source,sha256:worldHash,stats:worldCounts}
const workers=[]
const cast=path.join(dir,'actors/cast')
// The workshop gets the live face via transfer instead of importing the
// serialized high-poly character a second time into the worker's program.
const {project,output,stats,inputs}=await compile(dir,{
 workspaceRoot:root,gzip:fast,lzma:!fast,strictWebGPU:true,
 extraLicence:[
   fs.readFileSync(path.join(root,'LICENSE'),'utf8'),
   'meshoptimizer\n'+fs.readFileSync(path.join(cast,'shared/lib/meshoptimizer-LICENSE.md'),'utf8')
 ].join('\n'),
 plugins:symbols?[{name:'profile-symbols',setup(b){
  b.initialOptions.minify=false
  b.initialOptions.minifySyntax=true
  b.initialOptions.minifyWhitespace=true
  b.initialOptions.keepNames=true
 }}]:clocks?[stageClocks()]:[],
 workerOptions:{
   plugins:[{name:'citizen-portrait',setup(b){
    if(symbols)b.initialOptions.minify=true
    b.onResolve({filter:/[\\/]reference\.js$/},a=>path.resolve(a.resolveDir,a.path)===path.join(cast,'reference.js')?{path:path.join(cast,'live','worker-reference.js')}:null)
   }}],
   licenses:[{match:'actors/cast/live/atelier.worker.js',file:'actors/cast/shared/lib/meshoptimizer-LICENSE.md'}],
   onBundle(e){
     workers.push({name:path.basename(e.path),inputs:e.inputs.length,bytes:e.bytes})
     if(e.path.endsWith('atelier.worker.js') && e.inputs.some(i=>/actors\/(hero12|qinglan|cast\/generated)\//.test(i)))throw Error('Duplicate character source in citizen worker')
   }
 }
})
const packages=new Set(), parts=new Set()
for(const f of inputs){
 if(f.startsWith('arc-'))continue
 const rel=path.relative(root,path.resolve(dir,f)).replaceAll('\\','/')
 if(!/^(game|assets|packages|node_modules\/three)\//.test(rel))throw Error('Out-of-tree dependency: '+rel)
 if(/(?:^|\/)(?:engine|vendor|authoring|studio|tools|generated)\/|\.(?:glb|gltf|png|jpe?g|webp|ktx2|dds|wav|mp3|ogg)$/i.test(rel))throw Error('Unexpected asset or legacy source: '+rel)
 if(rel.startsWith('packages/'))packages.add(rel.split('/')[1])
 if(rel.startsWith('assets/'))parts.add(rel.split('/')[1])
}
const required=['gameplay','core','animation','physics','render-graph','streaming','gpu','vfx','compiler','baker','materials','wasm','navigation','workers','water','lighting','atmosphere','post','vehicles']
for(const key of required)if(!packages.has(key))throw Error('Engine subsystem not included: '+key)
for(const key of ['character','fleet','street','surfaces','geometry','foliage'])if(!parts.has(key))throw Error('Asset library not linked: '+key)
if(inputs.filter(x=>x.endsWith('three/build/three.core.js')).length!==1)throw Error('Expected one shared Three Core')
const audioWorkers=workers.filter(w=>w.name==='sound-bank.worker.js')
if(workers.length!==6||audioWorkers.length!==1||!stats.strictWebGPU)throw Error('Expected five city workers, one PCM worker and WebGPU')
for(const id of ['tps/combat.js','raid/index.js','contracts/index.js','client/hour/director.js','actors/city-hero.js']){
 if(inputs.filter(p=>p.endsWith(id)).length!==1)throw Error('Required integrated runtime '+id)
}
if(!inputs.some(x=>x.endsWith('pipeline/offline-world.bin')))throw Error('World package is missing')
const html=localizedShell(output,project.publicData)
if(scanHtmlExternalUrls(html).length)throw Error('External link in payload')
const filename=clocks?'timed.html':symbols?'observed.html':fast?'preview.html':project.output
const dest=path.join(root,fast?'work':'dist',path.basename(filename))
stats.html=Buffer.byteLength(html)
stats.sha256=sha256(html)
// esbuild reports worker virtual modules with absolute filesystem paths.
// Keep their namespace and record the same game-relative paths as other inputs.
const relativeInputs=inputs.map(f=>{
 const prefix='arc-worker-text:'
 if(!f.startsWith(prefix))return f
 const source=f.slice(prefix.length)
 return prefix+path.relative(dir,path.resolve(dir,source)).split(path.sep).join('/')
})
const provenance={file:filename,stats,staticWorld,interfaceArt,engine:[...packages].sort(),assets:[...parts].sort(),workers,inputs:relativeInputs}
writeOutput(dest,html)
writeOutput(path.join(root,'check',clocks?'timed.report.json':symbols?'profile.report.json':fast?'preview.report.json':'release.report.json'),JSON.stringify(provenance,null,2)+'\n')
console.log('Built',filename,stats.html,'bytes',stats.codec,stats.sha256)
console.log('Linked runtime',provenance.engine.join(' '),'| asset families',provenance.assets.join(' '))
