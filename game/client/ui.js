import {stage,g} from './hour/origin.js'
import {I} from './hour/icons.js'
import {connect,intercept,onPanel,contract,primary,note as message} from './hour/director.js'
import {localize,writeText} from './locale/index.js'
import {instrumentPanel,airPanel} from './air-panel.js'
import {armCompass} from './compass.js'
import {paintRadar} from './cartography.js'
import {planning} from './itinerary.js'
import {atop} from '../metro/navigation.js'
import {guideSheet} from './chart-ui.js'
import {inputs} from './keys.js'
import {dist,clamp} from '@arcforge2/core'
const $=s=>document.querySelector(s)

function build(){
 const tools=(op,icon,name,k='',id='')=>`<button class="orb"${id?' id="'+id+'"':''} data-do="${op}" aria-label="${name}" title="${name}${k?'　'+k:''}">${I(icon)}${k?`<kbd>${k}</kbd>`:''}${op==='jobs'?'<em hidden></em>':''}</button>`
 document.body.insertAdjacentHTML('beforeend','<div id="play"><canvas id="city" aria-label="白汐市 · 单人城市漫游"></canvas><div id="shade"></div><div id="curtain"></div></div>')
 $('#play').append(stage)
 stage.removeAttribute('translate')
 for(const node of stage.children)node.setAttribute('translate','no')
 stage.insertAdjacentHTML('afterbegin',`
  <div id="hud" class="off full gameplay world">
   <div class="hudveil"></div>
   <div class="overlayGame">
    <aside id="address" class="locality">
     <button data-do="map" id="map-btn" class="miniMap" aria-label="街区地图"><canvas id="radar" width="308" height="308"></canvas><svg aria-hidden="true" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48.2" fill="none" stroke="#ffffffbf" stroke-width=".84" stroke-dasharray=".69 4.357"/></svg><i>N</i><kbd>M</kbd></button>
     <div id="district" class="address"><b>晴海书房</b>
     <button id="clock" data-do="time" class="weather" title="切换时段">${I('sun')}${I('moon')}${I('wind')}<b></b></button></div>
    </aside>
    <output id="bx-frame-rate" hidden aria-live="off" translate="no"><span></span><b>–</b><i></i><span></span><b>–</b></output>
    <nav id="tools" class="hudtools">${tools('jobs','job','城市委托','F2','missions-key')}${tools('photo','frames','拍照','P','hud-camera')}${tools('settings','knobs','设置','O','hud-gear')}${tools('help','menu','菜单','Tab')}</nav>
    <div id="optic" hidden><div><i></i><i></i><i></i><i></i></div><b></b><small></small></div>
    <div class="trail" id="trail">
     <button id="way" class="routecue" data-do="map" hidden><i>${I('nav')}</i><div><b></b><small></small></div><strong></strong></button>
    </div>
    <div id="note" aria-live="polite"></div>
    <div id="controls" class="hudtip"></div>
    <button id="context" data-do="use" class="actPrompt" hidden><kbd>E</kbd><span></span>${I('right')}</button>
    <div id="speed" class="velocity" hidden><small id="gear"></small><b></b><span>km/h</span><i><u id="rev"></u></i></div>
    ${airPanel}
    <button id="call" class="hand" data-do="bike"><i>${I('motor')}</i><small>电摩</small><kbd>Q</kbd></button>
    <button id="express" class="hand" data-do="cruise" hidden><i>${I('wind')}</i><small>巡航</small><kbd>L</kbd></button>
    <div id="touch"><div id="stick" class="joystick"><i></i><b></b></div>
     <div class="touchActions">
      <button id="fast" class="actBtn">${I('run')}<span>疾跑</span></button>
      <button id="jump" class="actBtn big">${I('jump')}<span>跳跃</span></button>
      <button id="dropKey" class="actBtn down" hidden>${I('up')}<span>下降</span></button>
     </div>
    </div>
   </div>
  </div>
  <button id="unhide" data-do="hud" hidden>${I('eye')}显示界面</button>
  <div id="photo" hidden></div>`)
}

