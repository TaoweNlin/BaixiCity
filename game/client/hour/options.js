import {g,s,t,view,$,all,img,escapeHTML,btn,keycap,scene,base,back,heading,mainBtn,outline,pad,data,soundtrack} from './origin.js'
import {I,starLogo} from './icons.js'
import {districts,trims} from '../../pipeline/district-trims.js'
import {t as cityText} from '../locale/index.js'
import {toy,gleam} from './terminal.js'
import {stillUI,motion,springEase,enterEase} from './interact.js'
import {paint} from './director.js'

// Controls keep native input semantics. The visible lever, rail and badges are decorative.
const binary=new Set(['help','contrast','lite','parallax','layers','shadows','reflect','meter','sound','reduce','momentum','physical'])
const tierLimits=new Set(['shadows','parallax','reflect'])
const dialValue=(id,n)=>id.startsWith('trim-')?(n>0?'+':'')+n:n+(id==='vol'?'%':'°')
function toggle(id,name,on){
 const val=on?1:0
 return btn(`opt:${id}:${1-val}`,`<b class="switchText">${val?t('已开启','On'):t('已关闭','Off')}</b>
 <span class="latch ${val?'on':''}"><i class="wellLined"></i><i class="toggleNut">${I(on?'check':'close')}</i></span>`,'toggleKit',name,`role="switch" aria-checked="${!!on}" data-switch="${id}"`)
}
function rack(id,opts,choice,name){
 return `<div class="railSet" data-choice="${id}" role="group" aria-label="${name}" style="--total:${opts.length};--active:${choice}">
  <i class="slideBar"></i>${opts.map((v,i)=>btn(`opt:${id}:${i}`,`<span>${v}</span>`,'railChoice '+(i===choice?'lit':''),'',`aria-pressed="${choice===i}" ${s.prefs.lite&&((id==='reach'&&i>1)||((id==='crowd'||id==='traffic')&&i>1))?'disabled':''}`)).join('')}
  </div>`
}
function bolt(id,name,v,[min,max]){
 const pct=100*(v-min)/(max-min)
 return `<div class="gauge" data-gauge="${id}" style="--level:${pct}%">
  ${btn('nudge:'+id+':-1',I('minus'),'nudge',t('减小','Decrease ')+name)}
  <div class="sensor">
    <div class="sliderBacking"><i></i></div>
    <input aria-label="${name}" type="range" min="${min}" max="${max}" step="1" data-value="${id}" value="${v}" aria-valuetext="${dialValue(id,v)}">
    <i class="trackTicks"></i>
  </div>
  ${btn('nudge:'+id+':1',I('plus'),'nudge',t('增大','Increase ')+name)}
  <output>${dialValue(id,v)}</output>
  </div>`
}
function optics(id,opts,current){
 return `<div class="optics" data-choice="${id}" role="group" aria-label="${t('画质预设','Graphics quality')}">
 ${opts.map((v,i)=>btn(`opt:${id}:${i}`,
  `<span class="optCard"><img alt="" src="${img[['day','wheel','night'][i]]}"/><i class="optVeil"></i><span>
    <i>${[0,1,2].map(j=>`<b class="${j<=i?'filled':''}"></b>`).join('')}</i>${v}</span><u>${I('check')}</u>${gleam()}</span>`,
   'levelCard '+(i===current?'lit':''),v,`aria-pressed="${i===current}"`)).join('')}
 </div>`
}
function renderOpt(entry){
 const [id,label,opts,hint]=entry
 const chosen=id==='lang'?+!s.cn:s.prefs[id]
 if(id==='district')return trimControls()
 const dim=!!s.prefs.lite&&tierLimits.has(id)
 let control=dim?btn('opt:lite:0',I('lock')+t('先关闭移动优化','Disable mobile mode'),'blocked'):
    id==='tracks'?btn('music',toy('vinyl')+t('选曲','Music')+I('next'),'outline toTracks'):
    id==='quality'?optics(id,opts,chosen):
    typeof opts[0]==='number'?bolt(id,label,chosen,opts):
    binary.has(id)?toggle(id,label,chosen):
    rack(id,opts,chosen,label)
 if(id==='fov')control='<button class="fovAuto" aria-pressed="'+(!g.pref.fov)+'" data-action="autoFov">'+t('自动','Auto')+'</button>'+control
 return `<div class="prefrow pref-${id} ${dim?'dim':''}" data-setting="${id}">
    <div><b class="optionName">${label}</b>${control}</div>${hint?`<p>${hint}</p>`:''}
   </div>`
}
function updateMeter(input){
 const id=input.dataset.value,w=input.closest('.gauge'),v=+input.value
 const amount=(v-Number(input.min))/(Number(input.max)-Number(input.min))
 w.style.setProperty('--level',amount*100+'%')
 w.querySelector('output').textContent=dialValue(id,v)
 input.setAttribute('aria-valuetext',dialValue(id,v))
 w.querySelector('.nudge').disabled=input.disabled||amount<=0
 w.querySelector('.nudge:nth-last-child(2)').disabled=input.disabled||amount>=1
}
function nudgeMeter(id,n){
 const control=$(`input[data-value="${id}"]`)
 if(!control||control.disabled)return
 if(n>0)control.stepUp();else control.stepDown()
 commitSlider(control)
 updateMeter(control)
 motion(control.closest('.gauge').querySelector('output'),[{scale:.86},{scale:1}],179,springEase)
}
function hydrateControls(entry){
 mountScrollHint()
 for(const range of all('input[type=range][data-value]'))updateMeter(range)
 if(s.screen==='settings'&&entry)all('.prefitem').forEach((b,i)=>motion(b,[{opacity:0,translate:'-1.3em .4em'},{opacity:1,translate:'0 0'}],235,enterEase,36*i))
}
function chooseSetting(id,n){
 if(s.screen!=='settings'||id==='lang'&&n===Number(!s.cn))return
 const before=$(`[data-setting="${id}"]`)
 const prev=before?.querySelector('.toggleNut,.slideBar,.levelCard.lit u')
 const focus=document.activeElement?.closest('button:focus-visible')
 const from=prev?.getBoundingClientRect(),enable=s.prefs.reduce
 const prevValue=s.prefs[id]
 if(id!=='lang'&&n===prevValue&&!(id==='quality'&&s.prefs.lite))return
 setOption(id,n)
 const after=$(`[data-setting="${id}"]`)
 const active=after?.querySelector('.toggleNut,.slideBar,.levelCard.lit u')
 if(after&&focus)after.querySelector(`.toggleKit,[data-action="opt:${id}:${n}"]`)?.focus({preventScroll:true})
 if(id==='lang'||enable||stillUI()||!active||!from)return
 const to=active.getBoundingClientRect()
 if(id==='quality'){
    motion(active,[{scale:.45,rotate:'-26deg'},{scale:1,rotate:'0deg'}],265,springEase)
 }else{
    motion(active,[{translate:(from.left-to.left)+'px 0'},{translate:'0 0'}],242,springEase)
 }
}
const tabIcons=['console','display','sunny','diorama','cans','padKit']
const tabWords=['GENERAL','GRAPHICS','LIGHTING','WORLD','AUDIO','INPUT']
function switchTab(n){
 if(s.screen!=='settings')return
 const old=s.prefTab
 if(n===old)return
 s.prefTab=n;paint()
 $('.prefrows').scrollTop=0
 let active=$('.prefitem.chosen')
 if($('.prefnav').scrollHeight>$('.prefnav').clientHeight+5)active.scrollIntoView({block:'nearest',behavior:'instant'})
 motion(active.querySelector('.swatch3'),[{scale:.86,rotate:'-12deg'},{scale:1,rotate:'0deg'}],276,springEase)
 motion($('.prefrows'),[{opacity:.6,translate:`0 ${n<old?-.73:.73}em`},{opacity:1,translate:'0 0'}],211)
}


