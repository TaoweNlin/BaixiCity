import {Vector3} from 'three'
import {clamp} from '@arcforge2/core'
import {t,english,localize} from '../client/locale/index.js'
import {icons} from './bank/icons.js'
import {loadout} from './loadout.js'
import {markerLife} from './impact-profile.js'

// Each glyph has an open centre. Shape carries meaning even without tint,
// particles, audio or floating damage numbers.
const confirmation={
 hit:['M-9 -9l-5 -5 M9 -9l5 -5 M-9 9l-5 5 M9 9l5 5',''],
 armor:['M-10 -15h-5v5 M10 -15h5v5 M-10 15h-5v-5 M10 15h5v-5','M-10 -10l-3 -3 M10 -10l3 -3 M-10 10l-3 3 M10 10l3 3'],
 break:['M-11 -15l-6 -5 -3 5 M11 -15l6 -5 3 5 M-11 15l-6 5 -3 -5 M11 15l6 5 3 -5','M-8 -8l-6 -5 M8 -8l6 -5 M-8 8l-6 5 M8 8l6 5'],
 crit:['M-9 -9l-7 -7h-3 M9 -9l7 -7h3 M-9 9l-6 6 M9 9l6 6','M-6 -22l6 -4 6 4'],
 interrupt:['M-9 -9l-7 -7h-3 M9 -9l7 -7h3 M-9 9l-7 7h-3 M9 9l7 7h3','M-6 -18l6 -6 1 4 6 -6 M-6 25l6 -6 1 4 6 -6'],
 kill:['M-8 -8l-10 -10 M8 -8l10 -10 M-8 8l-10 10 M8 8l10 10','M-15 -8l-4 -4 M15 -8l4 -4 M-6 19l6 4 6 -4']
}

