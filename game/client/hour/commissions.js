import {g,s,t,stage,$,img,escapeHTML,btn,keycap,strip,scene,base,back,heading,mainBtn,outline,pad,data} from './origin.js'
import {I,stars,starLogo} from './icons.js'

import {toy,jewel,coinMeter,gleam} from './terminal.js'
import {recordText,statusText,bonusText,time} from '../../contracts/panels.js'
import {locations,subjects} from '../../contracts/catalog.js'
import {label} from '../../contracts/navigation.js'

// A separate badge keeps the port's own ledger out of the four job slots.
function harborBadge(){
 const resume=!!g.game.raid.game.run
 const title=resume?t('继续外港','Resume ops'):t('外港交锋','Outer Harbor')
 return btn('harbor',`<svg aria-hidden="true" viewBox="0 0 58 42">
    <path fill="#ffba53" d="M10 22a16 16 0 1 1 32 2L35 31H12Z"/>
    <path fill="none" stroke="#ffe4b2" d="M4 24Q9 2 29 3M29 1l8 3"/>
    <path fill="#133654" d="M4 24h43l-8 8H15l-5-2ZM15 15h8v8h-8zm3-4h2v5h-2zm7 8h8v4h-8z"/>
    <path fill="#f6faff" d="M38 9h4l3 17h-3l-2-11-2 11h-3zm-10 3L52 4v3l-24 8Zm-1 1h2v6h-2z"/>
    <path fill="none" stroke="#8cf7ea" stroke-width="2" d="M2 33h14l4 2h19l8-4h7M16 39h17l3-1h5"/>
  </svg><span><small>B–07 <i></i> ${t('特别行动','SPECIAL OPS')}</small><b>${title}</b></span>${keycap('F6')}${gleam()}`,'portTag',title)
}
function boardScreen(){
 const jobs=data(),q=jobs[s.select],live=s.mission===s.select
 const reward=q.complete?q.replay:q.first, status=live?t('进行中','Active'):q.complete?t('已完成','Complete'):q.locked?t('未解锁','Locked'):t('可接取','Open')

 const control=q.locked?mainBtn('pick:0',t('先看配送委托','See delivery'),'next','Enter'):live?
    outline('abandon',t('放弃','Abandon'),'exit')+outline('retry',t('回到检查点','Retry'),'rewind')+mainBtn('resume',t('返回任务','Resume'),'next','Enter')
    :s.mission>=0?g.game.inScene?mainBtn('pick:'+s.mission,t('查看当前挑战','Current job'),'relay'):mainBtn('switch',t('切换委托','Switch commission'),'next','Enter'):
      outline('local',t('原地接取','Accept here'),'pin')+mainBtn('travel',q.id==='parcel'&&g.jobs.model.atDesk()?t('当面接单','Speak to Cheng'):t('接取并前往','Accept & travel'),'next','Enter')
 return `<section class="full campaign ${q.id}" style="--jobColor:${['#ffd597','#ffb5c4','#98fff4','#c0b6ff'][q.i]}">
 <div class="campaignArt"><img src="${img[q.id]}" alt=""><div></div></div>
 <div class="storyShade"></div>
 ${heading(t('城市委托','<b class="jobsWide">Commissions</b><b class="jobsShort">Jobs</b>'),s.cn?'CITY JOBS':'BAIXI / JOBS','job',harborBadge()+coinMeter())}
 <article class="storyText">
   <div class="storySource">
    <span class="issueCode"><b>${pad(q.i+1)}</b><i></i>${q.kind}</span>
    <span class="jobStatus">${I(q.locked?'lock':live?'pin':q.complete?'check':'job')}${status}</span>
   </div>
   <h1>${q.name}</h1>
   <div class="authorNote">${I('user')}${q.who}</div>
   <p class="storyPitch">${q.pitch}</p>
   <div class="scoreboard">
    <span>${jewel('baseGem')}<b>${q.complete?t('重玩','Replay'):t('首次','First')}</b><strong>${reward}</strong></span>
    <span class="extraBox">${q.locked?I('lock'):`${stars()}<b>${t('加奖','Bonus')}</b>`} <strong>${q.locked?t('解锁条件','Unlock'):'+'+q.bonus}</strong></span>
   </div>
   <p class="ruleLine">${q.locked?t('完成「末班前的样书」即可解锁，不要求加奖。','Finish The Last Ferry. No bonus required.'):q.rule}</p>
   <div class="actionsJob ${live?'activeRun':''}">${control}</div>
 </article>
 <aside class="storyStamp">${I('pin')}<span><b>${q.place}</b><em>${q.code}</em></span></aside>
 <nav class="storyTray" aria-label="${t('选择委托','Select commission')}">
   ${jobs.map((a,i)=>btn('pick:'+i,`<span class="tabHull">
      <i class="tabBack"><i style="background-image:url('${img[a.id]}')"></i>${gleam()}</i>
      <span class="tabCopy"><small>${pad(i+1)}　${a.kind}</small><strong>${a.name}</strong></span>
      <i class="tabToy">${toy(a.id)}</i>
      ${a.locked||s.mission===i||a.complete?`<u>${I(a.locked?'lock':s.mission===i?'pin':'check')}</u>`:''}
      <i class="tabHighlight"></i></span>`,
    'storyTab st-'+a.id+(q.i===i?' selected':'')+(a.locked?' locked':''),a.name,`aria-pressed="${q.i===i}"`)).join('')}
 </nav>
 ${btn('records',toy('medal')+t('委托记录','Records')+`<b>${s.done.length} / 4</b>`,'recordKey')}
 <div class="archiveOps">${btn('saveDesk',I('save')+t('存档','Save file'),'dataDisk')}${q.id==='frames'&&(live||s.marks.length)?btn('subjects',I('photo')+t('取景点','Subjects'),'dataDisk'):''}</div>
 <div class="trayHelp">${s.touch?t('滑动切换','Swipe to browse'):keycap('←')+keycap('→')+t('选择委托','Browse jobs')}</div>
 </section>`
}
function talkScreen(){
 return `<div class="dialogue full"><div class="cinema"></div>
 <div class="dialoguebox enter">
  <div class="captionstrip">${I('book')}<b>${t('阿澄','Cheng')}</b><em>${t('晴海书房','Qinghai Books')}</em></div>
  <p>${t('今晚的末班船快开了。能帮我把这捆样书送到白浪客运站吗？阿航在','The last ferry is leaving soon. Could you take these books to Whitewater Terminal? Look for Hang outside ')}<strong>${t(' 02 到达厅',' Arrivals 02')}</strong>${t('门外，认准他的橙色行李箱。','. He has an orange suitcase.')}</p>
  <div class="dialogactions">${outline('back',t('稍后再来','Maybe later'),'','Esc')}${mainBtn('agree',t('答应帮忙','I’ll do it'),'parcel','E')}</div>
 </div></div>`
}
function resultScreen(){
 const rec=s.receipt
 const q=data().find(o=>o.id===rec.id)
 const earned=rec.paid,extra=rec.bonus?rec.paid-(rec.first?q.first:q.replay):0
 const summary=[t('样书已送达','Books delivered'),t('编辑部已收稿','Submitted'),t('冲线成功','Finish!'),t('转运完成','Dispatch complete')]
 const details=bonusText(q.id,rec)+((q.i>1)?'　'+time(rec.ticks,true)+(rec.record?t(' · 新纪录',' · Best'):''):'')
 return `<div class="receipt full texture">
 <div class="confetti">${Array.from({length:24},(_,i)=>`<i style="--i:${i};left:${i*33.21%99}%;top:${i*19.3%98}%;transform:rotate(${i*37}deg)"></i>`).join('')}</div>
 <div class="receiptBody enter">
 <div class="billtop">${starLogo()}<span>${t('城市委托','CITY JOBS')}　 /　 ${q.code}</span>${I('check')}</div>
 <div class="billsheet">
 <figure><img alt="" src="${img[q.id]}"></figure>
 <div class="summary"><div>
 <div class="kicker">${q.name}</div>
 <h1>${summary[q.i]}</h1>
 <p>${details}</p></div><span class="finishStar">${toy('medal')}</span></div>
 <div class="sums"><div><span>${rec.first===false?t('重复奖励','Replay'):t('首次奖励','First clear')}</span><b>+ ${earned-extra}</b></div><div><span>${t('加奖','Bonus')}</span><b>${extra?'+ '+extra:t('未达成','Not earned')}</b></div><strong>${jewel('earnedGem')}+ ${earned}</strong></div>
 ${q.i===0&&rec.first!==false?`<div class="unlocked">${I('relay')}${t('新委托开放　潮汐分拣线','Unlocked · Tide Dispatch')}</div>`:''}
 <div class="billActions">${outline('more',t('查看委托','All jobs'),'job')}${outline('again',t('再来一次','Replay'),'rewind')}${q.id==='frames'?outline('subjects',t('相册','Album'),'photo'):''}${mainBtn('finish',t('继续漫游','Continue'),'next','Enter')}</div>
 </div></div></div>`
}


