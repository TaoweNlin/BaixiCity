import {g,s,t,$,img,btn,keycap,scene,blueHour,pad,data,clockName,sourceName} from './origin.js'
import {I,stars,starLogo} from './icons.js'

// Atlas items occupy equal transparent cells. Each prop is a separate compositor layer.
const objects=['map','garage','air','camera','album','music','settings','style','board']
const tokens=['parcel','frames','current','relay']
const deskObjects=['console','display','sunny','diorama','cans','padKit','carMini','vinyl','medal']
function toy(id,cls=''){
 const isJob=tokens.includes(id),wide=isJob?2:3
 const isDesk=deskObjects.includes(id),i=(isJob?tokens:isDesk?deskObjects:objects).indexOf(id)
 if(i<0)return ''
 return `<i class="swatch3 ${cls} toy-${id}" aria-hidden="true" style="--span:${wide};--ix:${(i%wide)/(wide-1)*100}%;--iy:${Math.floor(i/wide)/(wide-1)*100}%;--atlas:url('${img[isJob?'taskKit':isDesk?'deskKit':'dockKit']}')"></i>`
}
function terminals(){
 return [
  ['board',t('城市委托','Jobs'),'F2','COMMISSION'],
  ['map',t('地图','Map'),'M','CITY MAP'],
  ['garage',t('出行','Rides'),'','GARAGE'],
  ['air',t('飞行','Flight'),'G','FLIGHT'],
  ['camera',t('相机','Camera'),'P','CAMERA'],
  ['album',t('相册','Album'),'','ALBUM'],
  ['music',t('音乐','Music'),'','MUSIC'],
  ['settings',t('设置','Settings'),'O','SYSTEM'],
  ['style',t('衣装','Style'),'C','WARDROBE']
 ]
}
const locationName=sourceName
const jewel=(kind='')=>`<i class="facet ${kind}"><i></i></i>`
const gleam=()=>`<i class="gloss"></i>`
const starsFX=()=>`<i class="lightsFX" aria-hidden="true">${[0,1,2,3].map(j=>`<i style="--l:${j}">${stars()}</i>`).join('')}</i>`
const capBtn=(cmd,icon,desc,k='')=>btn(cmd,`<span>${I(icon)}</span>${keycap(k)}`,'navcap',desc)
function clockSwitch(){
 const night=blueHour()
 return btn('time',`<i class="skyDial"><i>${I(night?'moon':'sun')}</i><i class="skyMist"></i></i><time>${clockName()}</time>`,'skyClock',night?t('切换至晴昼','Daylight'):t('切换至蓝调时刻','Blue hour'),`aria-pressed="${night}"`)
}
const coinMeter=()=>btn('records',`${jewel('currency')}<b>${s.points}</b>${I('right')}`,'coins3',t('城市积分 · 委托记录','City points · Job record'))
const fanLight=()=>`<svg aria-hidden="true" class="lumen" viewBox="0 0 820 810" fill="none">
 <defs><linearGradient id="au2" x2="1" y2=".4"><stop stop-color="#80faff" stop-opacity="0"/><stop offset=".33" stop-color="#6bedff"/><stop offset=".69" stop-color="#b9f6ff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
 <g stroke="url(#au2)"><path d="M2 420C60 351 145 143 451 63Q643 8 765 140" stroke-width="1.25"/><path d="M30 546C107 729 554 747 749 460" stroke-width="1.6"/>
 <path stroke-width="2" opacity=".71" stroke-dasharray="2 12" d="M7 409Q78 128 490 13M114 645C245 772 628 712 799 426" />
 <path class="streak" d="M10 370C232 -52 582 5 692 92" stroke-width="3" stroke-linecap="round" stroke-dasharray="76 783"/></g>
 </svg>`
