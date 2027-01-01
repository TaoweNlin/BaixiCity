import {programs} from './protocol.js'
const icon=p=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'
const icons={
 pause:icon('<path d="M8 5v14m8-14v14" stroke-width="3.8"/>'),
 play:icon('<path d="M7 4l13 8-13 8z" fill="currentColor"/>'),
 next:icon('<path d="M5 5l11 7-11 7V5zm14 0v14"/>'),
 replay:icon('<path d="M4 4v6h6M4 10a8 8 0 1 1 1 7"/>'),
 rig:icon('<circle cx="12" cy="5" r="2.5"/><path d="M4 9l8 2 8-2m-8 2v5m-6 6 6-6 6 6M5 9l-2 4m16-4 2 4"/>'),
 load:icon('<path d="M6 4v13m-4-4 4 4 4-4m8-9v13m-4-4 4 4 4-4M2 21h20"/>'),
 frame:icon('<path d="M9 3H4v5m11-5h5v5M9 21H4v-5m11 5h5v-5"/><circle cx="12" cy="12" r="3"/>'),
 camera:icon('<path d="M7 6l1-2h8l1 2h4v13H3V6z"/><circle cx="12" cy="12" r="3.5"/>'),
 push:icon('<path d="M2 6h10M2 12h15M2 18h10M15 5l7 7-7 7"/>'),
 focus:icon('<circle cx="12" cy="12" r="7"/><path d="M2 12h5m10 0h5M12 2v5m0 10v5"/>'),
 fold:icon('<path d="M4 4h16v16H4zM4 12h16M12 4v16"/>')
}
const seal='<svg viewBox="0 0 50 50" width="38" height="38"><path fill="#132d46" d="M0 31 10 8h32L31 31H21l6-13H17l-6 13z"/><path fill="#eb6527" d="M11 34h22l10-22h7L36 42H7z"/></svg>'
const $=s=>document.querySelector(s)
const press=(id,n,t)=>'<button id="'+id+'" title="'+t+'" aria-label="'+t+'">'+icons[n]+'</button>'
function buttons(items,field){
 return items.map(([key,text])=>'<button data-'+field+'="'+key+'">'+text+'</button>').join('')
}
const fmt=v=>Math.round(v)+'°'
export function buildUI(){
 document.body.innerHTML=`
 <main>
   <canvas id="scene" aria-label="青岚三维动作预览"></canvas>
   <canvas id="marks" aria-hidden="true"></canvas>
   <header><div class="mark">${seal}<b>白汐市</b><i></i><span>人体动作室</span></div>
    <div class="tools"><button id="skeleton">${icons.rig}<span>骨架</span></button>
      <button id="pressure">${icons.load}<span>受力</span></button>
      ${press('clean','frame','纯净视图 · H')}</div>
   </header>
   <aside class="actions">
     <div class="tag"><b>09</b> / ANIMATION</div>
     <h1>青岚</h1>
     <nav>${programs.map((c,i)=>'<button data-action="'+i+'"><span>'+String(i+1).padStart(2,'0')+'</span>'+c.name+'<i></i></button>').join('')}</nav>
   </aside>
   <aside class="live">
     <h2><b>实时姿态</b><i></i></h2>
     <div class="angle"><span></span><em>左</em><em>右</em></div>
     <div class="angle"><span>膝屈曲</span><strong id="kl">–</strong><strong id="kr">–</strong></div>
     <div class="angle"><span>肘屈曲</span><strong id="el">–</strong><strong id="er">–</strong></div>
     <div class="line"><span>重心高度</span><b id="height">–</b></div>
     <div class="balance"><div class="line"><span>地面支撑</span><b id="stand">–</b></div>
       <div class="meter"><div id="bar"></div></div><div class="percent"><span id="pl">左</span><span id="pr">右</span></div></div>
     <div class="line aiminfo"><span>距目标</span><b id="distance"></b></div>
     <div class="dials">
       <div><label for="level">下蹲深度</label><b id="levelValue"></b></div>
       <input id="level" type="range" min="0" max="100" step="1" value="90" aria-label="下蹲深度"/>
       <div class="pair">${buttons([['R','右手'],['L','左手']],'hand')}</div>
       <div class="pair">${buttons([['in','远一点'],['out','近一点']],'reach')}</div>
     </div>
     <div class="line kneeLoad"><span>膝部受力</span><b id="kneeForce"></b></div>
     <div class="payload"><div class="line"><label for="mass">单手负重</label><b id="kg"></b></div>
       <input id="mass" type="range" min="0" max="5" step=".5" value="3.5">
       <div class="line loadTotal"><span>当前总负重</span><b id="carried"></b></div>
     </div>
     <button id="push">${icons.push}施加推力</button>
   </aside>
   <div class="camera">
     <span>拖动环绕 · 滚轮缩放</span>
     <div class="views">${icons.camera}${buttons([['front','正面'],['side','侧面'],['back','背面'],['three','斜侧']],'view')}</div>
   </div>
   <section class="player">
     <div class="controls">${press('repeat','replay','从头播放')}${press('toggle','pause','播放或暂停 · 空格')}${press('advance','next','下一帧 · →')}</div>
     <div class="clip"><div class="line"><b id="part">准备动作</b><span id="time"></span></div><div class="track"><div id="elapsed"></div><div id="ticks"></div></div></div>
     <div class="speed">${buttons([['.25','¼×'],['.5','½×'],['1','1×']],'speed')}</div>
   </section>
   <button id="show">${icons.fold}显示界面</button>
   <div id="status" role="status"></div>
   <div id="boot"><div>${seal}<h2>青岚</h2><span>正在载入角色和骨架…</span><i></i></div></div>
 </main>`
 const scene=$('#scene'),marks=$('#marks')
 const value=(id,v)=>{const p=$(id);if(p.textContent!==v)p.textContent=v}
 function mark(el,on){
    el.classList.toggle('on',on);el.setAttribute('aria-pressed',on?'true':'false')
 }
 function setGroup(id,match){
   for(const b of document.querySelectorAll('[data-'+id+']'))mark(b,b.dataset[id]===String(match))
 }
 let prog=-1,mode=null,vel=null,side=null,windowWidth=0
 function update(s,o){
    if(prog!==s.index||windowWidth!==innerWidth){
       windowWidth=innerWidth
       prog=s.index;setGroup('action',prog)
       document.body.dataset.program=s.id
       const a=s.program
       $('#ticks').innerHTML=a.lanes.slice(1).map(e=>'<i style="left:'+100*e.start/a.duration+'%"></i>').join('')
       mark($('#skeleton'),!!o.bones);mark($('#pressure'),!!o.pressure)
       const active=$('nav .on')
       if(active&&matchMedia('(max-width: 780px)').matches)$('nav').scrollLeft=active.offsetLeft-26
    }
    if(mode!==o.play){$('#toggle').innerHTML=icons[o.play?'pause':'play'];mode=o.play}
    if(vel!==o.speed){setGroup('speed',String(o.speed).replace(/^0\./,'.'));vel=o.speed}
    if(side!==o.side){setGroup('hand',o.side);side=o.side}
    value('#kl',fmt(s.knee[0]));value('#kr',fmt(s.knee[1]))
    value('#el',fmt(s.elbow[0]));value('#er',fmt(s.elbow[1]))
    value('#height',(s.com.y*100).toFixed(1)+' cm')
    value('#stand',s.normal<9?'腾空':s.kneeLoad>4?s.intent.kneel==='L'?'左膝着地':'右膝着地':s.left>.94?'左脚':s.left<.06?'右脚':'双脚')
    value('#kg',o.load.toFixed(1)+' kg')
    value('#carried',(s.weights[0].mass+s.weights[1].mass).toFixed(1)+' kg')
    value('#kneeForce',Math.round(s.kneeLoad)+' N')
    value('#pl','左 '+Math.round(s.left*100)+'%')
    value('#pr',100-Math.round(s.left*100)+'% 右')
    $('#bar').style.width=s.left*100+'%'
    value('#part',s.title)
    value('#time',s.program.duration?(s.t/120).toFixed(1)+' / '+(s.program.duration/120).toFixed(1)+' s':'实时交互')
    $('#elapsed').style.width=(s.program.duration?s.t/s.program.duration*100:100)+'%'
    if(s.target)value('#distance',Math.round(s.gap*1000)+' mm')
    $('.aiminfo').hidden=!s.target
    value('#levelValue',o.depth+'%')
 }
 function ready(){document.body.dataset.ready='yes';$('#boot').remove()}
 function notify(text){
    value('#status',text);$('#status').classList.toggle('visible',!!text)
 }
 return {scene,marks,ready,update,notify,setGroup,mark}
}