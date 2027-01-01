import {makeCombatHUD} from '../tps/hud.js'
import {bindMouse} from '../raid/control.js'
import {makeRaidHUD} from '../raid/ui.js'
import {warmCombatHUD} from '../raid/hud-warmup.js'
import {t,localize} from './locale/index.js'
import '../tps/hud.css'
import '../raid/ui.css'
import './hour/harbor.css'

// The city owns the world, the display, the avatar and the fixed clock.
// A deployment borrows their inputs. Commission progress remains in the city.
export function operations({game,look,keys,ui,jobs,state,sounds,meet,pref,panel,command,save,audit,cut}){
 const {raid,tps}=game
 const sight=makeCombatHUD(game,command,look,state)
 const mouse=bindMouse(ui.canvas,raid,command,audit)
 let deck=null,preparing=null,lastUse,failed=false
 const caption=document.createElement('aside')
 caption.id='fieldTransfer'
 caption.hidden=true
 caption.setAttribute('role','status')
 caption.innerHTML='<div><i></i><em>B–07 &nbsp; / &nbsp; OUTER HARBOR</em><strong></strong><small></small></div>'
 document.getElementById('play').append(caption)
 const hardCut=()=>{keys.clear();state.hidden=false;cut()}
 const stage=document.getElementById('hud')
 const canDeploy=()=>game.canDeploy()&&!jobs.model.busy&&jobs.canMeet()&&!state.photo&&
   (!state.panel||state.panel!=='jobs'||jobs.getPage()==='board')
 function hideMenu(){
    if(state.panel==='jobs')jobs.press('close')
    else if(state.panel)panel(null)
 }
 function setCaption(text,sub){
    caption.querySelector('strong').textContent=t(text)
    caption.querySelector('small').textContent=t(sub)
 }
 function mount(){
    if(deck)return
    deck=makeRaidHUD(game,command,look,mouse,pref)
    deck.root.hidden=true
    localize(deck.root)
 }
 function resetMode(mode){
    if(mode!=='play'&&mode!=='loading')mouse.release()
    hardCut()
    if(mode==='brief'||mode==='loading')stage.classList.remove('off')
    if(mode==='off'){
       if(deck)deck.root.hidden=true
       caption.hidden=true
       if(lastUse){jobs.root.visible=lastUse.visible;lastUse=null}
       jobs.model.nav.update()
    }else if(deck)deck.root.hidden=false
    look.cam.userData.paused=mode==='pause'
    sounds.enabled(!document.hidden&&mode!=='pause'&&!state.panel&&!state.photo)
 }
 raid.onMode=resetMode
 async function prime(streams=look.native.streams){
   const programs=streams.materials
   const rig=raid.rig
   if(!raid.active||!rig)return
   programs.prime(look.scene)
   programs.prime(tps.props.root)
   rig.preparePass(streams)
   for(const id of raid.state.weapons){
     const prop=await tps.props.preload(id)
     if(!raid.active||rig!==raid.rig)return
     programs.prime(prop.root)
   }
   await programs.ready()
 }
 function draw(){
   sight.draw()
   if(raid.active&&deck)deck.draw()
 }
 // Keep controls inert until actual meshes, the initiating loadout and the
 // detached reserve are ready. A cancelled entry cannot restart the battle.
 async function enter(startup=false){
    if(preparing)return preparing
    if(!raid.active){
      if(meet.active)meet.leave()
      if(!canDeploy()){
        const text=!jobs.canMeet()?'请先结束限时挑战':'回到地面步行后可进入断讯泊位'
        if(state.panel)ui.message(t(text))
        else ui.note(text)
        return false
      }
      hideMenu()
      if(state.panel)return false
      if(tps.active)tps.exit()
      lastUse={visible:jobs.root.visible}
      jobs.root.visible=false
      jobs.model.campaign.flush()
    }
    failed=false
    hardCut()
    if(!startup){
       setCaption('断讯泊位','准备武器与行动队员')
       caption.hidden=false
    }
    const opening=async()=>{
      // Paint a real in-place loading transition before constructing scenery.
      if(!startup&&!audit&&!document.hidden)await new Promise(resolve=>{
         const fallback=setTimeout(resolve,110)
         requestAnimationFrame(()=>{clearTimeout(fallback);setTimeout(resolve,0)})
      })
      if(!lastUse)return false
      mount()
      const hud=warmCombatHUD()
      const audio=sounds.prepareRaid()
      const ok=await raid.briefing(async()=>{
        const ready=()=>raid.active&&raid.state.mode==='brief'
        await Promise.all([prime(),hud,audio])
        if(!ready())return false
        // On the fast path from the city the deck must also be primed. Use
        // the same fixed step as a normal arrival, not the commission simulation.
        for(let i=0;i<77;i++)game.step(1/60,{fwd:0,side:0},i===76)
        for(let i=0;i<5;i++){
          game.draw(1/60,false)
          if(i===2)await look.native.device.queue.onSubmittedWorkDone()
          if(!ready())return false
        }
        await look.native.device.queue.onSubmittedWorkDone()
        if(!ready())return false
        if(look.native.errors.length)throw Error(look.native.errors[0])
      })
      if(!raid.active)return false
      if(!ok)throw Error('Loadout unavailable')
      draw()
      return true
    }
    preparing=opening().catch(e=>{
       failed=true
       if(raid.active)raid.leave()
       else resetMode('off')
       console.error('Outer Harbor',e)
       ui.note('装备加载失败，请再试一次')
       return false
    }).finally(()=>{
       preparing=null;caption.hidden=true
       if(!failed)hardCut()
    })
    return preparing
 }
 function cancel(){
    if(raid.active)raid.leave()
    else resetMode('off')
 }
 function route(op){
   if(op==='tps.release'){tps.release();return true}
   if(preparing){
      if(op==='raid.city'||op==='close'||op==='raid.pause')cancel()
      return true
   }
   if(op.startsWith('raid.')){
     const event=op.slice(5)
     if(event==='brief')return enter()
     if(!raid.active)return true
     if(event==='city'&&raid.study){raid.command('city');return true}
     if(event==='city'){cancel();return true}
     if(['play','pause'].includes(raid.state.mode)&&event==='pause')hardCut()
     const task=raid.command(event)
     if(task?.catch)task.catch(err=>{console.error('Operation reset',err);cancel()})
     return task||true
   }
   if(raid.active){
      if(!raid.playing)return true
      if(op==='sound'){pref.sound=!pref.sound;sounds.enabled(pref.sound);save()}
      else if(op==='jump')raid.command('cover')
      else if(op==='use')raid.command('use')
      else if(op.startsWith('tps.')&&!['tps.toggle','tps.trial','tps.lane','tps.back','tps.inspect'].includes(op))tps.handle(op.slice(4))
      return true
   }
   if(op==='vault'||op==='evade'){
     if(!state.photo&&!state.panel&&!game.inScene)game.traversal.request(op)
     return true
   }
   if(op.startsWith('tps.')){
     if(state.photo||game.inScene||!jobs.canMeet())return true
     const event=op.slice(4)
     if(['trial','lane','toggle'].includes(event)){
        if(meet.active)meet.leave()
        if(!game.canDeploy()&&!(event==='toggle'&&tps.active)){
          const msg='请先结束当前互动'
          if(state.panel)ui.message(t(msg));else ui.note(msg)
          return true
        }
        hideMenu();hardCut()
        if(event!=='toggle')jobs.markTravel()
        return game.combat(event!=='toggle',event==='lane')||true
     }
     if(!state.panel)tps.handle(event)
     return true
   }
   if(tps.active&&!state.photo&&(
      op.startsWith('zx.')||op.startsWith('goto.')||
      ['cast','use','takeoff','bike','pickup','cruise','home','bay','flowers','flight','tideFlight','bayView','tideView','face','enter','jobs','photo','quarters','villages'].includes(op)&&!(op==='enter'&&state.panel))){
       tps.exit();hardCut()
   }
   return false
 }
 function lostFocus(){
    if(raid.playing)raid.command('pause')
    mouse.release();tps.release()
    if(raid.active)raid.game.flush()
 }
 addEventListener('pagehide',lostFocus)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)lostFocus()})
 return {route,enter,prime,draw,lostFocus,get preparing(){return !!preparing},canDeploy}
}
