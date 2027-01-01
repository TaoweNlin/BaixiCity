import {createCampaign} from '@arcforge2/gameplay'
import {createNavigation,contractResidents,tr} from './navigation.js'
import {covers,program,policyFor,locations} from './catalog.js'
import {createDepot} from './depot/index.js'
import {createSimulation,isGate} from './simulation.js'
import {makeBeacons} from './beacons.js'
import {createHud} from './hud.js'
export {contractResidents}
const storage=()=>{try{return window.localStorage}catch{return null}}
export function createContracts(env){
  const {game,look,ui,state,panel,meet,sounds,audit,refresh}=env
  const campaign=createCampaign(program,{storage:storage()})
  const nav=createNavigation(env,campaign)
  const fx=makeBeacons(look,game.city)
  const c=campaign
  const model={campaign,nav,busy:false,atDesk:()=>nav.check('desk',game.a)}
  const sim=model.sim=createSimulation(env,model,fx,open)
  const depot=model.depot=createDepot({...env,openBoard:()=>open('board')},model)
  const hud=createHud(env,model,press)
  let started=false,selected=c.run?.id||'parcel',page='',receipt=null,raw=null,sender='',release=null
  const file=document.createElement('input')
  file.type='file';file.accept='.json,application/json';file.hidden=true
  const message=document.createElement('div')
  message.id='j-message';message.setAttribute('role','status');message.hidden=true
  document.body.append(file,message)
  let timeout
  function flash(text){
    message.hidden=false;message.textContent=text;clearTimeout(timeout)
    timeout=setTimeout(()=>{message.hidden=true},3350)
  }
  function close(){
    clearTimeout(timeout);message.hidden=true
    if(model.talking){model.talking=false;look.native.frame.reset()}
    page=''
    state.hidden=false;panel(null)
    refresh()
  }
  function paint(subId){
    ui.contract({page,selected,receipt,subId})
    refresh()
  }
  function open(view,id){
    if(!started||model.busy||meet.active)return
    if(id&&Object.hasOwn(covers,id))selected=id
    else if(view==='board'&&c.run)selected=c.run.id
    if(c.status==='failed'&&view==='board')view='finish'
    if(view==='talk'){
       model.talking=true
       const speaker=nav.actors.get('desk')
       if(speaker?.role)speaker.wave=1.68
       look.native.frame.reset()
    }
    message.hidden=true
    page=view
    if(state.panel!=='jobs')panel('jobs')
    hud.root.hidden=true
    paint()
  }
  function begin(travel){
    if(c.run||!c.accept(selected))return
    close()
    if(travel){
      if(selected==='parcel'&&nav.check('desk',game.a))open('talk')
      else {
        sim.warp(covers[selected].start)
        if(selected==='current'||selected==='relay')open('ready')
      }
    }
    sounds.play('chime')
  }
  let port=false
  function exportSave(harbor=false){
    const url=URL.createObjectURL(new Blob([harbor?game.raid.archive.write():c.exportData()],{type:'application/json'}))
    const a=document.createElement('a')
    a.href=url;a.download=(harbor?'Baixi-B07-':'Baixi-commissions-')+new Date().toISOString().slice(0,10)+'.json'
    document.body.append(a);a.click();a.remove()
    setTimeout(()=>URL.revokeObjectURL(url),30000)
  }
  file.onchange=async()=>{
    const current=file.files?.[0];file.value=''
    if(!current||page!=='board')return
    const targetPort=port
    try{
      if(current.size>4194304)throw Error('Too large')
      const data=await current.text()
      if(page!=='board')return
      if(targetPort)game.raid.archive.inspect(data)
      else{
        const sandbox=createCampaign(program)
        try{sandbox.importData(data)}finally{sandbox.dispose()}
      }
      raw=data;model.importPort=targetPort
      open('replace')
    }catch{flash(tr('存档无法读取，现有进度未改动','Invalid save. Progress unchanged.'))}
  }
  function press(action){
    if(!started||model.busy||env.studio.busy)return
    const [op,id]=action.split('.')
    if(op==='capture')return sim.capture()
    if(op==='board'){open('board');return}
    if(state.panel!=='jobs')return
    switch(op){
      case 'close':case 'resume':
         if(c.status==='failed'){open('abandon');return}
         if(['abandon','retry','replace'].includes(page)){open('board');return}
         if(page==='album'){press('back');return}
         close();break
      case 'pick':if(Object.hasOwn(covers,id)){selected=id;paint()}break
      case 'accept':case 'travel':begin(op==='travel');break
      case 'agree':close();sim.talk();break
      case 'landOnly':if(page==='leaveAir'){close();game.takeoff(null)}break
      case 'startRun':
        if(page==='ready'){close();game.use()}
        break
      case 'swapNow':
        if(page==='board'&&c.run&&c.run.id!==selected&&c.isAvailable(selected)&&!game.inScene){
          c.abandon();begin(true)
        }
        break
      case 'track':nav.select(id);close();break
      case 'album':if(c.album[id]){sender=page;page='album';paint(id)}break
      case 'back':open(sender==='finish'?'finish':'board');break
      case 'abandon':case 'retry':open(op);break
      case 'abandonNow':c.abandon();close();break
      case 'retryNow':if(c.retry()){close();sim.restore()}break
      case 'again':if(receipt?.id){selected=receipt.id;begin(true)}break
      case 'export':exportSave();break
      case 'exportPort':exportSave(true);break
      case 'importPort':case 'import':
        if(page==='board'){port=op==='importPort';file.click()}
        break
      case 'replaceNow':
        if(!raw)return
        try{
          if(model.importPort){
            game.raid.archive.read(raw);raw=null;model.importPort=false
            open('board');flash(tr('已载入外港存档，城市委托未变','Port save loaded. City jobs unchanged.'))
            break
          }
          c.importData(raw);raw=null
          close()
          if(c.run){selected=c.run.id;sim.restore()}
          if(!game.raid.active&&c.status==='failed'){receipt={type:'failed',reason:c.run.failure};open('finish')}
          else open('board')
          flash(tr('存档已载入','Save loaded'))
        }catch{flash(tr('存档无效，进度未改动','Invalid save. Progress unchanged.'));open('board')}
        break
    }
  }
  function command(op){
    if(!started)return false
    if(model.busy)return true
    if(state.panel==='jobs'){
      if(op==='close'||op==='jobs'||op==='help')ui.contractKey('close')
      else if(op==='enter'||op==='use'){
        ui.contractKey(op)
      }
      return true
    }
    if(game.inScene){
      if(op==='jobs'||op==='close'||op==='help'){open('board');return true}
      if(!['enter','use','jump','hud','sound','quality'].includes(op)){
        flash(tr('仓内仅可步行和跳跃，F2 可退出','On foot only. Press F2 to leave.'))
        return true
      }
    }
    if(meet.active)return op==='jobs'
    if(op==='jobs'){open('board');return true}
    if(c.status!=='active')return false
    if(op==='takeoff'&&game.a.status==='air'&&isGate(c.stage.id)&&!state.photo){open('leaveAir');return true}
    if(state.photo&&c.stage.id==='shoot'&&op==='use'){
      if(!env.studio.reframe())sim.capture()
      return true
    }
    const rules=policyFor(c.stage.id)
    const travel=/^(goto\.|home$|bay$|flight$|tideFlight$|bayView$|tideView$|quarters$|villages$|flowers$|zx\.trial)/.test(op)
    if(travel&&rules.warnTravel&&c.run.clock&&c.run.metrics.assisted!==1){
      if(op.startsWith('goto.')&&!game.city.district.pointsById.has(op.slice(5)))return false
      c.measure('assisted',1);c.flush()
    }
    if((sim.countdown>0&&!['jobs','hud','sound','quality','map','settings','help','close','enter'].includes(op))||
        rules.travel===false&&travel||rules.vehicle===false&&/^(zx\.|bike|pickup|cruise)/.test(op)||
        rules.photo===false&&op==='photo'||rules.crew===false&&op==='cast'||rules.clock===false&&['time','weather'].includes(op)){
      flash(tr('竞速中暂不可用，F2 可重试或退出','Unavailable mid-trial. F2 to retry or leave.'))
      return true
    }
    return false
  }
  function keydown(e){
    if(started&&!game.raid.active&&e.code==='F8'&&(game.inScene||isGate(c.stage?.id))){e.stopImmediatePropagation();e.preventDefault()}
  }
  const flush=()=>{if(started)c.flush()}
  function onChange(e){
    if(!started)return
    if(['accepted','imported','retry','abandoned','completed','failed'].includes(e.type))sim.refreshRun()
    else nav.update()
    if(e.type==='stage'&&c.stage.id==='outbound')ui.note(tr('样书已收好　·　已记录检查点','Parcel collected · Checkpoint saved'))
    if(e.type==='stage'&&c.stage.id==='collect')ui.note(tr('靠近封签，按 E 取件','Press E to take the sealed parcel'))
    if(e.type==='stage'&&c.stage.id==='return')ui.note(tr('三张已齐　·　回晴海书房交稿','All three captured · Return to Harumi'))
    if(e.type==='completed'||e.type==='failed'){
      receipt=e
      if(e.type==='completed')sounds.play('missionStamp')
      selected=e.mission
      open('finish')
    }
    if(c.persistence.mode==='memory'&&!model.warned){
      model.warned=true
      flash(tr('本机存储不可用，请在委托簿导出进度','Storage unavailable. Export your save from the desk.'))
    }
    refresh()
  }
  const off=c.on(onChange)
  function start(skipWarp=false){
    if(started)return
    started=true;release=sim.start()
    addEventListener('keydown',keydown,true)
    addEventListener('pagehide',flush)
    document.addEventListener('visibilitychange',flush)
    sim.refreshRun()
    if(c.run){
      selected=c.run.id
      if(!skipWarp)sim.restore()
      if(!game.raid.active&&c.status==='failed'){receipt={type:'failed',reason:c.run.failure};open('finish')}
      else if(!skipWarp)ui.note(tr('委托进度已恢复　·　F2 查看','Commission restored · F2 for details'))
    }
  }
  function render(){
    if(!started)return
    if(c.run)nav.update()
    if(page&&state.panel!=='jobs')page=''
    if(game.inScene){
       hud.root.hidden=true;depot.host.current?.showHud()
    }else hud.draw()
  }
  function dispose(){
    if(!started)return
    flush();started=false;release?.();off();c.dispose()
    removeEventListener('keydown',keydown,true);removeEventListener('pagehide',flush)
    document.removeEventListener('visibilitychange',flush);clearTimeout(timeout)
    depot.host.dispose();nav.clear();fx.dispose();file.remove();message.remove();hud.root.remove()
  }
  function markTravel(){
    if(c.run?.clock&&policyFor(c.stage?.id).warnTravel){
      c.measure('assisted',1);c.flush()
    }
  }
  return {root:fx.root,start,markTravel,render,dispose,command,prime:depot.prime,canMeet:()=>!game.inScene&&!sim.countdown&&!isGate(c.stage?.id),model,press,open,getPage:()=>page,
    select(id){if(page==='board'&&Object.hasOwn(covers,id))selected=id}}
}