let scrollEye=null
function pageStep(){
 const b=$('.prefrows')
 if(!b)return
 const max=b.scrollHeight-b.clientHeight
 b.scrollTo({top:b.scrollTop>max-3?0:Math.min(max,b.scrollTop+b.clientHeight*.78),behavior:stillUI()?'instant':'smooth'})
}
function mountScrollHint(){
 scrollEye?.disconnect()
 const area=$('.prefsScroll')
 if(!area)return
 const body=area.querySelector('.prefrows')
 const rail=area.querySelector('.scrollGauge')
 const knob=rail.firstElementChild,more=$('.scrollMore')
 let movement=null
 const refresh=()=>{
    const trackMax=Math.max(body.scrollHeight-body.clientHeight,0)
    rail.hidden=more.hidden=trackMax<3
    if(rail.hidden)return
    const travel=rail.clientHeight
    const length=Math.max(Math.round(travel*body.clientHeight/body.scrollHeight),16)
    knob.style.height=length+'px'
    knob.style.transform='translateY('+Math.round((travel-length)*body.scrollTop/trackMax)+'px)'
    const atEnd=body.scrollTop>trackMax-3
    if(more.dataset.end!==String(atEnd)){
       more.dataset.end=String(atEnd)
       more.querySelector('b').textContent=atEnd?t('返回顶部','Top'):t('更多选项','More')
       more.title=more.ariaLabel=atEnd?t('返回顶部','Top'):t('向下翻页','Page down')
    }
 }
 body.onscroll=refresh
 refresh()
 scrollEye=new ResizeObserver(refresh)
 scrollEye.observe(area)
 for(const row of body.children)scrollEye.observe(row)
 rail.onpointerdown=e=>{
    if(e.button!==0)return
    rail.setPointerCapture(e.pointerId)
    movement={dy:e.target===knob?e.clientY-knob.getBoundingClientRect().top:knob.offsetHeight/2,id:e.pointerId}
    rail.classList.add('grip')
    drag(e)
 }
 function drag(e){
   if(!movement||e.pointerId!==movement.id)return
   const y=e.clientY-rail.getBoundingClientRect().top-movement.dy
   body.scrollTop=y/Math.max(1,rail.clientHeight-knob.offsetHeight)*(body.scrollHeight-body.clientHeight)
   refresh()
 }
 rail.onpointermove=drag
 rail.onpointercancel=rail.onlostpointercapture=rail.onpointerup=()=>{movement=null;rail.classList.remove('grip')}
}


