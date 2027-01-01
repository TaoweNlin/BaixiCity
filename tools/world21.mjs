import path from 'node:path'
import os from 'node:os'
import {fileURLToPath} from 'node:url'
import {promisify} from 'node:util'
import {execFile} from 'node:child_process'
import {createArchiveRecipe} from '@arcforge2/bundler/recipe'
import {openStaticWorld} from '@arcforge2/compiler/world'
import {worldSchema} from '../game/pipeline/offline.js'

const file=fileURLToPath(import.meta.url),root=path.dirname(path.dirname(file))
const recipe=createArchiveRecipe({
  root,schema:worldSchema,output:'game/pipeline/offline-world.bin',
  record:'game/pipeline/offline-world.json',
  entryPoints:['tools/world21-author.mjs','game/pipeline/offline-world.js'],
  include:['node_modules/three/package.json','tools/world21.mjs'],
  external:['three','three/*'],
  async author(source){
    try{os.setPriority(0,os.constants.priority.PRIORITY_BELOW_NORMAL)}catch{}
    const {authorWorld}=await import('./world21-author.mjs')
    return authorWorld(source)
  },
  validate(data,identity){openStaticWorld(data,identity).validate()}
})
export const worldSource21=recipe.fingerprint
// Keep the temporary authoring geometry outside the bundler process.
export function ensureWorld21({force=false}={}){
 return recipe.ensure({force,execute:source=>
    promisify(execFile)(process.execPath,['--no-maglev',file,'--compile-child',source],{cwd:root,windowsHide:true})
 })
}
if(process.argv[1]&&path.resolve(process.argv[1])===file){
 if(process.argv[2]==='--compile-child')await recipe.compile(process.argv[3])
 else console.log(JSON.stringify(await ensureWorld21({force:process.argv.includes('--force')}),null,2))
}
