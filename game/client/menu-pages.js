// Restructure the existing DOM before game inputs are bound. The original
// camera, language, district sliders, keyboard shortcuts and save store stay in charge.
export function organizePanels(){
 const by=id=>document.getElementById(id),one=(e,q)=>e.querySelector(q)
 const make=(tag,cls,parent)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(parent)parent.append(node);return node}
 const captions=[]
 function label(el,zh,en){el.setAttribute('translate','no');captions.push([el,zh,en]);return el}
 function texts(){const english=document.documentElement.lang==='en';for(const [e,zh,en] of captions){const s=english?en:zh;if(e.textContent!==s)e.textContent=s}}
 const settings=by('settings'),card=one(settings,'aside'),body=one(card,'.optBody'),book=by('window'),help=by('help'),prefs=by('prefs')
 const keyboard=[...help.children].filter(n=>n!==prefs)
 const options=Object.fromEntries([...body.querySelectorAll('.optRow')].filter(row=>row.querySelector('[data-do]')).map(row=>[one(row,'[data-do]').dataset.do.split('.')[1],row]))
 const oldButtons=Object.fromEntries([...prefs.querySelectorAll('[data-do]')].map(button=>[button.dataset.do,button]))
 const lens=one(body,'.optLens'),district=by('districtFinish'),hint=by('viewHint')
 body.replaceChildren()
 const putTitle=(parent,zh,en)=>label(make('h3','',parent),zh,en)
 function tabs(parent,anchor,target,items,start,name){
   const bar=make('nav','bx-tabs');bar.setAttribute('aria-label',name);bar.id='bx-tabs-'+name
   parent.insertBefore(bar,anchor)
   const map={},buttons={}
   function select(id){
     for(const key in map){const on=key===id;map[key].hidden=!on;buttons[key].setAttribute('aria-pressed',String(on))}
     target.dataset.group=id
     target.scrollTop=0
   }
   for(const [id,zh,en]of items){
      const b=label(make('button','',bar),zh,en);b.type='button';b.dataset.tab=id;buttons[id]=b
      const p=make('section','bx-group',target);p.dataset.page=id;p.id='bx-'+id;map[id]=p
      b.setAttribute('aria-controls',p.id);b.onclick=()=>{select(id);b.blur()}
   }
   select(start);return map
 }
 const groups=tabs(card,body,body,[['general','通用','General'],['music','音乐','Music'],['display','画面','View'],['lighting','光影','Lighting'],['world','世界','World']],'general','settings')
 function addChoice(group,title,english,key,items){
   const row=make('div','optRow',group)
   label(make('span','',row),title,english)
   const rail=make('div','optRail',row);rail.setAttribute('role','group');rail.setAttribute('aria-label',title)
   for(const [v,zh,en]of items){
     const b=label(make('button','',rail),zh,en);b.type='button';b.dataset.do='pref.'+key+'.'+v
   }
   return row
 }
 putTitle(groups.general,'设备与声音','Device and audio')
 groups.general.append(options.language)
 addChoice(groups.general,'游戏声音','Sound','sound',[[false,'关闭','Off'],[true,'开启','On']])
 const turn=make('div','bx-turn',groups.general);turn.id='bx-turn-host'
 putTitle(groups.general,'镜头控制','Camera')
 groups.general.append(lens,options.momentum)
 label(make('p','bx-caption',groups.general),'游戏声音控制所有音频。背景音乐可在「音乐」里单独调整。','Sound controls all audio. Adjust the score separately under Music.')
 putTitle(groups.display,'渲染质量','Rendering')
 addChoice(groups.display,'画质','Quality','quality',[['low','轻量','Low'],['medium','均衡','Medium'],['high','精细','High']])
 const liteRow=addChoice(groups.display,'移动优化','Mobile preset','mobileLite',[[false,'关闭','Off'],[true,'开启','On']])
 liteRow.classList.add('bx-fg')
 const liteInfo=label(make('p','bx-caption bx-fg-tip',groups.display),'动态分辨率以 30 渲染帧为目标。保留近景阴影，限制远景、人流与车流。','Targets 30 rendered FPS with adaptive resolution, nearby shadows and lighter traffic.')
 const genRow=addChoice(groups.display,'帧生成','Frame generation','frameGen',[[false,'关闭','Off'],[true,'2×','2×']])
 genRow.classList.add('bx-fg')
 const note=label(make('p','bx-caption bx-fg-tip',groups.display),'在两帧之间补一帧，快速转向时可能有轻微拖影和延迟。','Adds a frame between renders. Fast turns can show trails or a slight delay.')
 note.id='bx-fg-info'
 genRow.querySelector('.optRail').setAttribute('aria-describedby',note.id)
 addChoice(groups.display,'帧率显示','FPS meter','frameMeter',[[false,'关闭','Off'],[true,'开启','On']])
 groups.display.append(options.reach,options.blur)
 putTitle(groups.display,'城市密度','Street density')
 groups.display.append(options.crowds,options.cars)
 label(make('p','bx-caption',groups.display),'如果画面卡顿，可先调低画质和渲染距离。','For smoother play, lower quality and view distance.')
 putTitle(groups.lighting,'材质与阴影','Materials and shadows')
 groups.lighting.append(options.parallax,options.layers,options.localShadows)
 const liteLight=label(make('p','bx-caption',groups.lighting),'移动优化已停用局部灯光阴影、视差遮蔽、体积光和实时反射。切换画质可恢复。','The mobile preset disables local shadows, parallax, volumetric light and live reflections. Switch quality to restore them.')
 putTitle(groups.lighting,'街区光照','District light')
 groups.lighting.append(options.regionLight,options.regionGrade,district)
 putTitle(groups.world,'时段与天气','Time and weather')
 addChoice(groups.world,'时段','Time','daylight',[['day','白天','Day'],['gold','黄昏','Sunset'],['night','夜晚','Night']])
 addChoice(groups.world,'天气','Weather','weather',[[0,'晴天','Clear'],[1,'阵雨','Rain'],[2,'雨后','After rain']])
 putTitle(groups.world,'角色物理','Character physics');groups.world.append(options.physical)
 body.append(hint)
 hint.classList.add("options-auto-note")
 label(one(card,'header small'),'白汐市　/　偏好设置','BAIXI　/　PREFERENCES')
 label(one(book,'.top small'),'白汐市　/　全域','BAIXI　/　CITY')
 const top=one(book,'.top')
 const bar=one(book,'.bar')
 const caption=one(bar,'span')
 label(caption,'点击项目开始漫游','Pick an activity')
 prefs.replaceChildren()
 help.replaceChildren(prefs)
 const pages=tabs(book,help,prefs,[['explore','探索','Explore'],['rides','出行','Travel'],['places','地点','Places'],['control','操作','Controls']],'explore','more')
 const pict={
  jobs:'M5 5h14v16H5z M9 3v4m6-4v4M9 11h6m-6 5h4',
  person:'M12 4a4 4 0 1 1 0 8 4 4 0 1 1 0-8M4 21a8 6 0 0 1 16 0',
  dress:'M8 4 3 7l2 5 3-1v10h8V11l3 1 2-5-5-3c-1 4-7 4-8 0Z',
  flower:'M12 9C4-2 5 13 12 12c9 8 10-6 0-3C8-1 22 2 12 9Zm0 3v9m0-3-5-2',
  pin:'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0ZM12 7a3 3 0 1 1 0 6 3 3 0 1 1 0-6',
  lens:'M3 7h5l2-3h4l2 3h5v13H3ZM12 10a3.5 3.5 0 1 1 0 7 3.5 3.5 0 1 1 0-7',
  car:'M4 10l2-5h12l2 5 1 3v5H3v-5l1-3Zm0 0h16M6 14h2m8 0h2M5 18v2m14-2v2',
  bike:'M5 13a4 4 0 1 1 0 8 4 4 0 1 1 0-8zm14 0a4 4 0 1 1 0 8 4 4 0 1 1 0-8ZM5 17l4-8h7l3 8M6 7h4M13 4h2l2 5',
  air:'M3 18 12 3l9 15-9-4-9 4Zm9-4V8',
  sea:'M3 12l9-4 9 4-4 7H7l-4-7Zm4-2V5h10v5M12 9v10M4 21h16'
 }
 const heading=(host,a,b)=>putTitle(host,a,b)
 const entry=(host,op,icon,title,en,key)=>{
    let b=oldButtons[op]
    if(!b){b=btnEl(op,key);b.dataset.do=op}
    const name=one(b,'span');if(title)label(name,title,en)
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true')
    const line=document.createElementNS(svg.namespaceURI,'path');line.setAttribute('d',pict[icon]);svg.append(line)
    b.classList.add('bx-action');b.prepend(svg);host.append(b)
 }
 function btnEl(op,key){const b=make('button');b.type='button';if(key)make('kbd','',b).textContent=key;make('span','',b);return b}
 const wander=pages.explore,rides=pages.rides,places=pages.places,controls=pages.control
 heading(wander,'城市生活','City life')
 entry(wander,'jobs','jobs');entry(wander,'cast','person');entry(wander,'dress','dress');entry(wander,'flowers','flower')
 heading(wander,'观景与航拍','Scenic tours')
 entry(wander,'tideFlight','air');entry(wander,'flight','air');entry(wander,'bayView','lens');entry(wander,'tideView','sea')
 heading(rides,'呼叫载具','Vehicles')
 entry(rides,'bike','bike');entry(rides,'pickup','car')
 entry(rides,'zx.call','bike','召唤逐汐','Summon Zhuxi','⇧ I')
 entry(rides,'bay','car','云海大道取车','Bay Avenue','B')
 heading(rides,'逐汐体验','Zhuxi trials')
 entry(rides,'zx.trial0','bike');entry(rides,'zx.trial1','sea');entry(rides,'zx.trial2','air')
 heading(places,'快速抵达','Fast travel')
 entry(places,'map','pin','城市地图','Map','M')
 for(const [id,name,en,key]of [['sakura','杏花里','Blossom St.','5'],['summit','听风崖','Wind Cliff','1'],['zenith','云顶','Cloud Peak','2'],['western','松岚台','Pine Terrace','3'],['plaza','塔底广场','Tower Plaza','4'],['redarch','赤弦桥','Red Arch','7'],['suspension','晴波桥','Sky Bridge','8'],['seaview','星港','Star Harbor','9']])entry(places,'goto.'+id,'pin',name,en,key)
 entry(places,'goto.wingDeck','pin');entry(places,'quarters','pin');entry(places,'villages','pin');entry(places,'home','pin')
 const touch=make('div','bx-touch-guide',controls)
 heading(touch,'触控指南','Touch controls')
 for(const [cn,en]of [
 ['左侧摇杆移动，右侧滑动转向。','Move with the left stick. Drag to look around.'],
 ['双指捏合或分开，拉近或拉远镜头。','Pinch or spread two fingers to zoom.'],
 ['移动时按住疾跑，点跳跃越过障碍。','Hold Sprint while moving. Tap Jump to clear obstacles.'],
 ['靠近人物或物品时，点出现的互动按钮。','Tap the action beside a person or object to interact.'],
 ['点小地图选择目的地，点委托查看进度。','Tap the map for directions or commissions for progress.'],
 ['点起飞升空，用上升和下降控制高度。','Take off, then hold Up or Down to adjust altitude.']
 ])label(make('p','',touch),cn,en)
 const keys=make('div','bx-key-guide',controls);keys.append(...keyboard)
 const topLabel=label(one(top,'h1'),'漫游菜单','Explore Baixi')
 texts()
 return function update(page,game,look,pref){
  if(!page)return
  if(page==='settings'){
   if(document.documentElement.lang==='en')body.dataset.language='en';else delete body.dataset.language
   liteRow.hidden=look.quality!=='low'
   liteInfo.hidden=liteLight.hidden=!look.native.frame.lite
   for(const [key,val]of [['mobileLite',pref.mobileLite],['frameGen',pref.frameGen],['frameMeter',pref.frameMeter],['quality',look.quality],['sound',pref.sound],['weather',game.city.climate.mode],['daylight',look.grade]]){
    for(const b of body.querySelectorAll('[data-do^="pref.'+key+'."]'))b.setAttribute('aria-pressed',String(b.dataset.do.split('.')[2]===String(val)))
   }
  }
  if(page==='help'){help.scrollTop=0;topLabel.setAttribute('aria-label',topLabel.textContent)}
  texts()
 }
}