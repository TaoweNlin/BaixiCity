import {films,stills} from './catalog.js'

const $=id=>document.getElementById(id)
const html=document.documentElement
const staticLabels=Array.from(document.querySelectorAll('[data-zh]'),node=>[node,node.textContent])
const icon=id=>'<svg aria-hidden="true"><use href="#s-'+id+'"/></svg>'
const pad=n=>String(n).padStart(2,'0')
const player=$('player'),playButton=$('bigplay'),viewer=$('viewer')
const controls=Array.from(document.querySelectorAll('.filters button'))
let lang=0,film=films[0],group='all',expanded=false,current=null,subset=stills
const choose=([en,zh])=>lang?zh:en
// Share only the language with the playable game. A visit alone never writes a save.
const key='baixi.city.preferences.1'
function profileLanguage(){
  try{
    for(const name of [key,'baixi.city.xinghua.settings.1','baixi.city.innerbay.settings.1']){
      const lang=JSON.parse(localStorage.getItem(name)||'{}')?.language
      if(lang==='zh'||lang==='en')return lang
    }
  }catch{}
  return 'en'
}
function rememberLanguage(language){
  try{
    const data=JSON.parse(localStorage.getItem(key)||'{}')
    if(data&&typeof data==='object'&&!Array.isArray(data)){
      localStorage.setItem(key,JSON.stringify({...data,language}))
    }
  }catch{}
}

function illustration(name){
  html.dataset.light=name
  for(const button of document.querySelectorAll('.light-toggle button')){
    button.setAttribute('aria-pressed',String(button.dataset.light===name))
  }
}

function setLanguage(value){
  lang=value==='zh'?1:0
  html.lang=lang?'zh-CN':'en'
  document.title=choose(['Baixi City · Open-world WebGPU game','白汐市 · WebGPU 开放世界'])
  $('locale').lang=lang?'en':'zh-Hans'
  $('locale').textContent=lang?'EN':'中文'
  $('locale').setAttribute('aria-label',lang?'Switch to English':'切换为中文')
  for(const [node,en] of staticLabels)node.textContent=lang?node.dataset.zh:en
  for(const [id,labels] of Object.entries({
    close:['Close','关闭'],prev:['Previous','上一张'],next:['Next','下一张'],
    savefilm:['Download video','下载视频'],saveimage:['Save original image','保存原图'],
    bigplay:['Play video','播放视频']
  }))$(id).setAttribute('aria-label',choose(labels))
  if(!navigator.gpu){
    $('support').classList.add('warning')
    $('support').textContent=choose(['WebGPU is unavailable here. Try desktop Chrome or Edge with hardware acceleration, or watch the films below.','当前浏览器未提供 WebGPU。请使用开启硬件加速的桌面 Chrome 或 Edge，也可以直接观看下方影像。'])
  }
  renderFilms()
  renderGallery()
}

for(const toggle of document.querySelectorAll('.light-toggle button')){
  toggle.addEventListener('click',()=>illustration(toggle.dataset.light))
}
$('locale').addEventListener('click',()=>{
  const next=lang?'en':'zh'
  rememberLanguage(next)
  setLanguage(next)
})

function renderFilms(){
  const container=$('playlist')
  if(!container.children.length){
    for(const f of films){
      const a=document.createElement('a')
      a.className='film'
      a.href='#film/'+f.id
      a.innerHTML='<img width="160" height="90" alt="" loading="lazy" src="thumbs/'+f.poster+'.webp"><span><b></b><small></small></span><time>0:'+pad(f.seconds)+'</time>'
      a.addEventListener('click',ev=>{
        if(ev.metaKey||ev.ctrlKey||ev.altKey||ev.shiftKey)return
        ev.preventDefault()
        history.replaceState(null,'',a.hash)
        select(f,true)
        if(innerWidth<941)$('films').scrollIntoView()
      })
      container.append(a)
    }
  }
  Array.from(container.children).forEach((node,i)=>{
    const f=films[i]
    node.querySelector('b').textContent=choose(f.title)
    node.querySelector('small').textContent=choose(f.kind)
    node.setAttribute('aria-current',String(f===film))
  })
  $('description').textContent=choose(film.copy)
  $('music').textContent=choose(['Original soundtrack  /  ','游戏原声　/　'])+choose(film.track)
  player.setAttribute('aria-label',choose(film.title)+' · '+choose(film.kind))
  $('savefilm').href='films/'+film.id+'.mp4'
}

