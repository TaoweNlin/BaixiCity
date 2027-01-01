import * as T from 'three'
import {tr,label,near} from './navigation.js'
import {time} from './panels.js'
import {covers,locations,subjects,gates,HZ} from './catalog.js'
import {icon} from './art.js'
import {I,stars} from '../client/hour/icons.js'
import {isGate} from './simulation.js'
const set=(node,value)=>{if(node.textContent!==value)node.textContent=value}
const shown=(node,show)=>{if(node.hidden===show)node.hidden=!show}
const issue=id=>({
  outside:tr('把地标移到画面中心','Centre the landmark'),
  away:tr('请先抵达取景点','Move to a viewpoint'),
  small:tr('离得太远，靠近或拉近镜头','Move closer or zoom in'),
  close:tr('主体太大，拉远一点','Pull back a little'),
  obstructed:tr('地标被遮挡，换个角度','Landmark obscured. Try another angle.'),
  error:tr('未能读取画面，请重新取景','Couldn’t read this frame. Try again.')
})[id]
function objective(c,gate,countdown){
  const id=c.stage.id
  if(gate)return tr('正向穿过风环 ','Fly through ')+String(gate.index+1).padStart(2,'0')+' / '+gates.length
  if(id==='shoot')return tr('收录地标 ','Photograph ')+Object.keys(c.run.counts).length+' / '+subjects.length
  if(id==='arrival')return tr('到仓库门前按 E','Press E at the depot')
  if(id==='brief')return tr('找书房店员阿澄','Meet Cheng at checkout')
  if(id==='collect')return tr('拿取柜台上的样书','Take the parcel')
  if(id==='outbound')return tr('把样书送到 02 到达厅','Deliver to Arrivals 02')
  if(id==='return')return tr('回晴海书房交稿','Return to Harumi Books')
  return countdown?tr('准备起飞','Get ready'):tr('到海堤起点按 E','Press E at the launch')
}
function helper(c,nav,gate,fromBehind,a){
 const id=c.stage.id
 if(gate)return fromBehind?tr('已飞过环面，转回入口侧','Turn back to the approach side'):tr('空格上升　Z 下降　Shift 加速','Space up · Z down · Shift boost')
 if(id==='arrival')return tr('按运单顺序扫描　跳过红线','Follow the waybill · Jump the beam')
 if(id==='launch')return tr('起飞后按 W 前进，用镜头转向','W to fly · Turn with camera')
 if(id==='outbound'){
   if(nav.check('dispatch',a))return tr('收件人 · 阿航','Deliver to Hang')
   if(near(a,locations.dispatch)<15)return tr('下车步行，找橙色行李箱','On foot · Orange suitcase')
   if(c.run.metrics.assisted||!c.remaining)return tr('加奖已失效，仍可交付','Base reward still available')
   return tr('加奖 · Q 呼叫电摩　','Q scooter · ')+Math.min(100,Math.floor(c.run.metrics.riding||0))+'/100 m'
 }
 if(id==='shoot')return tr('取景点按 E　或按 P 自行取景','E at viewpoint · P to frame freely')
 if(nav.goal?.id==='west'||nav.goal?.id==='north')return tr('进店后走到收银台','Go inside to the checkout')
 return id==='collect'?tr('E 取件后开始计时','Timer starts after pickup'):tr('走到店员面前按 E','Press E at the counter')
}
export function createHud(env,model,press){
 const {state,look,game}=env
 const {campaign:c,nav,sim}=model
 const root=document.createElement('div')
 root.id='j-hud';root.setAttribute('translate','no');root.hidden=true
 root.innerHTML=`<button id="j-track" class="trailbox"><div class="trail-title"><i></i><small></small>${I('right')}</div>
 <div class="goal-name"></div><div class="j-guide"></div>
 <div class="subtrack"><b class="j-clock"></b><span class="j-extra"></span></div><div class="j-meter"><i></i></div></button>
 <button id="j-race" class="airdata" hidden><span class="eventTitle">${I('current')}<strong></strong></span>
 <div class="gateCount"><b></b><i>/</i>${gates.length} <span>${I('clock')}<time></time></span></div>
 <div class="tally">${gates.map(()=>'<i></i>').join('')}</div>
 <small>${stars()}<span></span></small><div class="returnGate" hidden></div></button>
 <div id="j-marker"><i></i><span></span></div>
 <div id="j-count"></div><div id="j-burst"><b></b><span></span></div>
 <div id="j-print"><img alt=""><b></b></div>`
 const hud=document.getElementById('hud')
 hud.querySelector('.overlayGame').append(root)
 const $=s=>root.querySelector(s)
 const el={track:$('#j-track'),name:$('.trail-title small'),icon:$('.trail-title i'),title:$('.goal-name'),place:$('.j-guide'),hint:$('.j-extra'),clock:$('.j-clock'),meter:$('.j-meter i'),
  marker:$('#j-marker'),glyph:$('#j-marker i'),distance:$('#j-marker span'),count:$('#j-count'),pass:$('#j-burst'),passText:$('#j-burst b'),passNum:$('#j-burst span'),card:$('#j-print'),image:$('#j-print img'),caption:$('#j-print b'),
  race:$('#j-race'),heading:$('#j-race strong'),ring:$('.gateCount b'),raceTime:$('.gateCount time'),centres:$('#j-race small span'),back:$('.returnGate'),tally:[...root.querySelectorAll('.tally i')]}
 const free=document.getElementById('freeWing')
 const jobButton=document.getElementById('missions-key'),hot=jobButton.querySelector('em')
 document.getElementById('trail').prepend(el.track)
 el.track.hidden=true
 let lastRing=-1
 el.track.onclick=()=>press('board')
 el.race.onclick=()=>press('board')
 const vector=new T.Vector3()
 let lastId='',lastToast,lastMarker,prevZoom=0
 function marker(goal,gate,turn){
   const a=game.a
   const p=turn||goal
   const delta=gate?p.y-a.y-1:0
   const range=Math.round(Math.hypot(p.x-a.x,p.z-a.z,delta))
   const actual=nav.check(nav.pin,a)
   const hide=!goal||actual&&!gate||!gate&&range<1.24||gate&&range<gate.radius*1.08&&!turn
   shown(el.marker,!hide)
   if(hide)return
   const shift=gate?0:goal.aim?1.35:goal.id==='dispatch'||goal.id==='desk'?2.21:1.87
   vector.set(p.x,(p.y||0)+shift,p.z).applyMatrix4(look.cam.matrixWorldInverse)
   const depth=-vector.z
   const behind=vector.z>=-.01
   if(behind&&Math.abs(vector.x)<.05)vector.x=1
   if(behind)vector.z=-.001
   vector.applyMatrix4(look.cam.projectionMatrix)
   let x=vector.x,y=-vector.y
   // Clamp off-screen needles to an ellipse, with enough margin for the
   // clock and controls. In-view targets retain their true image position.
   const outside=behind||Math.abs(x)>.885||Math.abs(y)>.684
   if(outside){
     const l=Math.hypot(x,y)||1
     x=x/l*.813;y=y/l*.629
   }
   if(gate&&!outside&&!turn){
     // Keep the line of flight and the pilot's silhouette readable. Follow
     // the projected shoulder of the ring and retire before it fills view.
     const projection=look.cam.projectionMatrix.elements
     const reach=gate.radius/Math.max(.5,depth)
     const dx=reach*projection[0],dy=reach*projection[5]
     const pad=Math.min(.227,(Math.abs(delta)>3?153:94)/innerWidth)
     const edge=Math.max(.261,.943-pad)
     const side=x+dx+pad<edge||x<.04?1:-1
     const shoulder=x+side*(dx*1.016+pad)
     if(Math.abs(shoulder)>edge+.053||dy>1.16){shown(el.marker,false);return}
     x=Math.min(edge,Math.max(-edge,shoulder))
     y=Math.min(.678,Math.max(-.684,y-dy*.218))
   }
   const side=x<0?'left':'right'
   if(el.marker.dataset.side!==side)el.marker.dataset.side=side
   const angle=Math.atan2(y*innerHeight,x*innerWidth)
   el.marker.style.left=((x+1)*50).toFixed(2)+'%'
   el.marker.style.top=((y+1)*50).toFixed(2)+'%'
   const type=outside?'edge':gate&&!turn?'gate':'ground'
   if(lastMarker!==type){
      el.marker.dataset.type=lastMarker=type
      el.glyph.innerHTML=outside?icon('arrow'):gate?'':icon('point')
   }
   el.glyph.style.transform=outside?'rotate('+angle.toFixed(3)+'rad)':''
   const dy=gate&&Math.abs(delta)>3?(delta>0?'   ↑ ':'   ↓ ')+Math.abs(Math.round(delta))+' m':''
   set(el.distance,(turn?tr('折返 ','Turn '):'')+range+' m'+dy)
 }
 function draw(){
    const id=c.run?.id,gate=isGate(c.stage?.id)?locations[c.stage.id]:null
    const visible=c.status==='active'&&!state.hidden&&!state.panel&&!game.camera.flight.active&&(!state.photo||c.stage.id==='shoot')
    const racing=!!gate&&visible&&!state.photo
    shown(root,visible&&!state.photo)
    shown(hot,!!c.run);jobButton.classList.toggle('hot',!!c.run)
    shown(el.track,visible&&!state.photo&&!racing)
    shown(el.race,racing)
    shown(free,!racing)
    if(!visible)return
    if(lastId!==id){
      root.style.setProperty('--tone',covers[id].accent)
      el.icon.innerHTML=I(id);lastId=id
    }
    const capturing=!!state.photo
    if(capturing){
      for(const k of ['marker','count','pass','card'])shown(el[k],false)
      const frame=sim.framing(),camera=game.camera.view
      const zoom=camera.pitch+camera.yaw+camera.length+look.cam.fov
      if(model.issue&&Math.abs(prevZoom-zoom)>.012)model.issue=null
      prevZoom=zoom
      const reason=frame?.issue||model.issue
      env.studio.setReport(frame?.id||nav.pin,issue(reason)||tr('构图合适','Ready'),!!reason,model.busy)
      return
    }
    const a=game.a,goal=nav.goal,turn=gate&&sim.approach()
    if(racing){
      set(el.heading,label(covers[id].title))
      set(el.ring,String(gate.index+1).padStart(2,'0'))
      set(el.raceTime,time(c.remaining+HZ-1).padStart(5,'0'))
      set(el.centres,tr('环心命中 ','Centred ')+(c.run.metrics.centred||0)+' / 5')
      shown(el.back,!!turn)
      if(turn)set(el.back,tr('已飞过环面，返回入口侧','Turn back to approach'))
      if(lastRing!==gate.index){
        el.tally.forEach((o,i)=>o.className=i<gate.index?'ok':i===gate.index?'here':'')
        lastRing=gate.index
      }
    }
    set(el.name,label(covers[id].title));set(el.title,objective(c,gate,sim.countdown))
    set(el.place,gate?tr('环心命中 ','Centred ')+(c.run.metrics.centred||0)+' / 5':label(goal?.name))
    const hasBonus=id==='parcel'&&c.stage.id==='outbound'&&!c.run.metrics.assisted&&c.remaining>0
    const hint=hasBonus&&!nav.check('dispatch',a)&&near(a,locations.dispatch)>=15?tr('骑行 ','Ride ')+Math.min(100,Math.floor(c.run.metrics.riding||0))+'/100 m':helper(c,nav,gate,turn,a)
    set(el.hint,hint)
    el.track.dataset.step=c.stage.id
    el.track.dataset.alert=!!(c.run.clock&&c.remaining<10*HZ&&!c.run.metrics.assisted)
    const timed=!!c.run.clock&&(id!=='parcel'||!c.run.metrics.assisted&&c.remaining>0)
    shown(el.clock,timed)
    el.track.classList.toggle('timer',timed)
    if(timed)set(el.clock,(id==='parcel'?tr('加奖 ','Bonus '):tr('剩余 ','Left '))+time(c.remaining+HZ-1))
    const fraction=gate?gate.index/gates.length:c.stage.id==='shoot'?Object.keys(c.run.counts).length/subjects.length:
      c.definition.stages.indexOf(c.stage)/c.definition.stages.length
    el.meter.style.transform='scaleX('+fraction+')'
    shown(el.count,sim.countdown>0)
    if(sim.countdown)set(el.count,String(Math.ceil(sim.countdown/HZ)))
    if(goal)marker(goal,gate,turn)
    else shown(el.marker,false)
    const toast=model.toast
    const active=!!toast&&game.clock-toast.started<(toast.pass?.82:2.64)
    shown(el.card,active&&!toast.pass)
    shown(el.pass,active&&!!toast.pass)
    if(active&&lastToast!==toast){
       lastToast=toast
       if(toast.pass){
         set(el.passText,toast.centered?tr('环心命中','Dead centre'):tr('通过','Cleared'))
         set(el.passNum,String(toast.gate).padStart(2,'0')+' / '+gates.length)
       }else{
         el.image.src=toast.media
         set(el.caption,toast.label+'　'+toast.score+tr(' 分',' pts'))
       }
    }
 }
 return {root,draw}
}
