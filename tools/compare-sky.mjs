// Build an independent comparison page from the original lossless browser captures.
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../check/',import.meta.url))
const [left='before',right='release']=process.argv.slice(2)
const pairs=[['bay','海湾积云'],['north','浅坂北望'],['west','山脊上空'],['backlit','迎光飞行'],['sundown','落日余晖'],['moon','月下云海']]
const data=pairs.map(([id,title])=>[title,...[left,right].map(dir=>'data:image/png;base64,'+readFileSync(join(root,dir,id+'.png')).toString('base64'))])
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>白汐市 · 云海天光　18.1 / 18.2</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#090f1a;color:#f1f6ff;font:15px system-ui,"Microsoft YaHei",sans-serif}
main{max-width:min(1740px,calc(156vh - 185px));margin:auto;padding:20px 3vw}header,footer,nav{display:flex;align-items:center;gap:10px;flex-wrap:wrap}header{justify-content:space-between}
h1{font-size:clamp(20px,2.5vw,32px);margin:0;letter-spacing:.03em}h1:before{content:"";display:inline-block;background:#ff9148;transform:skew(-23deg);width:7px;height:.8em;box-shadow:10px 0 #ff9148;margin:0 24px 0 3px}
small{font-size:12px;letter-spacing:.07em;color:#adc2d3}
#frame{position:relative;aspect-ratio:16/9;margin:15px 0;background:#1a3149;border-radius:12px;overflow:hidden;--p:46%}
img,input,#line,.tag{position:absolute}img,input{inset:0;width:100%;height:100%;display:block;margin:0}img{pointer-events:none;user-select:none}#older{clip-path:inset(0 calc(100% - var(--p)) 0 0)}
#line{left:var(--p);height:100%;width:2px;background:white;box-shadow:0 0 12px #0025;transform:translateX(-50%);pointer-events:none}
#line:after{content:"‹  ›";font:700 24px/40px system-ui;white-space:pre;text-align:center;background:#081321cb;position:absolute;top:50%;left:50%;width:44px;height:44px;transform:translate(-50%,-50%);border:2px solid #fff;border-radius:50%}
.tag{top:14px;background:#07121fe0;padding:6px 12px;border-radius:6px;font-weight:650;pointer-events:none}#a{left:14px;color:#ffad74}#b{right:14px;color:#7ffaea}
input{cursor:ew-resize;opacity:.001;touch-action:pan-y}#frame:focus-within{outline:2px solid #4ed2ca}
nav{gap:8px}button{color:#dae5f3;background:#19283e;border:1px solid #273e58;padding:9px 16px;font:inherit;border-radius:8px;cursor:pointer}button:hover{background:#26466a}
button[aria-pressed=true]{background:#a1f5e6;color:#0b1b2e;border-color:#a1f5e6;font-weight:650}
footer{justify-content:space-between;margin-top:14px;color:#adbfd4}aside{display:flex;gap:6px}aside button{font-size:13px;padding:6px 12px}
@media(max-width:800px),(max-height:550px){main{max-width:100%;padding:12px 2.5vw}button{font-size:13px;padding:8px 12px}.tag{top:6px;padding:4px 8px;font-size:11px}#frame{margin:10px 0}}
</style>
<main><header><h1>白汐市　云海天光</h1><small>浅坂郊野　/　1920 × 1080　/　WebGPU 实机</small></header>
<section id="frame"><img id="newer" alt="新版 18.2"><img id="older" alt="原版 18.1"><div id="line"></div><span id="a" class="tag">18.1　原版</span><span id="b" class="tag">18.2　新版</span><input id="compare" type="range" min="0" max="100" step=".1" value="46" aria-label="拖动分界线比较天空"></section>
<nav aria-label="方向与时段"></nav><footer><small>拖动分界线或用方向键对照　·　同机位原始截图</small><aside><button data-x="100">看原版</button><button data-x="50">对半</button><button data-x="0">看新版</button></aside></footer></main>
<script>
const pictures=${JSON.stringify(data)}
const el=s=>document.getElementById(s),input=el('compare')
function split(x){
 input.value=x
 el('frame').style.setProperty('--p',x+'%')
 el('a').hidden=x<15;el('b').hidden=x>85;el('line').hidden=x==0||x==100
}
input.oninput=()=>split(+input.value)
const nav=document.querySelector('nav')
function select(i){
 const [title,a,b]=pictures[i]
 el('older').src=a;el('newer').src=b
 Array.from(nav.children).forEach((n,j)=>n.setAttribute('aria-pressed',String(i===j)))
}
pictures.forEach(([name],i)=>{
 const key=document.createElement('button')
 key.textContent=name;key.onclick=()=>select(i);nav.append(key)
})
for(const button of document.querySelectorAll('[data-x]'))button.onclick=()=>split(+button.dataset.x)
select(0);split(46)
</script></html>`
writeFileSync(join(root,'云海天光_前后对照.html'),html)
console.log('Comparison ready',data.length,Buffer.byteLength(html))
