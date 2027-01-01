// Ordinary city movement uses drag. Combat has a free mouse; the briefing
// may also capture it on a trusted, explicit deployment gesture.
import {clamp} from '@arcforge2/core'
export const binds={F1:'guide',F2:'jobs',Digit0:'villages',Digit1:'goto.summit',Digit2:'goto.zenith',Digit3:'goto.western',Digit4:'goto.plaza',Digit5:'goto.sakura',Digit6:'flight',KeyI:'bayView',Digit7:'goto.redarch',Digit8:'goto.suspension',Digit9:'goto.seaview',KeyN:'goto.wingDeck',KeyK:'quarters',KeyE:'use',KeyG:'takeoff',KeyO:'settings',Space:'jump',KeyM:'map',Tab:'help',Escape:'close',KeyH:'hud',KeyP:'photo',KeyT:'time',KeyY:'weather',KeyC:'dress',KeyQ:'bike',KeyJ:'pickup',KeyX:'flowers',KeyR:'home',KeyB:'bay',KeyL:'cruise',KeyV:'quality',KeyU:'sound',Enter:'enter',KeyF:'face'}
export function inputs(canvas,stick,push){
 const keys=new Set(),drag={x:0,y:0,zoom:0},stickAxis={fwd:0,side:0}
 const fingers=new Map()
 let cursorX=null,cursorY=null
 let center=null,fast=false,lastSwap=-1e3,edge=0,edgeY=0
 const raidMode=()=>document.body.dataset.raid
 const armed=()=>document.body.dataset.tps==='on'&&!document.body.dataset.panel&&(!raidMode()||raidMode()==='play')
 const raidBinds={KeyV:'vault',KeyX:'evade',F7:'drill',F8:'diagnose',KeyF:'heal',KeyE:'use',KeyC:'cover',Space:'cover',Escape:'pause',Tab:'pause',Enter:'enter'}
 const locked=()=>document.pointerLockElement===canvas
 const tpsKeys={KeyQ:'shoulder',KeyR:'reload',KeyB:'back',KeyF:'inspect',F4:'lane',Digit1:'1',Digit2:'2',Digit3:'3',Digit4:'4',Digit5:'5'}
 // Whichever input started a shoulder gesture owns its release. A chord,
 // key repeat or a stale mouseup after pausing must not confirm a crossing.
 let shoulderSource=null
 function shoulderDown(source){
   if(shoulderSource!==null||!armed())return
   shoulderSource=source
   push('tps.shoulderDown')
 }
 function shoulderUp(source){
   if(shoulderSource!==source)return
   shoulderSource=null
   push(armed()?'tps.shoulderUp':'tps.shoulderCancel')
 }
 document.addEventListener('pointerdown',e=>{
   const button=e.target.closest?.('[data-raid-shoulder]')
   if(!button||e.button!==0||!armed()||shoulderSource!==null)return
   e.preventDefault()
   button.setPointerCapture(e.pointerId)
   shoulderDown(e.pointerId)
 })
 document.addEventListener('pointerup',e=>shoulderUp(e.pointerId))
 function lostShoulder(e){
   if(shoulderSource!==e.pointerId)return
   shoulderSource=null;push('tps.shoulderCancel')
 }
 document.addEventListener('pointercancel',lostShoulder)
 document.addEventListener('lostpointercapture',lostShoulder)
 // Multiple mouse buttons do not generate a pointerdown for each one.
 // Use mouse events for the trigger and keep pointer events for drags.
 canvas.addEventListener('mousedown',e=>{
  if(e.button===1){
    e.preventDefault()
    if(raidMode())shoulderDown('middle')
    else push('tps.toggle')
    return
  }
  if(!armed())return
  if(e.button===0||e.button===2){
   e.preventDefault()
   push(e.button===2?'tps.aimDown':'tps.fireDown')
  }
 })
 canvas.addEventListener('auxclick',e=>e.preventDefault())
 window.addEventListener('mouseup',e=>{
  if(e.button===1)shoulderUp('middle')
  if(armed()&&(e.button===0||e.button===2))push(e.button===2?'tps.aimUp':'tps.fireUp')
  if(!e.buttons){
   edge=edgeY=0
   for(const [id,f] of fingers)if(f.mouse)fingers.delete(id)
  }
 })
 const down=code=>keys.has(code)?1:0
 window.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return
   if(e.target.closest?.('input,textarea')&&!['Escape','KeyO'].includes(e.code))return
   if(document.body.dataset.panel&&['F3','F4','F6','Backquote'].includes(e.code)){e.preventDefault();return}
   if(document.body.dataset.panel==='settings'&&!['Escape','KeyO','KeyM'].includes(e.code))return
   if(e.code==='F6'&&!raidMode()&&!document.body.dataset.panel){e.preventDefault();if(!e.repeat)push('raid.brief');return}
   if(raidMode()){
     if(e.code==='F6'){e.preventDefault();return}
     if(raidMode()==='brief'){
       if(e.code==='F9'){e.preventDefault();if(!e.repeat)push('raid.study');return}
       if(e.code==='KeyI'){e.preventDefault();if(!e.repeat)push('raid.intel');return}
       if(!document.querySelector('.r-dossier')?.hidden){
         if(e.code==='Escape'||e.code==='Enter'){e.preventDefault();if(!e.repeat)push('raid.back');return}
         if(/^Digit[1-6]$/.test(e.code)){if(!e.repeat)push('raid.profile.'+(Number(e.code.slice(-1))-1));return}
         return
       }
     }
     if(e.code==='F3'&&raidMode()==='brief'){e.preventDefault();if(!e.repeat){push('raid.city');push('tps.trial')}return}
     const op=raidBinds[e.code]
     if(op){
       e.preventDefault()
       if(!e.repeat)push('raid.'+(e.code==='Escape'&&raidMode()==='brief'?'city':op))
       return
     }
     if(raidMode()!=='play')return
     if(!['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','CapsLock','KeyZ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight',
          'Digit1','Digit2','Digit3','KeyQ','KeyR','KeyU'].includes(e.code)){if(e.code in binds)e.preventDefault();return}
   }
   if(!raidMode()&&!document.body.dataset.panel&&
       ((armed()&&e.code==='KeyV')||(e.code==='KeyX'&&(armed()||e.shiftKey)))){
     e.preventDefault()
     if(!e.repeat)push(e.code==='KeyV'?'vault':'evade')
     return
   }
   const tps=e.code==='Backquote'?'toggle':e.code==='F3'?'trial':armed()?tpsKeys[e.code]:null
   if(tps){
     e.preventDefault()
     if(e.repeat)return
     if(tps==='shoulder'&&raidMode())shoulderDown('key')
     else push('tps.'+tps)
     return
   }
   if(e.code in binds||e.code.startsWith('Arrow'))e.preventDefault()
   if(!e.repeat&&binds[e.code]){
      const inWorld=!document.body.dataset.panel
      const riding=document.body.dataset.zx==='on'
      const change=inWorld&&/^Digit[123]$/.test(e.code)
      if(e.code==='Digit6'&&e.shiftKey&&!location.hash.includes('classic17'))push('tideFlight')
      else if(e.code==='KeyI'&&inWorld&&(e.shiftKey||riding))push('zx.call')
      else if(change&&riding)push('zx.'+(Number(e.code.slice(-1))-1))
      else if(change&&document.body.dataset.air==='yes')push('air.'+e.code.slice(-1))
      else push(binds[e.code])
   }
   keys.add(e.code)
 })
 window.addEventListener('keyup',e=>{
   keys.delete(e.code)
   if(e.code==='KeyQ')shoulderUp('key')
   if(e.code==='KeyF'&&armed()&&!raidMode())push('tps.inspectUp')
 })
 function dragMove(e){
  const prev=fingers.get(e.pointerId)
  if(!prev)return
  if(armed()&&e.pointerType==='mouse'&&e.buttons){
    edge=clamp((e.clientX-innerWidth+28)/26,0,1)-clamp((28-e.clientX)/26,0,1)
    edgeY=clamp((e.clientY-innerHeight+18)/18,0,1)-clamp((18-e.clientY)/18,0,1)
  }
  if(fingers.size===1){
    drag.x+=(e.clientX-prev.x)*(e.pointerType==='touch'?1.36:1)
    drag.y+=(e.clientY-prev.y)*(e.pointerType==='touch'?1.36:1)
  }else if(fingers.size===2){
   const q=[...fingers.values()].find(o=>o!==prev)
   const d=Math.hypot(q.x-e.clientX,q.y-e.clientY)-Math.hypot(q.x-prev.x,q.y-prev.y)
   drag.zoom-=d*.011
  }
  Object.assign(prev,{x:e.clientX,y:e.clientY})
 }
 canvas.addEventListener('pointerdown',e=>{
  if(e.button===1||e.pointerType==='mouse'&&(locked()||armed()))return
  const p={x:e.clientX,y:e.clientY,mouse:e.pointerType==='mouse'}
  fingers.set(e.pointerId,p);canvas.setPointerCapture(e.pointerId)
 })
 // Some Chromium builds drop capture after releasing the first of two
 // buttons. Keep the drag alive until the last held button goes up.
 // movementX also works when a browser, embedded view or QA environment
 // does not offer capture. Edge scrolling is active only inside the canvas.
 window.addEventListener('mousemove',e=>{
   if(!armed()||!locked()&&e.target!==canvas){edge=edgeY=0;cursorX=cursorY=null;return}
   const dx=locked()?e.movementX:cursorX==null?0:e.clientX-cursorX
   const dy=locked()?e.movementY:cursorY==null?0:e.clientY-cursorY
   cursorX=e.clientX;cursorY=e.clientY
   if(Math.abs(dx)<innerWidth*.67)drag.x+=dx
   if(Math.abs(dy)<innerHeight*.67)drag.y+=dy
   if(locked()){edge=edgeY=0;return}
   edge=clamp((e.clientX-innerWidth+20)/19,0,1)-clamp((20-e.clientX)/19,0,1)
   edgeY=clamp((e.clientY-innerHeight+12)/12,0,1)-clamp((12-e.clientY)/12,0,1)
 })
 canvas.addEventListener('mouseleave',()=>{edge=edgeY=0;cursorX=cursorY=null})
 window.addEventListener('pointermove',e=>{
   if(e.pointerType==='mouse'&&(armed()||!e.buttons)){fingers.delete(e.pointerId);return}
   dragMove(e)
 })
 canvas.onpointercancel=canvas.onpointerup=canvas.onlostpointercapture=e=>{
   if(e.type==='lostpointercapture'&&e.pointerType==='mouse'&&(e.buttons&3)&&armed())return
   fingers.delete(e.pointerId);edge=edgeY=0
   if(e.type==='pointercancel'&&armed()&&e.pointerType==='mouse'){shoulderSource=null;push('tps.release')}
 }
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.addEventListener('wheel',e=>{
  e.preventDefault()
  if(armed()){
   if(e.deltaY&&performance.now()-lastSwap>142){lastSwap=performance.now();push(e.deltaY>0?'tps.next':'tps.prev')}
  }else drag.zoom+=clamp(e.deltaY*.00271,-1.2,1.2)
 },{passive:false})
 function joy(e){
  if(center?.id!==e.pointerId)return
  const x=e.clientX-center.x,y=e.clientY-center.y,r=center.r
  const q=Math.max(1,Math.hypot(x,y)/r)
  stickAxis.side=x/(q*r);stickAxis.fwd=-y/(q*r)
  stick.firstElementChild.style.transform='translate('+x/q+'px,'+y/q+'px)'
 }
 stick.onpointerdown=e=>{
  stick.setPointerCapture(e.pointerId)
  const rect=stick.getBoundingClientRect()
  center={id:e.pointerId,x:rect.left+rect.width/2,y:rect.top+rect.height/2,r:rect.width*.395};joy(e)
 }
 stick.onpointermove=joy
 const letgo=()=>{center=null;stickAxis.side=stickAxis.fwd=0;stick.firstElementChild.style.transform=''}
 stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=letgo
 const boost=document.getElementById('fast'),jump=document.getElementById('jump')
 boost.onpointerdown=e=>{fast=true;boost.setPointerCapture(e.pointerId)}
 boost.onpointerup=boost.onpointercancel=boost.onlostpointercapture=()=>fast=false
 jump.onpointerdown=e=>{keys.add('Space');push('jump');jump.setPointerCapture(e.pointerId)}
 jump.onpointerup=jump.onpointercancel=jump.onlostpointercapture=()=>keys.delete('Space')
 const downKey=document.getElementById('dropKey')
 if(downKey){
   downKey.onpointerdown=e=>{keys.add('KeyZ');downKey.setPointerCapture(e.pointerId)}
   downKey.onpointerup=downKey.onpointercancel=downKey.onlostpointercapture=()=>keys.delete('KeyZ')
 }
 const clear=()=>{keys.clear();shoulderSource=null;cursorX=cursorY=null;letgo();fingers.clear();drag.x=drag.y=drag.zoom=edge=edgeY=0;fast=false;if(document.body.dataset.tps==='on')push('tps.release')}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()})
 window.addEventListener('blur',()=>{clear();if(raidMode()==='play')push('raid.pause')})
 return {clear,hold:code=>keys.add(code),
  motion(){
   return {side:clamp(down('KeyD')-down('KeyA')+stickAxis.side,-1,1),fwd:clamp(down('KeyW')-down('KeyS')+stickAxis.fwd,-1,1),
     sprint:!!(down('ShiftLeft')||down('ShiftRight')||fast),creep:!!(down('KeyZ')||down('CapsLock')),brake:!!down('Space'),ascend:!!down('Space'),descend:!!down('KeyZ')}
  },
  orbit(dt){
   const dx=drag.x*.00406+edge*dt*3.4+(down('ArrowRight')-down('ArrowLeft'))*dt*2.38,dy=drag.y*.00345+edgeY*dt*1.67+(down('ArrowDown')-down('ArrowUp'))*dt*1.37
   const dz=drag.zoom;drag.x=drag.y=drag.zoom=0
   return {dx,dy,dz,manual:fingers.size>0||!!dx||!!dy}
  }}
}
