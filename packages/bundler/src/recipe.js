// Node-only deterministic archive cache. Expose only the compiled data
// to a game. The builder, dependency scan and validators run outside it.
import fs from 'node:fs'
import path from 'node:path'
import {createHash,randomUUID} from 'node:crypto'
import {build} from 'esbuild'

const hash=b=>createHash('sha256').update(b).digest('hex')
function checked(root,relative){
  const file=path.resolve(root,relative)
  const local=path.relative(root,file)
  if(!local||path.isAbsolute(local)||local==='..'||local.startsWith('..'+path.sep))
    throw new RangeError('Path outside the recipe workspace: '+relative)
  return file
}
function publish(file,data){
  fs.mkdirSync(path.dirname(file),{recursive:true})
  const tmp=file+'.'+randomUUID()+'.writing'
  try{fs.writeFileSync(tmp,data,{flag:'wx'});fs.renameSync(tmp,file)}
  finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp)}
}

/** The caller declares the code entry points, non-imported assets, seed
 * and schema. No machine-specific path or wall time enters the digest.
 * For very large generation jobs run compile() in a child process and
 * pass an executor to ensure(), freeing temporary memory on completion.
 */
export function createArchiveRecipe(options){
  const {schema,entryPoints,include=[],external=[],seed='',author,validate}=options
  if(!schema||!entryPoints?.length||typeof author!=='function')throw new TypeError('A recipe needs schema, entries and an author')
  const root=path.resolve(options.root),target=checked(root,options.output)
  const record=checked(root,options.record??options.output+'.json')
  if(target===record)throw new Error('The manifest must be a separate file')
  let flight=null
  async function fingerprint(){
    const scan=await build({absWorkingDir:root,entryPoints,platform:'node',format:'esm',bundle:true,
      external,outdir:'.arcforge-build-scan',write:false,metafile:true,logLevel:'silent'})
    const files=new Set([...Object.keys(scan.metafile.inputs),...include].map(n=>n.replaceAll('\\','/')))
    const digest=createHash('sha256')
    digest.update(JSON.stringify([schema,seed,entryPoints,external])).update('\0')
    for(const name of [...files].sort()){
      const file=checked(root,name)
      if(file===target||file===record)throw Error('Recipe cannot contain its own output')
      digest.update(name).update('\0').update(hash(fs.readFileSync(file)))
    }
    return digest.digest('hex')
  }
  function probe(source){
    try{
      const meta=JSON.parse(fs.readFileSync(record,'utf8'))
      if(!meta||meta.schema!==schema||meta.source!==source||meta.bytes!==fs.statSync(target).size)return null
      if(hash(fs.readFileSync(target))!==meta.sha256)return null
      return meta
    }catch(e){
       if(e.code==='ENOENT'||e instanceof SyntaxError)return null
       throw e
    }
  }
  async function compile(source){
    source??=await fingerprint()
    const {data,stats}=await author(source)
    if(!(data instanceof Uint8Array)||!data.byteLength)throw TypeError('An archive must be nonempty bytes')
    await validate?.(data,{schema,source})
    const result={schema,source,bytes:data.length,sha256:hash(data),stats}
    const text=JSON.stringify(result,null,2)+'\n'
    if(await fingerprint()!==source)throw Error('Recipe changed during compilation. Run the build again.')
    publish(target,data)
    publish(record,text)
    return result
  }
  async function ensure({force=false,execute=compile}={}){
    while(flight)await flight
    const task=(async()=>{
      const source=await fingerprint()
      let result=force?null:probe(source)
      const cached=!!result
      if(!result){
        await execute(source)
        result=probe(source)
        if(!result)throw Error('Cannot verify compiled archive')
      }
      return {...result,path:target,cached}
    })()
    flight=task
    try{return await task}finally{if(flight===task)flight=null}
  }
  return {target,record,fingerprint,probe,compile,ensure}
}
