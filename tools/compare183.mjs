// Standalone, lossless A/B viewer. The data consists solely of the WebGPU
// canvas recorded offline. The viewer never ships inside the playable HTML.
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {strict as assert} from 'node:assert'
const root=fileURLToPath(new URL('../check/',import.meta.url))
const folder=join(root,process.argv[2]??'evidence')
const report=JSON.parse(readFileSync(join(folder,'paired.json')))
const pairs=[
 ['B-night_board','木地板','多层 PBR','沿大厅顶灯的反光看清漆厚薄、木纹和钉孔。',63,66],
 ['P-brick','砖缝','视差遮蔽','看右下方的砖边，低角度能看到凹缝内壁。',65,82],
 ['B-brick','石材','多层 PBR','沿树影边界看颗粒、缺口和相邻砖面的色差。',47,73],
 ['M-road','柏油','视差与分层材质','对比公交车下方沥青里的石屑和压实痕迹。',58,82],
 ['L-night_aisle','书房顶灯','局部动态阴影','注意鞋底到书架方向的影子，越离开脚边，边缘越柔和。',61,72],
 ['L-night_streetlamp','门外路灯','局部动态阴影','观察主角和行人脚下暖色灯光的遮挡。',54,71],
 ['Z-night_garden','夜集','区域调色与光照','留意灯笼、花树和冷色路面之间的明暗关系。',56,47],
 ['Z-reading','晴海书房','区域调色与光照','对比室内木色和从门口透进来的日光。',45,53],
 ['A-square','杏花里','四项效果','从常用的第三人称视角，对比铺装和沿街店面。',56,69],
]
const load=(id,key)=>{
 const tag=id+'-'+key,meta=report[tag],file=readFileSync(join(folder,tag+'.png'))
 assert.equal(file.readUInt32BE(16),1920)
 assert.equal(file.readUInt32BE(20),1080)
 assert.deepEqual(meta.errors,[])
 return 'data:image/png;base64,'+file.toString('base64')
}
const data=pairs.map(([id,...rest])=>{
 const a=report[id+'-off'],b=report[id+'-on']
 assert.deepEqual(a.eye,b.eye)
 assert.equal(a.time,b.time)
 if(id.startsWith('L-'))assert.ok(!a.lights.enabled&&b.lights.maps>0&&b.lights.leadTriangles>0)
 return [...rest,load(id,'off'),load(id,'on')]
})
const html=`<!doctype html><html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'unsafe-inline';style-src 'unsafe-inline';img-src data:">
<title>白汐市 18.3 · 街巷光影实机对照</title>
<style>
*{box-sizing:border-box}html{background:#07121e;color:#eaf5ff;font:15px/1.5 system-ui,"Microsoft YaHei",sans-serif;color-scheme:dark}body{margin:0}
main{width:min(96%,1760px,max(970px,calc(177.78svh - 347px)));margin:auto;padding:19px 0 21px}
header,nav,footer,#buttons,.row{display:flex;align-items:center;gap:8px}
header,footer{justify-content:space-between}h1{font-size:clamp(19px,1.9vw,28px);margin:0;font-weight:760}
h1 i{display:inline-block;width:.255em;height:.84em;background:#ff964b;transform:skew(-24deg);margin:0 .76em 0 .23em;box-shadow:.39em 0 #ff964b}
small{display:block;letter-spacing:.065em;font-size:12px;color:#95b1c5}h1 small{display:inline;font-size:.61em;color:#8cdace;font-weight:600;margin-left:14px}
#stage{position:relative;aspect-ratio:16/9;margin:11px 0 12px;border-radius:12px;overflow:hidden;isolation:isolate;background:#10243a;--p:50%;--origin:50% 50%}
#stage img,#stage .left,#stage input{position:absolute;inset:0;margin:0;width:100%;height:100%;display:block;user-select:none}
#stage img{pointer-events:none;transform-origin:var(--origin);transform:scale(var(--zoom,1))}
#stage .left{clip-path:inset(0 calc(100% - var(--p)) 0 0)}
#stage input{opacity:0;cursor:ew-resize;z-index:3;touch-action:pan-y}
#stage:focus-within{outline:2px solid #81f6df;outline-offset:2px}
#divider{position:absolute;height:100%;width:2px;left:var(--p);top:0;background:#f5ffff;transform:translateX(-50%);box-shadow:0 1px 8px #00182e66}
#divider:after{content:"‹  ›";position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);background:#071623cf;border:1px solid #d6faffaa;border-radius:50%;font:700 24px/40px system-ui;width:40px;text-align:center;white-space:pre;color:#fff}
.tag{position:absolute;top:15px;padding:6px 14px;border-radius:6px;font-size:13px;background:#071623e3;font-weight:650}
#off{left:15px;color:#ffb178}#on{right:15px;color:#79f4df}
nav{overflow:auto;padding:2px 0 9px;scrollbar-width:thin;scrollbar-color:#345268 transparent}
button{color:#cee1f4;font:600 14px system-ui,"Microsoft YaHei";border:1px solid #294157;background:#15283b;white-space:nowrap;border-radius:9px;cursor:pointer;padding:8px 15px}
button:hover{background:#233c58}button[aria-pressed=true]{background:#73edd9;color:#0b2332;border-color:#73edd9}
#buttons button{font-size:13px;padding:6px 13px}
footer{flex-wrap:wrap;border-top:1px solid #24394a;padding-top:11px;gap:10px}#name{color:#ffad6d;font-weight:700}
#hint{color:#bdd3e5}#scene{margin:0;display:flex;flex-wrap:wrap;gap:4px 15px}
@media(max-width:820px){main{width:95%;padding:12px 0}header>small{font-size:10px}h1 small{display:none}.tag{font-size:11px;padding:4px 8px}#off{left:8px;top:8px}#on{right:8px;top:8px}#scene{font-size:13px}#divider:after{font-size:18px;line-height:32px;width:32px}#buttons{gap:4px;flex-wrap:wrap}#buttons button{padding:6px 10px}button{font-size:13px;padding:6px 11px}}
</style></head><body><main>
<header><h1><i></i>白汐市　街巷光影<small>18.3</small></h1><small>WEBGPU 实机　/　1920 × 1080</small></header>
<section id="stage">
<img id="after" alt="开启效果"><div class="left"><img id="before" alt="关闭效果"></div>
<div id="divider"></div><span class="tag" id="off">关</span><span class="tag" id="on">开</span>
<input id="split" type="range" min="0" max="100" step="0.1" value="50" aria-label="拖动分界线对照实机画面">
</section>
<nav aria-label="实机场景"></nav>
<footer><p id="scene" aria-live="polite"><b id="name"></b><span id="hint"></span></p>
<div id="buttons"><button data-p="100">关闭效果</button><button data-p="50">对半</button><button data-p="0">开启效果</button><button id="zoom" aria-pressed="false">局部 2×</button></div></footer>
</main><script>
const frames=${JSON.stringify(data)}
const el=id=>document.getElementById(id),menu=document.querySelector('nav'),input=el('split'),stage=el('stage')
let zoom=false
function divide(v){
 input.value=v
 stage.style.setProperty('--p',v+'%')
 el('off').hidden=v<11
 el('on').hidden=v>89
 el('divider').hidden=v<.1||v>99.9
 for(const btn of document.querySelectorAll('[data-p]'))btn.setAttribute('aria-pressed',+btn.dataset.p===v)
}
function show(index){
 const [where,mode,hint,x,y,a,b]=frames[index]
 stage.style.setProperty('--origin',x+'% '+y+'%')
 el('before').src=a;el('after').src=b
 el('name').textContent=mode;el('hint').textContent=hint
 el('off').textContent=mode+'　关';el('on').textContent=mode+'　开'
 Array.from(menu.children).forEach((item,i)=>item.setAttribute('aria-pressed',String(i===index)))
}
for(const [i,[name]] of frames.entries()){
 const b=document.createElement('button')
 b.textContent=name;b.addEventListener('click',()=>show(i));menu.append(b)
}
el('zoom').onclick=()=>{
 zoom=!zoom;el('zoom').setAttribute('aria-pressed',String(zoom))
 stage.style.setProperty('--zoom',zoom?2:1)
}
input.oninput=()=>divide(+input.value)
for(const b of document.querySelectorAll('[data-p]'))b.onclick=()=>divide(+b.dataset.p)
show(0);divide(50)
</script></body></html>`
const target=join(root,'白汐市_18.3_街巷光影_实机对照.html')
writeFileSync(target,html)
console.log('9 views, 18 native-resolution PNGs,',Buffer.byteLength(html),'bytes')
