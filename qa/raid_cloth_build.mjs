// Rebuild the embedded strict IEEE-754 cloth kernel. Ordinary offline
// builds consume the checked-in module and do not require a compiler.
import {fileURLToPath} from 'node:url'
import {join,resolve} from 'node:path'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {setPriority,constants} from 'node:os'
setPriority(0,constants.priority.PRIORITY_BELOW_NORMAL)
const root=fileURLToPath(new URL('../',import.meta.url))
const bin=process.env.ZIG||'zig'
const work=join(root,'work','cloth-compiler')
const dir=join(root,'packages','wasm','kernels','cloth')
for(const child of ['tmp','global','local'])mkdirSync(join(work,child),{recursive:true})
const env={...process.env,TEMP:join(work,'tmp'),TMP:join(work,'tmp'),TMPDIR:join(work,'tmp'),
 ZIG_GLOBAL_CACHE_DIR:join(work,'global'),ZIG_LOCAL_CACHE_DIR:join(work,'local')}
const output=join(work,'elastic.wasm')
const args=['c++','-target','wasm32-freestanding','-nostdlib','-nostdinc++','-std=c++17','-O3',
 '-ffp-contract=off','-fno-fast-math','-mbulk-memory','-msimd128','-fno-rtti','-fno-exceptions','-fno-builtin',
 '-Wl,--no-entry','-Wl,--export-memory','-Wl,--export=__heap_base','-Wl,--export=dress','-Wl,--strip-all',
 '-Wl,-z,stack-size=16384','-o',output,join(dir,'elastic-kernel.cpp')]
const task=spawnSync(bin,args,{cwd:work,env,stdio:'inherit',windowsHide:true})
if(task.status!==0)throw task.error||Error('Cloth kernel build failed '+task.status)
const bytes=readFileSync(output)
const mod=new WebAssembly.Module(bytes)
if(WebAssembly.Module.imports(mod).length)throw Error('Unexpected imports')
const dest=resolve(dir,'elastic-binary.js')
const body="// Built by qa/raid_cloth_build.mjs from elastic-kernel.cpp.\nexport const binary='"+bytes.toString('base64')+"'\n"
// Keep this single-kernel entry point compatible with the engine's combined
// offline verifier. Never rebuild the other kernels as a side effect.
const manifest=join(root,'scripts','embedded-kernels.json')
const rows=JSON.parse(readFileSync(manifest,'utf8'))
const row=rows.find(item=>item.source==='wasm/kernels/cloth/elastic-kernel.cpp')
if(!row)throw Error('Missing embedded cloth manifest entry')
const hash=data=>createHash('sha256').update(data).digest('hex')
const next={sourceHash:hash(readFileSync(join(dir,'elastic-kernel.cpp'),'utf8').replaceAll('\r\n','\n')),
 bytes:bytes.length,sha256:hash(bytes)}
if(process.argv.includes('--verify')){
 if(readFileSync(dest,'utf8').replaceAll('\r\n','\n')!==body||Object.keys(next).some(k=>row[k]!==next[k]))
    throw Error('Embedded kernel needs rebuilding')
}else{
 Object.assign(row,next)
 writeFileSync(dest,body)
 writeFileSync(manifest,JSON.stringify(rows,null,2)+'\n')
}
console.log('Cloth kernel',bytes.length,'bytes',JSON.stringify(WebAssembly.Module.exports(mod)))
