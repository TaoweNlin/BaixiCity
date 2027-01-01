"""Build a self-contained, frame-addressable two-version review."""
from pathlib import Path
import base64,json,hashlib
from verify_ui import check,root
out=root/'output/raid10'
plates=out/'joint-clips'
file=out/'白汐市_青岚04与05_逐帧对照.html'
movie=out/'白汐市_青岚04与05_掩体关节对照.mp4'
captions={
 '矮墙转身':'看后脚离地、骨盆转向和枪托经过胸前的顺序。',
 '换脚承重':'看跪姿换边时的膝盖轮廓和两只鞋的朝向。',
 '沿墙移动':'看抬髋起步、沿墙迈步和停下时的重心变化。',
 '侧身瞄准':'看靠墙一侧的髋、肩和枪口如何移出墙角。',
 '收枪回掩':'看小臂、肩膀和头部如何退回掩体。',
 '高墙换向':'看双脚相对骨盆的位置，留意两膝经过正面的一刻。',
 '肩肘与腰线':'看袖山、肘部、腰带和拉链在转动时的形状。',
 '换边出枪':'看收枪、转身、换步和再次探身的衔接。',
 '中断离墙':'在转身中途解除贴墙，观察腰部和手脚如何回到站姿。',
 '贴墙换枪':'切换武器时，留意左侧画面第 497 帧的瞬间站起。',
 '跪姿换弹':'看托枪手与弹匣怎样绕开膝盖，回到枪身。',
 '盲射回收':'看探出枪口和收回时的肩肘与左右腿支撑。'}