const switches={help:'uiHelp',reduce:'uiReduce',large:'uiLarge',contrast:'uiContrast'}
const schema={
 lang:['language','zh','en'],night:['daylight','day','gold','night'],quality:['quality','low','medium','high'],
 reach:['reach',2000,4000,8000,13980],grade:['regionGrade',0,60,100,135],intensity:['regionLight',0,60,100,135],
 lite:['mobileLite',false,true],gen:['frameGen',false,true],meter:['frameMeter',false,true],
 shadows:['localShadows',false,true],reflect:['reflections',false,true],
 crowd:['crowds'],traffic:['cars']
}
function syncPrefs(){
 const {game,look,pref:p}=g, lite=!!look.native.frame.lite
 const view=s.prefs
 s.cn=p.language!=='en'
 s.track=p.musicTrack
 s.spin=!!p.sound&&p.musicOn&&!['error','unlock','hold'].includes(g.sounds.music.state())
 for(const [key,[prop,...values]] of Object.entries(schema)){
   const v=key==='night'?look.grade:p[prop]
   view[key]=values.length?Math.max(0,values.indexOf(v)):v
 }
 for(const key of binary)if(!schema[key])view[key]=Number(!!p[key])
 view.lite=Number(lite)
 view.help=Number(p.uiHelp!==false)
 view.large=+!!p.uiLarge
 view.contrast=+!!p.uiContrast
 view.reduce=+!!p.uiReduce
 view.fov=p.fov||Math.max(35,Math.min(90,Math.round(game.camera.view.auto||54)))
 view.blur=p.blur
 view.weather=game.city.climate.mode
 view.vol=p.musicVolume
 if(lite){
   view.reach=Math.min(1,view.reach)
   view.traffic=Math.min(1,view.traffic)
   view.crowd=Math.min(1,view.crowd)
 }
}
function setOption(id,n){
 if(switches[id]){
    g.pref[switches[id]]=!!n
    g.save()
 }else{
   const [name,...values]=schema[id]||[id]
   const value=values.length?values[n]:binary.has(id)?!!n:n
   g.command(`pref.${name}.${value}`)
 }
 paint()
}
function commitSlider(input){
 const id=input.dataset.value,n=+input.value
 if(input.disabled)return
 s.prefs[id]=n
 if(id==='vol'){
   g.pref.musicVolume=n;g.sounds.music.sync();g.save()
 }else if(id==='fov'){
   g.command('pref.fov.'+n)
   view.querySelector('.fovAuto')?.setAttribute('aria-pressed','false')
 }else if(id.startsWith('trim-')){
   g.command('trim.'+s.area+'.'+id.slice(5)+'.'+n)
 }
}
function trimControls(){
 const {game,look,pref}=g, regions=look.native.frame.regions
 const {x,y,z}=game.a, eye=look.cam.position
 const self=regions?.sample(x,y+.96,z)?.dominant, cam=regions?.sample(eye.x,eye.y,eye.z)?.dominant
 const region=self==='bookshop'||!Object.hasOwn(districts,cam)?self:cam
 if(!Object.hasOwn(districts,region))return ''
 s.area=region
 return `<section class="trimPanel"><div>${I('pin')}<b>${escapeHTML(cityText(districts[region]))} · ${t('本区微调','Local adjustments')}</b>${btn('resetArea',I('rewind')+t('还原本区','Reset area'),'reset')}</div>
 ${Object.entries(trims).map(([id,[label,n,section]])=>{
    const amount=pref.districtTrims?.[region]?.[id]||0
    return `<div class="prefrow ${pref[section]?'':'dim'}"><div><b class="optionName">${escapeHTML(cityText(label))}</b>${pref[section]?bolt('trim-'+id,cityText(label),amount,[-n,n]):t('本区调整已关闭','Local control off')}</div></div>`
 }).join('')}</section>`
}

