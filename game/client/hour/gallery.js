import {g,s,t,view,$,all,img,btn,keycap,scene,heading,mainBtn,outline,pad} from './origin.js'
import {I,stars} from './icons.js'

const looks=()=>[
 ['relay',t('逐光先遣','Daybreak'),t('短风衣 · 竞速鞋','Cropped jacket · Race shoes'),'#ff9338','#fff9ec','#1b3769'],
 ['tide',t('潮汐机务','Tide Crew'),t('偏襟工装 · 海浪侧帘','Work suit · Wave panels'),'#ffb329','#206576','#e9c8a2'],
 ['lune',t('月汐礼装','Moon Tide'),t('珠链薄纱 · 贝壳银靴','Pearl veil · Silver boots'),'#7ceffe','#353861','#dfecff'],
 ['festival',t('醒狮庆典','Lion Dance'),t('醒狮肩饰 · 云锦铃结','Lion mantle · Brocade bells'),'#eb4244','#fff4e5','#f7bf58'],
 ['echo',t('夜航电台','Night Radio'),t('唱片侧旗 · 荧光系带靴','Vinyl accents · Neon laces'),'#ae66f6','#292435','#d8fc05']
]
const motors=()=>[
 ['scooter','motor',t('城市电摩','E-scooter'),t('街巷通勤','City commute'),t('穿过杏花里的小街。配送任务中，骑行满 100 米可达成一项加奖条件。','Weave through Xinghua. Ride for 100 m to meet one delivery bonus condition.'),'Q'],
 ['coupe','car',t('双门轿跑','Sports coupé'),t('滨海公路','Seaside drive'),t('轿跑会停在附近的安全车位。到驾驶侧上车后，可以开启巡航。','The coupé parks in a nearby clear space. Enter on the driver’s side to start cruising.'),'J'],
 ['zhuxi','wind',t('逐汐','Zhuxi'),t('陆地 · 水面 · 空中','Road · Sea · Sky'),t('一台能在街道、海面和空中切换的载具。切换机位可以查看三种形态。','Travel across the streets and bay. Switch the view to see all three modes.'),'Shift + I']
]
function galleryScreen(){
 const garage=s.screen==='garage'
 const index=garage?s.auto:s.look
 const catalog=garage?motors():looks(),item=catalog[index]
 const id=item[0],name=item[garage?2:1],notes=item[garage?3:2]
 const bg=garage?id+(id==='zhuxi'&&s.rear===2?'Air':s.rear?'Rear':'Main'):id+(s.rear?'Back':'Day')
 const accent=garage?['#86ffe8','#ffac94','#ffdc89'][index]:item[3]
 const content=garage?t('出行','Travel'):t('衣装图鉴','Wardrobe')
 const chosen=garage?s.autoMark===index:s.savedLook===index
 const choices=garage?
  `<div class="lineup">${catalog.map(([mid,icon,text,desc,,key],i)=>btn('auto:'+i,`<i class="miniGarage"><img src="${img[mid+'Main']}" alt=""></i><span><b>${text}</b><small>${desc}</small></span>${keycap(key)}`,'machine '+(i===index?'chosen':''),text,`aria-pressed="${index===i}"`)).join('')}</div>`:
  `<div class="lookstrip">${catalog.map(([sid,text,,a,b,c],i)=>btn('outfit:'+i,`<i class="sampleCut" style="--a:${a};--b:${b};--c:${c}"><img src="${img[sid+'Day']}" alt=""><u></u></i><span>${pad(i+1)}</span>`,'lookitem '+(i===index?'chosen':''),text,`aria-pressed="${i===index}"`)).join('')}</div>`
 return `<div class="full stylebook ${garage?'motorbook':'styleonly'} ${s.inspectMode?'showFull':''}" style="--accent:${accent}">
  ${scene(bg)}
  <div class="focusFade"></div>
  ${heading(content,garage?'BAIXI / GARAGE':'QINGLAN / STYLE',garage?'car':'coat')}
  <section class="showpiece enter">
    <div class="modelnum">${stars()} ${pad(index+1)} <i></i> ${pad(catalog.length)}</div>
    <h1>${name}</h1><h3>${notes}</h3>
    ${choices}
    ${garage?`<p>${item[4]}</p>`:''}
    <div class="lookacts">
     ${garage?mainBtn('callVehicle',index===0?t(s.ride?'下车':'呼叫电摩',s.ride?'Dismount':'Call scooter'):index===1?t('呼叫轿跑','Call coupé'):g.game.zx.active?t('离开逐汐','Dismount'):t('召唤逐汐','Call Zhuxi'),item[1],item[5]):
      btn('favorite',I(chosen?'check':'coat')+`<b>${chosen?t('已穿戴','Equipped'):t('换上衣装','Equip')}</b>`,'mainbtn',name,`aria-pressed="${chosen}"`)}
     ${garage?btn('favorite',I(chosen?'check':'star')+`<b>${chosen?t('首选','Preferred'):t('设为首选','Prefer')}</b>`,'outline','',`aria-pressed="${chosen}"`):''}
     ${btn('galleryView',I('eye')+`<b>${t('全屏看','Inspect')}</b>`,'outline')}
    </div>
  </section>
  <div class="anglepick">${btn('angle',I('rotate')+(garage&&s.auto===2?t(['切至水面','切至空中','切至陆地'][+s.rear],['Water mode','Air mode','Road mode'][+s.rear]):t(garage?'切换机位':s.rear?'看正面':'看背面',garage?'Switch view':s.rear?'Front':'Back'))+keycap('F'),'anglebtn')}
  ${s.inspectMode?btn('galleryView',I('grid')+t('显示界面','Show controls'),'anglebtn'):''}</div>
 </div>`
}


export {looks,motors,galleryScreen}
