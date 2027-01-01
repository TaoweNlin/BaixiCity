import {GateCourse} from '@arcforge2/gameplay'
import {covers,gates,locations,subjects,HZ,quay,origin} from './catalog.js'
import {composition,expose,warmLens} from './lens.js'
import {near,tr,label} from './navigation.js'
const order=(id,stage)=>{
  if(stage==='brief')return tr('和店员聊聊','Talk to the bookseller')
  if(stage==='collect')return tr('拿取封好的样书','Pick up the parcel')
  if(stage==='outbound')return tr('把样书交给收件人','Hand over the parcel')
  if(stage==='shoot')return tr('开始取景','Frame this shot')
  if(stage==='return')return tr('提交三张照片','Submit three photos')
  if(stage==='arrival')return tr('进入转运仓','Enter relay depot')
  if(stage==='launch')return tr('开始倒计时','Start countdown')
}
export const isGate=id=>id?.startsWith('gate.')
export function createSimulation(env,model,fx,open){
  const {game,look,state,photo,studio,sounds,ui,arrive}=env
  const {campaign:c,nav}=model
  const route=new GateCourse(gates,{maxStep:3.4}),point={x:0,y:0,z:0}
  let lastX,lastZ,lastMode,late=false,lastGate=0,pending=null,remaining=0,step=0
  const a=game.a
  const stamp=()=>({instance:c.run?.instance,epoch:c.epoch})
  const valid=token=>token.epoch===c.epoch&&token.instance===c.run?.instance&&c.status==='active'
  const notice=(cn,en)=>ui.note(tr(cn,en))
  function warp(position){
    game.jumpTo(position.x,position.z,position.yaw,position.y??0)
    game.camera.view.pitch=position.pitch??.061
    game.camera.view.length=game.camera.view.actual=position.arm??3.91
    lastX=a.x;lastZ=a.z;lastMode=a.status
    ui.note('')
    arrive()
    nav.update()
  }
  function restore(){
    if(!c.run)return
    const id=c.stage.id
    if(id==='outbound')warp({x:454.53,z:-50.67,yaw:Math.PI})
    else if(id==='return'||id==='collect')warp({x:462.41,z:-35.75,yaw:Math.PI*.5})
    else if(id==='shoot'){
      const t=c.pending[0]?.target
      // Photo progress persists, travel is never auto-completed.
      warp(t==='pages'?covers.frames.start:origin)
    }else warp(covers[c.run.id].start)
  }
  function refreshRun(){
    game.endService()
    remaining=0;pending=null;model.issue=null;model.probe=null
    late=!!c.run?.clock&&c.remaining===0;lastGate=0;model.toast=null
    nav.clear();route.reset()
    if(c.run){
      nav.link();nav.update()
      lastX=a.x;lastZ=a.z;lastMode=a.status
    }
  }
  function choose(a){
    if(c.status==='failed'||remaining||pending)return
    if(!c.run){
      if(c.isAvailable('relay')&&nav.check('freight',a))return {id:'freight',title:tr('查看转运仓挑战','View depot challenge')}
      if(nav.check('desk',a))return {id:'desk',title:tr('询问书房委托','Ask about work')}
      if(nav.check('launch',a))return {id:'launch',title:tr('查看飞行挑战','View flight trial')}
      return
    }
    const k=nav.pin
    if(!nav.check(k,a))return
    const title=order(k,c.stage.id)
    if(title)return {id:k,title}
  }
  function talk(){
    if(c.stage?.id!=='brief'||!nav.check('desk',a,true))return false
    const npc=nav.actors.get('desk')
    if(npc.role)npc.wave=1.76
    sounds.play('greet')
    return c.signal({type:'talk',target:'desk',...stamp()})
  }
  function handoff(id){
    const token=stamp(),stage=c.stage.id
    const recipient=nav.actors.get(id)
    const pick=stage==='collect',drop=stage==='outbound'
    const focus=pick?{x:464.39,z:-36.48}:recipient
    const yaw=Math.atan2(focus.x-a.x,focus.z-a.z)
    const station=drop?{x:recipient.x-.98*Math.sin(yaw),z:recipient.z-.98*Math.cos(yaw),yaw,hand:[-.142,1.126,.491]}:
      {x:463.771,z:pick?-36.44:-35.48,yaw:Math.PI/2,hand:[-.123,1.248,.529]}
    game.reach(focus,()=>{
      if(!valid(token)||!nav.check(id,a,true))return
      if(stage==='outbound'&&c.run.items.proof!==1)return
      sounds.play('serve')
      c.signal({type:'handoff',target:id,...token,key:stage+'.'+token.instance})
    },pick?.794:.817,'reach',station)
  }
  function countdown(){
    if(remaining)return
    const token=stamp()
    a.yaw=Math.atan2(gates[0].x-a.x,gates[0].z-a.z)
    game.camera.reset(a.yaw);game.camera.view.pitch=-.204
    if(!game.reach(null,()=>{
      remaining=0
      if(!valid(token))return
      game.takeoff('jet')
      if(a.status!=='air'){notice('移到海堤标记中央再试','Stand on the promenade mark and retry');return}
      if(c.signal({type:'launch',target:'launch',...token})){
        route.reset({x:a.x,y:a.y+1.02,z:a.z})
        sounds.play('missionStart')
      }
    },3,'idle'))return
    remaining=3*HZ
    sounds.play('missionTick')
  }
  function use(q){
    if(!nav.check(q.id,a,true))return
    if(!c.run){open('board',q.id==='launch'?'current':q.id==='freight'?'relay':'parcel');return}
    if(q.id!==nav.pin)return
    switch(c.stage.id){
      case 'brief':open('talk');break
      case 'outbound':case 'collect':case 'return':handoff(q.id);break
      case 'shoot':
        warmLens(look)
        model.issue=null
        photo(true)
        studio.compose(locations[q.id].aim)
        break
      case 'arrival':model.depot.enter();break
      case 'launch':countdown();break
    }
  }
  function framing(){
    if(c.stage?.id!=='shoot'||!state.photo)return null
    const pin=nav.pin
    let best=null
    for(const {target:id} of c.pending){
      const info=composition(look,id)
      if(!info.issue&&(!best||info.score>best.score))best=info
    }
    return best||composition(look,pin)
  }
  async function capture(){
    if(model.busy||!state.photo||c.stage?.id!=='shoot')return false
    const frame=framing()
    if(!frame||frame.issue){model.issue=frame?.issue??'outside';return false}
    const token=stamp()
    model.busy=true;model.issue=null
    try{
      const result=await expose(env,frame.id)
      if(!valid(token)||!state.photo)return false
      model.probe={...result,media:undefined}
      if(result.issue){model.issue=result.issue;return false}
      if(!c.signal({type:'capture',target:frame.id,key:'frame.'+frame.id,...token,
        media:result.media,add:{score:result.score,['shot.'+frame.id]:result.score},data:{visible:1}}))return false
      photo(false);sounds.play('missionFrame')
      model.toast={media:result.media,started:game.clock,label:label(locations[frame.id].name),score:result.score}
      return true
    }catch(error){
      if(env.audit)console.error('Capture failed',error)
      model.issue='error';return false
    }finally{model.busy=false}
  }
  function flight(){
    const gate=locations[c.stage.id]
    point.x=a.x;point.y=a.y+1.02;point.z=a.z
    const hit=route.sample(gate.id,point,a.status==='air')
    if(!hit)return
    if(!hit.inside){
      if(game.clock-lastGate>1.5)notice('错过风环 · 返回入口侧再试','Missed gate · Approach from behind')
      lastGate=game.clock;return
    }
    sounds.play(hit.centered?'missionCentre':'missionGate')
    fx.pop(gate,game.clock,hit,a.speed)
    model.toast={pass:true,started:game.clock,centered:hit.centered,gate:gate.index+1}
    c.signal({type:'pass',target:gate.id,key:gate.id,...stamp(),add:{centred:Number(hit.centered)}})
  }
  function run(){
    if(!c.run||c.status!=='active')return
    const id=c.stage.id
    if(remaining>0&&--remaining%HZ===0&&remaining>0)sounds.play('missionTick')
    if(id==='outbound'){
      const distance=Math.hypot(a.x-lastX,a.z-lastZ)
      if(distance>6)c.measure('assisted',1)
      if(a.status==='ride'&&lastMode==='ride'&&distance>0&&distance<3)c.measure('riding',distance,true)
      if(!late&&c.remaining===0){late=true;notice('加奖时间已过，仍可交付','Bonus expired · Delivery still open')}
    }
    lastX=a.x;lastZ=a.z;lastMode=a.status
    if(isGate(id))flight()
    // The last legal sample is the one ending exactly at the deadline.
    if(c.status==='active')c.tick()
    if(c.status==='active'&&++step%5===0)nav.update()
  }
  function draw(photo){
    const stage=c.stage?.id
    if(model.talking){
      const cam=look.cam
      cam.position.set(463.47,1.798,-34.86)
      cam.lookAt(465.91,1.301,-35.936);cam.fov=35;cam.updateProjectionMatrix()
    }
    const service=game.service
    fx.draw({id:c.status==='active'?c.run.id:null,target:nav.goal?.id,stage,clock:game.clock,
      gate:isGate(stage)?locations[stage]:null,photo,visible:!state.hidden&&!game.camera.flight.active&&!model.talking,
      pilot:game.hero,progress:service?.mode==='reach'?1-service.time/service.duration:0})
  }
  const start=()=>{
    nav.update()
    return game.bindInteractions({choose,use,step:run,draw,colliders:fx.colliders})
  }
  return {start,warp,restore,talk,framing,capture,refreshRun,
    get countdown(){return remaining},
    approach(){return isGate(c.stage?.id)?route.approach(c.stage.id,a):null}}
}
