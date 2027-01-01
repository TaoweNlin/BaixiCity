import {localize} from '../client/locale/index.js'
import {gearHint,receiver,identify,moves,markSwitches,fieldHUD} from './field-ui.js'
import {acquisition} from './cover/reach.js'
import {Vector3} from 'three'
import {indicators,meter,drillKeys} from './cover/instruments.js'
import {clamp,wrap} from '@arcforge2/core'
import {template,makePanel,two,duration,mark,put} from './panel.js'
import {zoneTitles,battalions} from './mission.js'
import {damageLabels} from './impact-labels.js'

const where=(el,x,y)=>{el.style.left=(50+50*x)+'%';el.style.top=(50-50*y)+'%'}
const bar=(e,n)=>{e.style.transform='scaleX('+clamp(n,0,1)+')'}
const list=(n,html)=>Array.from({length:n},()=>html).join('')
const target='<div class="r-foe"><span></span><em hidden></em><div><i></i><b></b></div></div>'
const live=`
 <section class="r-live">
  <div class="r-vignette"></div><div class="r-guard-flash"></div><div class="r-bleach"></div>
  <div class="r-bearings">${list(8,'<i></i>')}</div>
  <div class="r-enemy">${list(8,target)}</div>${gearHint}
  <div class="r-values">${list(11,'<b hidden><i></i><strong></strong><small></small></b>')}</div>
  <div class="r-direction"><i><em></em></i><b></b></div>
  <div class="r-task">
    <div><i>01</i><small></small><span></span></div>
    <strong></strong><em></em>
    <div class="r-steps"><i></i><i></i><i></i></div>
    <p></p>${receiver}${drillKeys}
  </div>
  <div class="r-scan"><canvas width="258" height="258"></canvas><span></span></div>
  <div class="r-boss">
    <div><i>断潮</i><strong>锚王</strong><em></em><span></span></div>
    <div class="r-leader"><b></b><i></i></div>
    <p></p>
  </div>
  <div class="r-rotor"><i></i><b></b></div>
  <div class="r-comms"><b></b><span></span></div>
  <div class="r-vitals">
   <div class="r-id">${mark}<strong>青岚</strong><span></span></div>
   <div class="r-stat r-shield"><em>护盾</em><div><i></i></div><b></b></div>
   <div class="r-stat r-blood"><em>生命</em><div><i></i></div><b></b></div>
   <div class="r-heal"><kbd>F</kbd> 急救　<span></span><b></b></div>
  </div>
  <div class="r-stop"><i></i><b></b><em></em></div>
  <div class="r-instruct"></div>
  <div class="r-use"><i></i><b></b></div>
  <div class="r-prompt"><kbd></kbd><b></b><em></em></div>
  ${indicators}
  <div class="r-keys"><kbd>空格</kbd> 掩体　<kbd>V</kbd> 翻越　<kbd>X</kbd> 闪避　<kbd>Esc</kbd> 暂停</div>
  <div class="r-mobile"><button data-r="cover">掩体</button><button data-r="vault">翻越</button><button data-r="evade">闪避</button><button data-raid-shoulder aria-label="换肩，高墙长按换边">换肩</button><button data-r="heal">急救</button><button data-r="use">交互</button><button data-r="pause">Ⅱ</button></div>
 </section>`
