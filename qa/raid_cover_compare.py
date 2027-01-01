"""A standalone A/B viewer. The screenshots are embedded byte for byte."""
import base64,json,sys
from pathlib import Path
from verify_ui import root,check
out=root/'output/raid03'
file=out/'白汐市_掩体动作02与03_实机对照.html'
cases=[
 ('06hold-side','高墙戒备','侧后机位','看枪口朝向、肩背和前后脚的位置。'),
 ('01rest-opposite','矮墙贴靠','侧前机位','看支撑膝和鞋底的接触位置。'),
 ('02step-opposite','横移起步','侧前机位','看重心抬起后，前后脚如何交接。'),
 ('04over-side','越顶瞄准','侧后机位','看头部、枪托与墙顶的相对高度。'),
 ('05blind-side','越顶盲射','侧后机位','看青岚压低头部后，双手怎样把枪送过墙顶。'),
 ('07lean-side','墙端侧探','侧后机位','看侧探时骨盆、肩线和脚的朝向。'),
 ('08switch-back','换边收枪','正后机位','看换边起步时枪身和后脚的位置。'),
 ('09right-play','右肩瞄准','玩家视角','看换到另一侧后，视野和瞄准线的变化。'),
 ('01rest-play','贴墙视野','玩家视角','看低位时青岚的全身、目标和掩体提示。')]
def picture(tag,name):
 return 'data:image/jpeg;base64,'+base64.b64encode((out/(tag+'-'+name+'.jpg')).read_bytes()).decode()
