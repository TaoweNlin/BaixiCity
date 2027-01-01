import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {join,dirname,basename,resolve} from 'node:path'
import {copyFileSync,existsSync,lstatSync,mkdirSync,readFileSync,statSync,writeFileSync} from 'node:fs'
import {films,stills} from '../site/catalog.js'

const root=fileURLToPath(new URL('..',import.meta.url))
const dest=join(root,'_site')
const project=JSON.parse(readFileSync(join(root,'game/game.json'),'utf8'))
const report=JSON.parse(readFileSync(join(root,'check/release.report.json'),'utf8'))
const {stats}=report
const name=project.output
if(name!==basename(name)||!name.endsWith('.html')||report.file!==name||!stats.strictWebGPU||stats.qa)
  throw Error('Build a release with npm run build before publishing.')
const bytes=readFileSync(join(root,'dist',name))
const digest=createHash('sha256').update(bytes).digest('hex')
const head=bytes.subarray(0,12500).toString()
if(stats.html!==bytes.length||stats.sha256!==digest||!head.includes('<html lang="en">')||!head.includes('Baixi City')||!head.includes('three.js authors')||!head.includes('Arseny Kapoulkine')||!head.includes('TaoweNlin'))
  throw Error('The checked game, language, or license notices do not match the standalone file.')
const registered=new Set()
function target(file){
  const out=join(dest,file)
  if(!/^[a-zA-Z0-9_./-]+$/.test(file)||file.includes('..')||registered.has(file))throw Error('Invalid public path '+file)
  registered.add(file)
  for(const item of new Set([dest,dirname(out),out])){
    if(existsSync(item)&&lstatSync(item).isSymbolicLink())throw Error('Symlink in site output '+item)
  }
  mkdirSync(dirname(out),{recursive:true})
  return out
}
function add(name,source='site/'+name){
  const from=resolve(root,source)
  const entry=lstatSync(from)
  if(!entry.isFile()||!entry.size||entry.size>50*1024*1024)throw Error('Missing or oversized media '+name)
  copyFileSync(from,target(name))
}
for(const name of ['style.css','app.js','catalog.js','mark.svg','title.svg'])add(name)
add('day.webp','art/blue-hour/noon.webp')
add('night.webp','art/blue-hour/hero.webp')
add('LICENSE','LICENSE')
add('THIRD_PARTY_NOTICES.md','THIRD_PARTY_NOTICES.md')
for(const still of stills){
  add('gallery/'+still.id+'.jpg')
  add('thumbs/'+still.id+'.webp')
}
for(const film of films){
  if(!stills.some(still=>still.id===film.poster))throw Error('Unknown poster '+film.id)
  add('films/'+film.id+'.mp4')
}
const page=readFileSync(join(root,'site/index.html'),'utf8')
  .replaceAll('__SIZE__',(bytes.length/1048576).toFixed(1)+' MiB')
  .replaceAll('BaixiCity-19.6.html',name)
  .replace(/\d+ game captures/,stills.length+' game captures')
  .replace(/\d+ 张实机画面/,stills.length+' 张实机画面')
writeFileSync(target('index.html'),page)
writeFileSync(target('play/index.html'),bytes)
writeFileSync(target('SHA256SUMS'),digest+'  play/index.html\n')
writeFileSync(target('.nojekyll'),'')
const total=[...registered].reduce((n,f)=>n+statSync(join(dest,f)).size,0)
console.log('Built _site with',stills.length,'screenshots,',films.length,'films and the English game.')
console.log('Total',total,'bytes. Standalone SHA-256',digest)
