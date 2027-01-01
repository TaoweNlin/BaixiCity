import {writeText as write} from '../../client/locale/index.js'
import {stage} from './sequence.js'
import {I} from '../../client/hour/icons.js'
export function zPanel(game,command){
 const zx=game.zx,a=game.a
 const dock=document.createElement('section');dock.id='zx-dock'
 dock.innerHTML='<div class="zx-board"><div><span id="zx-badge">逐汐</span><span class="zx-series">ZX 01</span></div><div class="zx-lamp"><b id="zx-v">00</b><small> KM/H</small></div><div id="zx-hold"></div><div class="zx-track"><i></i></div></div>'+
  '<div class="zx-mid"><div class="zx-choose">'+['重机','摩托艇','燕尾翼'].map((name,i)=>'<button data-z="zx.'+i+'"><kbd>'+(i+1)+'</kbd>'+name+'</button>').join('')+'</div><span id="zx-hint"></span></div>'+
  '<div class="zx-service"><button data-z="face" title="追随、迎面与驾驶视角"><kbd>F</kbd>视角</button><button data-z="zx.leave"><kbd>E</kbd>下车</button></div>'+
  '<div class="zx-port"><button data-z="zx.trial0">滨海大道</button><button data-z="zx.trial1">海湾试航</button><button data-z="zx.trial2">沿岸飞行</button></div>'
 const hud=document.getElementById('hud')
 hud.append(dock)
 const start=document.createElement('button');start.id='zx-call';start.innerHTML='<kbd>I</kbd> 召出逐汐';hud.append(start);start.onclick=()=>command('zx.call')
 const q=s=>dock.querySelector(s)
 const nums=q('#zx-v'),bar=q('.zx-track i'),read=q('#zx-hold'),hint=q('#zx-hint')
 const buttons=[...dock.querySelectorAll('[data-z]')]
 for(const [i,b] of buttons.entries()){
   if(i>4)continue
   const graphic=['motor','wave','sail','frames','exit'][i]
   b.insertAdjacentHTML('afterbegin',I(graphic))
   b.className=i<3?'flightkey':''
 }
 const modes=buttons.slice(0,3)
 for(let b of buttons)b.onclick=()=>{command(b.dataset.z);b.blur()}
 function draw(){
   dock.hidden=!zx.active;start.hidden=a.status!=='free'
   if(!zx.active)return
   const s=zx.seq,state=zx.state
   const y=Math.max(0,Math.round(state.height)),m=zx.desired
   const fly=m===2||zx.landing
   for(let i=0;i<modes.length;i++){
     const b=modes[i],selected=i===m
     if(b.getAttribute('aria-pressed')!==String(selected)){
       b.setAttribute('aria-pressed',String(selected))
       b.classList.toggle('current',selected);b.classList.toggle('selected',selected)
     }
   }
   write(nums,String(Math.round(Math.abs(zx.speed)*3.6)).padStart(2,'0'))
   let status=zx.landing?'自动下降　'+y+' m':s.locked?m===2?'离地　'+y+' m':m===1?state.onSea?'水面巡航':'气垫滑行':'双轮驱动':'切换中　'+Math.round(s.t*100)+'%'
   if(zx.boarding)status=zx.boarding>0?'正在上车':'正在下车'
   write(read,status)
   const back=q('[data-z="zx.leave"]').lastChild,label=zx.boarding?'返回':'下车'
   write(back,label)
   const b=zx.boarding?(zx.boarding>0?state.mount:1-state.mount):s.locked?Math.min(1,Math.abs(zx.speed)/[34,45,72][m]):s.t
   bar.style.width=(4+96*b)+'%'
   const jump=document.getElementById('jump'),down=document.getElementById('dropKey')
   down.hidden=!fly
   write(jump.querySelector('span')||jump,fly?'上升':'刹车')
   const fast=document.getElementById('fast')
   write(fast.querySelector('span')||fast,'加速')
   write(hint,fly?'W / S 油门　 A / D 转向　 Shift 加速　 空格上升　 Z 下降':'W / S 油门　 A / D 转向　 Shift 加速　 空格刹车')
 }
 return {draw}
}