function readyScreen(){
 const q=data()[s.mission],air=s.mission===2
 const rules=air?[['clock','90 s'],['current',t('10 道风环','10 gates')],['star',t('5 次环心','5 centres')]]:[['clock','75 s'],['relay',t('3 台终端','3 scanners')],['clock',t('罚时 3 s','+3 s error')]]
 return `<div class="full startLine ${air?'sky':'sort'}">${scene(q.id)}
 <section class="startBrief enter">
  <div class="briefTop">${I(q.id)} ${q.place}</div><h1>${q.name}</h1>
  <p>${air?t('沿海湾正向穿过每一道风环。偏航时，先找到下一环的旗标。','Fly through each gate from the front. Follow the flag if you drift.'):t('按本次运单顺序扫描终端，再穿过出货闸门。跳过红色扫描线。','Scan the terminals in the order on your waybill. Jump over the red beam and reach the exit.')}</p>
  <div class="briefStats">${rules.map(([ic,n])=>`<span>${I(ic)}<b>${n}</b></span>`).join('')}</div>
  <p class="briefNote">${I('info')}${air?t('起飞开始计时。35 秒内命中 5 个环心并完成可加奖。','Time starts at launch. Finish within 35 s with five centred passes for a bonus.'):t('进仓开始计时。26 秒内零失误完成可加奖。','Time starts on entry. Clear without errors in 26 s for a bonus.')}</p>
  <div class="briefActions">${outline('back',t('稍后','Later'),'','Esc')}${mainBtn('startRun',air?t('起飞','Take off'):t('进入转运仓','Enter depot'),air?'lift':'relay','E')}</div>
 </section></div>`
}


