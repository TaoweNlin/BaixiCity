import test from 'node:test'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {createArchiveRecipe} from '../src/recipe.js'

function setup(t){
 const root=mkdtempSync(join(tmpdir(),'arc-archive-'))
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 const set=(path,data)=>writeFileSync(join(root,path),data)
 set('entry.js',"export * from './plot.js'")
 set('plot.js','export const size = 24')
 set('seed.json','51')
 const base={root,schema:'test/1',output:'cache/plots.arcasset',entryPoints:['entry.js'],include:['seed.json']}
 let runs=0
 function recipe(options={}){
   return createArchiveRecipe({...base,async author(source){
     runs++
     return {data:Buffer.from(source),stats:{runs}}
   }, validate(data){assert.equal(data.length,64)},...options})
 }
 return {recipe,set,get runs(){return runs}}
}
test('working-directory independent compilation, cache hit, force, topology and seed changes',async t=>{
 const a=setup(t),b=setup(t),ra=a.recipe(),rb=b.recipe()
 const [p,q]=await Promise.all([ra.ensure(),ra.ensure()])
 assert.equal(a.runs,1);assert.equal(p.cached,false);assert.equal(q.cached,true)
 assert.equal((await rb.ensure()).sha256,p.sha256)
 assert.equal((await ra.ensure({force:true})).cached,false)
 a.set('plot.js','export const size=25')
 const r=await ra.ensure()
 assert.notEqual(r.sha256,p.sha256)
 a.set('seed.json','53')
 const v=await ra.ensure()
 assert.notEqual(r.sha256,v.sha256)
 assert.notEqual((await a.recipe({seed:72}).ensure()).sha256,v.sha256)
})
test('corrupt or incomplete page rebuilds, validated result is the only published input',async t=>{
 const a=setup(t),recipe=a.recipe()
 const r=await recipe.ensure()
 writeFileSync(recipe.target,new Uint8Array(64))
 assert.equal((await recipe.ensure()).cached,false)
 a.set('cache/plots.arcasset.json','{')
 assert.equal((await recipe.ensure()).sha256,r.sha256)
 const bad=a.recipe({validate(){throw Error('invalid topology')}})
 await assert.rejects(bad.ensure({force:true}),/topology/)
 assert.equal((await recipe.ensure()).cached,true)
 const changing=a.recipe({author(source){a.set('plot.js','export const size=21');return {data:Buffer.from(source)}}})
 await assert.rejects(changing.ensure({force:true}),/changed during/)
 assert.equal(String(readFileSync(recipe.target)),r.source)
 assert.throws(()=>a.recipe({output:'../elsewhere.arcasset'}),RangeError)
})
