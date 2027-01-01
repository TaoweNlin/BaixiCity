"""Package footage and matched live frames for a local, frame-steppable review."""
import base64,json,hashlib,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1]
dest=root/'output/raid10'
frames=dest/'reels'
def read(p):return json.loads(p.read_text('utf8'))
def url(p):
 mime='video/mp4' if p.suffix=='.mp4' else 'image/jpeg'
 return 'data:'+mime+';base64,'+base64.b64encode(p.read_bytes()).decode()
def still(name,tag='mission'):
 source=frames/tag/(name+'.jpg')
 if tag in ('mission','carry'):return url(source)
 return url(frames/'contact'/(tag+'-'+name+'.jpg'))
def prepare():
 common=['ffmpeg','-v','error','-nostdin','-y','-threads','2']
 cache=frames/'contact'
 cache.mkdir(exist_ok=True)
 for tag in ('06','08'):
    files=sorted((frames/tag).glob('*.jpg'))
    subprocess.run(common+['-f','image2pipe','-framerate','15','-vcodec','mjpeg','-i','-','-vf','crop=866:810',
       '-q:v','3','-threads','1',str(cache/(tag+'-%03d.jpg'))],input=b''.join(f.read_bytes() for f in files),check=True)
    for i,src in enumerate(files,1):
       (cache/(tag+('-%03d.jpg'%i))).replace(cache/(tag+'-'+src.name))
 for tag,name in (('mission','实机战斗'),('carry','贴墙换枪慢放')):
   movie=dest/('断讯泊位08_'+name+'.mp4')
   slim=frames/tag/'slim.mp4'
   if not slim.is_file() or slim.stat().st_mtime<movie.stat().st_mtime:
    subprocess.run(common+['-i',str(movie),'-an','-c:v','libx264','-crf','21','-preset','medium','-threads','3','-pix_fmt','yuv420p','-movflags','+faststart',str(slim)],check=True)
 subprocess.run(common+['-ss','2.4','-i',str(dest/'断讯泊位06与08_同机位慢放.mp4'),'-frames:v','1','-q:v','2',str(dest/'compare-poster.jpg')],check=True)
def panel():
 result=read(dest/'release-feel.json')
 release=root/'dist'/result['file']
 assert result['passed'] and hashlib.sha256(release.read_bytes()).hexdigest()==result['sha256']
 shots={r['label']:r for r in read(frames/'mission/record.json')}
 carry={r['label']:r for r in read(frames/'carry/record.json')}
 sections=[('lowA-set','矮墙 · 收枪'),('lowB-set','矮墙 · 回位'),('highA-set','高墙 · 收枪'),('highB-set','高墙 · 回位'),('tap-wait','提前点射')]
 chapters=[('pier','外港交战'),('target','开镜与首发'),('peek','靠墙探身'),('view','换肩与换边'),('carry','步枪与手枪'),('cover','矮墙起身'),('blind','盲射与转移'),('street','城市跑跳')]
 before=read(root/'qa/fixtures/feel06.json')
 buffered=[w for w in result['weapons'] if w['mode'].endswith('Late')]
 valid=sum(w['shots']==(3 if w['id']=='08' else 1) and w['buffered'] for w in buffered)
 rounds=next(w['first'] for w in result['weapons'] if w['id']=='02' and w['mode']=='hip')
 def slide(rows):return f"{sum(v['medianMM'] for v in rows)/len(rows):.1f} mm"
 px=max(v['adsPx'] for v in result['camera'])
 assert len(buffered)==len(before['tap'])==10 and len(result['support'])==len(before['sole'])==3
 measurements=[
  ['提前点射 · 响应次数',f"{sum(bool(n) for n in before['tap'])}/10",f"{valid}/10",2,carry['tap-wait']['begin']/30,'五把枪各测一次换弹和切枪。08 的三连发算一次点按。这里回放 02 在换弹结束前的短按。'],
  ['高墙轻按 Q · 角色位移',f"{before['distance']:.2f} m",f"{result['shoulder']['distance']:.2f} m",0,shots['view']['begin']/30,'轻按 Q 只切换视角。枪口被墙挡住时，准星会提示受阻。随后长按 Q 确认换边。'],
  ['矮墙起步 · 右鞋位移',slide(before['sole']),slide(result['support']),1,63/15,'矮墙转移第 3 到第 4 步，追踪两帧中都在鞋底最低点 4 毫米内的同一批顶点。取水平位移中位数，再求三轮平均。'],
  ['02 预备 · 首发时机',str(before['first'])+' 步',str(rounds)+' 步',0,shots['target']['begin']/30,'02 预备状态下的首发按 60 Hz 模拟计时，瞄稳后仍为 1 步。画面展示开镜后的射击。三个静止靶心开镜偏移从 %.1f 至 %.1f 像素降到 %s。'%(min(before['ads']),max(before['ads']),'不足 1 像素' if px<1 else '%.1f 像素'%px)]]
 data={'measurements':measurements,'chapters':[(round(shots[k]['begin']/30,3),v) for k,v in chapters],
    'carry':[(round(carry[k]['begin']/30,3),v) for k,v in sections],
    'game':result['file'],'takes':[url(frames/'mission/slim.mp4'),url(dest/'断讯泊位06与08_同机位慢放.mp4'),url(frames/'carry/slim.mp4')],
    'posters':[still('peek-034'),url(dest/'compare-poster.jpg'),still('highA-set-008','carry')],
    'angles':[(n,[[still(k,s) for s in ('06','08')] for k in ids]) for n,ids in [
       ('全身',['post-009']+['start-%03d'%i for i in range(1,11)]),
       ('鞋底与膝盖',['touch-008']+['lift-%03d'%i for i in range(1,11)]),
       ('预备到瞄准',['free-001','free-010','look-001','look-015'])]]}
 return data