def write():
 def stats(n):return json.loads((plates/n/'timeline.json').read_text(encoding='utf8'))
 a,b=stats('04'),stats('05')
 assert len(a['frames'])==len(b['frames'])==612 and a['cuts']==b['cuts']
 assert b['sha256']==hashlib.sha256((root/'dist'/b['file']).read_bytes()).hexdigest()
 cuts=[]
 for c in b['cuts']:
    if not cuts or cuts[-1]['name']!=c['name']:
       cuts.append(dict(name=c['name'],note=captions[c['name']],start=c['start'],rate=c['rate']))
 assert len(cuts)==12
 html=r"""<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>白汐市 · 青岚掩体动作对照</title>
<style>
:root{color-scheme:dark;--ink:#eef4fc;--line:#273744;--a:#70ead9;--hint:#a3b4c6;font:15px/1.5 "Microsoft YaHei UI","PingFang SC",sans-serif;color:var(--ink);background:#0c121b}
*{box-sizing:border-box}body{margin:0}button,select{font:inherit;border:0;color:inherit;background:none;cursor:pointer;white-space:nowrap}button{display:flex;align-items:center;justify-content:center;gap:.5em}button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid var(--a);outline-offset:2px}button:hover,select:hover{color:var(--a)}
svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.85;stroke-linecap:round;stroke-linejoin:round}
main{width:min(1780px,96vw);margin:0 auto;padding:clamp(9px,2.5vh,30px) 0 12px}
header,.row,.meta,.transport,.tools,nav,.time{display:flex;align-items:center;gap:12px}header,.meta,.row{justify-content:space-between}
header{padding-bottom:clamp(10px,2vh,21px)}.brand{display:flex;align-items:center;gap:12px}.logo{width:36px;height:36px;color:var(--a);stroke-width:2.5}
h1{font-size:20px;letter-spacing:.04em;margin:0}small{font-size:12px;color:var(--hint)}.modes{display:flex;background:#172431;border:1px solid var(--line);padding:3px;border-radius:8px;gap:3px}.modes button{padding:6px 16px;font-size:14px;color:var(--hint);border-radius:5px}.modes button[aria-pressed=true]{background:#314757;color:#fff}
#panel{background:#101c2c;border:1px solid #2a4051;border-radius:11px;overflow:hidden}
#well{display:grid;place-items:center;width:100%;height:min(68vh,48.2vw,885px);background:#070c13}
.screen{max-width:100%;height:100%;aspect-ratio:1760/884;overflow:hidden;cursor:pointer;position:relative}
video{display:block;position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
#well.single .screen{aspect-ratio:880/884}#well.single video{width:200%}#well.only05 video{transform:translateX(-50%)}
#panel:fullscreen{width:100vw;height:100vh;display:flex;flex-direction:column;justify-content:center;border:0;border-radius:0}
#panel:fullscreen #well{height:min(calc(100vh - 99px),50.23vw)}#panel:fullscreen #well.single{height:min(calc(100vh - 99px),100.45vw)}
.controls{padding:10px 22px 13px}
.track{position:relative;height:19px;display:flex;align-items:center;--played:0%}
.rail{height:5px;background:linear-gradient(90deg,var(--a) var(--played),#344654 var(--played));border-radius:4px;width:100%;position:relative}
.rail i{position:absolute;top:-1px;width:2px;height:7px;background:#101c2c}.rail:after{content:"";position:absolute;left:var(--played);top:50%;width:12px;height:12px;background:#ecfff9;border-radius:50%;box-shadow:0 0 0 3px #66ead730;transform:translate(-50%,-50%)}
input{position:absolute;inset:0;margin:0;width:100%;height:100%;opacity:0;cursor:ew-resize}
.row{margin-top:5px}.transport,.tools{gap:7px}.transport button,.tools button,.tools select{padding:6px 10px;border-radius:5px;font-size:14px}.transport button:hover,.tools button:hover{background:#ffffff0d}
#play{width:38px;height:34px;color:#08171a;background:var(--a)}#play svg{fill:currentColor}
.time{gap:10px;margin-left:9px;font:13px Consolas,monospace;color:var(--hint)}#frame{color:white}#loop[aria-pressed=true]{color:var(--a);background:#6cf7dd15}
select{background:#1e3040;border:1px solid #364958}nav{flex-wrap:wrap;gap:7px;padding-top:14px}nav button{padding:7px 13px;border:1px solid var(--line);border-radius:7px;color:#cbdae9;background:#121d28;font-size:14px}nav em{font:12px Consolas,monospace;color:#748da5}nav button[aria-pressed=true]{border-color:#60d8c9;background:#132e35;color:var(--a)}nav button[aria-pressed=true] em{color:inherit}
.meta{margin-top:10px;flex-wrap:wrap}.meta p{margin:0;font-size:14px;color:var(--hint)}kbd{display:inline-block;padding:1px 4px;background:#1a2835;border-radius:4px}
@media(max-width:1120px){nav button{font-size:13px;padding:5px 10px}nav em{display:none}.meta{gap:3px}.controls{padding:7px 11px 9px}}
@media(max-width:800px){h1{font-size:17px}.logo{display:none}.tools span,.time .sum{display:none}.time{margin-left:1px}.modes button{font-size:12px;padding:5px 9px}.tools{gap:2px}.transport{gap:1px}.row{gap:2px}.transport button,.tools button,.tools select{padding:5px}.meta small{display:none}#well.single{height:min(62vh,94vw)}}
@media(max-width:520px){header{flex-wrap:wrap;gap:8px}.brand small{display:none}#time{display:none}.time{font-size:11px}.modes button{padding:5px 8px}.controls{padding:6px 7px}nav{gap:5px}nav button{font-size:12px;padding:6px 8px}.transport button,.tools button,.tools select{font-size:12px}#frame{white-space:nowrap}}
#marks{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0 4px;font-size:12px;color:var(--hint)}#marks button{font:inherit;background:#1c2a37;border-radius:4px;padding:4px 9px;gap:6px}#marks b{font:11px Consolas,monospace;color:#67d6c5}#marks button[aria-pressed=true]{background:#254d50;color:#edfffd}
@media(min-width:801px){
 main{padding:clamp(10px,1.6vh,24px) 0 9px}header{padding-bottom:clamp(9px,1.4vh,18px)}
 nav{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:6px;padding-top:11px}
 nav button{padding:7px 2px;gap:5px;font-size:clamp(13px,.92vw,15px)}nav em{font-size:11px}
 #well{height:min(69vh,48.2vw,885px,max(290px,calc(100vh - 271px)))}
 .controls{padding-top:7px;padding-bottom:9px}#marks{margin-top:9px}.meta{margin-top:6px}
}
@media(min-width:801px) and (max-width:1350px){nav em{display:none}}
@media(min-width:801px) and (max-width:1160px){
 nav{grid-template-columns:repeat(6,1fr)}#well{height:min(48.2vw,max(285px,calc(100vh - 308px)))}
}
</style></head><body><main>
<header><div class="brand"><svg viewBox="0 0 36 36" class="logo"><path d="M4 15 15 4h16L19 16H10L4 22M32 21 21 32H5l12-12h9l6-6"/></svg><div><small>白汐市　 /　 断讯泊位</small><h1>青岚 · 掩体动作对照</h1></div></div>
<div class="modes" role="group" aria-label="画面"><button data-mode="pair" aria-pressed="true">并排</button><button data-mode="only04">只看 04</button><button data-mode="only05">只看 05</button></div></header>
<div id="panel"><div id="well"><div class="screen"><video playsinline muted preload="auto" aria-label="两个版本的实机动作"></video></div></div>
<div class="controls"><div class="track"><div class="rail"></div><input id="seek" type="range" min="0" max="611" value="0" step="1" aria-label="视频帧"></div>
<div class="row"><div class="transport">
<button id="play" title="播放或暂停（空格）" aria-label="播放"><svg viewBox="0 0 24 24"><path d="M6 4 20 12 6 20Z"/></svg></button>
<button id="back" title="上一帧（←）" aria-label="上一帧"><svg viewBox="0 0 24 24"><path d="M5 5v14M18 5 8 12 18 19Z"/></svg></button>
<button id="next" title="下一帧（→）" aria-label="下一帧"><svg viewBox="0 0 24 24"><path d="M19 5v14M6 5l10 7-10 7Z"/></svg></button>
<div class="time"><b id="frame"></b><span id="time"></span><span class="sum"> / 20.40s</span></div>
</div><div class="tools">
<button id="loop" aria-pressed="false" aria-label="循环当前动作" title="循环当前动作"><svg viewBox="0 0 24 24"><path d="m15 2 4 4-4 4M19 6H7a4 4 0 0 0-4 4v2m6 10-4-4 4-4M5 18h12a4 4 0 0 0 4-4v-2"/></svg><span>循环本段</span></button>
<select id="speed" aria-label="播放速度"><option value="1">1×</option><option value=".5">0.5×</option><option value=".25">0.25×</option></select>
<button id="big" title="全屏" aria-label="全屏"><svg viewBox="0 0 24 24"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg></button></div>
</div></div></div><nav aria-label="切换动作"></nav><div id="marks" role="group" aria-label="重点帧"><span>定格看细节</span></div><div class="meta"><p id="caption"></p><small>同机位 · 同输入　<kbd>←</kbd> <kbd>→</kbd> 逐帧　<kbd>空格</kbd> 播放</small></div>
</main>
<script>
const $=s=>document.querySelector(s),v=$('video'),nav=$('nav'),seek=$('#seek'),cuts=__CUTS__,fps=30,total=612
let active=-1,loop=-1,idx=0
const size=()=>{const w=$('#well'),ratio=w.classList.contains('single')?880/884:1760/884,screen=$('.screen'),width=Math.floor(Math.min(w.clientWidth,w.clientHeight*ratio));screen.style.width=width+'px';screen.style.height=(width/ratio)+'px'}
new ResizeObserver(size).observe($('#well'));size()
function press(b,state){b.setAttribute('aria-pressed',state?'true':'false')}
function draw(frame){
 idx=Math.max(0,Math.min(frame,total-1));seek.value=idx
 $('.track').style.setProperty('--played',idx/(total-1)*100+'%')
 $('#frame').textContent='F '+String(idx+1).padStart(3,'0')
 $('#time').textContent=(idx/fps).toFixed(2)+'s'
 document.querySelectorAll('#marks button').forEach(b=>press(b,idx===+b.dataset.idx))
 const c=cuts.findLastIndex(o=>o.start<=idx)
 if(c===active)return
 active=c;cuts.forEach((s,n)=>press(nav.children[n],c===n))
 $('#caption').textContent=cuts[c].note
}
function jump(n,pause=true){
 if(pause)v.pause()
 const frame=Math.max(0,Math.min(total-1,Math.round(n)))
 draw(frame);v.currentTime=(frame+.2)/fps
 if(loop>=0)loop=active
}
cuts.forEach((c,i)=>{
 const b=document.createElement('button')
 b.innerHTML='<em>'+('0'+(i+1)).slice(-2)+'</em>'+c.name
 b.onclick=()=>jump(c.start,v.paused);nav.append(b)
 if(i){const t=document.createElement('i');t.style.left=c.start/(total-1)*100+'%';$('.rail').append(t)}
})
for(const [k,label] of [[86,'双膝换向'],[140,'横移抬脚'],[304,'托枪手'],[318,'枪托与袖口'],[496,'切枪瞬间'],[556,'换弹过膝']]){
 const b=document.createElement('button')
 b.dataset.idx=k;b.innerHTML='<b>F '+String(k+1).padStart(3,'0')+'</b>'+label
 b.onclick=()=>jump(k)
 $('#marks').appendChild(b)
}
function refresh(){
 if(!v.paused&&!v.seeking){
   const t=Math.floor(v.currentTime*fps+.0001)
   if(loop>=0&&t>=(cuts[loop+1]?.start??total))jump(cuts[loop].start,false)
   else draw(t)
 }
 requestAnimationFrame(refresh)
}
function play(){if(!v.paused){v.pause();return}if(idx===total-1)jump(loop<0?0:cuts[loop].start);v.play()}
v.onended=()=>{if(loop>=0){jump(cuts[loop].start);v.play()}else draw(total-1)}
v.onplay=v.onpause=()=>{$('#play svg').innerHTML=v.paused?'<path d="M6 4 20 12 6 20Z"/>':'<path d="M6 4h3v16H6z M15 4h3v16h-3z"/>';$('#play').setAttribute('aria-label',v.paused?'播放':'暂停')}
v.onerror=()=>{$('#caption').textContent='浏览器未能解码这段 H.264 视频。请使用支持 MP4 的浏览器打开。'}
$('#play').onclick=v.onclick=play
$('#back').onclick=()=>jump(idx-1)
$('#next').onclick=()=>jump(idx+1)
$('#loop').onclick=()=>{loop=loop<0?active:-1;press($('#loop'),loop>=0)}
$('#speed').onchange=e=>v.playbackRate=+e.target.value
$('#big').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('#panel').requestFullscreen()
seek.oninput=()=>jump(+seek.value)
document.querySelectorAll('.modes button').forEach(b=>b.onclick=()=>{
 document.querySelectorAll('.modes button').forEach(n=>press(n,b===n))
 $('#well').className=b.dataset.mode==='pair'?'':'single '+b.dataset.mode
 size()
})
document.addEventListener('keydown',e=>{
 if(e.target.nodeName==='SELECT')return
 if(e.code==='Space'){e.preventDefault();play()}
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();jump(idx+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?10:1))}
})
draw(0);refresh();v.src='data:video/mp4;base64,__VIDEO__'
</script></body></html>"""
 file.write_text(html.replace('__CUTS__',json.dumps(cuts,ensure_ascii=False)).replace('__VIDEO__',base64.b64encode(movie.read_bytes()).decode('ascii')),encoding='utf8')
 print(file,file.stat().st_size)
