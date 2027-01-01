import {tracks} from './tracks.js'

// The page is mounted once in the settings gear, not in the city's action menu.
const glyph={
 prev:'<path d="M5 5v14M19 5 8 12l11 7Z"/>',
 next:'<path d="M19 5v14M5 5l11 7-11 7Z"/>',
 play:'<path d="M7 4 20 12 7 20Z" fill="currentColor"/>',
 pause:'<path d="M8 5v14m8-14v14" stroke-width="3.6"/>',
 loop:'<path d="M18 4l3 3-3 3M21 7H8a5 5 0 0 0-5 5m3 8-3-3 3-3m-3 3h13a5 5 0 0 0 5-5"/>',
 sound:'<path d="M3 10v5h4l5 4V5L7 10ZM16 9a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12"/>',
 tunes:[
 'M2 16h20M7 20h10M5 16a7 7 0 1 1 14 0M12 3V2M3 9 1 7m20 2 2-2',
 'M8 8h9l-1 13H9L7 8zm-1-3h11M12 8l2-6h4M9 13h7M4 14v.1M19 4v.1',
 'M2 13C2 2 22 2 22 13l-5-2-5 2-5-2-5 2Zm10 0v6c0 4-4 3-4 0m4-14V3',
 'M15 3a9 9 0 1 0 6 13A9 9 0 0 1 15 3ZM19 5v5m-2.5-2.5h5',
 'M3 17 12 4l9 13-9-4-9 4ZM8 21l4-2 4 2',
 'M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zm13 1h2a3 3 0 0 1 0 6h-2M8 6l1-4m3 4 1-4M3 21h16',
 'M4 21 9 3m11 18L15 3M12 5v2m0 4v3m0 4v4',
 'M8 5V3h8v2M8 17v2h8v-2M12 19v3M7 5h10a6 6 0 0 1 0 12H7A6 6 0 0 1 7 5Zm5 1v10',
 'M3 11 17 3l4 7-15 6Zm9 3-4 7m4-7 4 7M9 8l3 5M3 6v-4M1 4h4']
}
const svg=body=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75">'+body+'</svg>'
const mark=n=>String(n+1).padStart(2,'0')
const messages={
 playing:['单曲循环','On repeat'],load:['切换中…','Loading…'],unlock:['轻触开始播放','Tap to play'],
 mute:['请在「通用」开启游戏声音','Enable sound in General'],silent:['音量为零','Volume at zero'],
 pause:['已暂停','Paused'],hold:['暂时停止','On hold'],record:['唱片播放中 · 配乐已减弱','Record player · music lowered'],error:['解码失败，点击重试','Tap to retry']
}
export function bindMusicSettings(music,p,save){
 const page=document.getElementById('bx-music')
 const get=q=>page.querySelector(q)
 page.setAttribute('translate','no')
 page.innerHTML='<div class="score-player">'+
   '<span class="score-orbit" aria-hidden="true"><i></i></span>'+
   '<div class="score-title"><small>'+svg(glyph.loop)+'<span></span></small><b aria-live="polite"></b></div>'+
   '<div class="score-transport">'+['prev','toggle','next'].map(k=>'<button type="button" data-score="'+k+'">'+(k==='toggle'?'':svg(glyph[k]))+'</button>').join('')+'</div></div>'+
   '<label class="score-volume">'+svg(glyph.sound)+'<span></span><input id="score-level" type="range" min="0" max="100" step="1"><output for="score-level"></output></label>'+
   '<div class="score-section"><span></span><small>BAIXI　/　FM</small></div>'+
   '<div class="score-shelf">'+tracks.map((t,i)=>'<button type="button" data-tune="'+i+'"><span><i>'+mark(i)+'</i>'+svg('<path d="'+glyph.tunes[i]+'"/>')+'</span><b></b></button>').join('')+'</div>'
 const entries=[...page.querySelectorAll('[data-tune]')],prev=get('[data-score=prev]'),next=get('[data-score=next]'),toggle=get('[data-score=toggle]'),range=get('#score-level')
 let locale='',lastIcon='',lastIndex=-1
 const write=(el,v)=>{if(el.textContent!==v)el.textContent=v}
 const aria=(el,v)=>{el.title=v;el.setAttribute('aria-label',v)}
 function refresh(){
  const id=p.musicTrack,english=document.documentElement.lang==='en',t=tracks[id]
  const lang=english?'en':'zh',phase=music.state(),isPlaying=p.sound&&p.musicOn&&!['error','unlock'].includes(phase)
  if(locale!==lang){
   aria(prev,english?'Previous track':'上一首');aria(next,english?'Next track':'下一首')
   const volume=english?'Music volume':'音乐音量'
   write(get('.score-volume span'),volume);range.setAttribute('aria-label',volume)
   write(get('.score-section span'),english?'Music library':'九曲原声')
   for(const [i,b] of entries.entries()){
    const title=english?tracks[i].en:tracks[i].name
    write(b.querySelector('b'),title);aria(b,title)
   }
  }
  if(id!==lastIndex||locale!==lang){
   for(const [i,b]of entries.entries())b.setAttribute('aria-pressed',String(id===i))
   write(get('.score-title b'),english?t.en:t.name)
   lastIndex=id
  }
  locale=lang
  const icon=isPlaying?'pause':'play'
  if(icon!==lastIcon){toggle.innerHTML=svg(glyph[icon]);lastIcon=icon}
  write(get('.score-title small span'),messages[phase][+english])
  aria(toggle,phase==='error'?(english?'Retry':'重试'):isPlaying?(english?'Pause music':'暂停音乐'):(english?'Play music':'播放音乐'))
  toggle.disabled=!p.sound
  page.dataset.phase=phase
  range.value=String(p.musicVolume)
  range.style.setProperty('--pos',p.musicVolume+'%')
  write(get('output'),p.musicVolume+'%')
 }
 function select(id){
  p.musicTrack=(id+tracks.length)%tracks.length
  p.musicOn=true
  music.refresh()
  save();refresh()
 }
 prev.onclick=()=>select(p.musicTrack-1)
 next.onclick=()=>select(p.musicTrack+1)
 toggle.onclick=()=>{
  p.musicOn=music.state()==='error'||music.state()==='unlock'||!p.musicOn
  music.refresh();save();refresh()
 }
 for(const [i,b] of entries.entries())b.onclick=()=>select(i)
 range.oninput=()=>{p.musicVolume=Number(range.value);music.sync();refresh()}
 range.onchange=()=>save()
 music.watch(refresh);refresh()
 return {refresh}
}