page="""<!doctype html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>断讯泊位 · 战役 08 实机回放</title>
<style>
*{box-sizing:border-box}body{--ink:#f5f9ff;--mint:#5ce6e2;--gold:#ffca65;color:var(--ink);background:linear-gradient(154deg,#132943 0,#08111e 39%,#0a1524);margin:0;font-family:"Microsoft Yahei UI","PingFang SC",sans-serif;font-size:15px}
button,a{font:inherit;color:inherit;cursor:pointer;border:0;background:transparent;text-decoration:none}button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid var(--gold);outline-offset:3px}
main{max-width:1180px;width:94%;margin:auto;padding:20px 0 34px}header,nav,.row,.bar,.choices,.brand,.actions{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.row,header,.bar{justify-content:space-between}header{padding-bottom:19px;border-bottom:1px solid #a1ceff35}.brand{font-weight:700;font-size:19px;letter-spacing:2px}.brand svg{width:36px;color:var(--mint)}small,.faint,footer{color:#94aac3}.brand small{font-size:12px;color:var(--mint);letter-spacing:2.5px}
header a{font-size:14px;color:#0a1930;padding:9px 17px;background:var(--gold);border-radius:4px;font-weight:700}header a:hover{background:#ffe3a6}
h1,h2{margin:0;letter-spacing:1px}h1{font-size:clamp(25px,3.6vw,39px)}h2{font-size:23px}h1 span{color:var(--mint);font-size:.49em;margin-left:15px;letter-spacing:2px}.row{margin:18px 0 15px}
nav,.choices{gap:2px;background:#050d19;border-radius:6px;padding:4px}nav button,.choices button{padding:8px 15px;border-radius:4px;color:#a5b7cb;font-weight:600;font-size:14px}
button:hover{color:white;background:#214463}button.on{background:#22455b;color:var(--mint)}
video{background:#03070d;display:block;width:100%;aspect-ratio:16/9;max-height:70vh;margin:auto;object-fit:contain}#player,.still{border:1px solid #7199bd4d;overflow:hidden;border-radius:8px;background:#02070d}#chapters{display:flex;gap:4px;flex-wrap:wrap;padding:8px;background:#112033}
#chapters button{padding:10px 12px 9px;flex:1 1 auto;text-align:left;font-size:13px;border-radius:3px;border-bottom:2px solid transparent}#chapters button span{display:block;margin-bottom:5px;font:12px Consolas,monospace;color:var(--mint)}#chapters .on{background:#1d384e;border-color:var(--mint)}
#meters{display:grid;grid-template-columns:repeat(4,1fr);gap:1px;background:#23394b;border-block:1px solid #23394b;margin:12px 0 0}
#meters button{font:600 13px "Microsoft YaHei",sans-serif;text-align:left;color:#b9cada;background:#0b1a2b;border-radius:0;padding:15px 18px;line-height:1.4}
#meters button:hover,#meters button:focus-visible{background:#1a3545;color:white}
#meters b{display:block;margin-top:7px;font:600 clamp(14px,1.65vw,22px) system-ui;color:#bad0dd}
#meters i{margin:0 10px;color:#598299;font-style:normal}
#meters em{font-style:normal;color:var(--mint)}
@media(max-width:820px){#meters{grid-template-columns:repeat(2,minmax(0,1fr))}#meters button{font-size:12px;padding:10px 11px}#meters i{margin:0 6px}}
#note{margin:10px 0 23px;line-height:1.7;color:#a1b7cc;font-size:14px}
.stills{display:grid;grid-template-columns:1fr 1fr;gap:6px}.still{position:relative;aspect-ratio:1.07;min-width:0}.still img{width:100%;height:100%;object-fit:cover;object-position:center;display:block}
.still span{position:absolute;left:12px;top:12px;z-index:2;font-weight:700;background:#071121dc;padding:7px 12px;border-radius:4px;font-size:14px}.still:last-child span{color:#071121;background:var(--mint)}
.bar{padding:11px 13px;background:#102135;border-radius:7px;margin:10px 0 16px;flex-wrap:nowrap;gap:11px}.bar input{flex:1;min-width:44px;accent-color:var(--mint)}.bar button{padding:5px 14px;background:#213951;border-radius:4px;font-size:15px;white-space:nowrap}
output{font:15px Consolas,monospace;color:var(--mint);min-width:52px;white-space:nowrap}aside{display:flex;flex-wrap:wrap;gap:10px 28px;line-height:1.9;color:#cfdeed;padding:14px 0 18px}
kbd{font:bold 14px Consolas,monospace;color:var(--gold);padding:4px 8px;background:#15293e;border-radius:4px;border:1px solid #54718c70;margin-right:7px}
footer{border-top:1px solid #849db938;padding-top:16px;font-size:13px;line-height:1.8}button:disabled{opacity:.47;cursor:default}
@media(max-width:760px){#tabs{max-width:100%;display:grid;grid-template-columns:1fr 1.42fr 1.28fr}#tabs button{padding:8px 4px;min-width:0;font-size:clamp(10px,2.9vw,13px)}main{width:96%;padding-top:12px}.brand small{display:none}.row{margin:14px 2px}#chapters{display:grid;grid-template-columns:repeat(4,1fr)}#chapters button{font-size:11px;padding:6px 1px;text-align:center}.choices button{font-size:13px;padding:6px 8px}.still{aspect-ratio:.85}.still span{font-size:12px;left:5px;top:5px;padding:4px 7px}.bar button{font-size:13px;padding:6px 9px}.bar{padding:9px;gap:6px}#note{font-size:13px}.brand{font-size:17px}}
</style>
<body><main>
<header><div class="brand"><svg viewBox="0 0 40 31" fill="currentColor" aria-hidden="true"><path d="M0 5l18 8L36 0 21 20zM2 17l14 6L39 9 19 30z"/></svg>白汐市<small>青岚 · 战役 08</small></div><a id="open" target="_blank">进入游戏　↗</a></header>
<div class="row"><h1>断讯泊位<span>实机回放</span></h1><nav id="tabs"><button class="on">战斗与跑跳</button><button>06 / 08 同机位慢放</button><button>换枪与提前点射</button></nav></div>
<div id="player"><video controls playsinline muted preload="metadata" aria-label="青岚实机录像"></video><div id="chapters"></div></div>
<div id="meters" aria-label="06 与 08 实测对照，点击查看相关回放"></div>
<p id="note"></p>
<div class="row"><h2>动作逐帧对照</h2><div id="angles" class="choices"></div></div>
<div class="stills"><div class="still"><span>06　原版</span><img alt="06 实机画面"></div><div class="still"><span>08　新版</span><img alt="08 实机画面"></div></div>
<div class="bar"><button id="back" aria-label="上一帧">←</button><input aria-label="对照画面" id="slider" type="range" value="4" min="0" max="10" step="1"><output></output><button id="next" aria-label="下一帧">→</button></div>
<aside><div><kbd>F7</kbd>切换训练站</div><div><kbd>空格</kbd>贴靠或离开</div><div><kbd>Q</kbd>轻按换肩，长按换边</div><div><kbd>E</kbd>绕角或转移</div></aside>
<footer>实测数据按 06 → 08 排列，点按数字可跳到对应片段。两版对照使用相同操作与观察机位。矮墙片段从转移前一帧开始，可用方向键查看脚底与膝盖。三段录像均为离线实机采集，部分镜头使用固定观察视角，未录音。游戏按钮指向本机同一工程的发布文件。</footer>
</main><script>
const data=__PAYLOAD__;
const $=q=>document.querySelector(q),all=q=>Array.from(document.querySelectorAll(q));
const v=$('video'),s=$('#slider'),pad=n=>String(n).padStart(2,'0');
$('#open').href='../../dist/'+encodeURIComponent(data.game);
function select(q,i){all(q+' button').forEach((b,j)=>{b.classList.toggle('on',i===j);b.setAttribute('aria-pressed',i===j)})}
let chapters,angle=0;
const labels=['实机输入回放。点击下方章节可跳到对应动作。矮墙起步用半速展示，方便观察重心交接。','左侧为 06，右侧为 08。两边均以四分之一速度播放，先看持枪站姿，再看后脚离地的时机。','贴墙换枪以半速播放。观察高低两种姿势下，枪托如何经过前臂，换枪后肘部是否回到原位。最后一段以六分之一速度显示鼠标按键与实际出弹记录。'];
function seek(t){
 const play=()=>{v.currentTime=t;v.play().catch(()=>{})};
 v.onloadedmetadata=null;
 if(v.readyState>=1)play();
 else v.onloadedmetadata=()=>{v.onloadedmetadata=null;play()};
}
function view(index){
 v.onloadedmetadata=null;
 select('#tabs',index);v.pause();v.src=data.takes[index];v.poster=data.posters[index];v.load();
 $('#note').textContent=labels[index];
 chapters=index===2?data.carry:index?[[0,'预备与开镜'],[25/15,'起身转向'],[45/15,'冲刺衔接'],[63/15,'鞋底近景']]:data.chapters;
 $('#chapters').replaceChildren(...chapters.map(([t,label])=>{
   const b=document.createElement('button'),stamp=document.createElement('span');
   stamp.textContent='00:'+pad(Math.floor(t));b.append(stamp,label);
   b.onclick=()=>seek(t);return b;
 }));
 select('#chapters',0)
}
$('#meters').replaceChildren(...data.measurements.map(([title,a,b,index,time,detail])=>{
 const el=document.createElement('button');
 el.innerHTML=title+' <b>'+a+'<i>→</i><em>'+b+'</em></b>';
 el.setAttribute('aria-label',title+'，06 为 '+a+'，08 为 '+b+'，点击回放');
 el.title=detail;
 el.onclick=()=>{
  if(!$('#tabs').children[index].classList.contains('on'))view(index);
  $('#note').textContent=detail;seek(time);
 };return el;
}));
v.ontimeupdate=()=>select('#chapters',Math.max(0,chapters.filter(([t])=>v.currentTime+.001>=t).length-1));
all('#tabs button').forEach((b,j)=>b.onclick=()=>view(j));
function slide(i){
 const a=data.angles[angle][1];
 s.max=a.length-1;s.value=Math.max(0,Math.min(+i,+s.max));
 all('.still img').forEach((im,j)=>im.src=a[+s.value][j]);
 $('output').textContent=pad(+s.value+1)+' / '+pad(a.length);
 $('#back').disabled=+s.value===0;$('#next').disabled=s.value===s.max
}
$('#angles').replaceChildren(...data.angles.map(([label],j)=>{
 const b=document.createElement('button');b.textContent=label;
 b.onclick=()=>{angle=j;select('#angles',j);slide(j===2?0:4)};
 return b;
}));
s.oninput=()=>slide(s.value);
$('#back').onclick=()=>slide(+s.value-1);$('#next').onclick=()=>slide(+s.value+1);
document.addEventListener('keydown',e=>{
 if(e.target===v||e.target===s||e.altKey||e.ctrlKey||e.metaKey)return;
 if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();slide(+s.value+(e.key==='ArrowRight'?1:-1))}
});
view(0);select('#angles',0);slide(4);
</script></body></html>"""
if __name__=='__main__':
 prepare()
 target=dest/'断讯泊位08_实机回放与对照.html'
 pending=target.with_suffix('.part.html')
 pending.write_text(page.replace('__PAYLOAD__',json.dumps(panel(),ensure_ascii=False,separators=(',',':'))),encoding='utf8')
 pending.replace(target)
 print(target.name,target.stat().st_size)
