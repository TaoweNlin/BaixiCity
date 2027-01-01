import {g,s,t,stage,view,modal,$,img,escapeHTML,strip,back,data} from './origin.js'
import {I,stars,starLogo,waves} from './icons.js'
import {setLanguage} from '../locale/index.js'
import {titleScreen,tokens} from './terminal.js'
import {settingsScreen,musicScreen,songAction,musicUpdate,syncPrefs,commitSlider,updateMeter,chooseSetting,switchTab} from './options.js'
import {looks,galleryScreen} from './gallery.js'
import {exploreScreen} from './guide.js'
import {synchronizeAlbum,modalContents,boardScreen,readyScreen,resultScreen,talkScreen,albumScreen} from './commissions.js'
import {motion,takeFocusSnapshot,mountInstruments,specialAction,overviewScreen,rotateBy,launchCurrent,pickBoard} from './interact.js'

const pages={home:titleScreen,overview:overviewScreen,board:boardScreen,ready:readyScreen,result:resultScreen,talk:talkScreen,style:galleryScreen,garage:galleryScreen,settings:settingsScreen,music:musicScreen,album:albumScreen,explore:exploreScreen}
const touchMedia=matchMedia('(pointer:coarse)')
let focusBack,toastTimer,navigating=false,photoReturn=null
function note(message){
 const el=$('#toast')
 el.textContent=message
 clearTimeout(toastTimer)
 el.classList.add('shown')
 toastTimer=setTimeout(()=>el.classList.remove('shown'),2360)
}
function focusId(id,root=view){
 if(id)root.querySelector(`button[data-action="${CSS.escape(id)}"]`)?.focus({preventScroll:true})
}
function shellState(){
 s.touch=touchMedia.matches||!!globalThis.__bxToyMobile
 syncPrefs()
 stage.className=[s.prefs.reduce?'reduce':'',s.prefs.large?'large':'',s.prefs.contrast?'high':'',s.touch?'touch':'',s.cn?'zh':'en',s.prefs.help?'':'noHints'].join(' ')
 stage.dataset.page=s.screen||'play'
 document.body.classList.toggle('bxReduce',!!s.prefs.reduce||matchMedia('(prefers-reduced-motion: reduce)').matches)
 document.body.classList.toggle('bxContrast',!!s.prefs.contrast)
}
function sync(){
 shellState()
 const c=g.jobs.model.campaign
 s.mission=tokens.indexOf(c.run?.id)
 s.points=c.points
 s.done=tokens.map((id,i)=>c.records[id]?i:-1).filter(n=>n>=0)
 s.savedLook=Math.max(0,looks().findIndex(l=>l[0]===g.game.hero.outfit))
 s.autoMark=[0,1,2].includes(g.pref.uiVehicle)?g.pref.uiVehicle:0
 s.ride=g.game.a.status==='ride'
 s.freeAir=g.game.a.status==='air'
 s.marked=escapeHTML(g.ui.goal?.label)
 synchronizeAlbum()
}
function paint(entry=false){
 const prev=document.activeElement?.matches('button:focus-visible')?document.activeElement.dataset.action:null
 const scroll=$('.prefrows')?.scrollTop||0
 sync()
 const screen=pages[s.screen]
 stage.classList.toggle('turnin',entry)
 view.hidden=!screen
 if(!screen){view.replaceChildren();return}
 view.innerHTML=screen()
 if(!entry&&prev)focusId(prev)
 if(!entry&&$('.prefrows'))$('.prefrows').scrollTop=scroll
 if(entry)view.scrollTop=0
 mountInstruments(entry)
 if(s.screen==='music'){
    musicUpdate()
    $('.song.playing')?.scrollIntoView({block:'nearest',behavior:'instant'})
 }
}
function closeModal(restore=true){
 const id=focusBack
 s.pending='';focusBack=null
 modal.hidden=true;modal.replaceChildren()
 view.inert=false
 if(restore&&id)focusId(id)
}
function modalOpen(mode){
 if(!s.pending)focusBack=document.activeElement?.dataset?.action
 s.pending=mode;modal.innerHTML=modalContents(mode)
 modal.hidden=false
 modal.setAttribute('role','dialog')
 modal.setAttribute('aria-modal','true')
 modal.setAttribute('aria-label',$('#modal h2')?.textContent||$('#modal .strip span')?.textContent||t('详情','Details'))
 view.inert=true
 modal.querySelector(mode==='fail'?'button.mainbtn':'button')?.focus({preventScroll:true})
}
function screenFor(panel){
 return panel==='help'?'home':panel||''
}
function setScreen(id,entry=true){
 if(id===s.screen&&!entry){closeModal(false);paint();return}
 closeModal(false);s.screen=id
 sync()
 if(id==='home'&&s.mission>=0)s.feature=s.mission
 if(id==='garage'||id==='style'){
    s.look=s.savedLook;s.auto=s.autoMark;s.rear=0;s.inspectMode=false
 }
 paint(entry)
}
function onPanel(id){
 $('#toast').classList.remove('shown')
 if(id==='jobs')return
 const next=screenFor(id)
 if(!next){
    photoReturn=null
    if(s.screen||s.pending){closeModal(false);s.screen='';s.stack.length=0;paint()}
    else shellState()
    return
 }
 if(s.screen===next)return
 if(!navigating)s.stack.length=0
 setScreen(next)
}
function contract({page,selected,receipt,subId}){
 if(page==='leaveAir'){setScreen('leaveAir');modalOpen('leaveAir');return}
 if(page==='replace'||page==='retry'||page==='abandon'){
   modalOpen(page);return
 }
 const target=({board:'board',finish:'result',ready:'ready',talk:'talk',album:'board'})[page]
 if(!target)return
 if(!s.screen||target==='talk'||target==='result'||target==='ready')s.stack.length=0
 s.select=s.feature=Math.max(0,tokens.indexOf(selected))
 s.receipt=receipt
 if(page==='finish'&&receipt.type!=='completed'){
    setScreen('board');modalOpen('fail')
 }else{
    setScreen(target,s.screen!==target)
    if(page==='album'){
       s.inspect=s.marks.findIndex(x=>x.id===subId)
       if(s.inspect>=0)modalOpen('image')
    }
 }
}
function go(id,push=true){
 if(id===s.screen)return backAction()
 const from=s.screen
 const keep=push&&from&&from!=='map'&&!['talk','result','ready','board'].includes(from)
 if(keep){
   takeFocusSnapshot(id,true)
   s.stack.push(from)
 }
 if(s.pending)closeModal(false)
 navigating=true
 try{
   if(id==='board'){
     if(g.state.panel==='jobs')g.jobs.press('board')
     else g.jobs.open('board',from==='home'||from==='overview'?tokens[s.feature]:undefined)
   }else{
     g.panel(id==='home'?'help':id)
   }
 }finally{navigating=false}
 if(keep&&s.screen===from)s.stack.pop()
}
function leave(){
 if(g.state.panel==='jobs')g.jobs.press('close')
 else g.panel(null)
}
function backAction(){
 if(s.pending){
    if(s.pending==='leaveAir')return g.jobs.press('close')
    if(s.pending==='fail')return modalOpen('abandon')
    if(s.pending==='abandon'&&g.jobs.model.campaign.status==='failed')return modalOpen('fail')
    if(s.pending==='image'&&g.jobs.getPage()==='album')return g.jobs.press('back')
    if(s.pending==='image'&&s.fromSubjects){s.fromSubjects=false;return modalOpen('subjects')}
    if(s.pending==='replace')return g.jobs.press('board')
    return closeModal()
 }
 if(s.inspectMode&&['style','garage'].includes(s.screen))return act('galleryView')
 if(photoReturn&&s.screen==='album'){
   const stored=photoReturn
   photoReturn=null;g.panel(null);g.command('photo');g.studio.restore(stored);return
 }
 const prior=s.stack.pop()
 if(prior){
   takeFocusSnapshot(prior,false)
   if(g.state.panel==='jobs'){
     const stack=s.stack.slice()
     g.jobs.press('close')
     s.stack=stack
   }
   go(prior,false)
 }else leave()
}
function actionInWorld(code){
 if(g.state.panel==='jobs')return
 if(g.state.panel)g.panel(null)
 if(g.state.photo&&code!=='photo')g.photo(false)
 if(code)g.command(code)
}
function openAlbum(){
 if(g.state.photo){photoReturn=g.studio.stash();g.photo(false)}
 go('album')
}
function act(command){
 if(!command||!g.available())return
 const [id,a,b]=command.split(':'),n=+a
 if(specialAction(id,a,b))return
 const job=op=>g.jobs.press(op)
 switch(id){
  case 'continue':return leave()
  case 'back':case 'dismiss':return backAction()
  case 'lang':
    g.pref.language=s.cn?'en':'zh';setLanguage(g.pref.language);g.save()
    g.jobs.model.nav.update();return paint()
  case 'time':g.command('time',true);return paint()
  case 'board':case 'map':case 'music':case 'style':case 'garage':case 'overview':case 'settings':case 'explore':return go(id)
  case 'album':return openAlbum()
  case 'camera':photoReturn=null;return actionInWorld('photo')
  case 'air':return actionInWorld(s.freeAir?'':'takeoff')
  case 'special':return actionInWorld(a)
  case 'harbor':return g.command('raid.brief')
  case 'weapon':return g.command('tps.toggle')
  case 'range':return g.command('tps.trial')
  case 'crew':return actionInWorld('cast')
  case 'bike':return actionInWorld(s.ride?'use':'bike')
  case 'tabTour':s.chap=n;return paint()
  case 'outfit':s.look=n;s.rear=0;return paint()
  case 'auto':s.auto=n;s.rear=0;return paint()
  case 'favorite':
    if(s.screen==='garage'){g.pref.uiVehicle=s.auto;g.save()}
    else if(s.screen==='style'&&s.look!==s.savedLook)g.command('wear.'+looks()[s.look][0])
    paint();return note(s.screen==='style'?t('已换上','Equipped')+' · '+looks()[s.savedLook][1]:t('已设为首选','Saved as favourite'))
  case 'callVehicle':return actionInWorld([s.ride?'use':'bike','pickup','zx.call'][s.auto])
  case 'angle':s.rear=s.screen==='garage'&&s.auto===2?(+s.rear+1)%3:+!s.rear;return paint()
  case 'galleryView':s.inspectMode=!s.inspectMode;return paint()
  case 'track':case 'song':case 'spin':return songAction(id,n)
  case 'pref':return switchTab(n)
  case 'opt':return chooseSetting(a,+b)
  case 'autoFov':g.command('pref.fov.0');return paint()
  case 'resetArea':g.command('trim.'+s.area+'.reset');return paint()
  case 'resetNow':closeModal(false);g.command('pref.reset');paint();return note(t('已还原','Restored'))
  case 'pick':return pickBoard(n)
  case 'local':return job('accept')
  case 'travel':case 'agree':case 'resume':case 'again':case 'startRun':case 'export':case 'swapNow':case 'retryNow':case 'replaceNow':return job(id)
  case 'landOnly':return job('landOnly')
  case 'leaveNow':return job('abandonNow')
  case 'finish':return job('close')
  case 'more':return job('board')
  case 'records':case 'saveDesk':case 'portDesk':case 'subjects':case 'switch':case 'abandon':case 'retry':case 'reset':return modalOpen(id)
  case 'exportPort':return job(id)
  case 'importPort':case 'import':closeModal(false);return job(id)
  case 'trackPlace':return job('track.'+a)
  case 'openImage':s.fromSubjects=s.pending==='subjects';s.inspect=n;return modalOpen('image')
 }
}

