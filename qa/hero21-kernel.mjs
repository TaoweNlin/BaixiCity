// Optional rebuild only. The ship target embeds the generated module.
import {existsSync,readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {spawnSync} from 'node:child_process'
import {strict as assert} from 'node:assert'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const dir=resolve(root,'packages/physics/src/human'),src=resolve(dir,'joint-system.cpp')
const file=resolve(dir,'joint-binary.js')
const digest=createHash('sha256').update(readFileSync(src,'utf8').replaceAll('\r\n','\n')).digest('hex')
if(!process.argv.includes('--check')){
 const work=mkdtempSync(resolve(tmpdir(),'arcforge-joints-')),out=resolve(work,'system.wasm')
 try{
   const binary=resolve(root,'../../output/toolchain/ziglang/zig.exe')
   const zig=process.env.ZIG||(existsSync(binary)?binary:'zig')
   const result=spawnSync(zig,['c++','-target','wasm32-freestanding','-nostdlib','-nostdinc++','-O3','-msimd128',
     '-std=c++17','-ffp-contract=off','-fno-rtti','-fno-exceptions','-fno-builtin','-Wl,--no-entry','-Wl,--export-memory',
     '-Wl,--export=data','-Wl,--export=linear','-Wl,--export=bounded','-Wl,--strip-all','-o',out,src],{
     cwd:work,windowsHide:true,encoding:'utf8',
     env:{...process.env,ZIG_GLOBAL_CACHE_DIR:resolve(work,'global'),ZIG_LOCAL_CACHE_DIR:resolve(work,'local')}})
   if(result.error||result.status)throw result.error??Error(result.stderr)
   const bytes=readFileSync(out)
   writeFileSync(file,'// Generated from joint-system.cpp with qa/hero21-kernel.mjs.\nexport const sourceHash="'+digest+'"\nexport const jointCode="'+bytes.toString('base64')+'"\n')
 }finally{
   assert.equal(dirname(work),resolve(tmpdir()))
   rmSync(work,{recursive:true,force:true})
 }
}
const {sourceHash,jointCode}=await import(pathToFileURL(file))
assert.equal(sourceHash,digest)
const bytes=Buffer.from(jointCode,'base64'),mod=new WebAssembly.Module(bytes)
assert.deepEqual(WebAssembly.Module.imports(mod),[])
const wasm=new WebAssembly.Instance(mod).exports
for(const key of ['data','linear','bounded'])assert.equal(typeof wasm[key],'function')
console.log(JSON.stringify({bytes:bytes.byteLength,sourceHash}))