def verify(size):
 with check(file,size=size) as p:
  p.wait_for_function('document.querySelector("video").readyState>=2',timeout=18000)
  def ready():p.wait_for_function('!document.querySelector("video").seeking')
  ready()
  assert p.evaluate("v.videoWidth===1760&&v.videoHeight===884&&Math.abs(v.duration-20.4)<.02")
  p.locator('nav button').nth(6).click()
  p.keyboard.press('ArrowRight');ready()
  assert p.evaluate("idx===296&&v.paused")
  p.locator('#back').click();ready()
  p.locator('#loop').click();p.locator('#speed').select_option('.5')
  p.locator('#play').click()
  p.wait_for_function('idx>299',timeout=9000)
  p.locator('#play').click();ready()
  assert p.evaluate('loop===6&&v.playbackRate===.5')
  p.locator('#marks button').nth(4).click();ready()
  assert p.evaluate("idx===496&&v.paused&&active===9")
  p.locator('#marks button').nth(3).click();ready()
  assert p.evaluate("idx===318&&active===6")
  if size[0]>1160:assert p.evaluate('window.scrollY===0&&document.documentElement.scrollHeight<=innerHeight+2')
  if size[0]>860:p.screenshot(path=out/'viewer-check.jpg',type='jpeg',quality=94)
  p.locator('button[data-mode=only05]').click()
  assert p.evaluate("v.getBoundingClientRect().width>1.99*document.querySelector('.screen').getBoundingClientRect().width")
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  p.keyboard.press('ArrowLeft');ready()
  assert p.evaluate('idx===317&&v.paused')
  if size[0]<860:p.screenshot(path=out/'viewer-phone.jpg',type='jpeg',quality=94)
if __name__=='__main__':
 write()
 for size in [(1320,852),(390,820)]:verify(size)