function settingsTabs(){
 const yes=[t('关闭','Off'),t('开启','On')],tier=[t('轻量','Low'),t('均衡','Mid'),t('精细','High')],density=[t('舒缓','Low'),t('日常','Med'),t('繁忙','High')]
 return [
  ['knobs',t('通用','General'),[
   ['lang',t('语言','Language'),['简体中文','English']],
   ['help',t('操作提示','Controls help'),yes,t('只在漫游时显示基础按键提示。地图和任务目标仍会保留。','Shows basic key hints in the world. Map and objectives are unchanged.')],
   ['fov',t('镜头视野','Field of view'),[35,90],t('视野越大，两侧能看到的街景越多。可选择自动适应地景。','Larger values reveal more of the street. Auto adapts to the scene.')],
   ['momentum',t('疾跑镜头','Sprint camera'),yes],
   ['contrast',t('加强对比','High contrast'),yes,t('加深文字背后的底色，适合强光和花树场景。','Darkens the backing below text for bright scenes.')],
   ['large',t('界面文字','Text size'),[t('标准','Normal'),t('较大','Larger')]],
   ['reduce',t('减少动效','Reduce motion'),yes,t('关闭界面滑入和路线流动，保留状态变化。','Removes travel transitions and route motion. State changes remain visible.')]
  ]],
  ['screen',t('画面','Graphics'),[
    ['quality',t('画质预设','Graphics quality'),tier,t('预设只改变渲染选项，切换后关闭移动优化。','Selecting a quality preset turns off mobile optimization.')],
    ['lite',t('移动优化','Mobile optimization'),yes,t('启用后限制远景与街道人车密度，并停用视差、局部灯影和实时反射等效果。','Limits rendering range and crowd density. Disables parallax, local shadows and reflections.')],
    ['gen',t('帧生成','Frame generation'),[t('关闭','Off'),'2×'],t('在两帧之间补一帧。快速转镜可能出现拖影或延迟。','Inserts an extra frame. Fast turns may show ghosting or latency.')],
    ['meter',t('帧率显示','FPS meter'),yes,t('分开显示实际渲染帧和提交帧。插帧后两者可能不同。','Separates rendered and submitted frames. Frame generation can affect the latter.')],
    ['reach',t('渲染距离','Draw distance'),['2 km','4 km','8 km',t('全城','Full')]],
    ['blur',t('运动模糊','Motion blur'),[t('关','Off'),t('低','Low'),t('中','Mid'),t('高','High')]]
  ]],
  ['sun',t('光影','Lighting'),[
   ['shadows',t('局部动态阴影','Local shadows'),yes,t('路灯与室内灯会投射局部阴影。','Shadows cast by street and interior lights.')],
   ['parallax',t('视差遮蔽','Parallax mapping'),yes,t('在近景表现路面和砖缝的凹凸。','Adds visible depth to nearby roads and brickwork.')],
   ['layers',t('多层材质 PBR','Layered PBR'),yes],
   ['reflect',t('实时反射','Reflections'),yes,t('移动优化时使用轻量反射。','Uses a lighter reflection method when mobile optimization is on.')],
   ['intensity',t('区域光照','District light'),[t('关','Off'),'60%','100%','135%']],
   ['grade',t('区域调色','Colour grading'),[t('关','Off'),'60%','100%','135%']],
   ['district','',[]]
  ]],
  ['home',t('世界','World'),[
    ['night',t('时段','Time'),[t('白天','Day'),t('黄昏','Sunset'),t('夜晚','Night')],t('切换后可返回杏花里对比昼夜界面的可读性。','Return to Xinghua to compare legibility by day and at night.')],
    ['weather',t('天气','Weather'),[t('晴天','Clear'),t('阵雨','Rain'),t('雨后','After rain')]],
    ['crowd',t('行人密度','Pedestrians'),density],['traffic',t('车辆密度','Vehicles'),density],
    ['physical',t('主动布娃娃','Active ragdoll'),yes]
  ]],
  ['music',t('声音','Audio'),[
    ['sound',t('游戏声音','Audio'),yes,t('控制环境声、交互音效与背景音乐。','Controls ambient sound, effects and music.')],
    ['vol',t('音乐音量','Music volume'),[0,100]],
    ['tracks',t('城市原声','Soundtrack'),[]]
  ]],
  ['key',t('操作','Controls'),[]]
 ]
}
function settingsScreen(){
 const tabs=settingsTabs(),rows=tabs[s.prefTab][2]
 const list=rows.map(renderOpt).join('')
 const controls=s.touch?[
    [t('左手拖动','Left stick'),t('移动','Move')],[t('右半屏滑动','Swipe right area'),t('转动镜头','Orbit')],
    [t('互动按钮','Context'),t('靠近目标时出现','Appears near an object')],[t('两指缩放','Pinch'),t('缩放城市地图','Zoom the map')],[t('空中轻触装备','Tap gear'),t('切换飞行方式','Switch flight mode')]]:[
    ['R',t('全部功能 · 菜单内','All apps · In menu')],['W A S D',t('移动','Move')],['Shift / Z',t('疾跑 / 慢走','Sprint / Walk')],['E',t('与附近对象互动','Interact')],['Q / J',t('呼叫电摩 / 轿跑','Call scooter or car')],['G',t('起飞 / 降落','Take off / Land')],['1 / 2 / 3',t('飞行时更换装备','Change flight mode')],['F2 / M / P',t('委托 / 地图 / 相机','Jobs / Map / Photo')],['Tab / Esc',t('主菜单 / 返回','Menu / Back')]]
 controls.push(...controlLines())
 return `<section class="full texture prefs">${scene(base(),'dark')}<div class="consoleArc"></div>
 ${heading(t('漫游设置','Settings'),s.cn?'PREFERENCES':'BAIXI','knobs')}
 <div class="prefGrid enter"><nav class="prefnav">${tabs.map(([ic,n],i)=>btn('pref:'+i,`<span class="prefTitle">${toy(tabIcons[i])}<b>${n}<em>${tabWords[i]}</em></b>${I('right')}</span>`,'prefitem'+(s.prefTab===i?' chosen':''),'',`aria-pressed="${s.prefTab===i}"`)).join('')}</nav>
 <article class="prefview"><div class="prefbar"><h2><i>0${s.prefTab+1}</i>${tabs[s.prefTab][1]}</h2><span>${I('info')}${t('设置自动保存','Auto-save')}</span></div>
 <div class="prefsScroll"><div class="prefrows" id="optionsBody">${list||controls.map(([key,desc])=>`<div class="prefrow"><div>${keycap(key)}<b>${desc}</b></div></div>`).join('')}</div>
  <span class="scrollGauge" aria-hidden="true"><i></i></span></div>
 <div class="prefactions">${btn('reset',I('rewind')+t('恢复默认','Restore defaults'),'reset')}${btn('pageStep',I('down')+'<b>'+t('更多选项','More')+'</b>','scrollMore',t('向下翻页','Page down'))}${mainBtn('back',t('完成','Done'),'check')}</div>
 </article></div></section>`
}
function musicScreen(){
 const jacket=img[['current','hero','parcel','frames','jet','fair','ride','night','tower'][s.track||0]]
 const song=soundtrack[s.track||0],fmt=sec=>`${Math.floor(sec/60)}:${pad(sec%60)}`
 return `<section class="full texture stereo">${scene('wheel','dark')}${heading(t('城市原声','Soundtrack'),t('白汐电台','BAIXI RADIO'),'music')}
 <div class="playerGrid enter">
 <div class="diskarea"><div class="djCase ${s.spin?'isLive':''}">
  <div class="discArt ${s.spin?'on':''}"><img src="${jacket}" alt=""></div>
  <div class="sleeve"><img alt="" src="${jacket}"><i>${starLogo()}</i><b>BAIXI<br>RADIO</b><em>VOL. ${pad((s.track||0)+1)}</em></div>
 </div><h1>${t(song[0],song[1])}</h1>
 <p>${musicMessage()}</p>
 <div class="playerUI">${btn('song:-1',I('left'),'round',t('上一首','Previous'))}${btn('spin',I(s.spin?'pause':'play'),'playtoggle',s.spin?t('暂停播放','Pause'):t('播放','Play'))}${btn('song:1',I('right'),'round',t('下一首','Next'))}</div></div>
 <div class="songs">${soundtrack.map(([cn,en,z],i)=>btn('track:'+i,`<i>${pad(i+1)}</i><b>${t(cn,en)}</b><u class="eq ${i===(s.track||0)&&s.spin?'isLive':''}">${'<u></u>'.repeat(5)}</u><span>${fmt(z)}</span>`,'song'+(i===(s.track||0)?' playing':''))).join('')}</div>
 </div></section>`
}