function albumScreen(){
 const shots=s.marks
 return `<div class="albumview texture full">${scene(base(),'dark')}${heading(t('相册','Photos'),t('白汐市','BAIXI'),'photo')}
  ${shots.length?`<div class="photowall">${shots.map((q,n)=>btn('openImage:'+n,`<img alt="" src="${q.thumb||img[q.src]}"><span><small>${pad(n+1)}</small> ${escapeHTML(s.cn?q.zh:q.en)}</span>`,'thumb')).join('')}</div>`:
  `<div class="emptyset enter">${toy('album')}<h2>${t('还没有拍摄记录','No photos yet')}</h2><p>${t('在取景界面按下快门，保存本次漫游中的照片。','Take a picture to see it here.')}</p>${mainBtn('camera',t('打开相机','Open camera'),'frames','P')}</div>`}
  </div>`
}


function messages(){
 const q=data()[s.select],labels={
  switch:[t('切换到「'+q.name+'」？','Switch to '+q.name+'?'),t('当前委托将放弃，已获得的积分保留。','Your active job will end. Earned points stay with you.'),t('切换并前往','Switch & travel'),'swapNow'],
  abandon:[t('放弃本次委托？','Abandon this job?'),t('本次未完成的步骤和计时将被清除，已获得的积分不变。','This run will end. Previous rewards are safe.'),t('放弃委托','Abandon'),'leaveNow'],
  leaveAir:[t('结束这次竞速？','Leave the race?'),t('退出后再次接取将从海堤起点重新开始。','Your next attempt starts on the seawall.'),t('结束挑战','Leave race'),'leaveNow'],
  reset:[t('恢复默认设置？','Restore defaults?'),t('还原画面、声音与操作偏好，保留语言、衣装和委托存档。','Reset display, audio and control preferences. Your language, outfit and saved jobs stay unchanged.'),t('确认恢复','Reset'),'resetNow'],
  retry:[t('回到上个检查点？','Retry from checkpoint?'),t('回到安全位置，计时挑战将从起点重开。','Return to safety. Timed trials will restart from the beginning.'),t('返回检查点','Retry'),'retryNow'],
  replace:g.jobs.model.importPort?[t('载入外港进度？','Load Outer Harbor save?'),t('替换外港检查点、战斗记录和随档配装，保留城市委托与相册。','Replaces the harbor checkpoint, records and saved loadout. City jobs and photos stay intact.'),t('确认导入','Import'),'replaceNow']:[t('导入这份存档？','Import this save?'),t('本机的委托、委托相册和积分会被替换。城市设置保持不变。','Replace local jobs, commission photos and points. City settings will be kept.'),t('确认导入','Import'),'replaceNow'],
  fail:[t('时间到了','Time is up'),t('本次未计入成绩，可以从起点重新挑战。','No result recorded. Retry from the start.'),t('重新挑战','Retry'),'retryNow']
 }
 return labels
}

