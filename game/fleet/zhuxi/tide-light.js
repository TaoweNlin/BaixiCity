import {undertow} from './undertow.js'
import {hydro} from './hydro.js'
import {overdrive} from './overdrive.js'
import {engrave} from './circuit.js'
import {breakwater} from './surge.js'
import {induction} from './charge.js'
import * as T from 'three'
import {field} from './rays.js'
import {soft} from './forge.js'
import {airflow,stations} from './slipstream.js'
export function tideLight(scene,bike,{studio=false,sound=()=>{}}={}){
 const root=new T.Group;root.name='逐汐 · 潮光'
 scene.add(root)
 const paint=field(root,false,1416),light=field(root,true,6784)
 const kit=engrave(light,paint),surge=breakwater(light,paint,kit)
 const wash=hydro(light,paint),boost=overdrive(light,paint)
 const skin=induction(bike)
 const trail=airflow(light,paint,studio),twin=undertow(light,paint,studio)
 const rig=stations(bike)
 const F={studio,time:0,burn:0,thrust:0,pulse:20,level:1}
 let enabled=true,lastT=1,echo=.6,held=false,active=false
 function clear(){
    wash.wipe();skin.clear();root.visible=false;active=false;trail.clear();twin.clear();lastT=1;echo=.6;held=false;F.pulse=20;F.burn=0
 }
 function step(dt,q,s){
    active=true
    stations(bike,rig)
    F.time=q.time
    F.thrust=soft(0,35,Math.abs(q.speed))
    const engaged=q.boost??(studio&&q.power>.68)
    const on=!!engaged&&q.speed>3.62
    const gate=on?1:0
    F.burn+=(gate-F.burn)*(1-Math.exp(-dt*(on?10.68:8.29)))
    if(on&&!held&&F.pulse>.66){F.pulse=0;sound('zxRush')}
    F.pulse+=dt;held=on
    F.level=1-.225*Math.min(1,q.night||0)
    if(s.t<1)echo=0
    else if(lastT<1||echo<.59)echo+=dt
    lastT=s.t
    F.t=s.t+echo/Math.max(.92,s.duration)
    F.seq=s;F.q=q
    const audio=wash.step(dt,rig,q,F,s)
    if(audio)sound(audio)
    trail.append(rig,q,dt);twin.step(rig,q,F,dt)
 }
 function draw(cam,interior=false){
    const q=F.q
    if(!enabled||!active||!q){skin.clear();root.visible=false;return}
    skin.sample(rig,F)
    root.visible=true
    light.start(cam);paint.start(cam)
    const k=F.burn
    if(!interior){
       light.gain=F.level*(.561+.267*k);paint.gain=.653+.209*k
       if(F.seq.source!==F.seq.target||q.air>.002)kit.charge(rig,F)
       surge(rig,q,F)
       light.gain=F.level*(.552+.382*k);paint.gain=.748+.214*k
       wash.draw(rig,q,F)
       light.gain=F.level*(.764+.236*k);paint.gain=.813+.187*k
       trail.draw(rig,q,F)
       twin.draw(rig,q,F)
       light.gain=F.level*.763;paint.gain=.87
       boost.shock(rig,q,F)
    }
    light.gain=F.level*.672
    boost.streaks(cam,rig,q,F,interior)
    light.done(rig.o,134);paint.done(rig.o,134)
 }
 function stats(){return {r:light.used,b:paint.used,drop:light.dropped+paint.dropped,h:trail.count(),active:root.visible}}
 clear()
 return {root,draw,step,clear,stats,get kick(){return !active||!enabled?0:F.burn*(.64+1.519*Math.sin(Math.PI*Math.min(1,F.pulse/.441)))},get enabled(){return enabled},set enabled(b){enabled=b}}
}
