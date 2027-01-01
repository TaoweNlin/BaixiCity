import {g,s,t,stage,view,$,all,img,btn,heading,mainBtn,outline,pad,data,soundtrack} from './origin.js'
import {I,stars} from './icons.js'

import {toy,tokens,terminals,featured,coinMeter} from './terminal.js'
import {looks,motors} from './gallery.js'
import {pageStep,nudgeMeter,hydrateControls} from './options.js'
import {act,paint,focusId,go,backAction} from './director.js'

const prefersStill=matchMedia('(prefers-reduced-motion: reduce)')
const stillUI=()=>s.prefs.reduce||prefersStill.matches
const enterEase='cubic-bezier(.18,.87,.2,1)',springEase='cubic-bezier(.16,1.34,.27,1)'
const motion=(el,steps,ms=260,easing=enterEase,delay=0)=>{
 if(!el||stillUI()||!el.animate)return
 return el.animate(steps,{duration:ms,easing,delay,fill:'backwards'})
}
let pendingTarget='',activePlane=null,tick=0,tipX=0,tipY=0
const pathFocus=[]
function takeFocusSnapshot(id,push){
 if(push){
   const focusEl=document.activeElement
   pathFocus[s.stack.length]=focusEl?.matches('button:focus-visible')?focusEl.dataset.action:''
 }else{
   pendingTarget=pathFocus[s.stack.length]||''
   if(!s.stack.length)pathFocus.length=0
 }
}
function mountInstruments(entry){
 resetLift()
 if(s.screen==='home')mountLaunch(entry)
 hydrateControls(entry)
 if(s.screen==='board')mountBoard(entry)
 if(s.screen==='overview')mountOverview(entry)
 if(entry&&pendingTarget){
    focusId(pendingTarget,view)
    pendingTarget=''
 }
}
function specialAction(id,a,b){
 if(id==='soundPrefs'||id==='controlPrefs'){s.prefTab=id==='soundPrefs'?4:5;go('settings');return true}
 if(id==='pageStep'){pageStep();return true}
 if(id==='nudge'){nudgeMeter(a,+b);return true}
 if(id==='overview'){if(s.screen==='overview')backAction();else go('overview');return true}
 if(id==='showjob'){switchHeadline(+a);return true}
 if(id==='rotate'){rotateBy(+a);return true}
 if(id==='dial'){chooseDial(+a);return true}
 if(id==='launchSelected'){launchCurrent();return true}
 if(id==='board'&&['home','overview'].includes(s.screen)){s.select=s.feature}
 return false
}
function switchHeadline(n){
 const box=$('.featureHit .hull')
 if(!box||n===s.feature)return
 const dir=(n-s.feature+4)%4===3?-1:1
 s.feature=n
 const q=data()[n]
 const old=box.querySelector('.featureContents')
 const paper=box.querySelector('.featurePaper')
 const g=old.cloneNode(true)
 g.classList.add('leaving')
 g.setAttribute('aria-hidden','true')
 old.replaceWith(g)
 box.insertAdjacentHTML('beforeend',featured(q))
 const plus=box.lastElementChild
 if(!stillUI()){
   const anim=motion(g,[{opacity:1,transform:'none'},{opacity:0,transform:`translateX(${-dir*7}%) scale(.95)`}],145)
   if(anim)anim.finished.finally(()=>g.remove()).catch(()=>{});else g.remove()
   motion(plus.querySelector('.headlineText'),[{opacity:0,transform:`translateX(${dir*21}%)`},{opacity:1,transform:'none'}],235,enterEase,43)
   motion(plus.querySelector('.propLift'),[{opacity:0,transform:`translateX(${dir*22}%) rotate(${dir*8}deg) scale(.78)`},{opacity:1,transform:'none'}],354,springEase,41)
   motion(plus.querySelector('.headliner'),[{opacity:0},{opacity:1}],190,enterEase,65)
   motion(paper,[{opacity:.35},{opacity:1}],295)
 }else g.remove()
 paper.style.setProperty('--art','url("'+img[q.id]+'")')
 all('.pip').forEach((node,i)=>{node.classList.toggle('currentPip',i===n);node.setAttribute('aria-pressed',i===n?'true':'false')})
}
function mountLaunch(entry){
 const spot=$('.spotlight')
 let start=null
 spot.onpointerdown=e=>{
   if(e.button===0&&!e.target.closest('.pip'))start=[e.clientX,e.clientY]
 }
 spot.onpointerup=e=>{
   if(!start)return
   const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null
   if(Math.abs(dx)>Math.max(30,Math.abs(dy)*1.55)){
     suppressTap(spot)
     switchHeadline((s.feature+(dx<0?1:3))%4)
   }
 }
 spot.onpointercancel=()=>start=null
 spot.onwheel=e=>{
   e.preventDefault()
   if(e.timeStamp<(spot._nextScroll||0))return
   const v=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
   if(Math.abs(v)<1)return
   spot._nextScroll=e.timeStamp+260
   switchHeadline((s.feature+(v>0?1:3))%4)
 }
 if(!entry)return
 for(const item of all('.flyIn')){
    const order=+item.style.getPropertyValue('--ord')
    motion(item,[{opacity:0,translate:'1.45em 1.05em',scale:.91},{opacity:1,translate:'0 0',scale:1}],376,enterEase,order*28)
 }
}
let suppressed=null
function suppressTap(el){
 suppressed=el
 setTimeout(()=>{if(suppressed===el)suppressed=null},310)
}
stage.addEventListener('click',e=>{
 if(suppressed?.contains(e.target)&&e.detail){e.preventDefault();e.stopImmediatePropagation();suppressed=null}
},true)
function resetLift(){
 if(!activePlane)return
 for(const p of ['--rx','--ry','--shiftX','--shiftY','--hotX','--hotY'])activePlane.style.removeProperty(p)
 activePlane=null
}
function tiltFrame(){
 tick=0
 if(!activePlane||!activePlane.isConnected)return
 const r=activePlane.getBoundingClientRect()
 const x=Math.max(-1,Math.min(1,2*(tipX-r.left)/r.width-1)),y=Math.max(-1,Math.min(1,2*(tipY-r.top)/r.height-1))
 const set=(k,n)=>activePlane.style.setProperty(k,n)
 set('--rx',(-5*y).toFixed(2)+'deg')
 set('--ry',(5.8*x).toFixed(2)+'deg')
 set('--shiftX',(.37*x).toFixed(3)+'em')
 set('--shiftY',(.29*y).toFixed(3)+'em')
 set('--hotX',(50*x+50)+'%');set('--hotY',(50*y+50)+'%')
}
stage.addEventListener('pointermove',e=>{
 if(e.pointerType==='touch'||stillUI())return
 const node=e.target.closest('.depthHit,.propTarget')
 if(node!==activePlane){resetLift();activePlane=node}
 if(!node)return
 tipX=e.clientX;tipY=e.clientY
 if(!tick)tick=requestAnimationFrame(tiltFrame)
},{passive:true})
stage.addEventListener('pointerleave',resetLift)
stage.addEventListener('pointerdown',e=>{
 if(e.button||stillUI())return
 const target=e.target.closest('button')
 if(!target||target.disabled||target.matches('.poimark'))return
 const wave=document.createElement('i')
 wave.className='inkBurst'
 wave.style.left=e.clientX+'px';wave.style.top=e.clientY+'px'
 stage.append(wave)
 const fx=motion(wave,[{opacity:.9,scale:0},{opacity:0,scale:1}],365)
 if(fx)fx.finished.finally(()=>wave.remove()).catch(()=>{})
 else wave.remove()
})


