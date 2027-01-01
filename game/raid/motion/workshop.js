import {Vector3} from 'three'
import {clamp,smoothstep} from '@arcforge2/core'
import {localize,writeText} from '../../client/locale/index.js'
import {trainingTool} from './tool.js'

// Reuse the actual quay, camera, actor and renderer. No mission or
// weapon events are delivered while the actor is in movement practice.
const panel=`<div class="kin-head"><i></i><div><small>旧港行动　 /　 运动训练</small><strong>青岚</strong></div></div>
 <button class="kin-close" data-key="Escape">返回配装　Esc</button>
 <div class="kin-meter"><b>双脚承重</b><div><i></i></div><p></p><small hidden></small></div>
 <div class="kin-help"><span>拖动环视　·　滚轮缩放</span>
 <div class="kin-actions">`+[
    ['step','W A S D','移动'],['KeyQ','Q','左转'],['KeyE','E','右转'],
    ['Space','空格','下蹲'],['KeyC','C','单膝'],['KeyG','G','持枪'],['KeyR','R','伸手'],['KeyF','F','受力'],
    ['KeyX','X','换侧'],['Home','复位','']
 ].map(([k,key,title])=>'<button data-key="'+k+'"><kbd>'+key+'</kbd>'+title+'</button>').join('')+
 `</div><div class="kin-pad"><button data-key="KeyW">↑</button><button data-key="KeyA">←</button><button data-key="KeyS">↓</button><button data-key="KeyD">→</button></div></div>`
