import {dossiers} from './dossier.js'
import {archetypes} from './squad.js'
import {arsenal} from '../tps/loadout.js'
import {icons} from '../tps/bank/icons.js'
import {rifleIds,zoneTitles,difficulties} from './mission.js'

import {writeText,localize,english} from '../client/locale/index.js'
export const put=writeText
export const two=n=>String(n).padStart(2,'0')
export const duration=ticks=>two(Math.floor(ticks/3600))+':'+two(Math.floor(ticks/60)%60)
export const mark='<svg class="r-emblem" viewBox="0 0 52 38"><path fill="currentColor" d="M0 4L18 7L28 15L52 0L38 20L20 31L26 21L17 16ZM11 23L17 26L25 20L17 34Z"/><path fill="#65ecec" d="M24 33L39 23L47 22L44 28L31 32L28 38Z"/></svg>'
const next='<svg class="r-next" viewBox="0 0 40 30"><path d="M5 4L17 15L5 26M20 4L32 15L20 26" fill="none" stroke="currentColor" stroke-width="5"/></svg>'
const gun=id=>'<svg class="r-gun" viewBox="0 0 425 '+icons[id][0]+'"><path fill="currentColor" fill-rule="evenodd" d="'+icons[id][1]+'"/></svg>'
const rails='<div class="r-path">'+zoneTitles.map((z,i)=>'<span><i>'+two(i+1)+'</i>'+z+'</span>').join('<em></em>')+'</div>'
const options=rifleIds.map(id=>'<button data-r="weapon.'+id+'" title="'+arsenal[id].type+' · '+arsenal[id].mode+' · '+arsenal[id].advice+'"><i>QL / '+id+'</i><b></b>'+gun(id)+'<span>'+arsenal[id].name+' <small>'+arsenal[id].role+'</small></span></button>').join('')
const buttons=(id,label,style='')=>'<button data-r="'+id+'" class="'+style+'">'+label+'</button>'
const returnCity=buttons('city','返回城市','r-ghost')
const heat=difficulties.map((v,i)=>buttons('heat.'+i,v.name)).join('')
const title='<div class="r-series">'+mark+'<div><strong>白汐市　<span>旧港行动</span></strong><small>BAIXI 　/　 FIELD OPERATIONS</small></div></div>'
const keys='<div class="r-manual"><div><kbd>空格</kbd>贴靠或离开掩体</div><div><kbd>A D</kbd>沿墙移动</div><div><kbd>右键</kbd>探身瞄准</div><div><kbd>左键</kbd>射击或盲射</div><div><kbd>Q</kbd>换肩，高墙长按换边</div><div><kbd>E</kbd>绕角 / 转移 / 交互</div><div><kbd>F</kbd>急救</div><div><kbd>R</kbd>换弹</div><div><kbd>Shift</kbd>移动脱离</div><div><kbd>1 2 3</kbd>切换武器</div><div><kbd>V</kbd>翻越矮障碍</div><div><kbd>X</kbd>向移动方向闪避</div><div><kbd>Shift + 空格</kbd>冲刺滑入</div><div><kbd>按住左键</kbd>移向近墙端盲射</div></div>'
export const template=`
 <section class="r-intro">
   <div class="r-fog"></div>
   <div class="r-sheet">
    ${title}
    <div class="r-copy">
     <div class="r-kicker"><i></i> <b>B–07</b>　/　外港行动　　19.6</div>
     <h1>断讯泊位</h1>
     <div class="r-slug">SILENT BERTH <i></i> BAI XI PORT</div>
     <p>汐鹭号发出求救后失联。突破外港，夺回航行记录。<br><span class="r-brief-ways">左侧切断中继　 /　 中路引爆燃料　 /　 右侧启动吊机</span></p>
     ${rails}
    </div>
    <div class="r-kit">
     <div class="r-section"><b>行动配装</b><span>替换位置</span>${buttons('slot.0','主武器')}${buttons('slot.1','副武器')}</div>
     <div class="r-select">${options}</div>
     <div class="r-sidearm"><i>3</i>${gun('41')}<b>夜泊</b>　近身补枪 <span>备弹无限 · 空匣自动换弹</span></div>
    </div>
    <div class="r-bottom">
     <div class="r-heat"><strong>难度</strong>${heat}<span></span></div>
     <div class="r-start">${buttons('start','<span>部署行动</span><kbd>Enter</kbd>'+next,'r-gold')}${buttons('continue','继续检查点','r-gold')}</div>
     <small class="r-deploy">部署后鼠标直接转向　·　Esc 暂停并释放鼠标</small>
    </div>
   </div>
   <div class="r-model" hidden aria-label="拖动旋转模型，滚轮缩放"></div>
   <div class="r-dossier" hidden>
     ${title}
     <div class="r-profile"><div class="r-kicker"></div><h1></h1><div class="r-slug"></div><p></p></div>
     <div class="r-identify"><div><b></b><span></span></div><h3></h3><p></p></div>
     <div class="r-picker">${dossiers.map((o,i)=>buttons('profile.'+i,'<small>0'+(i+1)+'</small>'+o.label)).join('')}</div>
     <div class="r-return">${buttons('back','返回配装　Esc','r-gold')}${buttons('zoom','全身 / 近景','r-ghost')}</div>
   </div>
   <div class="r-topright">${buttons('study','动作训练　F9','r-text r-physical')}${buttons('drill','掩体练习　F7','r-text')}${buttons('intel','敌情档案　I','r-text')}${buttons('range','训练场　F3','r-text')}${buttons('city','自由漫游　Esc','r-text')}</div>
   <div class="r-sign"><em>01</em><div>青岚<small>QINGLAN</small></div></div>
 </section>
 <section class="r-summary"><div class="r-dialog">
   ${title}<div class="r-kicker"></div><h2></h2><p></p>
   <div class="r-result"></div>
   ${keys}
   <div class="r-check"></div>
   <div class="r-choice">${buttons('resume','继续战斗'+next,'r-gold')}${buttons('retry','从检查点重试'+next,'r-gold')}${buttons('start','再战一次'+next,'r-gold')}${buttons('brief','重选装备','r-ghost')}${returnCity}</div>
 </div></section>
 <div class="r-town">${buttons('brief','F6　断讯泊位')}</div>
`
export function makePanel({root,game,mouse,send,pref}){
 const {raid}=game,{state:q,game:progress}=raid
 const find=sel=>root.querySelector(sel),all=sel=>root.querySelectorAll(sel)
 const dossier=find('.r-dossier'),model=find('.r-model'),sign=find('.r-sign')
 let touch=null
 model.onpointerdown=e=>{touch={x:e.clientX,y:e.clientY,id:e.pointerId};model.setPointerCapture(e.pointerId)}
 model.onpointermove=e=>{
   if(!touch||e.pointerId!==touch.id)return
   raid.display.move((e.clientX-touch.x)*.0103)
   touch.x=e.clientX
 }
 model.onpointercancel=model.onpointerup=model.onlostpointercapture=()=>{touch=null}
 model.onwheel=e=>{e.preventDefault();raid.display.move(0,-.00195*e.deltaY)}
 const intro=find('.r-intro'),summary=find('.r-summary'),city=find('.r-town')
 const buttons=Array.from(all('.r-select button')),heats=Array.from(all('.r-heat button')),slots=Array.from(all('.r-section button'))
 const primary=find('.r-start [data-r=start]'),resume=find('.r-start [data-r=continue]')
 const sub=sel=>summary.querySelector(sel)
 const slot=id=>zoneTitles[{pier:0,shed:1,captain:2}[id]??0]
 let key=''
 root.addEventListener('click',e=>{
   const b=e.target.closest('[data-r]')
   if(!b||b.disabled||q.study)return
   // Simulation may advance before the next HUD draw. A stale overlay
   // must never consume a shot as a menu selection.
   if(intro.contains(b)&&q.mode!=='brief')return
   if(summary.contains(b)&&!['pause','win','fail','loading'].includes(q.mode))return
   if(city.contains(b)&&q.mode!=='off')return
   const id=b.dataset.r
   if(['start','retry','resume','continue','drill'].includes(id))mouse.capture(e)
   b.blur()
   if(id==='range'){send('raid.city');send('tps.trial')}
   else send('raid.'+id)
 })
 function draw(){
   const mode=q.mode
   const on=mode==='off'&&!game.tps.active&&game.a.status==='free'&&!game.zx.active&&!game.movingBetween&&!document.body.dataset.panel
   city.hidden=!on
   const stamp=[mode,english,q.ready,q.study,q.dossier,q.weapons.join(''),q.slot,q.difficulty,progress.epoch].join('|')
   if(key===stamp)return
   key=stamp
   redraw(mode)
   if(english){if(!intro.hidden)localize(intro);if(!summary.hidden)localize(summary)}
 }
 function redraw(mode){
   const pause=mode==='pause',win=mode==='win',fail=mode==='fail',brief=mode==='brief'
   intro.hidden=!brief||!!q.study
   summary.hidden=!(pause||win||fail||mode==='loading')
   if(brief){
     const profile=dossiers[q.dossier]
     find('.r-sheet').hidden=sign.hidden=!!profile
     find('.r-topright').hidden=!!profile
     dossier.hidden=model.hidden=!profile
     if(profile){
       const stats=archetypes[profile.rank],unit=raid.display.actor
       const system=unit?.kit?.radio||unit?.kit?.feed
       put(find('.r-profile h1'),profile.name)
       put(find('.r-profile .r-slug'),profile.en+'　/　'+profile.gun)
       put(find('.r-profile p'),profile.copy)
       put(find('.r-profile .r-kicker'),'断潮　/　敌情档案　　'+two(q.dossier+1))
       put(find('.r-identify b'),'生命　'+(unit?.maxHp??stats.health))
       put(find('.r-identify span'),'护甲　'+(unit?.maxArmor??stats.armor))
       put(find('.r-identify h3'),system?system.name+'　'+system.maxHp:profile.cue)
       put(find('.r-identify p'),profile.advice)
       all('.r-picker button').forEach((b,i)=>b.classList.toggle('current',i===q.dossier))
       return
     }
     for(const [i,b] of buttons.entries()){
       const index=q.weapons.indexOf(rifleIds[i])
       b.dataset.chosen=index<0?'':String(index+1)
       b.classList.toggle('selected',index>=0)
       b.classList.toggle('editing',index===q.slot)
       b.querySelector('b').textContent=index<0?'':index+1
       b.setAttribute('aria-pressed',String(index>=0))
     }
     heats.forEach((b,i)=>b.classList.toggle('current',i===q.difficulty))
     slots.forEach((b,i)=>b.classList.toggle('current',i===q.slot))
     find('.r-heat span').textContent=q.difficulty?'高压火力 · 更精准':'标准强敌 · 分段存档'
     primary.disabled=resume.disabled=find('[data-r=study]').disabled=find('[data-r=drill]').disabled=!q.ready
     const save=!!progress.run
     resume.hidden=!save
     primary.querySelector('span').textContent=!q.ready?'准备中…':save?'重新开始':'部署行动'
     primary.className=save?'r-ghost':'r-gold'
     primary.querySelector('kbd').hidden=save
     resume.textContent='继续 · '+slot(progress.checkpoint)+'　↵'
   }
   if(summary.hidden)return
   summary.dataset.state=mode
   const receipt=raid.operation.settlement
   const data=receipt?.metrics||progress.run?.metrics||{}
   const loc=zoneTitles[q.zone]
   sub('.r-kicker').textContent='B–07　 /　 '+(win?'完成报告　 DEBRIEF':pause?'行动暂停　 PAUSED':fail?'失去联络　 SIGNAL LOST':'正在部署　 DEPLOYING')
   sub('h2').textContent=q.practice?'掩体练习':win?'航线已恢复':pause?'断讯泊位':fail?'青岚倒地':'前往泊位'
   sub('p').textContent=q.practice?q.practice.station.label+'　 /　'+q.practice.station.hint:win?'原始记录已交还港务台。汐鹭号重新接入航道，船员全部平安。':pause?'当前目标　'+(progress.stage?.name||'')+'　 /　'+loc:fail?'来自'+raid.health.cause+'的伤害使你倒地。退回本段入口，重新寻找掩护。':'装备和小队正在就位。'
   const panel=sub('.r-result')
   panel.hidden=!win
   if(win){
    const row=(title,n)=>'<span><b>'+n+'</b>'+title+'</span>'
    panel.innerHTML=row('用时',duration(receipt.ticks))+row('击倒',data.kills||0)+row('头部命中',data.headshots||0)+row('命中率',Math.round((data.hits||0)*100/(data.shots||1))+'%')+row('战斗评分',receipt.score)
   }
   sub('.r-manual').hidden=!pause
   sub('.r-check').textContent=q.practice?'F7　切换练习点　 ·　 F8　动作检查　 ·　 不影响剧情存档':win?['行动积分　+'+receipt.paid,receipt.bonus?'无倒地奖励':'',receipt.record?'个人最佳':''].filter(Boolean).join('　/　'):
    (fail||pause)?'检查点　'+loc+'　·　'+duration(progress.run?.age??0)+'　·　'+difficulties[q.difficulty].name+(progress.persistence.mode==='saved'?'':'　·　本次会话有效'):''
   sub('[data-r=resume]').hidden=!pause
   sub('[data-r=retry]').hidden=!fail
   sub('[data-r=start]').hidden=!win
   sub('.r-choice').hidden=mode==='loading'
 }
 return {draw,city}
}
