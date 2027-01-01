import {warmLocomotion} from './pipeline/rehearsal.js'
import './bind-af2.js'
import './pipeline/offline-entry.js'
import {createContracts,contractResidents} from './contracts/index.js'
import {enabled as innerBay} from './estuary/plan.js'
import {projectAtBay,primary} from './estuary/places.js'
import project from '@arcforge2/project'
import {project as locateRoad,road,L,roadFloor} from './library/alignment.js'
import {FixedClock} from '@arcforge2/core'
import {residentStats,bakingIdle} from './actors/index.js'
import {welcomeWalk,flightResidency,prepareStreet,primeTraffic,prefetchTurn} from './pipeline/preflight.js'
import {warmCanopy,forestStartup,warmBranches,orchardStartup} from './pipeline/crown-warm.js'
import {loadPoster} from './library/signals.js'
import {graphicsStatus} from './client/gpu-status.js'
import {boarding} from './client/boarding.js'
import {loadCity} from './world/city.js'
import {createDisplay} from './renderer/index.js'
import {photoMode} from './client/photograph.js'
import {prepareCitizens} from './actors/cast/live/preflight.js'
import {meeting} from './actors/cast/meeting.js'
import {visitorRail} from './actors/cast/variety/street.js'
import {mountUI} from './client/ui.js'
import {makePlay} from './client/play.js'
import {soundBank} from './client/audio.js'
import {readTrims,editTrims} from './pipeline/district-trims.js'
import {baseView,viewPreferences,handheld} from './client/air-panel.js'
import './style.css'
import {operations} from './client/operations.js'
import {transportPanel} from './client/mobility.js'
import {frameRate} from './client/frame-rate.js'
import {setMusicDefaults} from './music/player.js'
import './client/locale/en.css'
import './client/hour/edition.css'
import {localize,resolveLanguage,setLanguage,t} from './client/locale/index.js'
import {preferences,profileKey} from './client/preferences.js'
const cfg=innerBay?projectAtBay(project.scene):project.scene,profile=profileKey(project.id)
const audit=location.hash.startsWith('#audit')
const modes=['low','medium','high']
const qName={low:'轻量',medium:'均衡',high:'精细'}
const read=()=>{try{return preferences(project.id,localStorage)}catch{return {}}}
const preciseDesktop=navigator.hardwareConcurrency>=8&&(navigator.deviceMemory||8)>=8
const pref={quality:handheld?'low':preciseDesktop?'high':'medium',night:cfg.time==='gold'?2:cfg.time==='blue',sound:true,outfit:'relay',...(audit?{}:read())}
viewPreferences(pref)
setMusicDefaults(pref)
pref.districtTrims=readTrims(pref.districtTrims)
pref.language=resolveLanguage(pref.language)
setLanguage(pref.language)
const save=()=>{if(!audit)try{localStorage.setItem(profile,JSON.stringify(pref))}catch{}}
if(!modes.includes(pref.quality))pref.quality='medium'
// A browser can lose the GPU process while the first set of pipelines is
// compiling. Retry once in a clean document during boot only, before the
// player has control. Never discard an active game on device loss.
const recoveryKey=project.id+'.initialGpuLoss.'+location.pathname
let recovering=false
function recoverDevice(){
 if(recovering)return true
 if(document.body.dataset.ready)return false
 try{
   const now=Date.now(),stamp=Number(sessionStorage.getItem(recoveryKey))
   if(stamp>0&&Math.abs(now-stamp)<180000)return false
   sessionStorage.setItem(recoveryKey,String(now))
 }catch{return false}
 recovering=true
 const caption=document.querySelector('#boarding header small')
 if(caption)caption.textContent=t('正在重新连接图形设备')
 setTimeout(()=>location.reload(),950)
 return true
}
async function start(){
 const boot=boarding()
 const tick=new FixedClock({hz:60,maxSteps:6,maxDelta:.1})
 const state={panel:null,hidden:false,photo:false}
 const sounds=soundBank(pref)
 let arrival=0
 let ready=false,jump=false,paused=false,nextVillage=0,nextQuarter=innerBay?1:0
 const ui=mountUI(command)
 const rate=frameRate()
 await boot.stage(5,'连接 WebGPU')
 let lostDuringBoot=false,restoring=false
 const task=createDisplay(ui.canvas,{quality:pref.quality,night:pref.night,inspect:audit,measure:audit,settings:{mobileLite:pref.mobileLite},
   onLost(){
      if(!ready){
         lostDuringBoot=true
         if(!recoverDevice())graphicsStatus('图形设备暂时不可用','启动时连接中断，请关闭占用显存的程序后重试。',restart)
         return
      }
      if(!restoring)restoreGraphics()
   }})
 // The crown worker has no device dependency. Start it while the
 // adapter is being negotiated, then join it before the city is built.
 const forest=navigator.gpu?warmCanopy():null
 const earlyOrchard=navigator.gpu&&navigator.hardwareConcurrency>=6?warmBranches():null
 const look=await task
 if(lostDuringBoot)return
 document.body.dataset.api=look.backend
 const orchard=earlyOrchard||warmBranches()
 const poster=loadPoster()
 const citizens=prepareCitizens()
 await boot.stage(11,'准备树冠与海报')
 await Promise.all([poster,forest])
 await boot.stage(15,'铺设城市路网')
 const programs=look.native.streams.materials
 const city=await loadCity(look.scene,cfg.world,(n,caption)=>{
   // Stream compilation begins as soon as each family is encountered,
   // while the CPU assembles the next district in parallel.
   if(n===22||n===31||n===39||n===42)programs.prime(look.scene)
   return boot.stage(n,caption)
 })
 await orchard.ready
 const warm=await welcomeWalk(city.district,programs,boot.stage)
 const flyby=flightResidency(city.district,programs)
 {
   orchard.upload(look.native.streams)
   programs.prime(look.scene)
   for(const cell of city.district.cells.cells){
     const mesh=cell.versions[cell.base]
     if(mesh)programs.prime(mesh.root||mesh)
   }
 }
 await boot.stage(81,'安排行人和乘客')
 if(look.quality==='high')warm.push(await warmLocomotion(pref.outfit,look.quality))
 await citizens.join()
 const game=makePlay(look,city,cfg,{residents:contractResidents,note:ui.note,fade:ui.fade,sound:sounds.play,portrait:()=>{photo(true);studio.portrait()},outfit:id=>{pref.outfit=id;save()}},pref)
 const keys=ui.controls
 const studio=photoMode(game,look,command,keys)
 const meet=meeting(game,look,state,keys,ui,audit,false)
 const rail=visitorRail(game,meet)
 const zxHud=transportPanel(game,command)
 const jobs=createContracts({game,look,state,pref,ui,studio,keys,meet,panel,photo,audit,sounds,
    arrive(){look.native.frame.reset();arrival=34;needs=true;ui.arrive()},
    refresh(){needs=true}})
 programs.prime(jobs.root)
 const {raid,tps}=game
 const field=operations({game,look,keys,ui,jobs,state,sounds,meet,pref,panel,command,save,audit,
    cut(){invalidateFrames();arrival=0;jump=false;needs=true;last=performance.now()}})
 meet.mayEnter=()=>!field.preparing&&!raid.active&&jobs.canMeet()
 ui.connect({game,look,state,pref,jobs,studio,sounds,keys,meet,command,panel,photo,save,ui,available:()=>ready&&!paused&&!field.preparing&&!raid.active&&!studio.busy&&!jobs.model.busy})
 localize(document.body)
 function photo(on){
   if(state.photo===on||raid.active)return
   if(on&&tps.active)tps.exit()
   invalidateFrames()
   state.photo=on;state.hidden=false;keys.clear();jump=false
   if(on)studio.show()
   else studio.hide()
   sounds.enabled(!on&&!state.panel)
   last=performance.now();needs=true
 }
 function panel(v){
  if(v&&raid.active)return
  if(v==='jobs'&&tps.active)tps.exit()
  invalidateFrames()
  if(state.photo)photo(false)
  state.panel=v;needs=true;look.cam.userData.paused=!!v;keys.clear();jump=false;ui.menu(game,state,look,pref);sounds.enabled(!v);last=performance.now()
 }
 function command(op,dayNightOnly=false){
  if(op==='tps.release'){game.tps.release();return}
  if(!ready||paused||studio.busy)return
  const handled=field.route(op)
  if(handled)return handled
  if(op.startsWith('goto.')||op.startsWith('zx.')||['face','home','bay','dress','time','weather','quality','cast','quarters','villages','photo'].includes(op))invalidateFrames()
  if(jobs.command(op))return
  if(ui.intercept(op))return
  if(!state.photo&&op==='cast'){
     if(state.panel)panel(null)
     if(!meet.active)meet.show()
     jump=false;needs=true;return
  }
  if(!state.photo&&op.startsWith('zx.')){
    if(state.panel)panel(null)
    if(meet.active)meet.leave()
    const code=op.slice(3)
    if(code.startsWith('trial')){
       ui.note('')
       game.reset('bay')
       game.zx.start(Number(code.slice(-1)));keys.clear()
    }
    else if(code==='call'){if(game.zx.active)game.zx.off();else game.zxCall()}
    else if(code==='leave')game.zx.off()
    else game.zx.select(Number(code))
    jump=false;needs=true;return
  }
  if(game.zx.active&&!state.panel&&!state.photo){
    if(op==='jump'){jump=false;return}
    if(op==='takeoff'){game.zx.select(2);return}
    if(op==='flight'||op==='tideFlight'||op==='bayView'||op==='tideView'||op==='bike'||op==='pickup'||op==='flowers'||op==='cruise'){
        ui.note('按 E 下车后使用');return
    }
  }
  if(op.startsWith('trim.')&&state.panel==='settings'){
    const [,id,key,amount]=op.split('.')
    pref.districtTrims=editTrims(pref.districtTrims,id,key,Number(amount))
    game.applyOptions();ui.menu(game,state,look,pref);save();needs=true
    return
  }
  if(op.startsWith('pref.')&&state.panel==='settings'){
    const [,key,value]=op.split('.')
    if(key==='language'&&(value==='en'||value==='zh')){
      pref.language=value;setLanguage(value);save()
      ui.menu(game,state,look,pref);needs=true
      return
    }
    if(key==='reset'){
       setMusicDefaults(pref,true)
       Object.assign(pref,baseView,{districtTrims:{},uiLarge:false,uiHelp:true,uiReduce:false,uiContrast:false,sound:true,night:false,quality:handheld?'low':preciseDesktop?'high':'medium'})
       city.climate.set(0,true);look.switchTime(false);look.choose(pref.quality,pref.mobileLite)
    }else if(key==='quality'&&modes.includes(value)){
       if(look.quality!==value||pref.mobileLite){pref.mobileLite=false;look.choose(value,false)}
       pref.quality=look.quality
    }else if(key==='sound'){
       pref.sound=value==='true'
       
    }else if(key==='daylight'&&['day','gold','night'].includes(value)){
       pref.night=value==='night'?true:value==='gold'?2:false
       look.switchTime(pref.night)
    }else if(key==='weather'&&['0','1','2'].includes(value)){
       city.climate.set(Number(value),true)
    }
    else if(Object.hasOwn(baseView,key))pref[key]=value==='true'?true:value==='false'?false:Number(value)
    viewPreferences(pref)
    if(key==='mobileLite'){
       invalidateFrames()
       if(pref.mobileLite)pref.quality='low'
       look.choose(pref.quality,pref.mobileLite)
    }
    save();needs=true
    if(key==='frameGen'||key==='reset'){invalidateFrames();look.native.generator.enable(pref.frameGen)}
    if(key==="reset"||key==="sound")sounds.enabled(!state.panel&&!state.photo)
    sounds.music.sync()
    game.applyOptions?.();ui.menu(game,state,look,pref);return
  }
  if(!state.photo&&!state.panel&&(op==='takeoff'||op.startsWith('air.'))){
    game.takeoff(op==='takeoff'?null:['jet','glide','swing'][Number(op.slice(-1))-1])
    document.body.dataset.air=game.a.status==='air'?'yes':'no';jump=false;needs=true;return
  }
  if(!state.photo&&(op==='flight'||op==='tideFlight'||op==='bayView'||op==='tideView'||op==='close'&&game.camera.flight.active&&!state.panel&&!state.hidden)){
     panel(null);game.fly(op==='tideFlight'?'inlet':op==='tideView'?'tide':op==='bayView');state.hidden=false;return
  }
  if(op==='enter'&&state.photo){studio.take();return}
  if(op==='use'&&state.photo){studio.take(false);return}
  if(op==='close'||op==='enter'){
   if(state.panel)panel(null)
   else if(state.photo)photo(false)
   else if(state.hidden)state.hidden=false
   else if(op==='enter')game.use()
   else panel('help')
   return
  }
  if(op==='map'||op==='help'||op==='settings'){
    panel(state.panel===op?null:op);state.photo=state.hidden=false;return
  }
  if(op==='photo'){if(state.panel)panel(null);photo(!state.photo);return}
  if(op==='hud'){state.hidden=!state.hidden;return}
  if(state.photo&&!['time','quality','sound'].includes(op))return
  if(op==='time'){pref.night=look.grade==='night'?false:look.grade==='day'&&!dayNightOnly?2:true;look.switchTime(pref.night);save()}
  else if(op==='weather'){
    const weather=city.climate
    const title=weather.set(weather.mode+1,!!state.photo||!!state.panel)
    ui.note(title)
    needs=true
  }
  else if(op==='quality'){
   look.choose(modes[(modes.indexOf(look.quality)+1)%3],pref.mobileLite);if(state.photo)studio.size();pref.quality=look.quality;game.applyOptions();save();ui.note('画质 · '+qName[look.quality])
  }else if(op==='sound'){
   pref.sound=!pref.sound;sounds.enabled(!state.panel&&!state.photo);save();ui.note(pref.sound?'声音已开':'已静音')
  }else if(op==='dress'||op.startsWith('wear.')){
    game.costume(op==='dress'?undefined:op.slice(5));invalidateFrames();needs=true
    if(op==='dress'&&state.panel)panel(null)
  }
  else if(op==='quarters'){
    const places=innerBay?primary:['seafair','museum','hangar']
    command('goto.'+places[nextQuarter++%places.length])
  }
  else if(op==='villages'){
    const views=['resortWest','resortEast','resortWestLane','resortEastLane']
    command('goto.'+views[nextVillage++%views.length])
  }
  else if(op.startsWith('goto.')){
    const key=op.slice(5),point=city.district.pointsById.get(key)
    if(point){
       const warp=innerBay&&Math.hypot(point.x-game.a.x,point.z-game.a.z)>26
       panel(null);game.reset(key);state.hidden=state.photo=false
       if(warp){
          look.native.frame.reset()
          arrival=34;ui.arrive()
       }
       ui.note(point.title)
    }
  }
  else if(op==='bay'){panel(null);game.reset('bay');state.hidden=state.photo=false;ui.note(innerBay?'已抵达云海大道':'已抵达滨海大道')}
  else if(op==='cruise'){game.cruise()}
  else if(op==='home'){panel(null);game.reset();state.hidden=state.photo=false;ui.note(innerBay?'已回到橘子便利店':'已回到霓湾街口')}
  else if(op==='bike'){panel(null);game.summon()}
  else if(op==='flowers'){
    if(!game.bouquet){command('goto.florist');return}
    panel(null);game.hold()
  }
  else if(op==='pickup'){
    panel(null)
    const q=game.callCar()
    if(q)ui.mark(q.label,q.x,q.z)
  }
  else if(!state.panel&&!state.photo){
    if(op==='face')game.face()
    if(op==='use')game.use()
    if(op==='jump')jump=true
  }
  if(state.panel)ui.menu(game,state,look,pref)
 }
 let last=performance.now(),frames=0,needs=true,carry=0
 let priorStatus='',priorCut=-1
 function invalidateFrames(){
   look.native.generator.clear();look.native.budget.pause();carry=0;rate.reset()
 }
 function update(dt,forced=null,stamp){
  if(paused||studio.busy)return
  const canStep=!state.panel&&!raid.frozen&&!field.preparing
  const sim=canStep&&!state.photo
  if(canStep)game.camera.read(dt,keys.orbit(dt),game.a,state.photo)
  if(sim){
   const input=forced||keys.motion()
   tick.advance(dt,(h,t)=>{
     if(state.panel||state.photo||raid.frozen)return
     input.jump=!!(forced?.jump||jump)
     game.step(h,input,tick.remainder+1e-10<h)
     jump=false
   })
   sounds.frame(game,!!look.night)
  }
  if(canStep||needs&&!field.preparing){
    const gen=look.native.generator
    gen.enable(ready&&pref.frameGen)
    if(gen.error&&pref.frameGen){
      pref.frameGen=false;save()
      ui.note(pref.language==='en'?'Frame generation unavailable. Rendering normally.':'当前设备无法开启帧生成，已恢复正常渲染')
      gen.enable(false)
    }
    const cut=game.camera.flight.cut
    const continuous=priorStatus===game.a.status&&priorCut===cut
    priorStatus=game.a.status;priorCut=cut
    // Keep simulation, input, music and HUD at browser cadence. Only the
    // camera/scene draw consumes the elapsed time since the previous render.
    const play=sim&&continuous&&!needs&&!arrival&&!game.inScene&&(!raid.active||raid.playing)
    const {budget,frame}=look.native
    if(!play)budget.pause()
    if(gen.presentOrArm(play,dt)){
       carry+=dt
    }else{
       // One sample per *real* frame. Rebuild only after sustained pressure.
       if(play&&frame.lite&&budget.sample(stamp,carry>0))look.resize()
       const elapsed=carry+dt
       carry=0
       game.draw(elapsed,state.photo)
    }
    needs=false
    rate.update(gen,sim&&pref.frameMeter,pref.language)
    // Only an explicit long fast-travel request gets a short extra
    // refinement budget. Moving between wards never interrupts input.
    if(arrival>0&&!game.inScene){
       arrival--
       const d=city.district
       if(!d.cells.stats.queued&&!d.metro.status.queued)arrival=0
       else if(!state.panel&&dt<.057)d.prepare(look.cam,game.a,look)
    }
  }
  overlays(dt);frames++
 }
 function overlays(dt){
  if(!raid.active&&!field.preparing){
    ui.render(game,state,dt,look);zxHud.draw();jobs.render()
  }
  field.draw()
 }
 function render(stamp){
   // Sample input and the fixed-step accumulator on the same monotonic
   // clock. When a callback arrives late its vsync timestamp can lag by
   // one or more refresh slots. Keep that timestamp for the GPU budget.
   const now=performance.now(),dt=Math.max(0,Math.min((now-last)*.001,.1));last=now
   requestAnimationFrame(render)
   if(!document.hidden)update(dt,null,stamp)
 }
 function resize(){if(paused||studio.busy)return;invalidateFrames();if(state.photo)studio.size();else look.resize();needs=true;if(audit)game.draw(1/60,state.photo)}
 addEventListener('resize',resize)
 document.addEventListener('visibilitychange',()=>{invalidateFrames();keys.clear();jump=false;last=performance.now();sounds.enabled(!paused&&!document.hidden&&!state.panel&&!state.photo&&raid.state.mode!=='pause')})
 async function restoreGraphics(){
    if(restoring)return
    field.lostFocus()
    restoring=true;paused=true;invalidateFrames();keys.clear();jump=false
    sounds.enabled(false);sounds.music.hold(true)
    document.body.dataset.gpuState='restoring'
    const hide=graphicsStatus('正在恢复画面','你的当前位置、装备和镜头会保留。')
    try{
       await look.restore()
       const {device,streams,errors}=look.native
       streams.materials.prime(look.scene)
       jobs.prime(streams.materials)
       if(raid.active)await field.prime(streams)
       await primeTraffic(city.district,look.scene,streams,look.quality)
       await streams.materials.ready()
       if(state.photo)studio.size()
       for(let i=0;i<4;i++)game.draw(1/60,state.photo)
       await device.queue.onSubmittedWorkDone()
       if(errors.length)throw Error(errors[0])
       keys.clear();last=performance.now();needs=true;paused=false
       document.body.dataset.gpuState='ready'
       hide();sounds.music.hold(false);sounds.enabled(!document.hidden&&!state.panel&&!state.photo&&raid.state.mode!=='pause')
       ui.note('图形设备已恢复')
    }catch(e){
       document.body.dataset.gpuState='interrupted'
       graphicsStatus('漫游已暂停',e?.message||'无法重新连接图形设备。',restoreGraphics)
    }finally{restoring=false}
 }
 await boot.stage(86,'准备街面光照')
 {
   // Compile the aerial materials alongside the other city assets, before
   // first takeoff needs transparent jet plumes, lines or folded cells.
   for(const group of [game.gear.carrier,game.gear.sling])programs.prime(group)
   programs.prime(game.zx.model.root);programs.prime(game.zx.fx.root)
   warm.push(await primeTraffic(city.district,look.scene,look.native.streams,look.quality))
   await programs.ready()
 }
 await boot.stage(89,innerBay?'照亮潮光内湾':'照亮云汐天际线')
 update(1/60)
 {
   await boot.stage(92,'准备材质与阴影')
   if(flyby)warm.push(await flyby(game,look))
   if(look.quality!=='low'){
     await boot.stage(95,innerBay?'准备云海大道':'准备滨海大道')
     const arrival=await prepareStreet(game,look,cfg.bayStart)
     if(arrival)warm.push(arrival)
   }
   if(innerBay){
     // Warm the waterfront in the real starting view, after the car park.
     const d=game.city.district,start=performance.now(),cam=look.cam
     let pending=0,rounds=0
     await boot.stage(97,'布置杏花里书市')
     for(;rounds<114&&performance.now()-start<1990;rounds++){
        d.prepare(cam,game.a,look)
        pending=d.cells.stats.queued+d.metro.status.queued
        if(!pending&&rounds>1)break
        if(rounds%7===6)await new Promise(r=>setTimeout(r,0))
     }
     if(look.quality==='high')warm.push(await prefetchTurn(game,look))
     game.people.animate(0,game.clock,look.night,look.quality,cam)
     warm.push({id:'inlet.spawn',ms:Math.round(performance.now()-start),pending,rounds})
   }
   for(let i=0;i<7;i++){
    game.draw(1/60)
    if(i%3===2)await look.native.device.queue.onSubmittedWorkDone()
   }
   await look.native.device.queue.onSubmittedWorkDone()
   if(look.native.errors.length)throw Error(look.native.errors[0])
 }
 // Special launch shortcuts leave the bookshop as the default arrival.
 // Saved citizens and the three demonstration runs remain addressable
 // without maintaining a second city or overwriting the walking view.
 const trial=location.hash.match(/(?:#|-)zhuxi([012])?$/)
 const quickRaid=location.hash==='#raid'||location.hash.startsWith('#audit-raid')
 const quickRange=location.hash==='#tps'||location.hash==='#audit-tps'
 if(quickRaid){
    await boot.stage(98,'准备断讯泊位')
    if(!await field.enter(true))throw Error('外港装备载入失败')
 }else if(quickRange){
    await boot.stage(98,'准备旧港巡飞靶场')
    if(!await game.combat(true))throw Error('靶场装备载入失败')
    if(!audit)game.tps.state.entrance=.43
    programs.prime(game.tps.props.root)
    await programs.ready()
    for(let i=0;i<5;i++)update(1/60)
    await look.native.device.queue.onSubmittedWorkDone()
    if(look.native.errors.length)throw Error(look.native.errors[0])
 }else if(trial||rail.requested||/(?:#|-)cast$/.test(location.hash)){
    await boot.stage(98,trial?'展开逐汐':'会合于白汐湾')
    if(trial){game.reset('bay');game.zx.start(Number(trial[1]||0))}
    else{meet.show();rail.applyLook()}
    for(let i=0;i<5;i++)update(1/60)
    await look.native.device.queue.onSubmittedWorkDone()
    if(look.native.errors.length)throw Error(look.native.errors[0])
 }
 await boot.stage(100,'即将抵达')
 if(recovering||lostDuringBoot)return
 try{sessionStorage.removeItem(recoveryKey)}catch{}
 boot.end(audit)
 ready=true;sounds.beginMusic();jobs.start(!!(quickRaid||quickRange||trial||rail.requested||meet.active));document.body.dataset.gpuState='ready';document.body.dataset.ready='yes';last=performance.now()
 if(audit){
   const summary=()=>({...game.a,frame:frames,phase:game.a.phase,tick:tick.tick,clock:game.clock,inside:game.inside,drinks:game.drinks,
    lane:locateRoad(game.a.x,game.a.z),circuit:L,cruise:game.car.cruise,context:game.context?.action??null,location:game.location,transit:game.movingBetween,platform:game.platform,
    cells:game.city.district.cells.stats,costume:game.hero.outfit,bones:game.hero.rig.skeleton.bones.length,draw:look.stats(),quality:look.quality})
   Object.assign(window,{qa:{jobs,field,citizens,meet,rail,game,state,pref,tick,sounds,warm,studio,boot:boot.timing,look,ui,keys,summary,command,road,roadFloor,residentStats,bakingIdle,forestStartup,orchardStartup,
    pose(x,z,yaw,y){game.jumpTo(x,z,yaw,y);return this.advance(1)},
    advance(n=1,input,refresh=true){
     for(let i=0;i<n;i++){
       if(!state.panel&&!raid.frozen&&!field.preparing)game.camera.read(1/60,keys.orbit(1/60),game.a,state.photo)
       if(!state.panel&&!state.photo&&!raid.frozen&&!field.preparing){
        const s=input?{side:0,fwd:0,...input}:keys.motion()
        s.jump=(s.jump&&i===0)||jump;game.step(1/60,s);tick.tick++;jump=false
        if(i<n-1&&!game.inScene)game.camera.aim(1/60,game.a,game.hero.root,state.photo,game.vehicle,game.voyager)
       }
     }
     if(refresh){game.draw(1/60,state.photo);overlays(n/60);frames++}
     return summary()
    },update,show(){needs=true;update(.00001);return summary()}
   }})
 }else requestAnimationFrame(render)
}
function restart(){
 try{sessionStorage.removeItem(recoveryKey)}catch{}
 location.reload()
}
start().catch(e=>{
 if(recovering)return
 if(/instance (?:dropped|reference no longer exists)|device (?:was )?lost/i.test(e?.message)&&recoverDevice())return
 const reason=String(e?.message||e)
 document.body.dataset.error=reason
 if(!/WebGPU|图形加速|图形设备/.test(reason))console.error(e)
 graphicsStatus('白汐市无法启动',reason,restart)
})
