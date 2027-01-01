import {g,s,t,view,$,img,btn,scene,base,heading,pad,sourceName,coinCount} from './origin.js'
import {I,stars} from './icons.js'

import {portCover} from './port-cover.js'
import {toy} from './terminal.js'

// All destinations use the public commands. The guide never moves the avatar itself.
function chapters(){
 return [
  [t('漫游','Explore'),[
   ['harbor','port',t('外港交锋','Outer Harbor'),'F6'],
   ['crew','hero',t('三人同行','Group photo'),'F8'],
   ['special:flowers','noon',g.game.bouquet?(g.game.holding?t('收起捧花','Put away'):t('拿出捧花','Bouquet')):t('茜庭花房','Florist'),'X'],
   ['special:tideFlight','sail',t('七区巡游','Seven wards'),'⇧ 6'],
   ['special:flight','current',t('全城航拍','Aerial tour'),'6'],
   ['special:bayView','tower',t('海湾全景','Bay panorama'),'I'],
   ['special:tideView','wheel',t('海面取景','Sea view'),''],
   ['board','parcel',t('城市委托','City jobs'),'F2'],
   ['style','luneDay',t('青岚衣装','Wardrobe'),'C'],
   ['controlPrefs','frames',t('操作指南','Controls'),'O']
  ]],
  [t('出行','Rides'),[
   ['special:bike','scooterMain',t('呼叫电摩','Call scooter'),'Q'],
   ['special:pickup','coupeMain',t('呼叫轿跑','Call coupé'),'J'],
   ['special:zx.call','zhuxiMain',t('召唤逐汐','Call Zhuxi'),'⇧ I'],
   ['special:bay','coupeRear',t('云海大道取车','Bay Avenue'),'B'],
   ['special:zx.trial0','zhuxiMain',t('逐汐试驾','Road trial'),''],
   ['special:zx.trial1','zhuxiRear',t('海湾试航','Bay trial'),''],
   ['special:zx.trial2','zhuxiAir',t('沿岸飞行','Coast flight'),''],
   ['weapon','hero',g.game.tps.active?t('收起武器','Stow weapon'):t('取出武器','Draw weapon'),t('中键','MMB')],
   ['range','tower',t('巡飞靶场','Drone range'),'F3'],
   ['air','sail',t('自由飞行','Free flight'),'G'],
   ['garage','scooterRear',t('载具图鉴','Garage'),'']
  ]],
  [t('地点','Places'),[
   ['map','chart',t('城市地图','City map'),'M'],
   ...[['sakura','杏花里','Xinghua Lane','5','day'],['summit','听风崖','Wind Cliff','1','sail'],['zenith','云顶','Cloud Peak','2','current'],['western','松岚台','Pine Terrace','3','night'],['plaza','塔底广场','Tower Plaza','4','tower'],['redarch','赤弦桥','Red Arch','7','frames'],['suspension','晴波桥','Sky Bridge','8','wheel'],['seaview','星港','Star Harbor','9','zhuxiRear'],['wingDeck','望潮露台','Tide Terrace','N','zhuxiAir']].map(([id,zh,en,k,shot])=>['special:goto.'+id,shot,t(zh,en),k]),
   ['special:quarters','noon',t('主题街区','Districts'),'K'],
   ['special:villages','current',t('半山别墅','Villas'),'0'],
   ['special:home','ride',t('橘子便利店','Convenience store'),'R']
  ]]
 ]
}
function exploreScreen(){
 const pages=chapters(),sel=s.chap||0
 return `<section class="full exploreDesk texture">${scene(base(),'dark')}${heading(t('城市导览','City guide'),'BAIXI / GUIDE','compass',coinCount()?`<b>${stars()} ${coinCount()}</b>`:'')}
 <div class="tourSheet enter">
  <div class="tourTabs">${pages.map(([name],i)=>btn('tabTour:'+i,`<span>${pad(i+1)}</span> ${name}`,'visitTab','',`aria-pressed="${sel===i}"`)).join('')}${btn('controlPrefs',I('key')+t('操作','Controls'),'tourKeys')}</div>
  <nav class="tourgrid">${pages[sel][1].map(([id,shot,caption,k],i)=>btn(id,`${shot==='port'?portCover():'<img src="'+img[shot]+'" alt="">'}<span>${caption}</span>${k?`<small>${k}</small>`:''}`,'tourpick',caption,`style="--entry:${i}"`)).join('')}</nav>
  <div class="tourAfter">${s.mission===0&&g.jobs.model.campaign.run?.clock?t('快传将取消本次配送加奖','Fast travel cancels your delivery bonus.'):sourceName()}</div>
 </div></section>`
}


export {exploreScreen}
