"""Create the portable film viewer from the verified final capture and its event clock."""
import base64,subprocess,html,json,hashlib
from pathlib import Path
root=Path(__file__).resolve().parents[1]
out=root/'output/raid10'
source=out/'白汐市09_外港突围_实机.mp4'
dest=out/'白汐市09_外港实机回放.html'
def playback(folder='harbor'):
 data=json.loads((out/'reels'/folder/'timeline.json').read_text(encoding='utf8'))
 build=json.loads((root/'check/release.report.json').read_text(encoding='utf8'))
 assert build['stats']['sha256']==data['sha256']
 def when(kind,value=None):
    return next(t for t,k,v in data['events'] if k==kind and (value is None or value==v))
 def still(time,name):
    f=out/(name+'.jpg')
    subprocess.run(['ffmpeg','-v','error','-y','-nostdin','-ss',str(time),'-threads','2','-i',str(source),'-frames:v','1','-q:v','2','-threads','1',str(f)],check=True)
    return base64.b64encode(f.read_bytes()).decode()
 d=when('barrel')
 shield=when('supply')
 poster=still(d+.16,'外港09_爆燃')
 still(6.1,'外港09_侧翼')
 still(11.64,'外港09_交叉火力')
 chapters=[
  (0,'贴靠矮墙','看清哨兵位置，探身打短点射'),
  (max(0,d-.5),'引爆燃料桶','炸开木箱，打通正面射界'),
  (d+.75,'截住左翼','换手枪迎击冷柜旁的绕行敌人'),
  (when('rush')-.23,'转移到钢管架','顺青色标线推进，留意右侧来弹'),
  (shield-1.7,'补盾反击','借十字补给站打掉最后一名守卫'),
  (when('stage',['pier','carry'])+.12,'穿过一号闸','沿仓库中线进入下一战区')]
 buttons=''.join('<button class="jump" data-time="%.3f"><em>%02d</em><span><b>%s</b><small>%s</small></span><time>00′%02d″</time></button>'%(t,i+1,title,tip,int(t))for i,(t,title,tip)in enumerate(chapters))
 movie=base64.b64encode(source.read_bytes()).decode()
 sheet="""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>白汐市 · 外港交锋 10</title>
<style>
*{box-sizing:border-box}html{color-scheme:dark;--fg:#f1f5fa;--ink:#090e17;--blue:#7de6e5;--gold:#ffc462;background:#0a111b;color:var(--fg);font:15px/1.5 'Microsoft YaHei UI','Segoe UI',sans-serif}
body{margin:0;min-height:100dvh;display:grid;align-content:center;background:radial-gradient(ellipse at 17% 0,#18374b55,transparent 60%),linear-gradient(140deg,#0b1621,#080e16 84%)}
main{width:min(94vw,1770px);margin:2.6vh auto;container-type:inline-size}
header,nav,.bar,footer,.controls{display:flex;align-items:center}header{justify-content:space-between;margin:0 0 1.42em}nav{gap:20px}.logo{font:italic 900 1.27em Arial;letter-spacing:-1px;color:#071827;background:var(--gold);padding:4px 11px;transform:skew(-9deg)}
h1{font-size:clamp(22px,2vw,37px);margin:0;letter-spacing:.08em}.eyebrow{font-size:10px;font-weight:700;letter-spacing:.29em;color:var(--blue);margin-bottom:.22em}
header i{font-weight:300;color:#8297a7;font-style:normal;letter-spacing:.12em;font-size:clamp(12px,1.1vw,18px)}
button,a{color:inherit;background:transparent;font:inherit;border:0;cursor:pointer;text-decoration:none}
a{padding:.66em 1.35em;font-weight:700;background:#153347;color:#9cf9f7;border:1px solid #3a686f}
a:hover{background:#2e555f}.show{display:grid;grid-template-columns:minmax(0,1fr) clamp(274px,23%,399px);gap:clamp(15px,2.1vw,40px)}
video{display:block;width:100%;aspect-ratio:16/9;background:black;border-radius:3px;box-shadow:0 22px 55px #01081556;object-fit:contain}
aside{display:flex;flex-direction:column;justify-content:space-between;border-top:1px solid #4a6170}
.jump{position:relative;width:100%;text-align:left;font-size:clamp(13px,1.08vw,19px);display:flex;align-items:center;gap:1.1em;flex:1 0 0;padding:.8em;border-bottom:1px solid #2f404e}
.jump:before{content:'';position:absolute;inset:0 auto 0 0;width:3px;background:transparent}
.jump em{align-self:flex-start;margin-top:.2em;font:italic 700 1.08em Arial;color:#7c91a2}.jump:hover{background:#102433}
.jump b{letter-spacing:.02em}.jump small{display:block;color:#90a7b6;font-size:.805em;line-height:1.55;margin-top:.38em}
time{margin-left:auto;align-self:flex-start;font:12px/1.8 Consolas,monospace;color:#90a5b6;white-space:nowrap}
.jump[aria-current=true]{background:linear-gradient(103deg,#143442,#10233688)}.jump[aria-current=true] em,.jump[aria-current=true] time,.jump[aria-current=true] b{color:var(--blue)}
.jump[aria-current=true]:before{background:var(--blue)}.controls{gap:.6em;margin-top:1.22em;flex-wrap:wrap}
.controls button{font-weight:600;font-size:.91em;background:#112330;min-width:62px;border:1px solid #2a3e4c;padding:.5em .85em;border-radius:3px}
.controls button:hover,.controls button[aria-pressed=true]{color:#091623;background:var(--blue)}
.controls output{margin-left:auto;font:14px Consolas,monospace;color:var(--gold)}
footer{gap:2.5em;flex-wrap:wrap;font-size:12px;color:#8da4b6;margin-top:1.4em}
footer span:last-child{margin-left:auto;letter-spacing:.1em}
@media(max-width:930px){body{align-content:start}main{margin:18px auto}.show{grid-template-columns:1fr}aside{display:grid;grid-template-columns:1fr 1fr}.jump{gap:.5em;padding:1em .7em}header i{display:none}nav{gap:10px}a{padding:7px 12px;font-size:13px}footer{gap:.5em}}
@media(max-width:620px){aside{display:block}.controls{font-size:12px}.controls button{min-width:40px;padding:.55em}.controls output{font-size:12px}footer span:last-child{margin:0}.eyebrow{font-size:9px;letter-spacing:.15em}h1{font-size:19px}.logo{font-size:15px}.jump{gap:1.15em}}
</style><main><header><nav><div class="logo">BX / 09</div><div><div class="eyebrow">白汐市　·　断讯泊位</div><h1>外港突围</h1></div><i>实机回放</i></nav>
<a href="../../dist/~GAME~" target="_blank" rel="noopener">进入战役　↗</a></header>
<section class="show"><div><video controls playsinline preload="metadata" poster="data:image/jpeg;base64,~STILL~" src="data:video/mp4;base64,~VIDEO~"></video>
<div class="controls"><button id="prev">← 上一帧</button><button id="next">下一帧 →</button>
<button data-speed=".5">0.5×</button><button data-speed="1" aria-pressed="true">1×</button><button data-speed="1.5">1.5×</button><output>00.00 s</output></div></div>
<aside>~CHAPTERS~</aside></section>
<footer><span>脚本模拟键鼠操作，按游戏时间录制。声音由当场触发的游戏音效和配音合成。</span><span>1440 × 810　/　30 FPS　·　WEBGPU</span></footer></main>
<script>
const video=document.querySelector('video'),rows=[...document.querySelectorAll('.jump')],rates=[...document.querySelectorAll('[data-speed]')],clock=document.querySelector('output')
function update(){
 const t=video.currentTime
 clock.textContent=t.toFixed(2).padStart(5,'0')+' s'
 const active=rows.filter(b=>Number(b.dataset.time)<=t+.016).pop()
 for(const b of rows)b.setAttribute('aria-current',b===active)
}
for(const b of rows)b.onclick=()=>{video.currentTime=+b.dataset.time;update();video.play().catch(()=>{})}
for(const b of rates)b.onclick=()=>{video.playbackRate=+b.dataset.speed;for(const x of rates)x.setAttribute('aria-pressed',b===x)}
function step(n){video.pause();video.currentTime=Math.min(Math.max(0,Math.round(video.currentTime*30)+n)/30,video.duration||0);update()}
document.getElementById('prev').onclick=()=>step(-1)
document.getElementById('next').onclick=()=>step(1)
document.addEventListener('keydown',e=>{if(e.ctrlKey||e.shiftKey||e.altKey||e.metaKey)return
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
})
for(const k of ['timeupdate','seeked','loadedmetadata','pause','play'])video.addEventListener(k,update)
update()
</script></html>"""
 dest.write_text(sheet.replace('~GAME~',html.escape(build['file'])).replace('~CHAPTERS~',buttons).replace('~STILL~',poster).replace('~VIDEO~',movie),encoding='utf8')
 print(dest,dest.stat().st_size)
if __name__=='__main__':playback()