let boardWheelAt=-1000
function pickBoard(next){
 const before=s.select
 if(next===before)return
 const old=$('.campaignArt:not(.depart)')
 const tray=$('.storyTray')
 const n=(next-before+4)%4===3?-1:1
 s.select=next;s.feature=next;g.jobs.select(tokens[next])
 paint()
 if(s.screen!=='board'||stillUI())return
 const active=$('.campaign')
 if(old&&active){
    old.setAttribute('aria-hidden','true')
    old.classList.add('depart')
    active.prepend(old)
    const out=motion(old,[{opacity:1},{opacity:0}],272)
    if(out)out.finished.finally(()=>old.remove()).catch(()=>{})
    else old.remove()
 }
 motion($('.campaignArt:not(.depart)'),[{opacity:.56,translate:`${n*1.73}% 0`,scale:1.025},{opacity:1,translate:'0 0',scale:1}],364)
 motion($('.storyText'),[{opacity:.3,translate:`${n*1.2}em 0`},{opacity:1,translate:'0 0'}],232)
 motion($('.storyTab.selected .tabHull'),[{translate:'0 .79em',scale:.94},{translate:'0 -.19em',scale:1.04,offset:.65},{translate:'0 0',scale:1}],321)
 motion($('.storyTab.selected .tabToy'),[{rotate:`${n*8}deg`,scale:.85},{rotate:'0deg',scale:1}],330,springEase)
}
function mountBoard(entry){
 const panel=$('.campaign'),tray=$('.storyTray')
 if(!panel)return
 if(entry)all('.storyTab').forEach((el,j)=>motion(el,[{opacity:0,translate:'0 1.2em'},{translate:'0 0',opacity:1}],294,enterEase,33*j+72))
 panel.onwheel=e=>{
    if(s.pending||e.ctrlKey||e.target.closest('.storyText')&&$('.storyText').scrollHeight>$('.storyText').clientHeight+3)return
    const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
    e.preventDefault()
    if(e.timeStamp-boardWheelAt<291||Math.abs(d)<2)return
    boardWheelAt=e.timeStamp
    pickBoard((4+s.select+Math.sign(d))%4)
 }
 let down=null
 panel.onpointerdown=e=>{if(e.button===0&&!e.target.closest('.actionsJob,header,.recordKey'))down=[e.clientX,e.clientY]}
 panel.onpointercancel=()=>{down=null}
 panel.onpointerup=e=>{
    if(!down)return
    const x=e.clientX-down[0],y=e.clientY-down[1];down=null
    if(Math.abs(x)>Math.max(31,Math.abs(y)*1.66)){suppressTap(panel);pickBoard((s.select+4-Math.sign(x))%4)}
 }
}