const slots=loadout.map((w,i)=>'<button data-weapon="'+(i+1)+'"><kbd>'+(i+1)+'</kbd>'+w.name+'</button>').join('')
const buttons='<button data-cmd="next">换枪</button><button data-cmd="reload">换弹</button><button data-cmd="aimTap">瞄准</button><button data-press="fire">开火</button>'
const marks=[0,1,2].map(i=>'<div class="tgt"><span>0'+(i+1)+'</span><i></i><em></em></div>').join('')
const put=(e,text)=>{text=String(text);if(e.textContent!==text)e.textContent=text}
const digits=n=>String(n).padStart(2,'0')
export function makeCombatHUD(game,push,look,state){
 const {tps}=game,s=tps.state,v=new Vector3(),face=new Vector3(),chest=new Vector3()
 const overlay=document.createElement('div')
 overlay.id='tpsUi'
 overlay.innerHTML=`<button class="arsenal" data-cmd="toggle" aria-label="召唤装备" title="中键　召唤装备"><svg viewBox="0 0 38 24" fill="currentColor"><path d="m2 11 8-1 3-2h15v2h8v2h-9v2h-6l2 5-4 1-2-6h-3l-2 5H9l1-6-7 3H2zM14 5h7v2h-7z"/></svg><span>装备</span><kbd>中键</kbd></button>
 <div class="armed">
  <div class="optic36"><div class="glass"><i></i><b></b><em></em><small>× 3.5</small></div></div>
  <div class="tps-task"><div><i></i><strong>巡飞训练</strong><span></span></div><p></p><button data-cmd="trial">F3　重练</button><button data-cmd="lane">F4　换场</button></div>
  <div class="tps-track">${marks}</div>
  <div class="tps-dot"><i></i><i></i><i></i><i></i><b></b></div>
  <div class="tps-impact" aria-hidden="true"><svg viewBox="-32 -32 64 64"><path/><path/></svg></div>
  <div class="tps-dmg"></div><div class="tps-feed"></div>
  <div class="tps-prompt"><span></span><div><i></i></div></div>
  <div class="tps-tips"><div><kbd>右键拖动</kbd>瞄准 <kbd>左键</kbd>开火 <kbd>R</kbd>换弹</div>
    <div><kbd>Q</kbd>换肩 <kbd>B</kbd>背枪 <kbd>F</kbd>环视 <kbd>中键</kbd>收起</div>
  </div>
  <div class="tps-ammo">
   <div class="tps-id"><svg aria-hidden="true"><path fill-rule="evenodd"/></svg><b></b><span></span></div>
   <div class="tps-count"><em></em><strong></strong><i> / </i><small></small></div>
   <div class="tps-meter"><b></b></div>
   <div class="tps-slots">${slots}</div>
  </div>
  <div class="tps-touch">${buttons}</div>
  <button class="arsenal stop" data-cmd="toggle">收起</button>
 </div>`
 localize(overlay)
 document.querySelector('#hud').appendChild(overlay)
 const q=name=>overlay.querySelector(name)
 for(const b of overlay.querySelectorAll('button')){
   const cmd=b.dataset.cmd||b.dataset.weapon
   if(cmd)b.onclick=()=>{push('tps.'+cmd);b.blur()}
   if(b.dataset.press){
    let pointer=null
    b.onpointerdown=e=>{
     if(pointer!==null)return
     b.setPointerCapture(e.pointerId);pointer=e.pointerId;push('tps.fireDown')
    }
    b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>{
     if(e.pointerId!==pointer)return
     pointer=null;push(e.type==='pointerup'?'tps.fireUp':'tps.release')
    }
   }
 }
 const armed=q('.armed'),normal=q('.arsenal'),task=q('.tps-task'),trial=q('.tps-task strong'),score=q('.tps-task span'),streak=q('.tps-task p')
 const cross=q('.tps-dot'),confirm=q('.tps-impact'),dmg=q('.tps-dmg'),feed=q('.tps-feed')
 const prompt=q('.tps-prompt'),msg=q('.tps-prompt span'),bar=q('.tps-prompt div'),level=q('.tps-prompt i')
 const id=q('.tps-id b'),type=q('.tps-id span'),mode=q('.tps-count em'),num=q('.tps-count strong'),res=q('.tps-count small'),meter=q('.tps-meter b'),glass=q('.glass small'),cone=q('.glass em')
 const tags=[...overlay.querySelectorAll('.tgt')],weapons=[...overlay.querySelectorAll('[data-weapon]')]
 const icon=q('.tps-id svg')
 const [marker,extra]=confirm.querySelectorAll('path')
 let lastImpact=null,last=''
 function tagsAt(){
  const eye=look.cam.position,base=game.hero.root.position
  const r=innerHeight*.5/Math.tan(look.cam.fov*Math.PI/360)/Math.max(.35,eye.distanceTo(base))
  face.copy(base);face.y+=1.59;face.project(look.cam)
  chest.copy(base);chest.y+=1.08;chest.project(look.cam)
  const labels=[]
  for(const [i,drone] of tps.range.targets.entries()){
    const el=tags[i]
    el.hidden=true
    if(!s.training||!drone.alive||s.observing)continue
    const dist=eye.distanceTo(drone.pos)
    if(dist>80)continue
    v.copy(drone.pos);v.y+=.86;v.project(look.cam)
    if(Math.abs(v.x)>.96||Math.abs(v.y)>.95||Math.abs(v.z)>1)continue
    const picked=drone===s.onTarget&&(s.trigger.ready||s.trigger.reason==='cycle')
    const x=v.x*innerWidth*.5,y=v.y*innerHeight*.5
    if(s.scope){
      if(Math.hypot(x,y)>.385*Math.min(innerHeight,innerWidth))continue
    }else if(game.hero.root.visible&&(
       Math.abs(x-face.x*innerWidth*.5)<.36*r+37&&Math.abs(y-face.y*innerHeight*.5)<.395*r+10||
       Math.abs(x-chest.x*innerWidth*.5)<.46*r+34&&Math.abs(y-chest.y*innerHeight*.5)<.61*r+8
    ))continue
    if(!picked&&labels.some(([u,w])=>Math.abs(x-u)<107&&Math.abs(y-w)<20))continue
    const cover=game.world.cast(eye,drone.pos,0)
    if(cover&&cover.t<dist-.32)continue
    labels.push([x,y]);el.hidden=false
    el.style.left=(50+50*v.x)+'%';el.style.top=(50-50*v.y)+'%'
    el.classList.toggle('acquired',picked)
    el.children[1].style.setProperty('--hp',drone.hp/drone.maxHp)
    put(el.children[2],Math.round(dist)+' m')
  }
 }
 function draw(){
  const show=s.active&&!state.panel&&!state.photo&&!state.hidden
  if(armed.hidden===!!show)armed.hidden=!show
  const blocked=!!(s.active||game.a.status!=='free'||!game.a.grounded||game.inScene||game.zx.active||game.movingBetween||state.panel||state.hidden||state.photo||look.cam.userData.groupPhoto)
  if(normal.hidden!==blocked)normal.hidden=blocked
  if(!show)return
  const w=s.weapon,m=s.mags[s.id],k=s.stats
  overlay.classList.toggle('scoped',s.scope)
  overlay.classList.toggle('watch',s.observing)
  overlay.classList.toggle('sighted',s.aim>.55)
  overlay.classList.toggle('critical',m.loaded<=Math.floor(w.clip*.24))
  if(s.scope){
    put(glass,'× 3.5　　'+(s.distance?Math.round(s.distance)+' m':'—'))
    // Actual projected cone. The centre pin remains visible after the
    // reticle settles and the movement ring has disappeared.
    const r=s.spread*innerHeight*.5/Math.tan(look.cam.fov*Math.PI/360)
    cone.hidden=r<3.1||s.blocked
    if(!cone.hidden){
      cone.style.width=2*r+'px'
      cone.style.opacity=clamp((r-3.1)/8,0,.85)
    }
  }
  const mission=!!s.raid?.active,selection=mission?s.raid.weapons:null
  const layout=s.id+english+(selection?.join()||'')
  if(last!==layout){
   last=layout;overlay.style.setProperty('--accent',w.accent)
   const [height,path]=icons[s.id]
   icon.setAttribute('viewBox','0 0 425 '+height);icon.firstElementChild.setAttribute('d',path)
   put(id,t(w.name));put(type,'QL–'+s.id+'　'+t(w.type));put(mode,t(w.mode))
   for(const [i,b] of weapons.entries()){
    const name=selection?selection[i]:loadout[i].id
    b.hidden=!name
    if(!name)continue
    b.classList.toggle('now',name===s.id)
    b.lastChild.textContent=t(loadout.find(o=>o.id===name).name)
   }
  }
  put(num,digits(m.loaded));put(res,mission?'∞':digits(m.spare))
  meter.style.transform='scaleX('+m.loaded/w.clip+')'
  task.hidden=!s.training
  if(s.training){
    put(trial,t(s.shore?'海面巡飞':'货场巡飞'));put(score,String(k.points).padStart(5,'0'))
    put(streak,t('击破')+'  '+digits(k.kills)+'    /    '+t('命中')+'  '+(k.shots?Math.round(k.hits/k.shots*100)+'%':'—')+(k.combo>=2?'    /    '+k.combo+' '+t('连击'):''))
  }
  tagsAt()
  const gate=s.trigger
  const intent=s.held||s.sighted||s.queuedShot
  cross.hidden=gate.phase==='inactive'||s.downed||s.observing||!intent&&(s.sprint>.55||!!s.cover&&!s.cover.exposure)
  if(cross.dataset.phase!==gate.phase)cross.dataset.phase=gate.phase
  if(cross.dataset.reason!==gate.reason)cross.dataset.reason=gate.reason
  cross.classList.toggle('target',(gate.ready||gate.reason==='cycle')&&!!s.onTarget)
  cross.classList.toggle('jam',gate.phase==='blocked')
  prompt.classList.toggle('queued',gate.buffered)
  if(!cross.hidden){
    if(gate.phase==='wait'&&gate.reason!=='cycle'){
      const raise=1-Math.min(1,Math.max(0,(gate.boreDeg-s.weaponTolerance)/90))
      const progress=gate.buffered&&gate.boreDeg===null?Math.max(s.reload,s.swap):
        Math.min(raise,s.cover?Math.max(s.cover.peek,s.cover.blind):1,1-s.sprint)
      cross.style.setProperty('--raise',Math.round(85+246*progress)+'deg')
    }
    const size=innerHeight*.5/Math.tan(look.cam.fov*Math.PI/360)
    cross.style.setProperty('--gap',Math.max(4,Math.min(36,s.spread*size+4+7*s.kick))+'px')
  }
  confirm.hidden=dmg.hidden=feed.hidden=s.observing||!(s.marker>0&&s.impact)
  if(s.marker>0&&s.impact){
    if(lastImpact!==s.impact){
     lastImpact=s.impact;v.copy(s.impact).project(look.cam)
     const [base,detail]=confirmation[s.hitType]||confirmation.hit
     marker.setAttribute('d',base);extra.setAttribute('d',detail)
     dmg.style.left=(50+50*v.x)+'%';dmg.style.top=(50-50*v.y)+'%'
     put(dmg,s.damage);put(feed,t(s.hitType==='kill'?'靶机击破':s.hitType==='crit'?'命中核心':''))
     confirm.dataset.kind=dmg.dataset.kind=s.hitType
    }
    const progress=s.marker/(markerLife[s.hitType]||markerLife.hit)
    confirm.style.opacity=dmg.style.opacity=feed.style.opacity=Math.min(1,progress*3)
    confirm.style.transform='scale('+(1+.23*Math.max(0,progress*4-3)+.09*(1-progress))+')'
    dmg.style.transform='translate(51px,'+(-18-36*(1-progress))+'px)'
  }
  let text='',pct=-1
  if(s.reload>=0){text='换弹';pct=s.reload}
  else if(s.swap>=0){text='切换装备';pct=s.swap}
  else if(s.loading)text='准备装备'
  else if(s.forming<1)text='数字化召唤'
  else if(s.stocked)text='右键 / 左键　取枪'
  else if(s.until>s.clock)text=s.alert
  else if(s.blocked&&!s.cover)text='枪口受阻'
  // The cover HUD owns the specific obstruction label in this position.
  prompt.hidden=!text||!!(s.cover&&s.blocked&&(s.held||s.sighted))
  if(text){put(msg,t(text));bar.hidden=pct<0;level.style.transform='scaleX('+Math.max(0,pct)+')'}
 }
 return {draw}
}
