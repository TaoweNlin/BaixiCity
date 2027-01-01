// Optional offline rebuild for the source-level animation, physics and streaming modules added in 2.1.
// Only --compile or --rebuild needs Zig. A normal build reads the checked-in bytes.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {dirname,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const mode=process.argv.includes('--rebuild')?'rebuild':process.argv.includes('--compile')?'compile':'verify'
const dir=resolve(root,'work','embedded-kernels')
const kernels=[
 ['contacts','animation/src/baked','contact-simd.cpp','contact-binary.js','contactCode',['base','deform','contacts','palette','clearLimb','articulate','reach'],0,['pose.h','limb.h','chains.h','reach.h']],
 ['system','physics/src/human','joint-system.cpp','joint-binary.js','jointCode',['data','linear','bounded'],0,[]],
 ['elastic','wasm/kernels/cloth','elastic-kernel.cpp','elastic-binary.js','binary',['__heap_base','dress'],16384,[]],
 ['traffic','vehicles/src','traffic-kernel.cpp','traffic-kernel-binary.js','binary',['base','advance'],0,[]],
 ['packet','streaming/src','packet-kernel.cpp','packet-kernel-binary.js','binary',['__heap_base','packets'],8192,[]]
]
const manifest=resolve(root,'scripts','embedded-kernels.json')
const rows=[]
for(const [name,folder,source,binary,key,symbols,stack,headers] of kernels){
  const path=resolve(root,'packages',folder)
  const src=resolve(path,source),dest=resolve(path,binary)
  const hash=createHash('sha256')
  for(const f of [source,...headers])hash.update(readFileSync(resolve(path,f),'utf8').replaceAll('\r\n','\n'))
  const digest=hash.digest('hex')
  if(mode!=='verify'){
    mkdirSync(dir,{recursive:true})
    const out=resolve(dir,name+'.wasm')
    const args=['c++','-target','wasm32-freestanding','-std=c++17','-nostdlib','-nostdinc++','-O3','-ffp-contract=off',
      ...(stack?['-fno-fast-math','-mbulk-memory']:[]),
      '-msimd128','-fno-rtti','-fno-exceptions','-fno-builtin','-Wl,--no-entry',
      '-Wl,--export-memory',...symbols.map(s=>'-Wl,--export='+s),'-Wl,--strip-all',
      ...(stack?['-Wl,-z,stack-size='+stack]:[]),'-o',out,src]
    const run=spawnSync(process.env.ZIG||'zig',args,{cwd:dir,windowsHide:true,encoding:'utf8',
      env:{...process.env,ZIG_GLOBAL_CACHE_DIR:resolve(dir,'global'),ZIG_LOCAL_CACHE_DIR:resolve(dir,'local')}})
    if(run.error||run.status)throw run.error??Error(run.stderr)
    const next=readFileSync(out)
    assert(WebAssembly.validate(next),name+' compiler output')
    if(mode==='rebuild'){
      const js=readFileSync(dest,'utf8').replaceAll('\r\n','\n')
      const comment=js.slice(0,js.indexOf('\n')+1)
      const signature=stack?'':'export const sourceHash="'+digest+'"\n'
      const mark=stack?"'":'"'
      writeFileSync(dest,comment+signature+'export const '+key+'='+mark+next.toString('base64')+mark+'\n')
    }else{
      const js=await import(pathToFileURL(dest))
      assert(next.equals(Buffer.from(js[key],'base64')),source+' and embedded kernel differ')
    }
  }
  const js=await import(pathToFileURL(dest))
  if(js.sourceHash)assert.equal(js.sourceHash,digest,'Stale module '+name)
  const bytes=Buffer.from(js[key],'base64'),mod=new WebAssembly.Module(bytes)
  const exports=WebAssembly.Module.exports(mod).map(x=>x.name)
  for(const s of ['memory',...symbols])assert(exports.includes(s),'Missing export '+s)
  for(const i of WebAssembly.Module.imports(mod)){
    assert(i.kind==='function'&&i.module==='math'&&(name==='contacts'&&['sin','cos','acos','atan2'].includes(i.name)||name==='traffic'&&['sin','cos'].includes(i.name)),'Unknown import '+i.name)
  }
  rows.push({source:folder+'/'+source,sourceHash:digest,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')})
  console.log(mode,name,bytes.length,'bytes')
}
if(mode==='rebuild')writeFileSync(manifest,JSON.stringify(rows,null,2)+'\n')
else assert.deepEqual(rows,JSON.parse(readFileSync(manifest,'utf8')))