function play(){
  player.controls=true
  playButton.hidden=true
  player.play().catch(error=>{
    if(error.name!=='AbortError'){
      player.controls=true
      if(error.name==='NotAllowedError')playButton.hidden=false
    }
  })
}
function select(next,autoplay=false){
  if(film!==next){
    player.pause()
    film=next
    player.poster='gallery/'+next.poster+'.jpg'
    player.src='films/'+next.id+'.mp4'
    player.load()
    renderFilms()
    player.controls=false
    playButton.hidden=false
  }
  if(autoplay)play()
}
player.controls=false
playButton.hidden=false
playButton.addEventListener('click',play)
player.addEventListener('play',()=>{playButton.hidden=true;player.controls=true})
player.addEventListener('ended',()=>{playButton.hidden=false;player.controls=false})
$('trailer').addEventListener('click',ev=>{
  if(ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.altKey)return
  ev.preventDefault()
  if(location.hash!=='#film/baixi')history.pushState(null,'','#film/baixi')
  $('films').scrollIntoView()
  select(films[0],true)
})
function route(){
  if(!location.hash.startsWith('#film/'))return
  const f=films.find(f=>f.id===location.hash.slice(6))
  if(f){select(f);$('films').scrollIntoView()}
}
window.addEventListener('hashchange',route)
function renderGallery(){
  subset=stills.filter(entry=>group==='all'||entry.group===group)
  controls.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.group===group)))
  const rows=group==='all'&&!expanded?subset.slice(0,6):subset
  $('stills').replaceChildren(...rows.map(still=>{
    const node=document.createElement('button')
    node.type='button'
    node.className='tile'
    node.innerHTML='<img alt="" width="720" height="405" loading="lazy" decoding="async" src="thumbs/'+still.id+'.webp"><span class="expand">'+icon('expand')+'</span><b></b>'
    node.lastChild.textContent=choose(still.title)
    node.addEventListener('click',()=>openImage(still))
    return node
  }))
  $('more').hidden=group!=='all'||subset.length<=6
  $('more').setAttribute('aria-expanded',String(expanded))
  $('more').firstChild.textContent=expanded?choose(['Show fewer','收起相册']):choose(['Show all '+stills.length+' captures','查看全部 '+stills.length+' 张'])
}
for(const button of controls)button.addEventListener('click',()=>{
  group=button.dataset.group;expanded=false;renderGallery()
})
$('more').addEventListener('click',()=>{
  expanded=!expanded
  renderGallery()
  if(!expanded)$('gallery').scrollIntoView()
  else $('stills').children[6]?.focus({preventScroll:true})
})

function openImage(still){
  current=still
  const src='gallery/'+current.id+'.jpg'
  $('full').src=src
  $('full').alt=choose(current.title)
  $('caption').textContent=choose(current.title)
  $('counter').textContent=pad(subset.indexOf(current)+1)+' / '+pad(subset.length)
  $('saveimage').href=src
  if(!viewer.open){player.pause();viewer.showModal()}
}
function move(delta){
  openImage(subset[(subset.indexOf(current)+subset.length+delta)%subset.length])
}
$('close').onclick=()=>viewer.close()
$('prev').onclick=()=>move(-1)
$('next').onclick=()=>move(1)
viewer.addEventListener('click',e=>{
  if(e.target!==viewer)return
  const r=viewer.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)viewer.close()
})
viewer.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight')move(1)
  if(e.key==='ArrowLeft')move(-1)
})
let origin
$('full').addEventListener('touchstart',e=>{origin=e.touches.length===1?e.touches[0].clientX:undefined},{passive:true})
$('full').addEventListener('touchend',e=>{
  const dx=e.changedTouches[0].clientX-origin
  if(Math.abs(dx)>55)move(dx<0?1:-1)
  origin=undefined
},{passive:true})
setLanguage(profileLanguage())
window.addEventListener('pageshow',e=>{if(e.persisted)setLanguage(profileLanguage())})
route()
