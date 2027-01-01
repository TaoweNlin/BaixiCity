import {Vector3} from 'three'
import {clamp} from '@arcforge2/core'
import {put} from './panel.js'
import {apronPlan} from './quay/plan.js'

export const receiver='<aside hidden class="r-receiver"><b></b><span></span><i></i></aside>'
export const gearHint='<div hidden class="r-gear"><b></b><i></i></div>'
const roles={radio:'通信兵',support:'压制手',flanker:'侧翼兵'}
const orders={deploy:'架设',suppress:'压制',belt:'换带',call:'呼援'}
const slots=[['link','#63fff6'],['winch','#ffc75f'],['supply','#bcffda']]
export const moves={vault:'翻越',evade:'闪避',slide:'滑入掩体'}

export function markSwitches(c,raid,px,pz){
 const q=raid.state
 if(q.zone||q.practice)return
 const channel=raid.squad.network.call
 for(const [id,color] of slots){
   if(id==='link'&&(q.wave||!channel||channel.sentAt||channel.lostAt))continue
   if(id==='winch'&&raid.quay.lift.box.rising||id==='supply'&&!q.apronSupply)continue
   const p=apronPlan[id],x=px(p.x),y=pz(p.z)
   c.save();c.translate(x,y);c.fillStyle='#082331';c.strokeStyle=color;c.lineWidth=2.1
   if(id==='supply'){
     c.fillStyle=color;c.fillRect(-6,-1.8,12,3.6);c.fillRect(-1.8,-6,3.6,12)
   }else{
     c.rotate(Math.PI*.25);c.fillRect(-5,-5,10,10);c.strokeRect(-5,-5,10,10)
   }
   c.restore()
 }
}

export function identify(tag,m,picked,dist){
 const role=m.role,action=m.action
 const name=roles[role]||(m.boss?'锚王':m.elite?'破阵卫士':picked||dist<11?'断潮突击手':'')
 const out=role==='radio'&&m.kit?.radio?.broken?'断讯':role==='support'&&m.kit?.feed?.broken?'失能':null
 const order=orders[action]||out
 const tone=action==='belt'||out?'safe':action==='suppress'?'danger':role
 put(tag.firstElementChild,(m.elite?'◆ ':'')+name+(order?' · '+order:''))
 if(tag.dataset.role!==tone)tag.dataset.role=tone||''
 const gauge=tag.children[1]
 gauge.hidden=!orders[action]
 if(!gauge.hidden)gauge.style.transform='scaleX('+clamp(m.actionProgress||0,0,1)+')'
}

export function fieldHUD({find,game,cam}){
 const {raid,tps}=game,q=raid.state,s=tps.state
 const feed=find('.r-receiver'),box=find('.r-gear'),probe=new Vector3(),ray=new Vector3()
 const [label,remaining,progress]=feed.children
 let best=Infinity
 function draw(tone,title,text,ratio=0){
   feed.hidden=false
   if(feed.dataset.tone!==tone)feed.dataset.tone=tone
   put(label,title);put(remaining,text)
   progress.style.transform='scaleX('+clamp(ratio,0,1)+')'
 }
 function start(){
   feed.hidden=true;box.hidden=true;best=Infinity
   if(q.practice||q.zone===2||q.mode!=='play'||q.goal)return
   const call=raid.squad.network.call
   if(q.extraAt){
     const lost=q.arrival==='lost'
     draw(lost?'cold':'hot',lost?(q.zone?'后侧换防':'冷链侧巡逻队'):'增援接近',Math.max(0,q.extraAt-q.now).toFixed(1)+' 秒')
   }else if(!q.wave&&call){
     if(call.phase==='calling')draw('hot','敌台呼援　击毁电台',Math.max(0,call.until-q.now).toFixed(1)+' 秒',call.progress)
     else if(call.lostAt&&!call.sentAt&&q.now-call.lostAt<4.5)draw('cold','通讯中断','增援延后')
     else if(call.phase==='interrupted')draw('cold','呼援打断','电台仍在')
     else if(!q.zone&&!call.lostAt&&!q.message&&q.now-q.entered<6)draw('route','左侧断讯　中路爆破','右侧吊机')
   }
 }
 // Only mark a component whose own animated collider is the first thing
 // under the view ray. A wall or a shoulder is a valid reason to hide it.
 function gear(m){
   if(!s.sighted||s.aim<.48||s.blocked||s.traversal||m.boss||!m.kit)return
   const part=m.kit.radio||m.kit.feed
   if(!part||part.broken||part.point.lengthSq()<1)return
   probe.copy(part.point).project(cam)
   const radius=Math.hypot(probe.x*cam.aspect,probe.y)
   if(radius>Math.min(.31,best)||Math.abs(probe.z)>1)return
   if(raid.arena.segment(cam.position,part.point,.004,.025))return
   ray.subVectors(part.point,cam.position)
   const d=ray.length()
   const hit=raid.trace(cam.position,ray.normalize(),d+.035)
   if(hit?.actor!==m||hit.module!==part.key)return
   best=radius;box.hidden=false
   const ratio=innerHeight/(2*Math.tan(cam.fov*Math.PI/360)*Math.max(2,d))
   box.style.setProperty('--side',clamp(ratio*.25,15,44)+'px')
   box.style.left=(50+50*probe.x)+'%';box.style.top=(50-50*probe.y)+'%'
   box.dataset.part=part.key
   box.dataset.side=probe.x<0?'left':'right'
   put(box.firstElementChild,part.name)
   box.lastElementChild.style.transform='scaleX('+part.hp/part.maxHp+')'
 }
 return {start,gear}
}
