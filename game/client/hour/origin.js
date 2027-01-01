import bytes from './prints.bin'
import {tracks} from '../../music/tracks.js'
import {t as cityText} from '../locale/index.js'
import {covers} from '../../contracts/catalog.js'
import {I} from './icons.js'

// The game, its campaign and the original preference store are authoritative.
// Keep only selection, keyboard focus and transient album views in this module.
export const g={}
export const s={screen:'',feature:0,spinAt:0,look:0,savedLook:0,auto:0,autoMark:0,rear:0,inspectMode:false,stack:[],touch:false,cn:true,select:0,prefs:{},prefTab:0,pending:'',mission:-1,ride:false,freeAir:false,marks:[],done:[],points:0,receipt:null,inspect:0,track:0,spin:false}
export const stage=document.createElement('main')
stage.id='stage'
stage.setAttribute('translate','no')
stage.innerHTML='<section id="view" hidden></section><section id="modal" hidden></section><div id="toast" role="status" aria-live="polite"></div>'
export const $=q=>stage.querySelector(q),all=q=>Array.from(stage.querySelectorAll(q))
export const view=$('#view'),modal=$('#modal')
export const t=(cn,en)=>s.cn?cn:en,pad=n=>String(n).padStart(2,'0')
export const escapeHTML=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
export const sourceName=()=>escapeHTML(cityText(g.game?.location||'杏花里'))
export const coinCount=()=>g.jobs.model.campaign.points
export const soundtrack=tracks.map(row=>[row.name,row.en,Math.round(row.samples/48000)])
export const clockName=()=>{
 const min=Math.floor(((g.game?.clock||0)/6.4+(g.look?.night?1152:926))%1440)
 return g.look?.grade==='gold'?'17:48':pad(Math.floor(min/60))+':'+pad(min%60)
}
export const img=Object.create(null)
const length=new DataView(bytes.buffer,bytes.byteOffset,4).getUint32(0,true)
const directory=JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+length)))
for(const [id,[offset,count]] of Object.entries(directory)){
 const start=4+length+offset
 let url
 Object.defineProperty(img,id,{enumerable:true,get(){return url??=URL.createObjectURL(new Blob([bytes.subarray(start,start+count)],{type:'image/webp'}))}})
}
export const artKey=k=>img[k]||''
const blueHour=()=>g.look?.grade==='night'
function btn(id,body,classes='',hint='',extra=''){
 return `<button type="button" data-action="${id}" class="${classes}" ${hint?`aria-label="${hint}" title="${hint}"`:''} ${extra}>${body}</button>`
}
const keycap=k=>k?`<kbd>${k}</kbd>`:''
const back=()=>btn('back',I('back')+`<b>${t('返回','Back')}</b>`+keycap('Esc'),'back')
const base=()=>blueHour()?'night':'day'
function scene(id,cl=''){return `<div class="scene ${cl}" aria-hidden="true"><img alt="" draggable="false" src="${img[id]}"></div>`}
function strip(name,en,ico='wave'){return `<div class="strip">${I(ico)}<span>${name}</span><small>${en}</small></div>`}
function heading(name,en,ico='wave',more=''){return `<header>${strip(name,en,ico)}<div class="toptools">${more}${back()}</div></header>`}
const passCode=(id='01')=>`<span class="serial"><i></i>BX / 0${id}</span>`
const mainBtn=(id,label,icon='next',k='')=>btn(id,`<b>${label}</b>${keycap(k)}${I(icon)}`,'mainbtn')
const outline=(id,label,icon='',k='')=>btn(id,`${icon?I(icon):''}<b>${label}</b>${keycap(k)}`,'outline')
const focusKeys=(pc,mobile)=>`<div class="hint">${s.touch?mobile:pc}</div>`
const chips=(n,list,index,cls='')=>`<div class="pick ${cls}">${list.map((l,j)=>btn(n+j,l,'choice'+(j===index?' active':''),'',`aria-pressed="${j===index}"`)).join('')}</div>`
function data(){
 return [
  ['parcel',t('末班前的样书','The Last Ferry'),t('晴海书房 · 阿澄','Cheng · Qinghai Books'),t('配送','Courier'),t('把晴海书房的样书送到白浪客运站。阿航在 02 到达厅门外，身边有一只橙色行李箱。','Take the proofs to Arrivals 02 at Whitewater Terminal. Look for Hang with the orange suitcase.'),t('取件后 150 秒内送达，骑行满 100 米，全程不快传。','Deliver within 150 s of collection, ride 100 m and avoid fast travel.'),t('晴海书房','Bookshop')],
  ['frames',t('城市取景计划','City in Focus'),t('白汐画报 · 编辑部','Baixi Review · Picture desk'),t('摄影','Photos'),t('为画报拍下月下书展、旧海关钟楼和海边摩天轮。顺序不限，集齐后回书房交稿。','Frame the exhibition, the customs clock and the Ferris wheel in any order. Return to the bookshop.'),t('三张照片总分达到 255 分。','Earn 255 points across all three photos.'),t('月下书展','Exhibition')],
  ['current',t('云端竞速','Sky Circuit'),t('白汐湾 · 飞行社','Baixi Bay · Flight Club'),t('飞行','Air race'),t('从海堤起飞，90 秒内依次穿过 10 道风环。空中可以自由切换背包、滑翔伞和摆索。','Launch at the seawall. Fly through 10 gates in 90 s. Switch freely between jet, glider and swing.'),t('35 秒内完成，至少命中 5 个环心。','Finish within 35 s with 5 centred passes.'),t('海堤起点','Launch')],
  ['relay',t('潮汐分拣线','Tide Dispatch'),t('东屿转运仓 · 夜班组','East Isle Depot · Night crew'),t('副本','Depot'),t('75 秒内按运单扫描三台终端，跳过红色扫描线，穿过闸门。碰线或错序各罚 3 秒。','Follow the waybill and exit within 75 s. Jump the beam. A wrong scan or a hit costs 3 s.'),t('26 秒内完成，零失误。','Clear without errors within 26 s.'),t('东屿转运仓','Depot')]
 ].map(([id,name,who,kind,pitch,rule,place],i)=>{
   const book=g.jobs.model.campaign,meta=covers[id],reward=book.catalog.byId[id].reward
   return {id,i,name,who,kind,pitch,rule,place,first:reward.first,bonus:reward.bonus,replay:reward.repeat,code:meta.code,locked:!book.isAvailable(id),complete:!!book.records[id]}
 })
}
export {btn,keycap,strip,scene,base,blueHour,back,heading,mainBtn,outline,chips,data}
