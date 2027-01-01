"""Portable offline player and proof of three production playthroughs."""
from pathlib import Path
import json,sys,hashlib,subprocess,base64,math
from fractions import Fraction
from urllib.parse import quote
root=Path(__file__).resolve().parents[1]
out=root/'output'/'raid10'
name='白汐市10_外港首战实机.html'
def read(f):return json.loads(f.read_text(encoding='utf-8-sig'))
def digest(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def poster(f,t,asset):
 args=['ffmpeg','-loglevel','error','-nostdin','-y','-ss',str(t),'-threads','2','-i',str(f),'-frames:v','1','-threads','1']
 subprocess.run(args+['-q:v','2',str(asset)],check=True)
 jpeg=subprocess.run(args+['-vf','scale=480:-2','-f','mjpeg','-q:v','3','-'],capture_output=True,check=True)
 return 'data:image/jpeg;base64,'+base64.b64encode(jpeg.stdout).decode()
def inspect(clip,run):
 p=subprocess.run(['ffprobe','-v','error','-show_format','-show_streams','-print_format','json',str(clip)],check=True,capture_output=True)
 meta=json.loads(p.stdout);v=next(s for s in meta['streams'] if s['codec_type']=='video')
 a=next(s for s in meta['streams'] if s['codec_type']=='audio')
 assert [v['width'],v['height']]==run['view'] and v['codec_name']=='h264'
 assert float(Fraction(v['avg_frame_rate']))==run['fps']
 assert abs(float(v['duration'])-run['seconds'])<.035
 assert a['channels']==2 and a['sample_rate']=='48000' and a['codec_name']=='aac'
 assert abs(float(a['duration'])-float(v['duration']))<.06
 assert int(v['nb_frames'])==round(run['seconds']*run['fps'])
 return dict(width=v['width'],height=v['height'],fps=run['fps'],frames=int(v['nb_frames']),
     sound=a['codec_name'],hz=int(a['sample_rate']),channels=a['channels'],length=float(v['duration']),bytes=clip.stat().st_size,sha256=digest(clip))
def create(tag):
 build=read(root/'check/release.report.json')
 assert build['stats']['strictWebGPU'] and build['stats']['codec']=='LZMA1'
 game=root/'dist'/build['file'];sha=digest(game)
 assert sha==build['stats']['sha256']
 rows=[];proof={}
 for code,title,sub,tech in [
   ('right','右路吊装','升起货柜，翻栏后闪避侧翼火力，切手枪近身反击。','沙汐　/　夜泊'),
   ('center','中路爆破','滑入黄线掩体，引爆油桶破甲，再转移到钢管架。','烬潮　/　沙汐'),
   ('left','左路断讯','切断中继，从冷柜一侧探身，拦截失去联络的巡逻队。','雪脊　/　海燕')]:
    clip=out/('白汐市10_外港_'+title+'.mp4')
    data=read(out/'runs'/tag/code/'timeline.json')
    info=data['info'];metrics=info['metrics']
    assert data['sha256']==sha and data['quality']=='high' and not data['errors']
    assert info['mode']=='play' and info['stage']=='shed' and metrics['kills']==5 and metrics['revives']==0
    meta=inspect(clip,data)
    evt=data['events']
    def point(label,kind,which=None,pad=.36,reverse=False):
       t=next(t for t,k,value in (reversed(evt) if reverse else evt) if k==kind and (which is None or (value[0] if isinstance(value,list) else value)==which))
       return [max(0,round(t-pad,2)),label]
    if code=='center':
       marks=[point('跪滑贴靠','movement','slide',.37),point('油桶破甲','break',None,.52),
         point('跨掩体转移','beat','advance',.04),point('前推补给','supply',None,.83) if any(k=='supply' for _,k,_ in evt) else point('沙汐跟枪','round','02',.72)]
       t=marks[1][0]+.792
    if code=='left':
       marks=[point('切断中继','switch','link',.66),point('冷柜换边' if any(k=='cross' for _,k,_ in evt) else '冷柜探身','beat','corner'),
         point('雪脊瞄准','round','36',.54),point('海燕三连','round','08',.57)]
       t=marks[2][0]+.408
    if code=='right':
       marks=[point('起吊开路','switch','winch',.42),point('撑栏翻越','movement','vault',.304),
              point('横向闪避','movement','evade',.19),point('夜泊近战','round','41',.65)]
       t=marks[1][0]+.634
    marks.append(point('突破一号闸','stage','carry',.74))
    posterFile=out/(title+'_实机.jpg')
    thumbnail=poster(clip,t,posterFile)
    shots=metrics['shots']
    used={w:sum(k=='round' and val[0]==w for at,k,val in evt)for w in data['kit']}
    assert sum(used.values())==shots
    proof[code]=dict(**meta,html=sha,kit=data['kit'],shotsByWeapon=used,stats=metrics,
        marks=marks,cues=len(data['cues']),frameTime=data['seconds'],preview=t)
    rows.append(dict(id=code,title=title,note=sub,kit=tech,thumb=thumbnail,poster=quote(posterFile.name),
       file=quote(clip.name),marks=marks,sec=data['seconds'],height=meta['height'],fps=meta['fps'],
       fired=shots,hits=metrics.get('hits',0),pressure=metrics.get('incoming',0)))
    print(code,round(data['seconds'],2),meta['width'],meta['height'],used,flush=True)
 (out/'replay-verified.json').write_text(json.dumps(proof,ensure_ascii=False,indent=1),encoding='utf8')
 content=viewer.replace('@DATA@',json.dumps(rows,ensure_ascii=False)).replace('@GAME@','../../dist/'+quote(game.name))
 (out/name).write_text(content,encoding='utf8')
 print(out/name)
viewer=r"""<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>白汐市 · 外港首战　/　实机回放</title>
<style>
*{box-sizing:border-box}html{color-scheme:dark;background:#08141e}body{margin:0;min-height:100vh;color:#f0f5f6;font-family:"Microsoft YaHei UI","PingFang SC",system-ui,sans-serif;background:radial-gradient(ellipse at 72% 0,#153448,transparent 63%)}
body:before{content:"";position:fixed;inset:0;pointer-events:none;opacity:.11;background-image:linear-gradient(#8abcce28 1px,transparent 1px),linear-gradient(90deg,#8abcce28 1px,transparent 1px);background-size:42px 42px}
main{position:relative;width:min(96%,1630px);margin:auto;padding:3.1vh 1.8vw 2vh}
header,.bar,footer,.route,.brand,nav,.stats,.line,.time{display:flex;align-items:center}
header,.bar,footer,.line{justify-content:space-between}header{padding-bottom:2.2vh;border-bottom:1px solid #8abdd336}
.brand{gap:14px}.brand b{font-size:19px;letter-spacing:.1em;font-weight:850}.brand svg{width:49px}.brand small,.over{display:block;font:700 10px/1.7 system-ui;letter-spacing:.24em;color:#75e5de}
button,a{color:inherit;cursor:pointer;text-decoration:none;font:inherit}button{border:0;background:none}button:focus-visible,a:focus-visible{outline:3px solid #fc6;outline-offset:3px}
.link{font-size:14px;font-weight:700;color:#081620;background:#ffce70;padding:11px 24px;clip-path:polygon(7% 0,100% 0,93% 100%,0 100%)}.link:hover{background:#ffe1a4}
.bar{margin:2.3vh 0 2.15vh;align-items:end}.bar>div{display:flex;gap:18px;align-items:center}
h1,h2,p{margin:0}h1{font-weight:950;font-size:clamp(32px,3.42vw,64px);letter-spacing:.045em;transform:skew(-6deg);line-height:1.16}
.bar strong{font:850 14px/1.35 Consolas,monospace;letter-spacing:.04em;color:#79fff3;border-left:2px solid #69ded2;padding-left:14px}.bar>span{font-size:13px;color:#a6c2ce}
section{display:grid;grid-template-columns:minmax(0,1fr) clamp(283px,22vw,355px);gap:clamp(17px,2.25vw,36px)}
.deck{min-width:0}video{display:block;background:#040c11;width:100%;aspect-ratio:16/9;object-fit:contain;max-height:71vh;box-shadow:0 16px 46px #0004}
.line{padding:15px 2px}.line h2{font-size:18px}.line small{font:600 12px Consolas;color:#93b1c4}
nav{display:grid;grid-template-columns:repeat(5,1fr);gap:5px}
nav button{position:relative;padding:11px 5px 12px 11px;text-align:left;background:#1b394e66;border-top:2px solid #607d90;color:#c1d8e2;font-size:clamp(12px,1vw,16px)}
nav small{display:block;font:600 11px Consolas;color:#8cb1c5;margin-bottom:5px}
nav button:hover,nav button.sel{background:#33636d61;border-color:#6ffdf1;color:white}nav button.sel small{color:#73ede4}
.routes{display:grid;gap:11px;align-content:start}
.route{gap:12px;padding:9px 10px;text-align:left;min-height:89px;background:#14304499;position:relative;border:1px solid #7296ad36;border-left:3px solid transparent}
.route:hover{background:#1e4157}.route img{width:42%;height:auto;aspect-ratio:1.47;object-fit:cover}.route.sel{background:#174650bf;border-color:#57c7c280;border-left-color:#69f7e6}
.route small{font:700 11px Consolas;color:#76dcd7;letter-spacing:.12em}.route b{font-size:clamp(16px,1.28vw,21px);display:block;letter-spacing:.03em;margin:.17em 0}.route em{color:#adbec7;font:600 12px Consolas}.route.sel em{color:#fbd384}
.panel{margin-top:6px;padding:14px 5px 0;border-top:1px solid #aacbda44}.over{margin-bottom:8px}
.panel h2{font-size:17px}.panel p{color:#c5d6df;font-size:14px;line-height:1.8;margin-top:10px}
.stats{margin-top:21px;gap:13px}.stats span{flex:1;font-size:12px;color:#8fb2c3;border-left:2px solid #486379;padding-left:10px}.stats b{display:block;color:#f3f8fa;font:700 22px/1.4 Consolas}
.time{gap:8px;flex-wrap:wrap;margin-top:20px}
.time button,#raw{font:700 13px Consolas,"Microsoft YaHei UI";padding:8px 9px;border:1px solid #6989986b;color:#9bbac9}.time button.sel,.time button:hover,#raw:hover{border-color:#79eee6;color:#79eee6}#raw{margin-left:auto}
footer{font-size:12px;line-height:1.7;gap:12px;color:#88a7b7;margin-top:22px}.tip{white-space:nowrap}
#error{color:#ffce70;margin:8px 0} [hidden]{display:none!important}
@media(max-width:970px){main{padding:18px 15px}section{grid-template-columns:1fr}.routes{grid-template-columns:repeat(3,1fr);gap:7px}.route{gap:7px;padding:8px;min-height:78px}.route img{width:40%}.panel{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:0 1.7em}.panel p{grid-column:1;grid-row:3/5}.stats{margin:0;grid-column:2;grid-row:1/3}.time{grid-column:2;grid-row:3/5}.bar>span,.tip{display:none}}
@media(max-width:570px){main{width:100%;padding:14px 11px}.brand{gap:6px}.brand svg{width:34px}.brand b{font-size:15px}.brand small{font-size:8px}.link{font-size:12px;padding:10px 14px}.bar{margin:20px 0 16px}.bar>div{gap:14px}.bar strong{font-size:12px}video{max-height:none}.line h2{font-size:16px}.line small{font-size:11px}nav button{font-size:11px;padding:8px 3px;white-space:nowrap;text-align:center}.route{display:block}.route img{width:100%;aspect-ratio:1.8}.route b{font-size:14px}.route small{display:none}.route em{font-size:11px}.panel{display:block}.panel p{font-size:13px;margin:5px 0 12px}.stats{margin:12px 0 0}footer{font-size:11px}}
</style></head>
<body><main>
<header><div class="brand"><svg viewBox="0 0 52 38" aria-hidden="true"><path fill="white" d="M0 4L18 7L28 15L52 0L38 20L20 31L26 21L17 16ZM11 23L17 26L25 20L17 34Z"/><path fill="#65ecec" d="M24 33L39 23L47 22L44 28L31 32L28 38Z"/></svg><div><b>白汐市　/　旧港行动</b><small>BAIXI CITY　·　FIELD OPS</small></div></div><a class="link" href="@GAME@">进入游戏　↗</a></header>
<div class="bar"><div><h1>外港首战</h1><strong>B–07<br>实机回放</strong></div><span>强袭难度　/　相同部署点　/　5 名守卫</span></div>
<section><div class="deck">
<video controls playsinline preload="metadata" aria-label="外港首战实机"></video>
<p id="error" hidden>无法打开视频。请将三段 MP4 和本页放在同一目录。</p>
<div class="line"><h2 id="current"></h2><small id="quality"></small></div>
<nav aria-label="跳到动作"></nav>
</div>
<aside class="routes">
<div class="panel"><div class="over">LOADOUT　/　使用武器</div><h2 id="kit"></h2><p id="strategy"></p>
<div class="stats"><span><b>5 / 5</b>击倒</span><span><b id="hits"></b>命中 / 开火</span><span><b id="pressure"></b>承伤</span></div>
<div class="time"><button>0.25×</button><button>0.5×</button><button class="sel">1×</button><a id="raw">原片 ↗</a></div></div>
</aside></section>
<footer><span>游戏原生镜头与界面，操作由测试脚本输入。按模拟时钟逐帧录制，音效和语音按本局事件同步。录像帧率与实时性能分别测量。</span><span class="tip">数字 1–3 换路线　·　点章节跳转</span></footer>
</main>
<script>
const routes=@DATA@
const $=x=>document.querySelector(x), video=$('video'),page=$('.panel'),chapters=$('nav'),speeds=[...document.querySelectorAll('.time button')]
const buttons=[]
let current=-1,speed=1,last=-1
function stamp(t){return String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')}
function play(){video.playbackRate=speed;video.play().catch(e=>{if(e.name!=='AbortError'&&e.name!=='NotAllowedError')$('#error').hidden=false})}
function mark(){
 let index=-1
 routes[current].marks.forEach(([at],i)=>{if(video.currentTime+.02>=at)index=i})
 if(index===last)return
 last=index
 Array.from(chapters.children).forEach((el,i)=>el.classList.toggle('sel',i===index))
}
function select(i,go=true){
 if(current===i){video.currentTime=0;if(go)play();return}
 const v=routes[i]
 current=i;last=-2
 buttons.forEach((b,k)=>{b.classList.toggle('sel',k===i);b.setAttribute('aria-pressed',String(i===k))})
 $('#error').hidden=true;$('#current').textContent=v.title;$('#kit').textContent=v.kit;$('#strategy').textContent=v.note
 $('#pressure').textContent=v.pressure;$('#hits').textContent=v.hits+' / '+v.fired
 $('#quality').textContent='WEBGPU · '+v.height+'P · '+v.fps+' FPS · '+stamp(v.sec)
 $('#raw').href=v.file
 video.pause();video.poster=v.poster;video.src=v.file;video.load()
 chapters.replaceChildren()
 for(const [t,label] of v.marks){
   const x=document.createElement('button')
   x.innerHTML='<small>'+t.toFixed(1)+' s</small>'+label
   x.onclick=()=>{video.currentTime=t;play()};chapters.appendChild(x)
 }
 mark();if(go)play()
}
for(const [i,r]of routes.entries()){
 const b=document.createElement('button')
 b.className='route';b.type='button'
 b.innerHTML='<img src="'+r.thumb+'" alt=""><span><small>0'+(i+1)+'　/　B07</small><b>'+r.title+'</b><em>'+r.sec.toFixed(1)+' s</em></span>'
 page.before(b);b.onclick=()=>select(i);buttons.push(b)
}
for(const b of speeds)b.onclick=()=>{speed=parseFloat(b.textContent);video.playbackRate=speed;speeds.forEach(x=>x.classList.toggle('sel',x===b))}
video.addEventListener('timeupdate',mark)
video.addEventListener('loadedmetadata',()=>{video.playbackRate=speed})
video.onerror=()=>{$('#error').hidden=false}
document.addEventListener('keydown',e=>{if(!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&/^[123]$/.test(e.key))select(+e.key-1)})
select(0,false)
</script></body></html>"""
if __name__=='__main__':create(sys.argv[1] if len(sys.argv)>1 else 'release10')
