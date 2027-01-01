import {inlet,inletFormat} from './inlet.js'
import {harborFormat} from './harbor.js'
import {controls} from './interface.js'
import {places} from './places.js'
import {actions,format} from './actions.js'

// Localize presentation only. Never pass English display names back into
// the world, route solver, input commands or save data as identifiers.
const normalize=s=>s.trim().replace(/\s+/gu,' ')
const table=new Map()
for(const group of [controls,places,actions,inlet]){
 for(const line of group.trim().split('\n')){
  if(!line.trim())continue
  const [zh,en]=line.split('|')
  if(!zh||!en)throw Error('Invalid locale entry '+line)
  table.set(normalize(zh),en.trim())
 }
}
const han=/[\u3400-\u9fff]/
export let english=false
// Shared by the preflight card and the game, including the downloaded file.
export function resolveLanguage(saved){
 return saved==='zh'?'zh':'en'
}
export function setLanguage(code){
 english=code==='en'
 document.documentElement.lang=english?'en':'zh-CN'
 document.title=t('白汐市 19.6 · 杏花里')
 localize(document.body)
}
function translate(s){
 if(!han.test(s))return s
 const label=table.get(s)
 if(label)return label
 const field=harborFormat(s,translate)
 if(field)return field
 if(s.includes('·'))return s.split(/\s*·\s*/).map(translate).join(' · ')
 return inletFormat(s,translate)??format(s,translate)??(s.includes(' / ')?s.split(' / ').map(translate).join(' / '):s)
}
export function t(value){
 const src=String(value)
 if(!english||!han.test(src))return src
 const text=translate(normalize(src))
 return (/^\s/.test(src)?' ':'')+text+(/\s$/.test(src)?' ':'')
}
// Track authored text per node, so switching back restores exact punctuation,
// spaces and keycaps, even when several labels share an English translation.
const originals=new WeakMap()
function resolve(node,raw,attribute=false){
 const old=originals.get(node)
 if(old?.last===raw&&old.en===english)return raw
 const source=old?.last===raw?old.source:raw
 if(!han.test(source)){if(old)originals.delete(node);return source}
 const last=attribute&&source==='关闭'&&english?'Close':t(source)
 originals.set(node,{source,last,en:english})
 return last
}
export function localize(root){
 if(!root)return
 if(root.nodeType===3){
   const value=resolve(root,root.data)
   if(value!==root.data)root.data=value
   return
 }
 if(root.nodeType!==1||['SCRIPT','STYLE','NOSCRIPT','TEMPLATE'].includes(root.tagName)||root.localName==='svg'||root.getAttribute('translate')==='no')return
 for(const key of ['aria-label','title','placeholder']){
   const attr=root.getAttributeNode(key)
   if(attr){
     const value=resolve(attr,attr.value,true)
     if(value!==attr.value)attr.value=value
   }
 }
 for(let child=root.firstChild;child;child=child.nextSibling)localize(child)
}
// Dynamic HUD values skip both translation and DOM writes on stable frames.
// The entire tree is visited only on mount or a language change.
export function writeText(node,raw){
 const source=String(raw)
 const text=node.nodeType===3?node:node.firstChild
 const old=text&&originals.get(text)
 if(old&&old.en===english&&old.source===source&&old.last===text.data)return
 const last=t(source)
 if(node.textContent!==last)node.textContent=last
 const dest=node.nodeType===3?node:node.firstChild
 if(dest&&han.test(source))originals.set(dest,{source,last,en:english})
 else if(dest&&old)originals.delete(dest)
}