const dirs=['KeyW','KeyA','KeyS','KeyD']
const up=new Vector3(0,1,0)
export function createWorkshop({hero,tps,cam,weapon,leave}){
 const frame=document.createElement('section')
 frame.className='kin-root';frame.innerHTML=panel;localize(frame)
 document.querySelector('#raidUi').append(frame)
 const ctrl=new AbortController(),listen=(target,name,f,extra={})=>target.addEventListener(name,f,{...extra,signal:ctrl.signal})
 const keys=new Set(),pressed=new Map()
 const buttons=Array.from(frame.querySelectorAll('button'))
 const bar=frame.querySelector('.kin-meter i'),ratio=frame.querySelector('.kin-meter p'),label=frame.querySelector('.kin-meter b')
 const {root}=hero,wasVisible=tps.props.root.visible
 tps.props.root.visible=false
 let prop=null,item=null,preview=null,desired=false
 const toolLabel=frame.querySelector('.kin-meter small')
 const toggle=frame.querySelector('[data-key=KeyG]')
 const reach=frame.querySelector('[data-key=KeyR]')
 function prepareTool(asset){
    if(closed)return
    prop=asset
    item=trainingTool(prop)
    preview=tps.props.preview(prop)
    writeText(toggle.lastChild,'持枪')
    toggleTool(desired)
 }
 function toggleTool(enabled){
    desired=enabled
    if(!item)return
    item.enabled=enabled
    toggle.setAttribute('aria-pressed',String(enabled))
    writeText(reach.lastChild,enabled?'举枪':'伸手')
 }
 const motor=hero.articulate()
 const {rig,sim}=motor.body
 let heading=0,az=-.402,pitch=.074,radius=3.9,side='R',debt=0,loss=false,hold=0
 let grip=null,pressure=.5,dirty=true,closed=false
 const goal=new Vector3(),target=new Vector3(),move=new Vector3(),center=new Vector3(),at=new Vector3()
 function restart(){
    goal.setScalar(0)
    heading=debt=hold=0;pressure=.5;loss=false;dirty=true
    toggleTool(false);item?.reset()
    tps.props.root.visible=false
    motor.reset()
    for(let i=0;i<32;i++)motor.drive({},1/120)
    motor.present(1/60)
 }
 restart()
 if(weapon===tps.props.current?.id)prepareTool(tps.props.current)
 else{
    writeText(toggle.lastChild,'装配中')
    tps.props.preload(weapon).then(prepareTool).catch(()=>{
       if(closed)return
       toggle.disabled=true
       writeText(toggle.lastChild,'装配失败')
    })
 }
 const mark=()=>{for(const b of buttons)b.classList.toggle('held',b.dataset.key==='step'?dirs.some(k=>keys.has(k)):keys.has(b.dataset.key))}
 function press(key){
    if(closed||keys.has(key))return
    keys.add(key);mark()
    if(key==='F9'||key==='Escape'){leave();return}
    if(key==='Home'){restart();return}
    if(key==='KeyG')toggleTool(!desired)
    if(key==='KeyX')side=side==='R'?'L':'R'
    if(key==='KeyF'){
       if(hold<=0&&!loss){
          motor.impulse('chest',new Vector3(7.05,0,17.9).applyAxisAngle(up,heading))
          hold=.51
       }
    }
 }
 function release(key){keys.delete(key);mark()}
 function clear(){keys.clear();pressed.clear();grip=null;mark()}
 function event(e){
    if(closed||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return
    if(!['Escape','F9','Home','Enter','F7','Tab','KeyC','KeyG','KeyR','KeyX','KeyQ','KeyE','KeyF','KeyI','Space',...dirs].includes(e.code))return
    e.preventDefault();e.stopImmediatePropagation()
    if(e.type==='keyup')release(e.code)
    else if(!e.repeat)press(e.code)
 }
 listen(window,'keydown',event,{capture:true})
 listen(window,'keyup',event,{capture:true})
 listen(window,'blur',clear)
 listen(frame.querySelector('.kin-close'),'click',e=>{e.stopPropagation();leave()})
 listen(frame,'pointerdown',e=>{
    const b=e.target.closest('button')
    if(b&&['step','Escape'].includes(b.dataset.key))return
    e.preventDefault()
    frame.setPointerCapture(e.pointerId)
    if(b){
       const key=b.dataset.key
       pressed.set(e.pointerId,key);press(key)
    }else grip={id:e.pointerId,x:e.clientX,y:e.clientY}
 })
 listen(frame,'lostpointercapture',e=>{
    const k=pressed.get(e.pointerId)
    if(k){release(k);pressed.delete(e.pointerId)}
    if(e.pointerId===grip?.id)grip=null
 })
 listen(frame,'pointermove',e=>{
    if(grip?.id!==e.pointerId)return
    az-=(e.clientX-grip.x)*.007;pitch=clamp(pitch+(e.clientY-grip.y)*.005,-.067,.61)
    grip.x=e.clientX;grip.y=e.clientY
 })
 listen(frame,'wheel',e=>{e.preventDefault();radius=clamp(radius*Math.exp(e.deltaY*.001),1.62,5.2)},{passive:false})
 listen(frame,'contextmenu',e=>e.preventDefault())
 const get=k=>Number(keys.has(k))
 function pose(dt){
    if(closed)return
    root.visible=true
    debt+=Math.min(.08,dt)
    let ticks=0
    const h=1/120
    while(debt>=h&&!loss){
       const kneel=get('KeyC')?side:null
       const fixed=kneel||motor.intent?.kneel
       if(!fixed)heading+=(get('KeyQ')-get('KeyE'))*h*1.52
       move.set(get('KeyA')-get('KeyD'),0,get('KeyW')-get('KeyS')).applyAxisAngle(up,heading)
       if(!fixed&&move.lengthSq()>.001){
          goal.addScaledVector(move.normalize(),h*.745).clampLength(0,1.16)
          goal.sub(motor.planner.center).clampLength(0,.584).add(motor.planner.center)
       }
       const crouch=!fixed?get('Space')*.911:0
       const data={center:goal,heading,crouch,side,kneel}
       if(get('KeyR')&&!item?.enabled&&!item?.tool.status.active){
          if(fixed)target.set(side==='R'?-.186:.186,.611,.412).applyAxisAngle(up,heading).add(rig.byName.pelvis.pos)
          else target.set(side==='R'?-.189:.189,crouch?.825:1.676,.59).applyAxisAngle(up,heading).add(goal)
          data.target=target
          data.advance=fixed?0:.154
       }
       if(item&&(item.enabled||item.tool.status.active))item.step(motor,data,h,get('KeyR'))
       else motor.drive(data,h)
       const p=rig.byName.pelvis.pos
       loss=!Number.isFinite(p.y)||p.y<.331||p.distanceTo(motor.intent.pelvis)>.397
       hold=Math.max(0,hold-h)
       debt-=h;ticks++
    }
    if(ticks){
       const carry=item?.tool.status
       tps.props.root.visible=!!carry?.active
       toolLabel.hidden=!carry?.active
       if(carry?.active){
          item.present(motor,ticks*h)
          preview.draw({forming:smoothstep(.39,.997,carry.weight),dt:ticks*h})
          const hands=carry.attached?'双手握持':carry.overload?'松手缓冲':item.enabled?'接近握点':'收回'
          const info=prop.id+'　'+hands+'　'+(carry.attached?'偏差 '+(carry.gap*1000).toFixed(1)+' mm':item.mount.mass.toFixed(1)+' kg')
          writeText(toolLabel,info)
       }else motor.present(ticks*h)
    }
    center.copy(rig.com)
    center.y=clamp(center.y-.115,.589,.93)
    center.applyMatrix4(root.matrixWorld)
    if(dirty){at.copy(center);dirty=false}
    else at.lerp(center,1-Math.exp(-dt*6.36))
    const total=sim.record.normal
    let load=0
    for(const c of sim.contacts)if(c.other==='ground'&&c.id.startsWith('L '))load+=120*c.lambda
    pressure+=(clamp(load/Math.max(1,total),0,1)-pressure)*(1-Math.exp(-dt*19))
    const percentage=Math.round(pressure*100)
    bar.style.width=percentage+'%'
    const readout='左 '+percentage+'%　 /　 右 '+(100-percentage)+'%'
    writeText(ratio,readout)
    const knee=motor.intent?.kneel
    const title=loss?'失去平衡，点复位':knee?(knee==='L'?'左膝':'右膝')+(motor.intent.lowering>.96?'承重':'换步'):motor.planner.current?.rescue?'跨步恢复':hold>.12?'受力调整':item?.enabled?(get('KeyR')?'举枪稳定':'持枪负重'):get('KeyR')?(side==='R'?'右手':'左手')+'够取':
       pressure>.93?'左脚支撑':pressure<.07?'右脚支撑':get('Space')?'降低重心':'双脚承重'
    writeText(label,title)
 }
 function draw(){
    const a=az+root.rotation.y,r=radius*Math.cos(pitch)
    cam.position.set(at.x+r*Math.sin(a),at.y+radius*Math.sin(pitch),at.z+r*Math.cos(a))
    cam.lookAt(at);cam.fov=cam.aspect<.92?45:37
    cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
    root.visible=true
 }
 function dispose(){
    if(closed)return
    closed=true;ctrl.abort();frame.remove()
    preview?.dispose()
    tps.props.root.visible=wasVisible
    hero.detachMotion()
 }
 return {pose,draw,dispose,motor,get item(){return item},get fault(){return loss}}
}