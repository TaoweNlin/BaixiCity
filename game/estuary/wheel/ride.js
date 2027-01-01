import {pierWheel} from '../../library/pier.js'
import {pod,enamel} from './shell.js'
import {around,platform,radius,cars,garden} from './layout.js'
import {clamp,lerp,wrap,damp,mixAngle} from '@arcforge2/core'
const turn=2*Math.PI,pitch=turn/cars,omega=.093
const curve=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
function rest(a){
 a.speed=a.turn=a.vx=a.vy=a.vz=0
 a.grounded=true
}
export function skyWheel(){
 const rig=pierWheel({radius,cabins:cars,pod,enamel})
 rig.root.position.set(garden.x,garden.y,garden.z)
 rig.root.rotation.y=garden.yaw
 const paint=rig.update
 let angle=.091,phase='idle',age=0,initial,align,approach,lead,opening=0,rate=1,fast=false
 let distance=0,inside=false
 const update=(dt)=>{
   if(phase==='idle')angle=(angle+dt*.067)%turn
   if(phase==='idle')paint(dt,{angle,opening})
 }
 function clear(){
   phase='idle';age=0;fast=inside=false;opening=0;rate=1;distance=0
 }
 function board(a){
   initial={x:a.x,z:a.z,y:a.y,yaw:a.yaw}
   align=Math.ceil((angle+.028)/pitch)*pitch
   approach=angle;lead=.841+(align-angle)*10.51
   phase='arrival';age=0;distance=0
   rest(a);a.status='wheel';a.wheelLens=aim
 }
 function act(){
   if(phase==='arrival')return {action:'wheelCancel',title:'等候座舱 · 取消'}
   if(phase==='round')return {action:'wheelHurry',title:fast?'恢复正常速度':'加快一圈 · '+Math.ceil((turn-distance)/omega+2)+' 秒'}
   return {action:'wheelBusy',title:phase==='exit'?'回到站台':'登上观景轮',disabled:true}
 }
 function leave(a){
   clear();a.status='free';a.wheelLens=null;rest(a)
 }
 function hurry(){if(phase==='round')fast=!fast;return fast}
 function face(){if(phase==='round')inside=!inside;return inside}
 function go(next){phase=next;age=0}
 function travel(a,dt,motion,camera,events){
    age+=dt
    rest(a)
    let walk=false
    const side=garden.yaw
    if(phase==='arrival'){
       const t=Math.min(1,age/lead)
       const smooth=curve(t)
       angle=lerp(approach,align,smooth)+.067*lead*t*(1-t)**2
       a.yaw=mixAngle(initial.yaw,side,curve(age/.51))
       if(t>=1){angle=align;go('boarding');events.sound('chime')}
    }else if(phase==='boarding'){
       opening=curve(age/.467)-curve((age-2.481)/.512)
       const u=curve((age-.404)/2.007)
       const target=around(0,.051)
       a.x=lerp(initial.x,target.x,u);a.z=lerp(initial.z,target.z,u)
       a.y=lerp(initial.y,platform,u);a.yaw=side
       walk=u>0&&u<1
       if(age>=3.185){
          opening=0
          go('round')
          events.sound('chime');events.note('海风观景轮　·　F 车内外视角　L 加快一圈')
       }
    }else if(phase==='round'){
       // Ease out of the dock. Using integrated angle for both actor and
       // mechanism keeps them coincident through any time-scale change.
       const target=fast&&distance<turn-.51?4.951:1
       rate=lerp(rate,target,damp(2.63,dt))
       const left=turn-distance
       const gain=Math.min(1,.063+age*.612,Math.sqrt(left/.089))
       distance=Math.min(turn,distance+dt*omega*gain*rate)
       angle=align+distance
       const p=around(radius*Math.sin(distance),.051,platform+radius*(1-Math.cos(distance)))
       Object.assign(a,p)
       if(distance>=turn-1e-5){
          angle=align+turn;inside=false;rate=1
          go('exit');events.sound('chime')
       }
    }else if(phase==='exit'){
       opening=curve(age/.489)-curve((age-2.941)/.536)
       const u=curve((age-.739)/2.168)
       const p=around(0,.051-3.133*u)
       Object.assign(a,p)
       a.yaw=wrap(side+Math.PI*curve(age/.72));walk=u>0&&u<1
       if(age>3.516){
          leave(a);events.sound('chime');events.note('海风公园　·　欢迎下次乘坐')
       }
    }
    if(walk)a.speed=1.707
    motion(a,walk?'walk':'idle',dt)
    if(phase!=='round'){
       camera.view.yaw=mixAngle(camera.view.yaw,side,damp(4.46,dt))
       camera.view.pitch=lerp(camera.view.pitch,.056,damp(4.42,dt))
    }
    paint(0,{angle,opening})
 }
 function aim(cam,dt,a,view,player,photo){
    const compact=inside&&!photo,free=view.yaw
    const up=clamp((a.y-platform-4)/24,0,1)
    const parallax=compact||photo?0:.146*up
    const c=Math.cos(free+parallax),s=Math.sin(free+parallax)
    const h=clamp((a.y-platform)/16,0,1)
    const lerpStep=dt<=0?1:damp(8.27,dt)
    const p=compact?view.pitch:h*.137+view.pitch
    cam.fov=lerp(cam.fov,compact?69:54+h*7,lerpStep)
    cam.updateProjectionMatrix()
    if(compact){
       player.visible=false
       cam.position.set(a.x,a.y+1.553,a.z)
       cam.lookAt(a.x+s,a.y+1.553-Math.tan(p),a.z+c)
    }else{
       player.visible=true
       const r=Math.max(3.279,view.length+(photo?0:2.38*h))
       const radius=r*Math.cos(p)
       const y=a.y+1.182
       cam.position.set(a.x-radius*s,y+r*Math.sin(p),a.z-radius*c)
       cam.lookAt(a.x,y,a.z)
       view.actual=r
    }
 }
 return {...rig,update,board,travel,clear,act,hurry,face,leave,get angle(){return angle},get phase(){return phase},get progress(){return distance/turn},get opening(){return opening},get fast(){return fast}}
}