def write():
 assets=[dict(title=t,kind=k,note=n,old=picture('b02',key),new=picture('c03',key)) for key,t,k,n in cases]
 text=r"""<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>白汐市 · 断讯泊位 | 掩体动作实机对照</title>
<style>
*{box-sizing:border-box}html{font:15px/1.5 'Microsoft YaHei UI','PingFang SC',sans-serif;color:#eaf8fc;background:#07121b;color-scheme:dark}
body{margin:0;min-height:100vh;background:radial-gradient(ellipse at 8% -30%,#163348,transparent 66%)}
main{width:min(95%,1720px);margin:auto;padding:clamp(20px,5vh,72px) 0 3vh}
header,nav,footer,.com,.tabs{display:flex;align-items:center;gap:12px}
header,nav,footer{justify-content:space-between;flex-wrap:wrap}
header{border-bottom:1px solid #2a4050;padding-bottom:20px}
.brand{letter-spacing:.13em;color:#8cf0e4;font-weight:700;font-size:.89rem;display:flex;align-items:center;gap:14px}
.brand i{width:2.56rem;height:.59rem;transform:skew(-29deg);background:repeating-linear-gradient(90deg,currentColor 0 .33rem,transparent .33rem .51rem)}
h1{font-size:clamp(26px,2.62vw,49px);letter-spacing:.06em;line-height:1.28;margin:.27em 0 0;font-weight:900}
h2{font-size:clamp(18px,1.57vw,27px);margin:0}
small,#kind{color:#9cb2c1;font-size:.88rem}
#kind{border-left:1px solid #46616e;padding-left:1rem}
#number{color:#86f1e4; font-weight:750;font-size:1.28rem;font-variant-numeric:tabular-nums}
nav{padding:22px 0 15px}p{color:#c0d3df;margin:12px 0 20px}
button{font:inherit;background:#112332;border:1px solid #284152;border-radius:4px;color:#bdced9;padding:8px 15px;cursor:pointer;white-space:nowrap}
button:hover{border-color:#63d1d0;color:white}button:focus-visible,input:focus-visible{outline:3px solid #ffce75;outline-offset:3px}
button[aria-pressed=true]{color:#081827;background:#86e7db;border-color:#9ceee1;font-weight:700}
button.turn{font-size:1.12rem;padding:.22rem .97rem}
#cases{gap:7px;display:flex;flex-wrap:wrap;padding-bottom:16px}
#cases button{font-size:.953rem}
#deck{display:grid;grid-template-columns:1fr 1fr;gap:7px;position:relative;overflow:hidden;border-radius:4px}
figure{position:relative;margin:0;overflow:hidden}
img{display:block;aspect-ratio:1320/744;width:100%;height:auto;object-fit:contain}
b{position:absolute;top:0;left:0;color:#dfebf1;background:#0b1b29ed;border-bottom:2px solid #a2b6c2;padding:.35em 1em;font-size:.91rem;letter-spacing:.1em}
#after b{color:#96f6eb;border-color:currentColor;right:0;left:auto}
#deck[data-mode="stack"]{display:block;max-width:min(100%,104vh);margin:auto;--split:50%}
[data-mode=stack] #after{position:absolute;inset:0;clip-path:inset(0 0 0 var(--split))}
#slide{position:absolute;inset:0;display:none}
[data-mode=stack] #slide{display:block}
#slide:before{content:"";position:absolute;left:var(--split);height:100%;border-left:2px solid white;box-shadow:0 0 8px #142834}
#slide:after{content:"↔";width:2.52rem;height:2.52rem;border-radius:50%;display:grid;place-items:center;font-size:1.5rem;color:#001124;font-weight:bold;background:white;position:absolute;top:50%;left:var(--split);transform:translate(-50%,-50%);pointer-events:none}
input{height:100%;width:100%;opacity:0;margin:0;cursor:ew-resize;position:absolute}
footer{border-top:1px solid #263c4a;color:#889eae;font-size:.84rem;padding-top:14px}
@media(max-width:825px){#deck{grid-template-columns:1fr}main{width:94%}#cases button{padding:5px 9px}nav{padding:15px 0}#kind{font-size:12px}p{font-size:14px}.brand{font-size:.76rem}}
</style></head>
<body><main>
<header><div><div class="brand"><i></i>白汐市　/　断讯泊位</div><h1>掩体动作实机对照</h1></div>
<div class="tabs"><button id="pair" aria-pressed="true">并排查看</button><button id="stack" aria-pressed="false">拖动叠看</button></div></header>
<nav><div class="com"><span id="number"></span><h2></h2><span id="kind"></span></div>
<div class="com"><small id="count"></small><button class="turn" id="prev" aria-label="上一组">←</button><button class="turn" id="next" aria-label="下一组">→</button></div></nav>
<section id="deck"><figure><img id="old" alt="战役 02"><b>02　原版</b></figure>
<figure id="after"><img id="new" alt="战役 03"><b>03　新版</b></figure><div id="slide"><input type="range" min="0" max="100" value="50" aria-label="左右对照分界"></div></section>
<p id="note"></p><div id="cases"></div>
<footer><span>两版使用相同的输入顺序和取帧时点。外部机位跟随角色，玩家视角使用各自的游戏镜头。</span><span>←　→　切换动作</span></footer>
</main><script>
const list=__DATA__
const $=s=>document.querySelector(s),thumb=[]
let current=0
function show(idx){
 current=(idx+list.length)%list.length
 const o=list[current]
 $('#old').src=o.old
 $('#new').src=o.new
 $('h2').textContent=o.title
 $('#number').textContent=String(current+1).padStart(2,'0')
 $('#note').textContent=o.note
 $('#kind').textContent=o.kind
 $('#count').textContent=(current+1)+' / '+list.length
 thumb.forEach((t,n)=>t.setAttribute('aria-pressed',String(n===current)))
}
for(const [i,v] of list.entries()){
 const b=document.createElement('button')
 b.textContent=v.title
 b.onclick=()=>show(i)
 $('#cases').append(b)
 thumb.push(b)
}
$('#prev').onclick=()=>show(current-1)
$('#next').onclick=()=>show(current+1)
for(const mode of ['pair','stack'])$('#'+mode).onclick=()=>{
 $('#deck').dataset.mode=mode
 for(const btn of ['pair','stack'])$('#'+btn).setAttribute('aria-pressed',String(btn===mode))
}
$('input').oninput=e=>$('#deck').style.setProperty('--split',e.target.value+'%')
document.addEventListener('keydown',e=>{
 if(e.target.tagName==='INPUT')return
 if(e.key==='ArrowLeft')show(current-1)
 if(e.key==='ArrowRight')show(current+1)
})
show(0)
</script></body></html>"""
 file.write_text(text.replace('__DATA__',json.dumps(assets,ensure_ascii=False,separators=(',',':'))),encoding='utf8',newline='\n')
 print(file,file.stat().st_size,flush=True)
def validate():
 with check(file,size=(1520,821)) as p:
  p.evaluate('()=>Promise.all([...document.images].map(e=>e.decode()))')
  p.screenshot(path=out/'compare.jpg',type='jpeg',quality=94)
  for i in range(len(cases)):
   assert p.locator('h2').inner_text()==cases[i][1]
   assert p.evaluate('()=>Promise.all([...document.images].map(async e=>{await e.decode();return e.naturalWidth}))')==[1320,1320]
   p.keyboard.press('ArrowRight')
  p.locator('#stack').click()
  p.locator('input').press('ArrowLeft')
  assert p.evaluate("document.querySelector('#deck').style.getPropertyValue('--split')")== '49%'
  p.set_viewport_size(dict(width=408,height=869))
  p.locator('#pair').click()
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
if __name__=='__main__':
 if 'verify' not in sys.argv:write()
 if 'build' not in sys.argv:validate()
