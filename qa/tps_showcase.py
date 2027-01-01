from tps_compare import dest,samples,out
from pathlib import Path
from base64 import b64encode
import json
def uri(name):
 return 'data:image/jpeg;base64,'+b64encode((dest/name).read_bytes()).decode()
slides=[dict(label=label,kind=kind,desc=desc,views=[uri(n+'-'+code+'.jpg') for n in ['01','02']]) for code,label,kind,desc in samples]
html="""<!doctype html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'unsafe-inline';style-src 'unsafe-inline';img-src data:">
<title>白汐市 · 青岚装备特效对照</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#dce9f6;background:radial-gradient(115% 95% at 45% 0%,#19354a,#0c1725 53%,#09111d 85%);min-height:100dvh;font:14px 'Segoe UI','Microsoft YaHei',sans-serif}
button{cursor:pointer;color:inherit;border:0;font:inherit;background:none}button:focus-visible,input:focus-visible{outline:2px solid #9bfff7;outline-offset:3px}
main{margin:auto;width:min(95vw,1540px, calc((100dvh - 222px)*1.7778));min-width:min(95vw,840px);padding:16px 0 12px}
header,nav,footer,.cluster,.legend{display:flex;align-items:center}header,footer{justify-content:space-between;gap:10px}header{margin-bottom:14px}
header svg{flex:none;width:48px;height:48px;margin-right:13px}
.brand{font-weight:800;font-size:21px;letter-spacing:.065em}.brand small{font:600 10px/1.5 Consolas,monospace;color:#72e6e5;letter-spacing:.17em;display:block;margin:1px 0}
h1{font-size:16px;margin:0;letter-spacing:.065em}
.mode{border:1px solid #344d61;border-radius:6px;padding:3px;background:#0a1422}
.mode button{font-weight:650;padding:7px 16px;border-radius:3px;color:#acc0d3}.mode button.on{background:#284956;color:#9efff2}
nav{gap:6px;padding:1px 0 12px}
nav button{font-size:13px;flex:1;padding:10px 1px;background:#1a2d40;color:#bbcede;border-bottom:2px solid transparent;font-weight:600;white-space:nowrap}
nav button:hover,.mode button:hover{color:white;background:#253e51}
nav button.on{border-bottom-color:#fbad59;color:#ffe4be;background:#3a393d}
nav small{font:700 10px Consolas,monospace;opacity:.72;margin-right:7px}
figure{margin:0;position:relative;background:#0d1522;aspect-ratio:16/9;box-shadow:0 22px 80px #0004;overflow:hidden;border-radius:5px;--split:50%;touch-action:none;isolation:isolate}
figure img{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}
#old{clip-path:inset(0 calc(100% - var(--split)) 0 0)}
#handle{position:absolute;top:0;left:var(--split);transform:translateX(-50%);height:100%;width:2px;background:white;box-shadow:0 0 6px #0b1c32}
#handle i{position:absolute;top:69%;width:40px;height:40px;border:2px solid white;background:#0b2034b0;box-shadow:0 2px 10px #0004;display:grid;place-items:center;transform:translate(-47%,-50%);border-radius:50%;font:700 20px/1 Arial}
#range{position:absolute;inset:0;cursor:ew-resize;margin:0;width:100%;height:100%;touch-action:none;opacity:0}
figure:has(:focus-visible){outline:2px solid #aaf4e8}
figure label{position:absolute;top:17%;padding:5px 12px;letter-spacing:.11em;font-size:12px;font-weight:700;color:#fff;pointer-events:none;border:1px solid #c7ecff39}
#v1{left:0;background:#11243cd6;border-left:3px solid #ffb967}#v2{right:0;background:#123748d6;border-right:3px solid #72ffef}
footer{margin-top:15px}.cluster{gap:11px}.cluster a{color:#9cbbc8}
footer p{margin:4px 0 0;color:#bed2de;font-size:13px;line-height:1.5}
#counter{color:#72e6e5;font:700 14px/1 Consolas,monospace;letter-spacing:.05em}
footer button{background:#1f3547;border:1px solid #385168;font-size:20px;width:34px;height:34px;border-radius:50%;flex-shrink:0}
footer button:hover{background:#356072}
.legend{font:12px/1.6 'Microsoft YaHei',sans-serif;gap:10px;margin-top:10px;color:#93adbe}.legend:before{content:"";display:block;width:16px;height:2px;background:#fdab51}
[hidden]{display:none!important}
@media(max-width:820px){main{padding-top:12px}nav{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}nav small{display:none}nav button{font-size:12px;padding:8px 0}.mode button{font-size:12px;padding:6px 9px}.brand{font-size:15px}.brand small{font-size:9px;letter-spacing:.05em}header svg{display:none}figure label{top:4px;padding:2px 6px;font-size:10px}#handle i{width:26px;height:26px;font-size:14px}.cluster{gap:5px}footer p{font-size:12px}footer{align-items:flex-start}h1{font-size:14px}.legend{font-size:11px}}
</style>
<main>
<header><div class="cluster"><svg viewBox="0 0 50 50" fill="none"><path d="M4 33 17 7h28L33 30H21l6-11h7" stroke="#82e7df" stroke-width="5"/><path d="M8 42h23l13-11" stroke="#ffa551" stroke-width="5"/></svg><div class="brand"><small>BAIXI CITY　 /　 18.3</small>青岚 · 枪械特效</div></div>
<div class="mode"><button>01 版</button><button class="on">对照</button><button>02 版</button></div></header>
<nav></nav>
<figure><img id="fresh" alt="02 版实机"><img id="old" alt="01 版实机"><label id="v1">01</label><label id="v2">02</label><div id="handle"><i>↔</i></div><input id="range" aria-label="拖动切换两版画面" type="range" min="0" max="1000" step="1" value="500"></figure>
<footer><div><h1></h1><p></p></div><div class="cluster"><span id="counter"></span><button id="prev" aria-label="前一组">‹</button><button id="next" aria-label="后一组">›</button></div></footer>
<div class="legend">白汐市旧港　/　WebGPU 实机　 ·　拖动分界线，点顶部按钮查看整张原图。</div>
</main>
<script>
const data=__DATA__
const $=s=>document.querySelector(s),bar=$('#range'),fig=$('figure'),modes=[...document.querySelectorAll('.mode button')]
let page=0,mode=1,value=500
const nav=data.map((e,i)=>{let b=document.createElement('button');b.innerHTML='<small>0'+(i+1)+'</small>'+e.label;b.onclick=()=>show(i);$('nav').append(b);return b})
function split(){
 const x=mode===1?value:mode===2?0:1000
 fig.style.setProperty('--split',x*.1+'%')
 $('#v1').hidden=x<60;$('#v2').hidden=x>940
 $('#handle').hidden=bar.hidden=mode!==1
 modes.forEach((b,i)=>b.classList.toggle('on',mode===i))
}
function show(n){
 page=(n+data.length)%data.length
 const d=data[page]
 $('#fresh').src=d.views[1];$('#old').src=d.views[0]
 $('#counter').textContent='0'+(page+1)+' / 0'+data.length
 $('h1').textContent=d.kind+'　·　'+d.label
 $('p').textContent=d.desc
 nav.forEach((b,i)=>b.classList.toggle('on',page===i));split()
}
bar.oninput=()=>{value=Number(bar.value);split()}
for(const [i,b] of modes.entries())b.onclick=()=>{mode=i;if(i===1){value=500;bar.value=value}split()}
$('#prev').onclick=()=>show(page-1);$('#next').onclick=()=>show(page+1)
window.addEventListener('keydown',e=>{if(e.target===bar)return;if(e.key==='ArrowLeft')show(page-1);if(e.key==='ArrowRight')show(page+1)})
show(0)
</script>
</html>"""
output=out/'青岚_01与02枪械特效实机对照.html'
output.write_text(html.replace('__DATA__',json.dumps(slides,separators=(',',':'),ensure_ascii=False)),encoding='utf8')
print(output,output.stat().st_size)

