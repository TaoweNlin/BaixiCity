import {I} from '../../client/hour/icons.js'
import * as T from 'three'
import {InstanceHost,TriggerSet} from '@arcforge2/gameplay'
import {Space} from '@arcforge2/physics'
import {clamp,damp,smooth,turn} from '@arcforge2/core'
import {walkStep,setMotion,stop} from '../../client/ground.js'
import {buildDepot} from './kit.js'
import {tr,near} from '../navigation.js'
import {time} from '../panels.js'
import {stations,waybill,entry,doorZ,exit,beamAt,crossesBeam} from './layout.js'

const point=new T.Vector3(),eye=new T.Vector3()
function createRun(env,model,kit,seed,instance){
  const c=model.campaign,{ui,game,look,sounds,keys}=env
  const {a,camera,hero}=game,{cam}=look,v=camera.view,world=kit.world
  const space=new Space({boxes:world.contacts})
  space.addBox({x:0,z:doorZ,w:6.1,d:.51,h:6,id:'shutter'})
  const triggers=new TriggerSet()
  for(const s of stations)triggers.add(s.id,{kind:'cylinder',center:[s.x,.2,s.z],radius:2.55,height:1.63})
  triggers.add('exit',{kind:'box',center:[0,1.03,exit.z],halfExtents:[2.213,1.694,1.086]},{events:['onEnter']})
  const order=waybill(seed)
  let autoPitch=0,autoFov=0,pilot,t=0,waiting=null,progress=0,lift=0,walking=0,disabled=0,previous=beamAt(0)
  let notification='',remaining=0
  function prompt(cn,en,span=1.5){notification=tr(cn,en);remaining=span}
  function closest(commit=false){
    if(progress===3||waiting||!a.grounded)return null
    for(const s of stations)if(Math.abs(a.x-s.x)<=2.56&&Math.abs(a.z-s.z)<=2.56){
      const res=triggers.sample(s.id,a,commit)
      if(commit?res.firedEvents.includes('onInteract'):res.inside)return s
    }
    return null
  }
  function animate(dt,present=true){
    const sin=Math.sin(a.yaw),cos=Math.cos(a.yaw)
    hero.root.position.set(a.x,a.y,a.z);hero.root.rotation.set(0,a.yaw,0,'YXZ')
    // Ground contact and garment integration match the street and B–07.
    // A terminal reach still owns the upper-body interaction layer.
    pilot.update(dt,{field:{active:!waiting,tool:false,load:0,present},clock:t,mode:a.mode,phase:a.phase,turn:a.turn,speed:a.speed,
      forward:a.vx*sin+a.vz*cos,side:a.vx*cos-a.vz*sin,vy:a.vy,land:a.land,night:look.night,
      physics:{enabled:!waiting,x:a.x,y:a.y,z:a.z,yaw:a.yaw,vx:a.vx,vy:a.vy,vz:a.vz,turn:a.turn,
        ground:a.grounded,altitude:a.y,near:space.boxes,impact:0,strike:a.strike},floorAt:()=>0})
    a.strike=null
    walking+=dt*a.speed
    if(a.grounded&&walking>(a.speed>4.68?1.74:a.speed>2.53?1.25:.69)){
      walking=0;sounds.play('step')
    }
  }
  function penalty(s){
    c.measure('errors',1,true)
    sounds.play('bump')
    if(s)prompt('终端顺序错误　+3 秒','Wrong terminal　+3 s')
    else prompt('碰到扫描线　+3 秒','Beam contact　+3 s')
    c.tick(3*c.catalog.hz)
  }
  function use(){
    const candidate=closest(true)
    if(!candidate)return
    if(order.indexOf(candidate)<progress){prompt('此终端已扫描','Already scanned');return}
    if(candidate!==order[progress]){penalty(true);return}
    stop(a);waiting={target:candidate,epoch:c.epoch,time:.615}
  }
  function step(dt,input,present=true){
    if(c.status!=='active'||c.run.instance!==instance)return
    const oldZ=a.z;t+=dt
    remaining=Math.max(0,remaining-dt)
    disabled=Math.max(0,disabled-dt)
    if(waiting){
      const {target:s,epoch}=waiting
      a.yaw=turn(a.yaw,Math.atan2(s.x-a.x,s.z-a.z),9*dt)
      setMotion(a,'reach',dt)
      if((waiting.time-=dt)<=0){
        waiting=null
        if(near(a,s)<2.57&&c.signal({type:'route',target:s.id,instance,epoch,key:s.id,data:{valid:true}})){
          progress++
          sounds.play(progress===3?'missionStamp':'missionCentre')
          if(progress===3)prompt('闸门开启，穿过闸门出仓','Gate opening · Run through it',4.7)
          else prompt('扫描完成　'+s.letter,'Scanned　'+s.letter,1.08)
        }
      }
    }else walkStep(a,input,dt,space,v.yaw)
    const position=beamAt(t)
    if(progress<3&&!disabled&&!waiting&&crossesBeam(oldZ,a.z,a.y,previous,position)){
      disabled=1.56;penalty(false)
      if(c.status!=='active')return
    }
    previous=position
    if(progress===3){
      const before=lift
      lift=Math.min(1,lift+dt*.792)
      if(before<.49&&lift>=.49)space.removeBox('shutter')
      if(lift>=.49&&triggers.sample('exit',a).firedEvents.includes('onEnter')){
        c.signal({type:'cross',target:'hatch',instance,key:'hatch',epoch:c.epoch})
        return
      }
    }
    animate(dt,present)
    kit.update(t,position,smooth(lift),order,progress,waiting?1-waiting.time/.615:0,disabled===1.56,a.x)
    c.tick()
  }
  function draw(dt){
    const base=clamp(v.pitch,-.5,.94),yaw=v.yaw
    const sn=Math.sin(yaw),cs=Math.cos(yaw)
    point.set(a.x,a.y+1.313,a.z)
    // Select the lowest unobstructed boom above a pallet. Preserve manual
    // orbit yaw and return smoothly to the requested elevation.
    let lowObstacle=false
    const free=p=>{
       eye.set(-sn*Math.cos(p),Math.sin(p),-cs*Math.cos(p))
       const hit=space.ray(point,eye,v.length+.16,{pad:.23,mask:2})
       lowObstacle=!!hit?.body&&hit.body.h+hit.body.y<=2.57
       return hit?clamp(hit.t-.051,.178,v.length):v.length
    }
    const d=free(base)
    let wanted=0
    if(lowObstacle&&d<Math.min(v.length,3.32)){
       for(const rise of [.24,.41,.565,.76,.94]){
         if(base+rise>1.04)break
         const alternative=free(base+rise)
         if(alternative>d+.62&&alternative>=Math.min(v.length-.02,3.16)){wanted=rise;break}
       }
    }
    autoPitch+=(wanted-autoPitch)*damp(wanted>autoPitch?18:6.3,dt)
    const cap=free(Math.min(base+autoPitch,1.09))
    v.actual=Math.min(cap,v.actual+(cap-v.actual)*damp(11.23,dt))
    cam.position.copy(point).addScaledVector(eye,v.actual)
    cam.lookAt(point)
    const targetFov=clamp(env.pref?.fov||(cam.aspect<1?75:62),43,83)+
      clamp((a.speed-4.05)*1.48,0,3.77)+clamp(2.64-v.actual,0,1.45)*6.8
    autoFov=autoFov?autoFov+(targetFov-autoFov)*damp(9.41,dt):targetFov
    cam.fov=autoFov
    cam.updateProjectionMatrix()
    cam.userData.updateStep=dt
    hero.root.visible=v.actual>1.43
    look.draw(world,hero,a,t)
  }
  function getContext(){
    const s=closest()
    return s&&order.indexOf(s)>=progress?{action:'service',title:tr('扫描终端 ','Scan terminal ')+s.letter}:null
  }
  let hud,routeNode,timerNode,marker,note,last=-1
  function createHud(scope){
    hud=document.createElement('div')
    hud.id='j-room';hud.setAttribute('translate','no')
    hud.innerHTML=`<section class="orderpanel"><div class="orderhead">${I('relay')}${tr('东屿转运仓','East Isle Depot')}<span>${I('clock')}<b></b></span></div><div class="r-code orderlist"></div><p class="r-tip"></p></section><span class="r-mark guideB"></span><div class="r-alert"></div>`
    hud.querySelector('.r-tip').textContent=tr('E 扫描　空格跳过红线','E scan · Space jumps over beam')
    timerNode=hud.querySelector('b');routeNode=hud.querySelector('.r-code')
    marker=hud.querySelector('.r-mark');note=hud.querySelector('.r-alert')
    document.body.dataset.room='yes';document.getElementById('hud').querySelector('.overlayGame').append(hud)
    scope.defer(()=>{hud.remove();delete document.body.dataset.room})
  }
  function showHud(){
    const hide=!!env.state.panel||env.state.hidden
    hud.hidden=hide
    if(hide)return
    timerNode.textContent=time(c.remaining+c.catalog.hz-1)
    const goal=order[progress]??exit
    if(last!==progress){
      routeNode.innerHTML=[...order,{letter:'exit'}].map((station,i)=>{
         const done=i<progress,live=i===progress
         return (i?I('right'):'')+'<span class="orderbadge '+station.letter+(done?' scanned':live?' ready':'')+'">'+
           (i===3?I('exit'):station.letter)+(done?I('check'):'')+'</span>'
      }).join('')
      hud.querySelector('.r-tip').textContent=progress===3?tr('闸门已开启','Exit is open'):tr('按顺序扫描 · 空格跳过红线','Scan in order · Jump the beam')
      last=progress
    }
    marker.hidden=!!closest()&&near(a,goal)<2.54
    if(!marker.hidden){
      point.set(goal.x,progress<3?4.11:2.31,goal.z).applyMatrix4(cam.matrixWorldInverse)
      const rear=point.z>=-.01
      if(rear)point.z=-.001
      point.applyMatrix4(cam.projectionMatrix)
      const side=rear||Math.abs(point.x)>.84
      const x=clamp(point.x,-.84,.84),y=clamp(-point.y,-.64,.71)
      marker.style.left=(50+x*50)+'%';marker.style.top=(50+y*50)+'%'
      marker.textContent=(side&&x<0?'‹  ':'')+(goal.letter||tr('出口','Exit'))+'　'+Math.round(near(a,goal))+' m'+(side&&x>=0?'  ›':'')
    }
    note.hidden=remaining<=0
    if(remaining>0)note.textContent=notification
  }
  return {world,spawn:entry,order,step,draw,use,showHud,get title(){return tr('东屿转运仓','East Isle Depot')},
    get progress(){return progress},get timer(){return t},get context(){return getContext()},
    enter(driver){pilot=driver;animate(1/60);kit.update(0,previous,0,order,0)},
    mount({scope}){
      game.enterScene(this,scope)
      createHud(scope)
      keys.clear();ui.note('')
    }
  }
}
export function createDepot(env,model){
  const c=model.campaign
  let kit=null
  const host=new InstanceHost()
  host.register('relay',async({payload,signal})=>{
    kit??=buildDepot()
    const materials=env.look.native.streams.materials
    materials.prime(kit.world.renderRoot)
    await materials.ready()
    if(signal.aborted)return
    return createRun(env,model,kit,payload.seed,payload.instance)
  })
  async function enter(){
    if(model.busy||host.current||c.stage?.id!=='arrival'||!model.nav.check('freight',env.game.a))return
    const {instance}=c.run,epoch=c.epoch
    const scope=c.scope
    model.busy=true
    env.panel('transfer')
    env.ui.fade(.79)
    try{
      scope.defer(()=>host.leave())
      const ok=await host.enter('relay',{instance,seed:instance})
      if(!ok)return
      if(!c.signal({type:'enter',target:'freight',epoch,instance})){host.leave();return}
      env.sounds.play('missionStart')
    }catch(error){
      host.leave()
      if(env.audit)console.error('Depot preparation',error)
      env.ui.note(tr('仓库准备失败，仍可在入口重试','Unable to prepare depot. Retry at the entrance.'))
    }finally{
      env.ui.fade(0);env.panel(null);model.busy=false;env.refresh()
    }
  }
  function prime(materials){
    if(kit)materials.prime(kit.world.renderRoot)
  }
  return {host,enter,prime}
}
