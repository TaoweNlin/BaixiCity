import {test} from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import fs from 'node:fs'
import {resolveLanguage} from '../game/client/locale/index.js'
import {preferences,profileKey} from '../game/client/preferences.js'
import {localizedShell} from '../tools/site.mjs'

const project=JSON.parse(fs.readFileSync(new URL('../game/game.json',import.meta.url),'utf8'))
const testCard='<html lang="en"><title>'+project.title+'</title><div id="preflight"><b>'+project.title+'</b><small>ARCFORGE 2.0 / STARTING</small><noscript></noscript></div>'
const shell=localizedShell(testCard+'PAYLOAD',project)
const source=shell.match(/<script>(.*?)<\/script>/s)[1]

function openCard(records,protocol='file:',hash=''){
  const title={},status={}
  const document={documentElement:{},getElementById(id){
    assert.equal(id,'preflight')
    return {querySelector(name){return name==='b'?title:status}}
  }}
  const localStorage={getItem(key){
    if(!records)throw new Error('storage disabled')
    return records[key]??null
  }}
  vm.runInNewContext(source,{document,localStorage,location:{protocol,hash}})
  const lang=resolveLanguage(hash==='#audit'?undefined:preferences(project.id,localStorage).language)
  assert.equal(document.documentElement.lang,lang==='en'?'en':'zh-CN')
  assert.equal(document.title,title.textContent)
  assert.equal(title.textContent,lang==='en'?'Baixi City 19.6 · Xinghua Lane':project.title)
  assert.equal(status.textContent,lang==='en'?'XINGHUA LANE　/　LOADING':'杏花里　/　正在载入')
  return lang
}

test('First paint and payload boundary',()=>{
  assert.ok(shell.startsWith('<html lang="en"><title>Baixi City'))
  assert.ok(shell.endsWith('</script>PAYLOAD'))
  assert.ok(!shell.split('<script>')[0].includes('ARCFORGE 2.0'))
})
for(const protocol of ['https:','file:','http:']){
  test(protocol+' English on first launch, denied storage or damaged settings',()=>{
    for(const entries of [{},null,{[profileKey(project.id)]:'oops'},{[profileKey(project.id)]:'{"language":"fr"}'}])
      assert.equal(openCard(entries,protocol),'en')
  })
  test(protocol+' keeps the chosen language and respects newer saves',()=>{
    const old=project.id+'.xinghua.settings.1',current=profileKey(project.id)
    const saved={[old]:'{"language":"zh"}'}
    assert.equal(openCard(saved,protocol),'zh')
    assert.equal(openCard({...saved,[current]:'{"language":"en"}'},protocol),'en')
    assert.equal(openCard({[current]:'{"language":"zh"}'},protocol),'zh')
    assert.equal(openCard(saved,protocol,'#audit'),'en')
  })
}