function subDecor(id){
 if(id==='map')return `<svg class="subDecor" viewBox="0 0 286 167" preserveAspectRatio="none" aria-hidden="true">
 <g stroke="#007c9a" fill="none" transform="rotate(-14 110 74)">
  <path stroke-width="3" d="M-55 55H154V162M83 -33v123H266M4 8H128V44H180V-12M3 136H82V89H-25"/>
  <path stroke-width="1.4" d="M26 4V91L53 109V169M42 7V47H61V7H81M32 65H71V87H32ZM99 56V25H132M83 125H171V107H268M179 18H279M206 -23V139"/>
 </g><path d="M-24 86C54 35 153 164 226 48" stroke="#fff" stroke-width="6" fill="none" stroke-dasharray="3 12" stroke-linecap="round"/></svg>`
 if(id==='garage')return `<svg class="subDecor" viewBox="0 0 260 170" preserveAspectRatio="none" aria-hidden="true"><path fill="#fff" d="M10 101 193 0H247L53 94ZM63 111 260 22V44ZM90 135 260 79V91Z"/><path d="M-12 33 119 0M86 154 266 110" stroke="#8b3c1a" stroke-width="5" stroke-dasharray="9 4"/></svg>`
 return `<svg class="subDecor" viewBox="0 0 210 170" preserveAspectRatio="none" aria-hidden="true"><g stroke="#eefbff" stroke-width="4" fill="none" transform="rotate(-26 105 85)"><ellipse cx="107" cy="70" rx="105" ry="39"/><ellipse cx="110" cy="70" rx="98" ry="56" stroke-width="2" stroke-dasharray="6 7"/><path d="M-20 78H122L107 69 91 78" stroke-width="6"/></g></svg>`
}
function featured(q){
 const live=s.mission===q.i,locked=q.locked
 const lab=live?t('进行中','ACTIVE'):locked?t('待解锁','LOCKED'):q.complete?t('再度委托','REPLAY'):t('今日委托','SPOTLIGHT')
 return `<div class="featureContents ${q.id}">
  <span class="headliner"><i>${I(live?'pin':locked?'lock':'job')}</i>${lab}</span><span class="dailyNumber">${pad(q.i+1)} <i style="--page:${25*(q.i+1)}%"></i> 04</span>
  <span class="headlineText"><strong>${q.name}</strong><span>${I('pin')}${q.place}<i></i>${q.place===q.kind?t('委托','Job'):q.kind}</span></span>
  <span class="propLift">${toy(q.id)}</span>
  <span class="foldNext">${I('forward')}</span>
 </div>`
}
function spotlight(){
 const q=data()[s.feature]
 return `<div class="spotlight flyIn" style="--ord:1">
  <i class="spareCard"></i>
  ${btn('board',`<span class="hull">
    <span class="heroSkin"><i class="featurePaper" style="--art:url('${img[q.id]}')"></i><i class="fiber"></i>${bayLine()}${gleam()}</span>
    ${featured(q)}${keycap('F2')}${starsFX()}
   </span>`,'featureHit depthHit',t('打开城市委托','Open commissions'))}
  <nav class="featuredTabs" aria-label="${t('切换封面','Feature selection')}">${data().map((q,i)=>btn('showjob:'+i,`<i></i>`,'pip'+(i===s.feature?' currentPip':''),q.name,`aria-pressed="${i===s.feature}"`)).join('')}</nav>
 </div>`
}
function launcher(item,i){
 const [id,name,key,code]=item
 return `<div class="launchBox node-${id} flyIn" style="--ord:${i+1}">
 ${btn(id,`<span class="hull">
 <span class="chunk"><span class="chunkTop"><i class="printLayer">${subDecor(id)}</i>${gleam()}<em>${code}</em></span></span>
 <span class="propLift">${toy(id)}</span>
 <span class="trackLabel">${pad(i)}</span><span class="chunkLabel">${name}${keycap(key)}</span>
 ${starsFX()}</span>`,'depthHit launchTile',name+(key?' · '+key:''))}
 </div>`
}
function dialTile(item,i){
 const [id,name,key]=item
 return `<div class="dialseat node-${id} flyIn" style="--ord:${i+1}">
 ${btn(id,`<span class="hull"><i class="grounding"></i><span class="propLift">${toy(id)}</span><span class="quickLabel">${name}${keycap(key)}</span>${id==='music'&&s.spin?`<i class="onAir"><i></i><i></i><i></i></i>`:''}${id==='album'&&s.marks.length?`<i class="photoBadge">${s.marks.length}</i>`:''}</span>`,'depthHit quickTile',name+(key?' · '+key:''))}
 </div>`
}
function compassCap(){
 return `<svg class="compCap" aria-hidden="true" viewBox="0 0 48 48">
 <circle cx="24" cy="24" r="20.5" stroke="currentColor" stroke-width="2" fill="none" opacity=".6"/>
 <path d="M24 1V8M24 40V47M1 24H8M40 24H47" stroke="currentColor" stroke-width="2.3"/>
 <g fill="currentColor" transform="rotate(45 24 24)"><rect x="12" y="12" width="10" height="10" rx="3"/><rect x="26" y="12" width="10" height="10" rx="3"/><rect x="12" y="26" width="10" height="10" rx="3"/><rect x="26" y="26" width="10" height="10" rx="3"/></g></svg>`
}
function titleScreen(){
 const labels=terminals(),night=blueHour()
 return `<section class="full launchpad ${night?'ldNight':'ldDay'} ${g.look.grade==='gold'?'ldGold':''}">
  ${scene(night?'hero':'noon')}
  <div class="padaura"></div>
  <div class="badgeCity">${starLogo()}<span><b>${t('白汐市','BAIXI')}</b><small>BAIXI CITY</small></span></div>
  <div class="utilityRow">
   ${clockSwitch()}${coinMeter()}
   ${btn('lang',s.cn?'EN':'中','langKey',t('Switch to English','切换至中文'))}
   ${capBtn('continue','close',t('收起菜单','Close menu'),'Esc')}
  </div>
  <div class="identityTab flyIn" style="--ord:2">
   ${btn('style',`<span class="identityPlate"><span class="portraitLabel"><span>${t('青岚','Qinglan')}${stars()}</span><small>${I('pin')}${locationName()}</small></span>
    <span class="closetTag">${toy('style')}<b>${t('衣装','Style')}</b>${keycap('C')}</span></span>`,'closetButton',t('衣装图鉴 · C','Wardrobe · C'))}
  </div>
  <div class="dashboard">
    <div class="fieldAura">${fanLight()}<b></b></div>
    ${spotlight()}
    ${labels.slice(1,4).map((a,i)=>launcher(a,i+1)).join('')}
    ${labels.slice(4,8).map((a,i)=>dialTile(a,i+4)).join('')}
    <div class="takeoff flyIn" style="--ord:8">
     ${btn('overview',compassCap()+'<b>'+t('全部功能','All apps')+'</b>'+keycap('R'),'toAll')}
     ${btn('continue',`<span>${t('继续漫游','Continue')}</span><i>${I('forward')}</i>${gleam()}`,'primaryhome enterCity')}
    </div>
  </div>
  <nav class="sampleAccess">
   ${btn('explore',I('compass')+t('城市导览','Explore')+keycap('F1'),'sampleAction')}
   ${btn('crew',I('user')+t('三人同行','Group photo')+keycap('F8'),'sampleAction')}
   ${btn('controlPrefs',I('key')+t('操作指南','Controls'),'sampleAction')}
  </nav>
 </section>`
}


