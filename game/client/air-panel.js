import {I} from './hour/icons.js'
import {localize,writeText} from './locale/index.js'
export const handheld=!!(globalThis.__bxToyMobile||globalThis.navigator?.userAgentData?.mobile||globalThis.matchMedia?.('(pointer:coarse)').matches)
export const baseView=Object.freeze({mobileLite:handheld,fov:0,reach:13980,blur:1,momentum:true,physical:true,crowds:2,cars:2,
 frameGen:false,frameMeter:false,reflections:true,parallax:true,layers:true,localShadows:true,regionLight:100,regionGrade:100})
const onOff=[[false,'关闭'],[true,'开启']]
const amount=[[0,'关'],[60,'60%'],[100,'100%'],[135,'135%']]
const choices={
 mobileLite:onOff,frameGen:onOff,frameMeter:onOff,reflections:onOff,parallax:onOff,layers:onOff,localShadows:onOff,regionLight:amount,regionGrade:amount,
 language:[['en','English'],['zh','简体中文']],
 reach:[[2000,'2 km'],[4000,'4 km'],[8000,'8 km'],[13980,'全城']],
 blur:[[0,'关'],[1,'低'],[2,'中'],[3,'高']],
 momentum:[[false,'关闭'],[true,'开启']],
 physical:[[false,'关闭'],[true,'开启']],
 crowds:[[0,'舒缓'],[1,'日常'],[2,'繁忙']],
 cars:[[0,'舒缓'],[1,'日常'],[2,'繁忙']]
}
export function viewPreferences(p){
 for(const key in baseView){
   const value=p[key]
   if(key==='fov')p.fov=Number.isFinite(value)&&value>=35&&value<=90?Math.round(value):0
   else if(!choices[key].some(([v])=>v===value))p[key]=baseView[key]
 }
 return p
}

const airPanel=`
  <button data-do="takeoff" id="launchKey" class="hand" title="起飞　G"><i>${I('lift')}</i><small>起飞</small><kbd>G</kbd></button>
  <div id="altimeter" hidden>
    <div class="airdata" id="freeWing"><div class="eventTitle">${I('wind')}<span>自由飞行</span></div><span id="kitState"></span></div>
    <div class="velocity"><small>${I('alt')}<strong id="airMeters"></strong> m</small><b id="airKPH"></b><span>km/h</span><i id="airBar"><u></u></i></div>
    <button data-do="takeoff" id="landKey" class="land">${I('root')}<span>降落</span><kbd>G</kbd></button>
  </div>
  <nav id="kits" class="wings" aria-label="飞行装备" hidden>
  ${['喷气背包','滑翔伞','摆索'].map((name,i)=>`<button data-do="air.${i+1}" class="flightkey">${I(['jet','sail','swing'][i])}<span>${name}</span><kbd>${i+1}</kbd></button>`).join('')}
  <button id="ropeKey" data-do="use" class="flightkey"><kbd>E</kbd><span>松索</span></button>
  </nav>`


export {airPanel}
export function instrumentPanel(racing){
 const $=s=>document.getElementById(s)
 const alt=$('altimeter'),kits=$('kits')
 const buttons=[...kits.querySelectorAll('[data-do^="air."]')]
 const bar=$('airBar').firstElementChild
 const label=writeText
 function hud(game){
   const {a,flight}=game,air=a.status==='air',info=flight.status,launch=$('launchKey')
   if(kits.hidden===air)kits.hidden=alt.hidden=!air
   launch.hidden=air||a.status!=='free'&&a.status!=='look'||game.inside||game.movingBetween
   const caption=!air?'起飞':racing()?'结束挑战':info.landing?'悬停':'降落'
   if(launch.dataset.state!==caption){
     launch.dataset.state=caption
     label($('landKey').querySelector('span'),caption)
     $('landKey').title=caption+'　G';localize($('landKey'))
   }
   if(!air)return
   const id=info.mode==='jet'?0:info.mode==='glide'?1:2
   buttons.forEach((b,i)=>{if(b.getAttribute('aria-pressed')!==String(i===id)){b.setAttribute('aria-pressed',String(i===id));b.classList.toggle('selected',i===id)}})
   label($('kitState'),info.landing?(info.shore?'寻找岸线':'自动降落'):id===2?info.anchor||'自由下落':id===1?'滑翔伞':info.speed<.6?'定点悬停':'喷气背包')
   label($('airMeters'),Math.floor(info.altitude))
   label($('airKPH'),String(Math.round(info.speed*3.6)).padStart(2,'0'))
   // Resize the gradient itself. A transformed, clipped child forced a
   // fresh compositor pipeline on the first thrust frame on some GPUs.
   const fill=(Math.max(.012,Math.min(1,info.speed/87))*100).toFixed(1)+'%'
   if(bar.style.width!==fill)bar.style.width=fill
   $('ropeKey').hidden=id!==2
   label($('ropeKey').lastElementChild,info.anchor?'松索':'挂索')
 }
 return {hud}
}