function synchronizeAlbum(){
 const book=g.jobs.model.campaign
 for(const key of Object.keys(img))if(key.startsWith('capture-'))delete img[key]
 const photographs=subjects.flatMap(id=>{
   if(!book.album[id])return []
   const key='capture-'+id
   img[key]=book.album[id]
   return [{src:key,zh:locations[id].name[0],en:locations[id].name[1],format:book.album[id].startsWith('data:image/webp')?'webp':book.album[id].startsWith('data:image/png')?'png':'jpg',id}]
 })
 s.marks=[...g.studio.pictures,...photographs]
 for(const shot of g.studio.pictures)img[shot.src]=shot.url
}
const modalExit=()=>btn('dismiss',I('close'),'round',t('返回','Back'))
function modalContents(mode){
 const {campaign:c,nav,sim}=g.jobs.model
 if(mode==='image'){
    const m=s.marks[s.inspect]
    const name=escapeHTML(s.cn?m.zh:m.en)
    return `<div class="showshot enter"><img src="${img[m.src]}" alt="${name}">${modalExit()}<b>${name}</b>
     <a class="saveFrame" href="${img[m.src]}" download="Baixi-${m.id||s.inspect+1}.${m.format||'jpg'}">${I('save')} ${t('保存图片','Save image')}</a></div>`
 }
 if(mode==='portDesk'){
   const {game:q,state:r}=g.game.raid
   const phase=({pier:0,shed:1,captain:2})[q.checkpoint],stats=q.records.pier071
   const names=s.cn?['外港装卸区','封锁转运仓','汐鹭号泊位']:['Loading yard','Locked depot','Egret berth']
   const row=(title,value)=>`<div class="recordrow">${I('check')}<strong>${title}</strong><span>${value}</span></div>`
   return `<div class="panelbody recordbody enter"><div class="tourheader">${strip(t('外港行动','Outer Harbor'),'B–07','job')}${modalExit()}</div>
   <p class="earnings">${stars()} ${t('行动积分','Field points')}　${q.points}</p>
   ${row(t('检查点','Checkpoint'),names[phase]||t('未部署','Standby'))}
   ${row(t('通关次数','Clears'),stats?.clears||0)}
   ${row(t('最佳评分','Best score'),stats?.best?.score??'—')}
   ${row(t('行动配装','Loadout'),r.weapons.map(id=>'QL '+id).join(' · '))}
   <p class="saveState">${I('save')}${statusText(q)}</p>
   <div class="recordActions dualSave">${btn('saveDesk',I('back')+t('城市委托','City jobs'),'deskLink')}${outline('importPort',t('导入存档','Import save'),'save')}${mainBtn('exportPort',t('导出存档','Export save'),'next')}</div></div>`
 }
 if(mode==='records'||mode==='saveDesk'){
   return `<div class="panelbody recordbody enter"><div class="tourheader">${strip(t('委托记录','Job record'),'LOCAL','job')}${modalExit()}</div>
   <p class="earnings">${stars()} ${t('城市积分','City points')}　${c.points}</p>
   ${data().map(q=>`<div class="recordrow">${I(q.id)}<strong>${q.name}</strong><span>${q.i===s.mission?t('进行中','Active'):recordText(c,q.id)}</span></div>`).join('')}
   <p class="saveState">${I('save')}${statusText(c)}</p>
   <div class="recordActions dualSave">${g.state.panel==='jobs'&&g.jobs.getPage()==='board'?btn('portDesk',t('外港行动','Harbor')+I('next'),'deskLink')+outline('import',t('导入存档','Import save'),'save')+mainBtn('export',t('导出存档','Export save'),'next'):mainBtn('board',t('管理委托与存档','Jobs and saves'),'job')}</div></div>`
 }
 if(mode==='subjects'){
   const live=c.run?.id==='frames'&&c.stage?.id==='shoot'
   return `<div class="panelbody recordbody enter"><div class="tourheader">${strip(t('取景记录','Landmarks'),'PHOTO','frames')}${modalExit()}</div>
    ${subjects.map((id,n)=>{
      const score=c.run?.id==='frames'?c.run.metrics['shot.'+id]:undefined
      const picture=s.marks.findIndex(x=>x.id===id)
      const name=label(locations[id].name).split(' · ').pop()
      return `<div class="markEntry"><img src="${c.album[id]||img[['fair','tower','wheel'][n]]}" alt=""><strong>${name}<small>${score!=null?score+t(' 分',' pts'):live&&nav.pin===id?t('追踪中','Tracked'):''}</small></strong>
       ${picture>=0?btn('openImage:'+picture,I('photo'),'outline',t('查看照片','View')):''}
       ${live&&score==null?outline('trackPlace:'+id,t('追踪','Track'),'pin'):''}
      </div>`
    }).join('')}
   </div>`
 }
 const [title,body,cmd,doit]=messages()[mode]
 const reason=mode==='fail'?(s.mission===2?t('已穿过 ','Passed ')+(locations[c.stage?.id]?.index||0)+' / 10　':t('扫描失误 ','Mistakes ')+(c.run?.metrics?.errors||0)+'　'):''
 return `<div class="panelbody confirm enter"><div class="confirmMark">${I(mode==='fail'?'clock':'info')}</div><h2>${title}</h2><p>${reason}${body}</p><div>${outline(mode==='fail'?'leaveNow':'dismiss',mode==='fail'?t('退出','Exit'):t('取消','Cancel'),'','Esc')}${mode==='leaveAir'?outline('landOnly',t('仅降落','Land'),'root'):''}${btn(doit,cmd,mode==='fail'?'mainbtn':'warningBtn')}</div></div>`
}


export {synchronizeAlbum,modalContents,boardScreen,readyScreen,resultScreen,talkScreen,albumScreen}