// A separate, shallow silhouette behind the cover. Unlike the larger object this layer stays flat.
function bayLine(){
 return `<svg viewBox="0 0 500 162" class="bayLine" aria-hidden="true" fill="none" preserveAspectRatio="none">
 <defs>
  <linearGradient x2=".04" y2="1" id="harborSky"><stop stop-color="#ffc17d"/><stop offset="1" stop-color="#ff9057"/></linearGradient>
  <linearGradient x2="1" y2="0" id="seaThru"><stop stop-color="#fffbd8" stop-opacity="0"/><stop offset=".76" stop-color="#fffdf0"/></linearGradient>
 </defs>
 <circle cx="298" cy="78" r="42" fill="url(#harborSky)"/>
 <path d="M144 117h98v-10h14v-5h10v5h5V92h6v20h9V94h8v-6h9v17h14v-4h22v21H144Z" fill="#9590b3" opacity=".53"/>
 <path d="M216 118Q258 111 311 115L349 111 436 120 426 154H96L162 137Z" fill="#54b0b5" opacity=".45"/>
 <path d="M219 111Q261 110 306 122Q325 129 342 126L340 137Q302 133 239 143T113 163" stroke="#d3f9df" stroke-width="1.8"/>
 <path d="M222 136Q263 123 306 127T431 114M200 145Q286 132 341 146" stroke="url(#seaThru)" stroke-width="2.6"/>
 <path d="M244 103 324 103M237 94 281 94M277 84H324M306 79H367" stroke="#ffeed4" stroke-width="1.7" opacity=".92"/>
 <g fill="#d26c45">
 <path fill-rule="evenodd" d="M303 117H310L306 75H304L303 117ZM320 117H316L310 75H312L320 117Z"/><path d="M300 79H315V82H300ZM303 109H316V112H303ZM300 84H315V86H300Z"/>
 </g>
 <path d="M237 118Q281 112 350 92" stroke="#ca684b" stroke-width="2"/>
 <path d="M234 117Q292 107 304 77Q312 95 346 90" stroke="#a66f61" stroke-width="1.1"/>
 <path d="M257 111V118M270 106V116M281 102V111M291 94V109M298 86V106" stroke="#a96951" stroke-width=".8"/>
 <path d="M229 53Q237 49 242 55Q242 48 254 43M261 29Q268 27 272 31Q275 26 283 25" stroke="#945934" stroke-width="1.6" stroke-linecap="round"/>
 </svg>`
}


export {toy,tokens,terminals,jewel,gleam,starsFX,coinMeter,featured,titleScreen}