const profiles={reading:'<kbd>拖动</kbd> 环看　<kbd>滚轮</kbd> 缩放　<kbd>E</kbd> 合上立体书',study:'<kbd>拖动</kbd> 细看　<kbd>滚轮</kbd> 缩放　<kbd>E</kbd> 返回展厅',wheel:'<kbd>F</kbd> 舱内外视角　<kbd>拖动</kbd> 环顾　<kbd>L</kbd> 加快　回站自动下舱',air:'<kbd>WASD</kbd>转向 <kbd>空格 / Z</kbd>升降 <kbd>Shift</kbd>加速',still:'<kbd>F</kbd>换机位 <kbd>拖动</kbd>转向 <kbd>滚轮</kbd>变焦 <kbd>T</kbd>时段 <kbd>H</kbd>隐藏界面 <kbd>6</kbd>返回',tour:'<kbd>E</kbd>暂停或继续 <kbd>F</kbd>变焦 <kbd>W / S</kbd>加速或倒放 <kbd>T</kbd>时段 <kbd>6</kbd>返回',flight:'<kbd>拖动</kbd>转向 <kbd>滚轮</kbd>变焦 <kbd>W / S</kbd>加速或倒放 <kbd>I</kbd>海湾全景 <kbd>6</kbd>返回',ferry:'<kbd>WASD</kbd>走动 <kbd>F</kbd>切换视角 <kbd>L</kbd>快进航程 <kbd>E</kbd>到站下船',seaRide:'<kbd>F</kbd>切换车厢视角　<kbd>E</kbd>下车或预约到站',alight:'17 路 · 请留意站台',bus:'<kbd>F</kbd>切换车内外视角　<kbd>E</kbd>下车或预约到站',drive:'<kbd>W / S</kbd>油门 / 制动 <kbd>AD</kbd>转向 <kbd>空格</kbd>手刹 <kbd>F</kbd>视角 <kbd>L</kbd>巡航',look:'<kbd>拖动</kbd>观察远景 <kbd>滚轮</kbd>调节倍率',dome:'<kbd>WASD</kbd>返回观测台',free:'<kbd>WASD</kbd>移动 <kbd>Shift</kbd>疾跑 <kbd>Q</kbd>电摩 <kbd>J</kbd>轿跑 <kbd>C</kbd>换装',ride:'<kbd>W</kbd>加速 <kbd>AD</kbd>转向 <kbd>空格</kbd>刹车 <kbd>F</kbd>视角',deck:'<kbd>WASD</kbd>移动　靠近站台黄线候车',tram:'<kbd>F</kbd>车内外视角　<kbd>L</kbd>快进　<kbd>E</kbd>到站下车',seated:'<kbd>WASD</kbd>起身'}
function timeText(clock,night){
 const min=Math.floor((clock/6.4+(night?1152:926))%1440)
 return String(Math.floor(min/60)).padStart(2,'0')+':'+String(min%60).padStart(2,'0')
}
export function mountUI(push){
 build()
 let controls
 const el={photo:$('#photo'),unhide:$('#unhide'),placeRow:$('#address'),camera:$('#hud-camera'),gear:$('#hud-gear'),hud:$('#hud'),context:$('#context'),title:$('#context span'),note:$('#note'),speed:$('#speed'),meter:$('#speed b'),place:$('#district b'),time:$('#clock b'),nav:$('#way'),tip:$('#controls'),radar:$('#radar').getContext('2d')}
 for(const b of document.querySelectorAll('[data-do]'))b.onclick=()=>{push(b.dataset.do);b.blur()}
 let cut=0,shutter
 const city=$('#city'),slow=window.matchMedia('(prefers-reduced-motion: reduce)')
 let lastState=-1
 let noteTime=0,lastMode='',lastTick=-5,lastLabel='',pin=null,objective=null
 const note=msg=>{
   writeText(el.note,msg||'')
   el.note.classList.toggle('on',!!msg)
   noteTime=msg?2.48:0
 }
 function arrive(){
   if(slow.matches||stage.classList.contains("reduce"))return
   shutter?.cancel()
   shutter=city.animate([{opacity:.012,transform:'scale(1.026)'},{opacity:.074,offset:.176},{opacity:1,transform:'scale(1)'}],{duration:546,easing:'cubic-bezier(.27,.15,.19,1)'})
 }
 const instruments=instrumentPanel(()=>g.jobs?.model.campaign.stage?.id.startsWith('gate.'))
 const ways=planning(),point=armCompass(el.nav)
 const mark=(label,x,z,path=null,id=null)=>{pin=label?{label,x,z,path,id}:null;lastTick=-5}
 const sheet=guideSheet(stage,push,mark,note,ways)
 localize($('#play'))
 function render(game,state,dt,look){
   const {a,clock,context:q}=game,goal=objective||pin
   const panel=state.panel
   if(game.camera.flight.cut!==cut){
      cut=game.camera.flight.cut
      if(a.status==='flight'&&!state.photo&&!slow.matches&&!stage.classList.contains("reduce")){
         shutter?.cancel()
         shutter=city.animate([{opacity:.12},{opacity:.12,offset:.22},{opacity:1}],{duration:272,easing:'ease-out'})
      }
   }
   if(document.body.dataset.air!==(a.status==='air'?'yes':'no'))document.body.dataset.air=a.status==='air'?'yes':'no'
   el.hud.classList.toggle('off',!!(panel||state.hidden||state.photo))
   const photoHidden=!state.photo||state.hidden,restoreHidden=!state.hidden||!!look.cam.userData.groupPhoto
   if(el.photo.hidden!==photoHidden)el.photo.hidden=photoHidden
   if(el.unhide.hidden!==restoreHidden)el.unhide.hidden=restoreHidden
   if(state.hidden||state.photo||panel)return
   const air=a.status==='air'
   const riding=a.status==='ride'||a.status==='drive'
   const viewState=+air+2*Number(riding)+4*Number(game.inScene)
   if(viewState!==lastState){
     el.hud.classList.toggle('flying',air)
     el.hud.classList.toggle('depot',game.inScene)
     el.hud.classList.toggle('world',!air&&!game.inScene)
     el.hud.classList.toggle('bybike',riding)
     el.speed.hidden=!riding||game.inScene
     el.placeRow.hidden=air||game.inScene
     el.camera.hidden=el.gear.hidden=game.inScene
     lastState=viewState;lastTick=-5
   }
   instruments.hud(game)
   if(noteTime>0){noteTime-=dt;if(noteTime<=0)el.note.classList.remove('on')}
   if(el.context.hidden!==!q)el.context.hidden=!q
   if(el.context.disabled!==!!q?.disabled)el.context.disabled=!!q?.disabled
   if(q)writeText(el.title,q.title)
   if(game.inScene){el.nav.hidden=true;lastMode='';return}
   if(a.status==='look'){
     const v=game.camera.view
     const dir=((Math.PI-v.yaw)*180/Math.PI+360)%360
     $('#optic b').textContent=(Math.tan(27*Math.PI/180)/Math.tan(v.zoom*Math.PI/360)).toFixed(1)+'×'
     $('#optic small').textContent='AZ '+String(Math.round(dir)%360).padStart(3,'0')+'°   /   ALT '+Math.round(-v.pitch*180/Math.PI)+'°'
   }
   const statusKey=a.status==='flight'&&game.camera.flight.loop?'tour':a.status==='look'&&game.camera.view.optic?.art?.book?'reading':a.status==='look'&&game.camera.view.optic?.art?'study':a.status==='flight'&&game.camera.flight.held?'still':a.y>151&&a.status==='free'?'high':a.status
   if(statusKey!==lastMode){
    $('#optic').hidden=a.status!=='look'||!!game.camera.view.optic?.art
    lastMode=statusKey;const riding=a.status==='ride'||a.status==='drive'
    el.tip.innerHTML=statusKey==='high'?'<kbd>1</kbd>东岭　<kbd>2</kbd>最高楼　<kbd>3</kbd>西岭　<kbd>N</kbd>望潮露台　<kbd>K</kbd>主题街区　<kbd>0</kbd>半山别墅　<kbd>6</kbd>航拍　<kbd>I</kbd>海湾　<kbd>T</kbd>时段　<kbd>M</kbd>全城地图':profiles[statusKey]||''
    const vehicle=riding||['ferry','bus','seaRide','tram','wheel'].includes(a.status)
    $('#call').dataset.do=vehicle?'face':'bike';$('#call small').textContent=vehicle?'视角':'电摩'
    $('#express').dataset.do='cruise'
    $('#express').hidden=!['drive','ferry','wheel','tram','deck'].includes(a.status);$('#express small').textContent=a.status==='drive'?'巡航':'快进'
    $('#stick').hidden=statusKey==='still'
    $('#jump').hidden=$('#fast').hidden=statusKey==='still'||vehicle&&!riding&&a.status!=='ferry'
    if(a.status==='ferry')$('#jump').hidden=$('#fast').hidden=true
    if(a.status==='flight'){
       $('#call').dataset.do='flight';$('#call small').textContent='返回'
       if(statusKey==='still'||statusKey==='tour'){
          $('#express').hidden=false;$('#express').dataset.do='face'
          $('#express small').textContent=statusKey==='tour'?'变焦':'机位'
       }
       $('#jump').hidden=true
    }
    $('#dropKey').hidden=a.status!=='air';$('#call').hidden=a.status==='air'
    el.speed.classList.toggle('on',riding);$('#jump span').textContent=riding?'刹':'跳';$('#fast span').textContent=riding||a.status==='air'||a.status==='flight'?'加速':'疾跑'
    if(a.status==='air')$('#jump span').textContent='上升'
    $('#call kbd').textContent=vehicle?'F':a.status==='flight'?'6':'Q'
    $('#express kbd').textContent=$('#express').dataset.do==='face'?'F':'L'
    $('#call i').innerHTML=I(vehicle?'frames':a.status==='flight'?'root':'motor')
    localize(el.tip);localize($('#touch'));localize($('#mobility'))
   }
   if(a.status==='ride'||a.status==='drive'){
    el.meter.textContent=String(Math.round(a.speed*3.6)).padStart(2,'0')
    writeText($('#gear'),a.status==='ride'?'EV':(game.car.cruise?(game.car.cruiseHold==='signal'?'候灯　':game.car.cruiseHold==='leader'?'跟车　':'巡航　'):'')+game.car.gear)
    $('#rev').style.setProperty('--rpm',Math.max(4,Math.min(100,a.status==='ride'?a.speed/.16:a.speed*2.62))+'%')
   }
   if(lastLabel!==game.location){lastLabel=game.location;writeText(el.place,lastLabel)}
   if(Math.abs(clock-lastTick)>.083){
    if(goal&&!goal.direct&&a.status!=='flight')goal.ready=!!ways.update(game,goal)
    paintRadar(el.radar,game,a.status==='zhuxi'?59+a.speed*2.6:a.status==='flight'||a.status==='air'?442:a.y>165?285:a.status==='drive'||a.status==='bus'?45.7+a.speed*.665:a.status==='ride'?35.43:25.76,goal);lastTick=clock
    el.time.textContent=look.grade==='gold'?'17:48':timeText(clock,look.night)
    $('#clock').classList.toggle('day',!look.night)
    $('#clock').classList.toggle('rain',game.city.climate.rain>.13)
    if(goal&&a.status!=='flight'){
     const d=dist(a,goal)
     point(a,goal,look.cam)
     if(!objective&&d<1.89&&atop(a)===atop(goal)){note('已到达 · '+goal.label);pin=null}
    }
    el.nav.hidden=air||!(objective||pin)||goal?.direct||a.status==='look'||a.status==='flight'
   }
 }
 function menu(game,state,look,pref){
   const page=state.panel
   if(!page)lastTick=-5
   document.body.dataset.panel=page||''
   el.hud.classList.toggle('off',!!(page||state.hidden||state.photo))
   sheet.show(page==='map',game,objective||pin,!!objective,!!pin)
   onPanel(page)
 }
 return {connect,intercept,message,contract,contractKey:primary,ways,mark,arrive,showTarget(next){if(objective!==next){objective=next;lastTick=-5}},get goal(){return objective||pin},get canvas(){return $('#city')},get controls(){return controls??=inputs($('#city'),$('#stick'),push)},note,render,menu,fade:t=>$('#curtain').style.opacity=t}
}
