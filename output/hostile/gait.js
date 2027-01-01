import {Scene,Vector3,Quaternion,Matrix4} from 'three'
import {setup} from './setup.js'
import {makeHostiles} from '../../game/raid/hostile/index.js'
import {cast,actor,route} from './journey.js'

const V=(...a)=>new Vector3(...a),p=V(),inv=new Quaternion()
function pad(r,s,h){
 const support=h.travel?.step[s<0?0:1]
   const points=[]
   for(const mesh of r.citizen.group.draws){
     if(mesh.material.side===1||!mesh.geometry.name.endsWith('/ bottoms'))continue
     const g=mesh.geometry.attributes
     for(let i=0;i<g.position.count;i++){
        const id=g.skinIndex.getX(i),o=r.body.list[id]
        if(o.key!=='foot'+s&&o.key!=='toe'+s)continue
        p.fromBufferAttribute(g.position,i).applyMatrix4(mesh.bindMatrix).applyMatrix4(r.body.skeleton.boneInverses[id])
        if(p.y<.013)points.push({b:o.b.matrixWorld,p:p.clone()})
     }
   }
   let previous=null,old=V(),contact=false,last=V(),init=false,land=true
   return (metrics,dt,state,clock)=>{
     let low=Infinity,id=null
     for(const x of points){
       const y=p.copy(x.p).applyMatrix4(x.b).y
       if(y<low){low=y;id=x}
     }
     if(low<metrics.floor)metrics.floor=low
     metrics.lift=Math.max(metrics.lift,low)
     if(low>.017)land=false
     if(!land&&low<.002){metrics.lands++;land=true}
     if(previous&&low<.002&&contact){
       p.copy(previous.p).applyMatrix4(previous.b)
       const drift=Math.hypot(p.x-old.x,p.z-old.z)
       if(process.env.VERBOSE==='1'&&drift>.012&&dt<.02){
         const tr=r.citizen.driver,track=tr.feet[s<0?0:1]
         console.log('slip',clock.toFixed(3),r.person.number,s,'mm',mm(drift),'raw',+track.contact,'lift',mm(track.lift),'swing',round(track.swing),'pivot',!!track.pivot,'plant',+!!support?.planted,'adv',tr.travel.measured,'adj',support?.adjust.toArray().map(mm),'c',round(h.crouch),'root',round(h.travel?.root||0))
       }
       metrics.pads.push(drift)
       if(drift>metrics.peak){metrics.peak=drift;metrics.at=clock}
     }
     previous=id;contact=low<.002
     old.copy(previous.p).applyMatrix4(previous.b)
     p.setFromMatrixPosition(r.body.map['foot'+s].b.matrixWorld)
     if(init)metrics.warp=Math.max(metrics.warp,p.distanceTo(last))
     last.copy(p);init=true
   }
}
const round=x=>Number(x.toFixed(3))
const percent=(list,q)=>!list.length?0:list.slice().sort((a,b)=>a-b)[Math.floor((list.length-1)*q)]
const pack=()=>({floor:99,lift:0,lands:0,pads:[],peak:0,at:0,warp:0,aim:0,head:0,bodyYaw:0})
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
const mm=v=>Math.round(v*10000)/10
async function verify(){
 await setup()
 const host=makeHostiles({scene:new Scene(),ground:0}),actors=cast.map((_,i)=>actor(i))
 await host.prime(actors)
 for(const fps of [60,30]){
   host.clear(true)
   const test=actors.map((a,i)=>{
     Object.assign(a,actor(i));host.spawn(a)
     const r=host.inspect(a).rig
     const {h}=host.inspect(a)
     return {r,feet:[pad(r,-1,h),pad(r,1,h)]}
   })
   const byState=new Map(),times=[]
   for(let frame=0;frame<12*fps;frame++){
      const t=frame/fps,dt=1/fps
      let state
      for(const a of actors)state=route(a,t,dt)
      const begin=performance.now()
      host.tick(dt,actors,t)
      times.push(performance.now()-begin)
      if(!byState.has(state))byState.set(state,pack())
      const m=byState.get(state)
      for(const [k,a] of actors.entries()){
         const {r,feet}=test[k]
         for(const measure of feet)measure(m,dt,state,t)
         if(a.firing){
            host.bang(a)
            const dx=wrap(Math.atan2(a.shootDir.x,a.shootDir.z)-a.aimYaw)
            m.aim=Math.max(m.aim,Math.abs(dx)*180/Math.PI)
         }
         const h=r.body.map.head.b.matrixWorld.elements
         m.head=Math.max(m.head,Math.abs(wrap(Math.atan2(h[8],h[10])-a.gaze))*180/Math.PI)
         const hip=r.body.map.hip.b.matrixWorld.elements
         if(!hip.every(Number.isFinite)||!a.head.toArray().every(Number.isFinite))throw Error('pose NaN '+state)
      }
   }
   console.log(fps,'fps, tick p50/p95',round(percent(times,.5)),round(percent(times,.95)),'ms per five actors')
   console.log('state, low, lift, plants/actor, drift50, drift95, peak, peakFrame, footJump, shot err (°), gaze max (°)')
   for(const [name,s] of byState){
     console.log(name,mm(s.floor),mm(s.lift),round(s.lands/actors.length),mm(percent(s.pads,.5)),mm(percent(s.pads,.95)),mm(s.peak),round(s.at),mm(s.warp),round(s.aim),round(s.head))
   }
 }
 host.dispose()
}
verify().catch(e=>{console.error(e.stack);process.exitCode=1})
