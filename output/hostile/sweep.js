import {setup} from './setup.js'
import {makeHostiles} from '../../game/raid/hostile/index.js'
import {Scene,Vector3,Quaternion} from 'three'
import {actor,route,cast} from './journey.js'
const V=(...a)=>new Vector3(...a)
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
const axis=new Vector3(0,1,0),p=V()
const norm=n=>Number(n.toFixed(2))
const Q=()=>new Quaternion()
async function run(){
 await setup()
 const host=makeHostiles({scene:new Scene(),ground:0})
 const actors=cast.map((_,i)=>actor(i))
 await host.prime(actors)
 const prev=[]
 for(const a of actors){host.spawn(a);prev.push({gun:a.shootDir.clone(),hip:V(),peak:V()})}
 const metrics=cast.map(()=>({}))
 const sample=(r,key,x,frame)=>{
   if(!Number.isFinite(x))throw Error(key+' invalid at '+frame)
   if(!r[key]||x>r[key].x)r[key]={x,frame}
 }
 for(let f=0;f<1020;f++){
  const t=f/60
  for(const a of actors){
   if(f<720)route(a,t,1/60)
   else {
    a.speed=a.vx=a.vz=0;a.gait='idle';a.aim=1
    a.gaze=a.aimYaw=f<747?Math.PI*2:f<836?Math.PI:f<950?0:Math.sin((f-950)*.075)*.94
    a.yaw=f<747?Math.PI*2:f<836?Math.PI:0
    a.lean=f>=950?Math.sin((f-950)*.09):0
   }
  }
  host.tick(1/60,actors,t)
  for(const [j,a] of actors.entries()){
    if(a.firing)host.bang(a)
    const e=host.inspect(a),m=e.rig.body.map,r=metrics[j],q=prev[j]
    for(const s of [-1,1]){
      const A=m['thigh'+s],B=m['knee'+s],C=m['foot'+s]
      const upper=A.pos.distanceTo(B.pos),lower=B.pos.distanceTo(C.pos)
      sample(r,'thighMm',Math.abs(upper-B.offset.length())*1000,f)
      sample(r,'shinMm',Math.abs(lower-C.offset.length())*1000,f)
      sample(r,'ankleYaw',Math.abs(wrap(Math.atan2(C.b.matrixWorld.elements[8],C.b.matrixWorld.elements[10])-e.h.travel.root))*180/Math.PI,f)
      const kn=m['kn'+s+'_1'].pos.clone().lerp(m['kn'+s+'_2'].pos,.5)
      const grip=s===1?e.rig.spec.gripL:e.rig.spec.gripR
      const ref=p.fromArray(grip).applyMatrix4(e.rig.parts[16].matrixWorld)
      sample(r,s===1?'supportGap':'triggerGap',kn.applyMatrix4(e.rig.group.matrixWorld).distanceTo(ref)*1000,f)
    }
    sample(r,'spineBend',m.hip.q.angleTo(m.chest.q)*180/Math.PI,f)
    sample(r,'neckBend',m.chest.q.angleTo(m.head.q)*180/Math.PI,f)
    if(f>1){
       sample(r,f>=720?'turnSnap':'gunSnap',q.gun.angleTo(a.shootDir)*180/Math.PI,f)
       sample(r,'hipDelta',q.hip.distanceTo(m.hip.pos)*1000,f)
    }
    q.gun.copy(a.shootDir);q.hip.copy(m.hip.pos)
  }
 }
 for(const [j,r] of metrics.entries())console.log(actors[j].citizen,Object.entries(r).map(([k,a])=>k+':'+norm(a.x)+'@'+a.frame).join(' '))
 host.dispose()
}
run().catch(e=>{console.error(e.stack);process.exitCode=1})