function controlLines(){
 return [
  ['F1',t('城市导览','City guide')],['C / F',t('更换衣装 / 切换视角','Next outfit / View')],
  ['O / U',t('设置 / 声音','Settings / Sound')],['T / Y / V',t('时段 / 天气 / 画质','Time / Weather / Quality')],
  ['Shift + I',t('召唤逐汐','Summon Zhuxi')],['E',t('骑乘 / 下车 / 收放摆索','Ride / Exit / Swing line')],
  ['Space / Z',t('跳跃或刹车 · 空中升降','Jump or brake · Rise / fall')],['L',t('轿跑巡航 / 旅程快进','Cruise / Fast journey')],
  ['H / Enter',t('隐藏界面 / 拍照时导出 PNG','Hide HUD / Export photo')],
  ['1 · 2 · 3',t('听风崖 / 云顶 / 松岚台','Wind Cliff / Peak / Pine Terrace')],
  ['4 · 5 · 6',t('塔底 / 杏花里 / 航拍','Plaza / Xinghua / Aerial tour')],
  ['7 · 8 · 9',t('赤弦桥 / 晴波桥 / 星港','Red Arch / Sky Bridge / Port')],
  ['K / 0 / N',t('主题街区 / 半山别墅 / 望潮露台','Districts / Villas / Terrace')],
  ['R / B',t('回便利店 / 云海大道取车','Store / Bay Avenue')],
  ['I / ⇧ 6',t('海湾全景 / 七区巡游','Bay / Seven wards')],
  ['F6',t('外港交锋 · 也可从委托进入','Outer Harbor · Also in Jobs')],
  ['F3 / F4',t('旧港靶场 / 持枪时切换靶场','Range / Move to other range while armed')],
  [t('中键 / 反引号','MMB / Backquote'),t('城市 · 取枪或收枪','City · Draw or put away weapon')],
  ['Q / R / B',t('持枪 · 换肩 / 换弹 / 背枪','Armed · Shoulder / Reload / Sling')],
  ['V / X',t('持枪 · 翻越 / 闪避','Armed · Vault / Dodge')],
  ['Shift + X',t('步行 · 闪避','On foot · Dodge')],
  [t('空格 / E / F','Space / E / F'),t('外港 · 掩体 / 转移或交互 / 急救','Port · Cover / Transfer or interact / Heal')],
  ['X / F8 / F7',t('手捧花 / 三人同行 / 换同行者','Bouquet / Group / New pair')]
 ]
}
function musicMessage(){
 const m={playing:['单曲循环','On repeat'],load:['切换中…','Loading…'],unlock:['点按播放','Tap to play'],mute:['声音已关闭 · 点按播放可开启','Audio muted · Tap to enable'],silent:['音量为零','Volume at zero'],pause:['已暂停','Paused'],hold:['暂时停止','On hold'],record:['唱片播放中 · 配乐已减弱','Record playing · Music lowered'],error:['解码失败，点击重试','Tap to retry']}
 return t(...(m[g.sounds.music.state()]||m.playing))
}
function musicUpdate(){
 if(s.screen!=='music'||!$('.djCase'))return
 syncPrefs()
 $('.djCase').classList.toggle('isLive',s.spin)
 $('.discArt').classList.toggle('on',s.spin)
 $('.diskarea p').textContent=musicMessage()
 const play=$('.playtoggle')
 play.innerHTML=I(s.spin?'pause':'play')
 play.ariaLabel=play.title=s.spin?t('暂停','Pause'):t('播放','Play')
 all('.song .eq').forEach((el,i)=>el.classList.toggle('isLive',s.spin&&i===s.track))
}
function songAction(op,n){
 const p=g.pref,music=g.sounds.music
 const muted=!p.sound
 if(muted){p.sound=true;g.sounds.enabled(false)}
 if(op==='spin')p.musicOn=muted||music.state()==='error'||music.state()==='unlock'||!p.musicOn
 else{
    p.musicTrack=((op==='track'?n:p.musicTrack+n)+soundtrack.length)%soundtrack.length
    p.musicOn=true
 }
 music.refresh();g.save()
 if(op!=='spin'){
   const offset=$('.songs').scrollTop
   paint()
   $('.songs').scrollTop=offset
   $('.song.playing')?.scrollIntoView({block:'nearest',behavior:stillUI()?'instant':'smooth'})
   motion($('.djCase'),[{opacity:.5,scale:.91,rotate:'-8deg'},{scale:1,opacity:1,rotate:'0deg'}],334,springEase)
 }
 musicUpdate()
}


export {settingsScreen,musicScreen,songAction,musicUpdate,syncPrefs,commitSlider,updateMeter,chooseSetting,switchTab,nudgeMeter,pageStep,hydrateControls}
