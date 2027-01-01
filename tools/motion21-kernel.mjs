// Pure source to embedded SIMD. Rebuilding is optional, no compiler is
// required to run the engine or package an existing game.
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve,dirname} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {spawnSync} from 'node:child_process'
import {strict as assert} from 'node:assert'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const dir=resolve(root,'packages/animation/src/baked'),src=resolve(dir,'contact-simd.cpp')
const file=resolve(dir,'contact-binary.js')
const hash=createHash('sha256')
for(const path of [src,resolve(dir,'pose.h'),resolve(dir,'limb.h'),resolve(dir,'chains.h'),resolve(dir,'reach.h')])hash.update(readFileSync(path,'utf8').replaceAll('\r\n','\n'))
const digest=hash.digest('hex')
if(!process.argv.includes('--check')){
 const work=resolve(root,'work/motion21'),out=resolve(work,'contact.wasm')
 mkdirSync(work,{recursive:true})
 const binary=resolve(root,'../../output/toolchain/ziglang/zig.exe')
 const zig=process.env.ZIG||(existsSync(binary)?binary:'zig')
 const result=spawnSync(zig,['c++','-target','wasm32-freestanding','-nostdlib','-nostdinc++','-O3','-msimd128',
   '-std=c++17','-ffp-contract=off','-fno-rtti','-fno-exceptions','-fno-builtin','-Wl,--no-entry','-Wl,--export-memory',
   '-Wl,--export=base','-Wl,--export=deform','-Wl,--export=contacts','-Wl,--export=palette','-Wl,--export=clearLimb','-Wl,--export=articulate','-Wl,--export=reach','-Wl,--strip-all','-o',out,src],{
   cwd:work,windowsHide:true,encoding:'utf8',
   env:{...process.env,ZIG_GLOBAL_CACHE_DIR:resolve(work,'global'),ZIG_LOCAL_CACHE_DIR:resolve(work,'local')}})
 if(result.error||result.status)throw result.error??Error(result.stderr)
 const bytes=readFileSync(out)
 writeFileSync(file,'// Generated SIMD module from contact-simd.cpp.\nexport const sourceHash="'+digest+'"\nexport const contactCode="'+bytes.toString('base64')+'"\n')
}
const {sourceHash,contactCode}=await import(pathToFileURL(file))
assert.equal(sourceHash,digest)
const bytes=Buffer.from(contactCode,'base64'),mod=new WebAssembly.Module(bytes)
for(const i of WebAssembly.Module.imports(mod))assert.ok(i.module==='math'&&['sin','cos','acos','atan2'].includes(i.name))
const wasm=new WebAssembly.Instance(mod,{math:Math}).exports
for(const key of ['base','deform','contacts','palette','clearLimb','articulate','reach'])assert.equal(typeof wasm[key],'function')
console.log(JSON.stringify({bytes:bytes.byteLength,sourceHash}))
