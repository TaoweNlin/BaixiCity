import {EngineDevice} from '@arcforge2/gpu'
import {Vector3 as V,Plane,Raycaster,Vector2} from 'three'
import {createStudio} from './studio.js'
import {createCityHero} from '../game/actors/city-hero.js'
import {createSession,programs} from './protocol.js'
import {buildUI} from './ui.js'
import {createOverlay} from './overlay.js'
const $=s=>document.querySelector(s),clamp=(a,b,c)=>Math.min(c,Math.max(b,a))
const audit=location.hash==='#audit'
const angles={front:0,side:-Math.PI/2,back:Math.PI,three:-.712}
const ui=buildUI()
function fail(e){
   document.body.dataset.error=String(e?.message??e).slice(0,310)
   const boot=$('#boot span')
   if(boot)boot.textContent='图形初始化失败，请使用支持 WebGPU 的新版浏览器。'
   else ui.notify('画面已暂停，请重新打开动作室。')
   console.error(e.stack||e.message||e)
}
async function start(){
 const {scene:canvas,mark,notify}=ui
 const engine=await EngineDevice.create(canvas,{label:'白汐 · 动作室',onError:fail,onLost:()=>fail('图形设备断开')})
 engine.device.pushErrorScope('validation')
 const actor=createCityHero(),session=createSession(actor)
 const view=createStudio(engine,canvas,actor),overlay=createOverlay(ui.marks,view)
 const opt={speed:1,play:!audit,bones:false,pressure:false,side:'R',depth:95,load:3.5,zoom:1}
 const lens={target:new V(0,.861,0),radius:4.72,azimuth:angles.three,tilt:.111}
 const refs=new V()
 let dirty=true,timer=0,last=performance.now(),debt=0,drag,paused=false,disposed=false
 const pan=new V()
 function message(str){
    clearTimeout(timer);notify(str)
    timer=setTimeout(()=>notify(''),2070)
 }
 function update(dt=0,instant=false){
    const s=session.state()
    if(!s.stable){
       opt.play=false
       message('已失去支撑，可点重新播放')
    }
    const base=session.body.rig.byName.pelvis.pos
    const height=clamp(base.y-.143,.51,.971)
    refs.set(s.com.x*.68+base.x*.32,height,s.com.z*.58+base.z*.42)
    if(s.target){
       refs.x+=.187*(s.target.x-refs.x)
       refs.z+=.131*(s.target.z-refs.z)
       refs.y+=Math.max(0,s.target.y-1.63)*.49
    }
    refs.add(pan)
    const lag=instant?1:1-Math.exp(-dt*7.68)
    const width=canvas.clientWidth,heightPx=canvas.clientHeight
    const quality=width<781?Math.max(1.08,.563*heightPx/width):1
    const tall=clamp((height-.47)*1.99,0,1)
    const radius=quality*(4.21+1.08*tall+.104*(s.target?1:0))*opt.zoom
    if(dt||instant)lens.target.lerp(refs,lag)
    lens.radius=radius
    view.draw(session.live,s.clock,lens)
    overlay(session.live,s,opt);ui.update(s,opt)
    dirty=false
 }
 function select(key){
    session.select(key)
    clearTimeout(timer);notify('')
    if(!audit)opt.play=true
    if(session.state().id==='free')message('拖动橙色目标，观察肩膀和脚步')
    dirty=true
 }
 function zoom(n){opt.zoom=clamp(n,.4,1.76);dirty=true}
 function angle(id){
    lens.tilt=id==='side'?.039:id==='front'?.052:.12;lens.azimuth=angles[id]
    pan.set(0,0,0);opt.zoom=1;ui.setGroup('view',id);dirty=true
    update(0,true)
 }
 function toggle(){opt.play=!opt.play;last=performance.now();dirty=true}
 function pure(show){document.body.classList.toggle('pure',show);dirty=true}
 function once(){opt.play=false;session.advance(2);update(1/60)}
 function reset(){
    session.reset();debt=0;opt.play=!audit;dirty=true
    update(0,true)
 }
 function pulse(){
    // The same physical impulse is applied irrespective of camera zoom.
    session.impulse(6.7,7.3);opt.play=true;dirty=true
 }
 function showBone(){opt.bones=!opt.bones;mark($('#skeleton'),opt.bones);dirty=true}
 function showForce(){opt.pressure=!opt.pressure;mark($('#pressure'),opt.pressure);dirty=true}
 function bind(name,fn){
    for(const b of document.querySelectorAll('[data-'+name+']'))b.onclick=()=>fn(b.dataset[name])
 }
 function click(id,fn){$(id).onclick=fn}
 bind('action',id=>select(+id));bind('speed',id=>{opt.speed=+id;dirty=true})
 bind('hand',id=>{session.free.side=opt.side=id;opt.play=true;dirty=true})
 bind('reach',id=>{session.free.target.z=clamp(session.free.target.z+(id==='in'?.145:-.145),.277,1.28);opt.play=true;dirty=true})
 bind('view',angle)
 click('#push',pulse);click('#show',()=>pure(false));click('#clean',()=>pure(true))
 click('#skeleton',showBone);click('#pressure',showForce)
 click('#toggle',toggle);click('#advance',once);click('#repeat',reset)
 $('#mass').oninput=e=>{opt.load=session.tuning.load=+e.target.value;dirty=true}
 $('#level').value=opt.depth
 $('#level').oninput=e=>{opt.depth=+e.target.value;session.tuning.depth=opt.depth*.01;dirty=true}
 window.onkeydown=e=>{
    if(e.target?.tagName==='INPUT'||e.altKey||e.ctrlKey||e.metaKey)return
    if(e.code==='Space'){toggle();e.preventDefault()}
    else if(e.code==='ArrowRight'){once();e.preventDefault()}
    else if(e.code==='KeyR')reset()
    else if(e.code==='KeyH')pure(!document.body.classList.contains('pure'))
    else if(e.code==='KeyB')showBone()
    else if(e.code==='KeyF')showForce()
    else if(e.code==='Escape')pure(false)
    else if(/^[1-9]$/.test(e.key))select(+e.key-1)
    else if(e.code==='Digit0')select('walk')
    else if(e.code==='KeyK')select('knee')
    else if(e.code==='KeyL')select('weight')
 }
 const ray=new Raycaster(),plane=new Plane(),world=new V()
 const coord=e=>new Vector2(e.clientX/canvas.clientWidth*2-1,1-2*e.clientY/canvas.clientHeight)
 canvas.onpointerdown=e=>{
    const t=session.state(),p=t.id==='free'?view.project(session.free.target):null
    const aim=p&&Math.hypot(p[0]-e.clientX,p[1]-e.clientY)<42
    if(aim){
      plane.setFromNormalAndCoplanarPoint(view.camera.getWorldDirection(new V()),session.free.target)
      opt.play=true
    }
    drag={x:e.clientX,y:e.clientY,aim,pan:e.button===2||e.shiftKey}
    canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing'
 }
 canvas.onpointermove=e=>{
    if(!drag)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(drag.aim){
       ray.setFromCamera(coord(e),view.camera)
       if(ray.ray.intersectPlane(plane,world)){
         session.free.target.set(clamp(world.x,-.798,.798),clamp(world.y,.745,1.89),clamp(world.z,.285,1.27))
       }
    }else if(drag.pan){
       const size=.506*lens.radius/canvas.clientHeight
       pan.addScaledVector(new V().setFromMatrixColumn(view.camera.matrixWorld,0),-dx*size)
       pan.addScaledVector(new V().setFromMatrixColumn(view.camera.matrixWorld,1),dy*size)
       pan.clampLength(0,.86);update(0,true)
    }else{
       lens.azimuth-=dx*.0075;lens.tilt=clamp(lens.tilt+dy*.005,-.046,1.31)
       ui.setGroup('view','')
    }
    drag.x=e.clientX;drag.y=e.clientY;dirty=true
 }
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onlostpointercapture=()=>{drag=null;canvas.style.cursor=''}
 canvas.onwheel=e=>{e.preventDefault();zoom(opt.zoom*Math.exp(e.deltaY*.00085))}
 window.onresize=()=>{dirty=true}
 document.onvisibilitychange=()=>{paused=document.hidden;last=performance.now()}
 ui.setGroup('view','three')
 update(0,true)
 const problem=await engine.device.popErrorScope()
 if(problem)throw Error(problem.message)
 await engine.device.queue.onSubmittedWorkDone()
 const check=()=>{if(!disposed){disposed=true;view.dispose();actor.dispose();engine.dispose()}}
 addEventListener('pagehide',e=>{if(!e.persisted)check()})
 if(audit)window.lab={view,session,lens,opt,angle,update,reset,select,
   advance(n=2,still=false){session.advance(n);update(n/120,still)},
   draw(){update(0,true)},pure,showBone,showForce,once}
 ui.ready()
 last=performance.now()
 function frame(now){
    if(disposed)return
    const dt=clamp((now-last)*.001,0,.084);last=now
    if(!paused&&opt.play)debt+=120*dt*opt.speed
    const n=opt.play&&!paused?Math.floor(debt/2)*2:0
    if(n>0){session.advance(n);debt-=n;dirty=true}
    if(dirty)update(n/120)
    requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
start().catch(fail)