function focusByArrow(e){
 const h=e.code.slice(5)
 if(!s.pending&&s.screen==='overview')return rotateBy(h==='Right'||h==='Down'?1:-1)
 if(!s.pending&&['style','garage'].includes(s.screen)&&(h==='Left'||h==='Right')){
    const first=s.screen==='style',size=first?5:3
    const key=(first?'outfit:':'auto:')+(((first?s.look:s.auto)+size+(h==='Left'?-1:1))%size)
    act(key);if(!s.inspectMode)focusId(key);return
 }
 if(!s.pending&&s.screen==='board'){
    pickBoard((s.select+4+(h==='Up'||h==='Left'?-1:1))%4);focusId('pick:'+s.select);return
 }
 const source=modal.hidden?view:modal
 const nodes=Array.from(source.querySelectorAll('button:not(:disabled),input')).filter(n=>n.getClientRects().length)
 if(!nodes.length)return
 const chosen=source.contains(document.activeElement)?document.activeElement:source.querySelector('.primaryhome,.mainbtn')||nodes[0]
 const pos=n=>{const r=n.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}
 const [cx,cy]=pos(chosen)
 let best=null,score=Infinity
 for(const n of nodes){
   const [x,y]=pos(n),along=h==='Up'?cy-y:h==='Down'?y-cy:h==='Left'?cx-x:x-cx,off=h==='Up'||h==='Down'?Math.abs(cx-x):Math.abs(cy-y)
   if(along<6||off>2.1*along)continue
   const v=along+off*2.3
   if(v<score){score=v;best=n}
 }
 ;(best||chosen).focus()
}
function primary(op){
 if(op==='close')return backAction()
 if(s.pending){
   if(op==='enter'&&s.pending==='fail')return act('retryNow')
   return
 }
 const target={board:'.actionsJob .mainbtn',ready:'.briefActions .mainbtn',talk:'.dialogactions .mainbtn',result:'.billActions .mainbtn'}[s.screen]
 if(target)$(target)?.click()
 else if(s.screen==='overview')launchCurrent()
 else if(s.screen==='home')act('continue')
 else if(s.screen==='settings')backAction()
 else if(['style','garage'].includes(s.screen))act('galleryView')
}
function intercept(op){
 if(op==='follow'){s.stack.length=0;g.panel(null);return true}
 if(op==='guide'){go('explore');return true}
 if(op==='album'){openAlbum();return true}
 if(op==='language'){act('lang');return true}
 if(op==='jobs')return false
 if(op==='close'&&s.screen){backAction();return true}
 if(op==='help'&&s.screen){backAction();return true}
 if(op==='enter'&&s.screen&&s.screen!=='map'){primary(op);return true}
 return false
}
function focusNext(e){
 const root=s.pending?modal:view
 const targets=[...root.querySelectorAll('button:not(:disabled),input:not(:disabled),a[href]')].filter(el=>el.getClientRects().length)
 const i=targets.indexOf(document.activeElement)
 if(targets.length)targets[(i<0?(e.shiftKey?targets.length-1:0):(i+targets.length+(e.shiftKey?-1:1))%targets.length)]?.focus()
}
function keyInput(e){
 if(g.game?.raid?.active||e.ctrlKey||e.altKey||e.metaKey||e.isComposing||!g.available()||g.meet.active)return
 const code=e.code
 if(!s.screen&&!s.pending){
   if(code==='F1'&&!g.state.photo&&!g.game.inScene){
      e.preventDefault();e.stopImmediatePropagation()
      if(!e.repeat)g.command('guide')
   }
   return
 }
 if(s.screen==='map'&&!s.pending)return
 if(code==='F6'&&!s.pending&&['home','board','overview','explore'].includes(s.screen)){
   e.preventDefault();e.stopImmediatePropagation()
   if(!e.repeat)act('harbor')
   return
 }
 if(/^F(?:[345679]|1[012])$/.test(code))return
 e.stopImmediatePropagation()
 if(e.target.matches('input')&&code.startsWith('Arrow'))return
 e.preventDefault()
 if(e.repeat&&!code.startsWith('Arrow'))return
 if(code==='Escape')return backAction()
 if(code==='Tab'){
    if(['home','board','talk','ready'].includes(s.screen)&&!s.pending)return backAction()
    return focusNext(e)
 }
 if(code.startsWith('Arrow')){
    if(!e.repeat)focusByArrow(e)
    return
 }
 const selected=e.target.closest('button:focus-visible,a:focus-visible')
 if(s.pending){
   if((code==='Enter'||code==='Space')&&selected)return selected.click()
   if(code==='F2'&&g.state.panel==='jobs')return backAction()
   return
 }
 if((code==='Enter'||code==='Space')&&selected){
    if(!(s.screen==='board'&&selected.dataset.action?.startsWith('pick:')))return selected.click()
 }
 if(code==='Enter'||code==='Space'||code==='KeyE')return primary('enter')
 if(g.state.panel==='jobs'){if(code==='F2')backAction();return}
 if(code==='F1')return act('explore')
 if(code==='KeyT'&&s.screen==='home'){g.command('time');return paint()}
 if(code==='KeyR'&&['overview','home'].includes(s.screen))return act('overview')
 if(code==='KeyF'&&['style','garage'].includes(s.screen))return act('angle')
 if(code==='KeyH'&&['style','garage'].includes(s.screen))return act('galleryView')
 if(code==='F8')return act('crew')
 const shortcut={F2:'board',KeyM:'map',KeyO:'settings',KeyP:'camera',KeyC:'style',KeyG:'air',KeyQ:'bike',KeyT:'time'}
 if(shortcut[code])return act(shortcut[code])
 if(code==='KeyJ'||(code==='KeyI'&&e.shiftKey))return actionInWorld(code==='KeyJ'?'pickup':'zx.call')
 if(s.screen==='home'&&['KeyW','KeyA','KeyS','KeyD'].includes(code)){
   act('continue');g.keys.hold(code)
 }
}
function connect(env){
 Object.assign(g,env)
 g.sounds.music.watch(musicUpdate)
 stage.style.setProperty('--avatar','url("'+img.hero+'")')
 stage.style.setProperty('--sunny','url("'+img.noon+'")')
 sync()
 touchMedia.addEventListener('change',()=>s.screen&&s.screen!=='map'?paint():shellState())
 stage.addEventListener('click',e=>{
    const target=e.target.closest('button[data-action]')
    if(target&&!target.disabled)return act(target.dataset.action)
    if(e.target===modal&&s.pending!=='fail')backAction()
 })
 stage.addEventListener('input',e=>{
    if(!e.target.matches('.prefs input[data-value]'))return
    commitSlider(e.target);updateMeter(e.target)
 })
 window.addEventListener('keydown',keyInput,true)
}


export {connect,note,act,go,paint,focusId,backAction,intercept,onPanel,contract,primary}