const temp=new Vector3(),dir=new Vector3(),mask=[new Vector3(),new Vector3(),new Vector3()]
function scan(canvas,raid,a,cam){
 const c=canvas.getContext('2d'),w=canvas.width*.5
 let drawn=-1
 return ()=>{
  const {state:q,people,arena}=raid
  if(q.now>=drawn&&q.now-drawn<.076)return
  drawn=q.now
  c.clearRect(0,0,w*2,w*2)
  c.save();c.translate(w,w);c.beginPath();c.arc(0,0,w-3,0,Math.PI*2);c.clip()
  c.fillStyle='#091f33d9';c.fillRect(-w,-w,w*2,w*2)
  c.fillStyle='#80d7d523';c.beginPath();c.moveTo(0,0);c.arc(0,0,w,-2.137,-1.005);c.closePath();c.fill()
  c.lineWidth=1
  for(const r of [61,101,126]){c.strokeStyle='#8ae5e542';c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()}
  const scale=6.79
  cam.getWorldDirection(dir)
  c.rotate(Math.atan2(dir.x,dir.z)+Math.PI)
  // world +X points left at zero heading, +Z points upwards
  const px=x=>scale*(x-a.x),pz=z=>scale*(z-a.z)
  for(const b of arena.solids){
   if(!b.active||b.rayOnly||b.y>1.98||Math.abs(b.x-a.x)>22+b.w*.5)continue
   c.fillStyle=b.kind==='gate'?'#ff9466':b.kind==='barrel'?'#ff8d46':b.cover?b.h>1.5?'#7299a8':'#426980':'#a6beca'
   c.fillRect(px(b.x-.5*b.w),pz(b.z-.5*b.d),Math.max(2,b.w*scale),Math.max(2,b.d*scale))
  }
  markSwitches(c,raid,px,pz)
  if(q.boss?.charging&&q.boss.attack==='mortar'||raid.fields.warnings.length){
   const ring=(p,r)=>{c.beginPath();c.arc(px(p.x),pz(p.z),r*scale,0,Math.PI*2);c.fillStyle='#f0234255';c.fill();c.lineWidth=2.62;c.strokeStyle='#ff5b45';c.stroke()}
   if(q.boss?.charging)ring(q.boss.marked,2.91)
   for(const w of raid.fields.warnings)ring(w.p,3.21)
  }
  for(const m of people){
   if(!m.alive)continue
   const x=px(m.x),z=pz(m.z),d=Math.hypot(x,z),f=Math.min(1,(w-9)/Math.max(1,d))
   if(!m.visible&&m.lastHit<q.now-3&&!m.boss&&d>90&&q.now-q.entered<11)continue
   c.fillStyle=m.boss?'#ffcf59':m.elite?'#ff954f':'#ff4d64'
   c.strokeStyle='#351328';c.lineWidth=2
   c.beginPath();c.arc(x*f,z*f,m.boss?10:m.elite?8:6,0,Math.PI*2);c.fill();c.stroke()
  }
  if(q.goal){
   const x=px(q.goal.x),z=pz(q.goal.z),f=Math.min(1,(w-8)/Math.max(1,Math.hypot(x,z)))
   c.translate(x*f,z*f);c.rotate(.7854);c.fillStyle='#ffe789';c.fillRect(-7,-7,14,14)
  }
  c.restore();c.save();c.translate(w,w);c.fillStyle='#a8fffb';c.strokeStyle='#16354e'
  c.beginPath();c.moveTo(0,-14);c.lineTo(12,12);c.lineTo(0,7);c.lineTo(-12,12);c.closePath();c.fill();c.stroke();c.restore()
 }
}
export function makeRaidHUD(game,send,look,mouse,pref){
 const {raid,a,tps}=game,{state:q}=raid,s=tps.state,cam=look.cam
 const root=document.createElement('div')
 root.id='raidUi';root.innerHTML=live+template;localize(root)
 document.getElementById('play').appendChild(root)
 const find=sel=>root.querySelector(sel),all=sel=>Array.from(root.querySelectorAll(sel))
 const panel=makePanel({game,root,send,mouse,pref})
 const liveUI=find('.r-live'),task=find('.r-task'),fight=find('.r-boss'),scanUI=find('.r-scan')
 const enemy=all('.r-foe'),marks=all('.r-values b'),bearings=all('.r-bearings i')
 const mission=find('.r-task strong'),section=find('.r-task small'),objective=find('.r-task em'),zones=all('.r-steps i')
 const status=find('.r-task p'),banner=find('.r-instruct'),stop=find('.r-stop'),marker=find('.r-direction')
 const rotor=find('.r-rotor')
 const caption=find('.r-comms'),tips=find('.r-prompt'),use=find('.r-use'),keys=find('.r-keys')
 const body=find('.r-blood'),shield=find('.r-shield'),heal=find('.r-heal')
 const flash=find('.r-bleach'),danger=find('.r-vignette'),stateText=find('.r-id span')
 const guardFlash=find('.r-guard-flash'),drawDamage=damageLabels(marks,cam)
 const drawRadar=scan(find('.r-scan canvas'),raid,a,cam)
 const refresh=meter({find,game,cam}),field=fieldHUD({find,game,cam})
 const visible=[]
 function project(){
   const health=raid.health
   let count=0
   visible.length=0;field.start()
   const showPlayer=game.hero.root.visible&&!s.scope
   if(showPlayer)for(const [i,zone] of mask.entries()){
     const p=raid.fields.hitZones[i]
     zone.copy(p).project(cam)
     zone.z=(i===0?.225:.213)*innerHeight*.5/Math.tan(cam.fov*Math.PI/360)/Math.max(.17,p.distanceTo(cam.position))
   }
   for(const m of raid.people){
     if(!m.alive||!m.head)continue
     const picked=s.onTarget===m,d=cam.position.distanceTo(m.head)
     if(d>52||raid.arena.segment(cam.position,m.head,.014,.067)&&raid.arena.segment(cam.position,m.chest,.014,.065))continue
     temp.copy(m.head);temp.y+=m.boss?.377:.293;temp.project(cam)
     const x=temp.x,y=temp.y
     if(Math.abs(x)>.976||y<-.84||y>.97||Math.abs(temp.z)>1)continue
     if(s.scope&&Math.hypot(x*cam.aspect,y)>.756)continue
     if(showPlayer&&!picked&&mask.some(o=>Math.abs(o.x-x)*innerWidth*.5<o.z+26&&Math.abs(o.y-y)*innerHeight*.5<o.z+9))continue
     if(!picked&&visible.some(o=>Math.abs(o.x-x)*innerWidth<178&&Math.abs(o.y-y)*innerHeight<54))continue
     const tag=enemy[count++]
     if(!tag)break
     tag.hidden=false;where(tag,x,y);visible.push({x,y})
     tag.dataset.rank=m.rank;tag.classList.toggle('picked',picked)
     identify(tag,m,picked,d);field.gear(m)
     bar(tag.lastElementChild.firstElementChild,m.hp/m.maxHp)
     bar(tag.lastElementChild.lastElementChild,m.maxArmor?m.armor/m.maxArmor:0)
   }
   for(let i=count;i<enemy.length;i++)enemy[i].hidden=true
   drawDamage(health.marks,q.now,s,visible,showPlayer?mask:null)
   const heading=game.camera.view.yaw
   for(let j=0;j<bearings.length;j++){
    const el=bearings[j],m=health.from[j]
    el.hidden=!m
    if(!m)continue
    el.classList.toggle('red',m.health)
    el.style.transform='rotate('+wrap(heading-m.angle)+'rad)'
    el.style.opacity=clamp((m.until-q.now)*2,0,1)
   }
   marker.hidden=!q.goal||q.interact
   if(!marker.hidden){
    const p=q.goal
    temp.set(p.x,p.y+1.74,p.z).project(cam)
    const behind=temp.z>1||temp.z< -1
    let x=temp.x,y=temp.y
    if(behind){x=Math.sin(heading-Math.atan2(p.x-a.x,p.z-a.z))<0?-.88:.88;y=-.24}
    const edge=behind||Math.abs(x)>.87||Math.abs(y)>.71
    marker.classList.toggle('edge',edge)
    where(marker,clamp(x,-.868,.868),clamp(y,-.61,.63))
    const key=raid.game.stage?.id
    put(marker.lastElementChild,(key==='record'?'航行记录':key==='signal'?'调度终端':'闸门')+'　'+Math.ceil(q.range)+' m')
    marker.firstElementChild.style.transform='rotate('+(edge?(x>0?90:-90):180)+'deg)'
   }
 }
 function updatePrompt(){
   const cover=raid.cover,c=cover?.held
   let key='',text='',side=''
   const travel=s.traversal
   if(travel){keys.hidden=true}
   else if(q.station){
     key='E';text=q.station==='link'?'断开中继':'升起货柜'
     side=q.station==='link'?'阻断敌军呼援':'打开侧翼通道'
   }
   else if(q.interact){key='E';text=raid.game.stage.id==='signal'?'接入调度终端':'传输航行记录'}
   else if(c&&!(q.boss?.charging&&q.boss.attack==='mortar')){
     if(cover.approaching)text='贴靠中'
     else if(c.mode==='rush'){key='空格';text='停止转移'}
     else if(c.mode==='corner')text='绕过墙角'
     else if(c.mode==='release')text=''
     else if(c.cross){
       const r=c.cross
       if(r.phase==='move'){key='Q';text='取消换边';side='A D  手动移动'}
       else if(r.elapsed>.06){key='Q';text='松开换肩';side=r.reason?'改用 A D 移动':'按住换边　途中再按可取消'}
     }
     else if(c.waitForEdge)text=c.along<0?'按住移向左端':'按住移向右端'
     else if(c.sliding&&!c.stopReason)text='移向掩体边缘'
     else if(!c.low&&s.sighted&&!s.held&&Math.abs(c.slide)<.25&&s.reload<0&&s.swap<0){
       key='Q';text=c.cameraSide&&c.cameraSide!==c.side?'换回射击侧':'换肩';side='长按换边'
     }
     else if(!s.sighted&&!s.held&&s.reload<0&&s.swap<0){
       if(!c.low&&acquisition(c)==='manual'){key='A D';text='移向墙端';side='右键  侧探'}
       else if(!c.low&&acquisition(c)==='step'){key='按住';text=c.along<0?'向左移步':'向右移步';side='右键  探身　左键  盲射'}
       else if(c.low&&raid.traversal.available){key='V';text='翻越';side='右键  探身　左键  盲射'}
       else{key='右键';text=c.low&&c.edge>.54?'起身瞄准':c.side>0?'向右探身':'向左探身';side=c.low?'左键  盲射':'左键  盲射　长按 Q  换边'}
     }
   }
   if(!travel&&!text&&!c&&!s.sighted&&!s.held&&!q.boss?.charging&&raid.traversal.available){
     key='V';text='翻越';side='空格  贴靠'
   }
   tips.hidden=!text||!!raid.reading||s.downed
   if(!tips.hidden&&(c||q.station)&&!q.interact){
     tips.dataset.cover='yes';keys.hidden=true
   }else tips.dataset.cover=''
   if(!tips.hidden){
    const [k,main,tip]=tips.children
    k.hidden=!key;put(k,key);put(main,text);put(tip,side);tip.hidden=!side
   }
   use.hidden=!raid.reading
   if(raid.reading){
     put(use.lastElementChild,raid.reading.stage==='record'?'传输记录':'读取调度日志')
     bar(use.firstElementChild,raid.reading.elapsed/raid.reading.duration)
   }
 }
 function draw(){
   panel.draw()
   if(!raid.active)panel.city.hidden=panel.city.hidden||!!document.querySelector('#hud.off')||!!document.body.dataset.photo
   liveUI.hidden=!(raid.playing||q.mode==='fall')
   if(liveUI.hidden)return
   const lab=q.practice,p=raid.health,g=raid.game,z=lab?.index??q.zone
   const title=zoneTitles[z],total=battalions[z][0].length+battalions[z][1].length
   put(section,lab?'掩体练习  ·  '+lab.station.label:title);put(task.firstElementChild.firstElementChild,two(z+1))
   put(task.firstElementChild.lastElementChild,lab?'靶心  '+lab.bulls:'B–07')
   put(mission,lab?lab.station.hint:g.stage?.name??'任务完成')
   put(objective,lab?(lab.shots?'命中 '+lab.hits+' / '+lab.shots:'就绪'):!q.goal?q.dead+' / '+total:q.interact?'E':Math.ceil(q.range)+' m')
   zones.forEach((el,i)=>el.dataset.state=i<z?'done':i===z?'now':'next')
   status.hidden=!q.message
   if(q.message)put(status,q.message.text)
   scanUI.hidden=!!s.scope
   if(!scanUI.hidden){drawRadar();put(scanUI.lastElementChild,duration(lab?q.now*60:g.run?.age??0))}
   keys.hidden=!!s.scope||!!s.sighted||q.mode==='fall'
   const boss=q.boss
   rotor.hidden=true
   fight.hidden=!boss?.alive
   if(!fight.hidden){
     const [row,meter,warn]=fight.children
     put(row.children[2],['压制','围猎','过载'][boss.phase])
     put(row.lastElementChild,Math.ceil(boss.hp)+' / '+boss.maxHp)
     bar(meter.children[0],boss.hp/boss.maxHp);bar(meter.children[1],boss.armor/boss.maxArmor)
     const stopped=q.now<boss.disabled
     warn.hidden=!boss.charging&&!raid.fields.warnings.length&&!stopped
     if(!warn.hidden){
       const locked=boss.attack==='rail',duration=boss.warning+(locked?0:.51)
       const remain=stopped?(boss.disabled-q.now)/1.71:boss.charging?1-boss.charge*boss.warning/duration:(raid.fields.warnings[0]?.delay??0)/duration
       const danger=!locked&&!stopped&&Math.hypot(a.x-boss.marked.x,a.z-boss.marked.z)<3.34
       warn.dataset.alert=stopped?'safe':danger?'danger':'charge'
       warn.style.setProperty('--time',clamp(remain,0,1))
       put(warn,stopped?'转炮短路　·　集中火力':locked?'电磁炮锁定　·　打断或隐蔽':danger?'迫击预警　·　按住 Shift 冲出红圈':'迫击弹来袭　·　避开红圈')
     }
     if(boss.charging&&boss.charge>.085&&!raid.arena.segment(cam.position,boss.muzzle,0,.12)){
       temp.copy(boss.muzzle).project(cam)
       if(Math.abs(temp.x)<.925&&Math.abs(temp.y)<.79&&Math.abs(temp.z)<1){
        rotor.hidden=false;where(rotor,temp.x,temp.y)
        const size=innerHeight*.207/Math.max(.1,cam.position.distanceTo(boss.muzzle))/Math.tan(cam.fov*Math.PI/360)
        rotor.style.setProperty('--radius',clamp(size,19,78)+'px')
        put(rotor.lastElementChild,boss.core<50?'再命中一次':'打断')
       }
     }
   }
   const h=q.subtitle
   caption.hidden=!h
   if(h){put(caption.firstElementChild,h.name);put(caption.lastElementChild,h.text)}
   stop.hidden=!q.lastStop
   if(!stop.hidden){
    const o=q.lastStop
    put(stop.firstElementChild,o.streak>1?o.streak+' 连击':'击倒')
    put(stop.children[1],o.who);put(stop.lastElementChild,o.part)
   }
   banner.hidden=!q.tag||!!boss
   if(!banner.hidden)put(banner,two(q.tag.index)+'　/　'+q.tag.title)
   body.classList.toggle('red',p.hp<48)
   bar(body.children[1].firstElementChild,p.hp/p.maxHp);put(body.lastElementChild,Math.ceil(p.hp))
   bar(shield.children[1].firstElementChild,p.shield/p.maxShield);put(shield.lastElementChild,Math.ceil(p.shield))
   put(heal.children[1],p.meds+' / 2')
   put(heal.lastElementChild,p.heal>0?'治疗中':p.shieldLost>0?'护盾破裂':p.repair?'护盾充能':'')
   put(stateText,s.downed?'倒地':s.traversal?moves[s.traversal.kind]:s.cover?.weight>.4?s.cover.low?'低位掩护':'侧身掩护':'')
   danger.style.opacity=Math.min(.87,p.red*.69+Math.max(0,1-p.hp/46)*(.42+.17*Math.sin(q.now*5)))
   guardFlash.style.opacity=Math.min(.87,p.shieldPulse*.75)
   flash.style.opacity=p.flash*.58
   updatePrompt();project();refresh()
 }
 return {draw,root}
}