const deckCount=9,turn2=Math.PI*2,slot2=turn2/deckCount
const foldIndex=n=>(Math.round(n)%deckCount+deckCount)%deckCount
function sections(){
 const q=data()[s.mission>=0?s.mission:s.feature]
 const look=looks()[s.savedLook],prefRide=motors()[s.autoMark]
 // Preview, title, subheading, tag, action caption, colour.
 const info=[
   [q.id,t('城市委托','City jobs'),q.name,t(s.mission>=0?'追踪中':'本地委托',s.mission>=0?'Active':'Local jobs')+'　'+s.done.length+' / 4',t('打开委托','View jobs'),'#ffbf65'],
   ['chart',t('城市地图','City map'),s.marked?s.marked:t('白汐湾 · 东屿','Baixi Bay · East Isle'),t('步行 · 骑行','Walk · Ride'),t('规划路线','Plan route'),'#60ead8'],
   [['scooterMain','coupeMain','zhuxiMain'][s.autoMark],t('城市出行','Mobility'),prefRide[2],t('电摩 · 轿跑 · 逐汐','Scooter · Coupé · Zhuxi'),t('查看载具','View rides'),'#ff9775'],
   ['sail',t('自由飞行','Free flight'),t('喷气背包 · 滑翔伞 · 摆索','Jetpack · Glider · Swing'),t('白汐湾上空','Above Baixi Bay'),s.freeAir?t('返回空中','Return to flight'):t('立即起飞','Take off'),'#abbdff'],
   ['tower',t('取景相机','Camera'),t('记录你眼里的白汐市','Your view of Baixi'),t('自由构图','Free framing'),t('开始取景','Frame photo'),'#89edfc'],
   [s.marks[0]?.src||'wheel',t('漫游相册','Gallery'),s.marks.length?t('已收录 '+s.marks.length+' 张','Saved · '+s.marks.length):t('等你留下第一张照片','Awaiting your first photo'),t('本次漫游','This session'),t('打开相册','Open gallery'),'#ffc5a6'],
   ['night',t('城市原声','Soundtrack'),soundtrack[s.track||0][s.cn?0:1],t('电台 · 九曲原声','Radio · Original score'),t('进入电台','Open radio'),'#edb0ff'],
   ['day',t('漫游设置','Settings'),t('通用 · 画面 · 光影 · 世界 · 声音 · 操作','General · Graphics · Lighting · World · Audio · Controls'),t('个性偏好','Preferences'),t('调整设置','Preferences'),'#a7d4ff'],
   [look[0]+'Day',t('衣装图鉴','Wardrobe'),look[1],t('青岚 · 五套衣装','Qinglan · 5 outfits'),t('查看衣装','View looks'),'#ffc081']
 ]
 return terminals().map(([cmd,short,k,latin],i)=>{
   const [shot,name,subtitle,tag,cta,color]=info[i]
   return {i,cmd,name,short,k,latin,shot,subtitle,tag,cta,color}
 })
}
function overviewScreen(){
 const group=sections(),item=group[foldIndex(s.spinAt)]
 return `<section class="full observatory" style="--tone:${item.color}">
  <div class="billboard"></div><div class="arenaFilm"></div>
  <div class="newsprint" aria-hidden="true"></div>
  ${heading(t('全部功能','All apps'),'BAIXI CITY / MENU','grid',coinMeter())}
  <div class="dialPost"></div>
  <section class="rotaryPad" role="group" aria-label="${t('旋转选择功能','Rotary selector')}">
    <div class="turntable" aria-hidden="true">
     <div class="outerlight"></div>
     <div class="railRim"><i></i><b></b></div>
     <svg viewBox="0 0 700 700" fill="none" aria-hidden="true" class="calibration">
     ${Array.from({length:108},(_,n)=>`<path d="M350 39v${n%12===0?18:n%3===0?9:4}" transform="rotate(${n*360/108} 350 350)" stroke="${n%12===0?'var(--tone)':'#c3f8ff'}" opacity="${n%12===0?.94:.49}" stroke-width="${n%12===0?3:1.8}" stroke-linecap="round"/>`).join('')}
     </svg>
     <i class="irisLine"></i><i class="dialIndicator"></i>
    </div>
    ${group.map(q=>btn('dial:'+q.i,`<span class="orbitShell"><span class="orbFoot"></span>${toy(q.cmd)}<b>${q.short}</b></span>`,'orbitItem',q.name,`aria-pressed="${q===item}" style="--toneItem:${q.color}"`)).join('')}
    ${btn('launchSelected','<span class="discSeat"><i></i></span><span class="discCore"></span>','spindle',item.cta)}
  </section>
  <div class="rotaryHelp">
    ${btn('rotate:-1',I('left'),'rotMove',t('上一个','Previous'))}
    <b>${t(s.touch?'拖动转盘，点中心进入':'滚轮或方向键切换 · 点中心进入',s.touch?'Drag to select · Tap centre':'Wheel or arrows · Tap centre')}</b>
    ${btn('rotate:1',I('right'),'rotMove',t('下一个','Next'))}
  </div>
 </section>`
}
let rotorSpring=null
function mountOverview(entry){
 const padNode=$('.rotaryPad')
 if(!padNode)return
 const root=$('.observatory'),plate=$('.billboard'),marks=$('.calibration')
 const tiles=all('.orbitItem')
 const group=sections()
 const card=$('.dialPost'),center=$('.discCore'),activate=$('.spindle')
 let saved=-1,step=s.spinAt,shown=step,frame=0,lastWheel=-1000
 const draw=(v)=>{
   shown=v
   marks.style.transform='rotate('+(-v*360/deckCount)+'deg)'
   for(let i=0;i<tiles.length;i++){
     const theta=(i-v)*slot2+Math.PI
     const x=Math.cos(theta),y=Math.sin(theta)
     const selected=Math.pow(Math.max(0,-x),10)
     tiles[i].style.transform=`translate(-50%,-50%) translate3d(${x*39.55}cqw,${y*39.55}cqw,0) scale(${(.965+.136*selected+.027*y).toFixed(3)})`
     tiles[i].style.setProperty('--orbitPos',tiles[i].style.transform)
   }
 }
 function update(n,animate=true){
    const q=group[foldIndex(n)]
    if(q.i===saved)return
    saved=q.i
    root.style.setProperty('--tone',q.color)
    const before=plate.lastElementChild
    const poster=new Image()
    poster.src=img[q.shot];poster.alt='';poster.setAttribute('aria-hidden','true')
    plate.appendChild(poster)
    if(animate&&!stillUI()&&before){
      motion(poster,[{opacity:0,scale:1.05},{opacity:1,scale:1}],331)
      setTimeout(()=>before.remove(),356)
    }else before?.remove()
    center.innerHTML=centerpiece(q)+`<span class="centerCTA">${q.i===0?data()[s.mission>=0?s.mission:s.feature].kind:q.short} ${I('forward')}</span>`
    activate.setAttribute('aria-label',q.cta)
    for(let i=0;i<tiles.length;i++)tiles[i].setAttribute('aria-pressed',i===q.i?'true':'false')
    card.innerHTML=`<div class="issueNumber"><i>${stars()}</i><b>${pad(q.i+1)}</b><u></u> ${q.latin}</div>
    <h1>${q.name}</h1>
    <div class="dialLead">${q.tag}</div>
    <div class="dialItemName">${q.subtitle}</div>
    <div class="rotorFoot">
     ${mainBtn('launchSelected',q.cta,'next','Enter')}
     ${q.i===0?outline('records',t('委托记录','Records'),'job'):q.i===1?outline('board',t('城市委托','Jobs'),'job'):q.i===2?outline('bike',s.ride?t('下车','Dismount'):t('呼叫电摩','Scooter'),'motor','Q'):q.i===4?outline('album',t('查看相册','Gallery'),'photo'):q.i===5?outline('camera',t('拍照','Camera'),'frames'):q.i===6?outline('soundPrefs',t('声音设置','Audio'),'sound'):q.i===7?outline('controlPrefs',t('操作说明','Controls'),'key'):''}
    </div>`
    if(animate){
      motion(card,[{opacity:.4,translate:'-1.1em 0'},{opacity:1,translate:'0 0'}],226)
      motion(center.querySelector('.swatch3'),[{opacity:.35,rotate:'-10deg',scale:.73},{opacity:1,rotate:'0deg',scale:1}],342,springEase)
    }
 }
 const animateTo=target=>{
    cancelAnimationFrame(frame)
    if(!root.isConnected)return
    const from=shown
    s.spinAt=target;step=target
    update(step)
    if(stillUI())return draw(step)
    const beg=performance.now(),len=315+Math.min(3,Math.abs(step-from))*35
    const flight=now=>{
      if(!root.isConnected||root.inert||s.screen!=='overview')return
      const p=Math.min(1,(now-beg)/len),u=p-1
      const k=1+1.79*u*u*u+.79*u*u
      draw(from+(step-from)*k)
      if(p<1)frame=requestAnimationFrame(flight)
    }
    frame=requestAnimationFrame(flight)
 }
 const choose=n=>{
   const i=foldIndex(step),d=((n-i+13)%9)-4
   if(!d)return launchCurrent()
   animateTo(step+d)
 }
 rotorSpring={choose,rotate:n=>animateTo(step+n)}
 draw(shown);update(step,entry)
 if(entry)motion(padNode,[{opacity:0,scale:.87,rotate:'-7deg'},{opacity:1,scale:1,rotate:'0deg'}],395)
 root.addEventListener('wheel',e=>{
   if(s.pending)return
   e.preventDefault()
   const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
   if(Math.abs(d)<2||e.timeStamp-lastWheel<159)return
   lastWheel=e.timeStamp
   rotorSpring.rotate(Math.sign(d))
 },{passive:false})
 let drag=null
 padNode.onpointerdown=e=>{
   if(e.button||drag||e.target.closest('.spindle'))return
   const box=padNode.getBoundingClientRect()
   const dx=e.clientX-box.left-box.width/2,dy=e.clientY-box.top-box.height/2
   if(Math.hypot(dx,dy)<box.width*.155)return
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,cx:box.left+box.width/2,cy:box.top+box.height/2,t:e.timeStamp,theta:Math.atan2(dy,dx),start:shown,v:0,live:false}
 }
 padNode.onpointermove=e=>{
   if(!drag||e.pointerId!==drag.id)return
   if(!drag.live&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return
   if(!drag.live){
     drag.live=true
     padNode.setPointerCapture(e.pointerId)
     cancelAnimationFrame(frame)
     padNode.classList.add('rolling')
   }
   const a=Math.atan2(e.clientY-drag.cy,e.clientX-drag.cx)
   const d=-Math.atan2(Math.sin(a-drag.theta),Math.cos(a-drag.theta))/slot2
   drag.theta=a
   drag.v=drag.v*.48+d/Math.max(5,e.timeStamp-drag.t)*.52
   drag.t=e.timeStamp
   drag.start+=d
   draw(drag.start);update(Math.round(drag.start),false)
 }
 function drop(e){
   if(!drag||e.pointerId!==drag.id)return
   const ended=drag;drag=null
   if(!ended.live)return
   suppressTap(padNode);padNode.classList.remove('rolling')
   const speed=e.type==='pointercancel'||e.timeStamp-ended.t>72?0:Math.max(-1.5,Math.min(1.5,ended.v*72))
   animateTo(Math.round(ended.start+speed))
 }
 padNode.onpointerup=padNode.onpointercancel=drop
 // Touch implicitly captures the child icon first. When the ring takes over,
 // the child's bubbling lostpointercapture must not commit the gesture.
 padNode.onlostpointercapture=e=>{if(e.target===padNode)drop(e)}
 padNode.onpointerleave=e=>{if(drag&&!drag.live&&e.pointerId===drag.id)drag=null}
}
function rotateBy(direction){if(s.screen==='overview')rotorSpring?.rotate(direction)}
function chooseDial(i){if(s.screen==='overview')rotorSpring?.choose(i)}
function launchCurrent(){return act(terminals()[foldIndex(s.spinAt)][0])}


function centerpiece(q){
 const figurines=[tokens[s.mission>=0?s.mission:s.feature],'diorama','carMini','current','frames','album','vinyl','console','style']
 if(q.i===5||q.i===8){
   const id=q.i===5?s.marks[0]?.src||'wheel':looks()[s.savedLook][0]+'Day'
   return `<span class="dialPortrait ${q.cmd}Preview"><img src="${img[id]}" alt="" /></span>${toy(q.cmd,'badgePreview')}`
 }
 if(q.i===3)return toy('current','planeRing')+toy('air','flightModel')
 return toy(figurines[q.i])
}


export {stillUI,motion,enterEase,springEase,takeFocusSnapshot,mountInstruments,specialAction,overviewScreen,rotateBy,launchCurrent,foldIndex,pickBoard,suppressTap}
