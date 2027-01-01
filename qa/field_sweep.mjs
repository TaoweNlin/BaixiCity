// Consecutive inputs, continuous live character. Do not replace pose matrices.
import {makeWalk,V,turn} from './field_harness.mjs'
import {measureHuman,makeSkeleton,envelopes} from '@arcforge2/physics'
import {readHuman} from '@arcforge2/animation'
import {writeFileSync,mkdirSync} from 'node:fs'
import {performance} from 'node:perf_hooks'
const [tag='sample',hz0='60',count0='9',outfit='relay',which='all']=process.argv.slice(2)
const hz=+hz0,count=+count0,dt=1/hz
const live=makeWalk({outfit}),{hero,a}=live
const d=measureHuman(hero.rig.skeleton,hero.profile,{headDrop:.0165,kneeRadius:.0494})
const k=makeSkeleton(d),q=k.zeros(),lo=k.zeros(),hi=k.zeros()
const {max,min,abs,hypot,round}=Math
const r=v=>round(1000*v)/1000,deg=180/Math.PI
let now='',prior=null,errors=0,i=0,trial=null
const stats={},trials=[],times=[],world=x=>x.clone().applyQuaternion(turn(a.yaw)).add(V(a.x,a.y,a.z))
const point=V(),local=V()
function update(key,val){
 const p=stats[key]??={value:-Infinity,sample:''}
 if(p.value<val){p.value=val;p.sample=now}
 if(!Number.isFinite(val))throw Error('non-finite '+key+' @ '+now)
}
function read(f,old){
 const foot=world(f.ankle),rot=turn(a.yaw).multiply(f.q)
 let y=Infinity
 for(const pad of d.sole){
   const value=point.copy(pad).applyQuaternion(rot).y+foot.y
   if(value<y){y=value;local.copy(pad)}
 }
 const center=local.clone().applyQuaternion(rot).add(foot)
 const low=center.y-Math.abs(rot.x*rot.y+rot.w*rot.z)*2*d.soleWidth*.793
 const contact=low<=.00385
 let slip=0
 if(old){
    const from=local.clone().applyQuaternion(old.rot).add(old.foot)
    if(old.contact&&contact){
       slip=hypot(from.x-center.x,from.z-center.z)*1000
       update('slide',slip)
    }
    update('footSpeed',foot.distanceTo(old.foot)/dt)
 }
 update('depth',-1000*low)
 return {foot,rot,low,slip,contact}
}
function frame(input,stopping=false){
 now=trial.key+(stopping?'_stop@':'_go@')+i++
 const tick=performance.now(),p=live.step(input,dt)
 times.push(performance.now()-tick)
 const rf=read(p.right,prior?.rf),lf=read(p.left,prior?.lf)
 if(process.env.MOTION_TRACE===trial.key){
   const f=hero.stride.motion.feet,source=hero.animator.pose
   if(process.env.MOTION_DOF==='1'){
     const motor=hero.stride.motion.motor
     const angle=arr=>[...arr].map((v,j)=>j===1?round(v*1000):round(v*deg)).filter((v,j)=>[1,3,4,5,27,28,29,30,31,32,33,43,44,45,46,47,48,49].includes(j)).join('/')
     console.log('state',now,angle(motor.q),angle(motor.goal),f.map(t=>r(t.rotation.x)))
   }
   if(stopping)console.log('flags',now,...f.map(q=>[q.held,+q.pressure,+q.arriving,+q.catching,r(q.arc),r(q.prevGap),r(q.recovery.length()),r(q.sweep)].join('/')))
   console.log(now,r(a.speed),...f.map((t,j)=>[t.arc,t.held?1:0,(j?source.left:source.right).ankle.z,t.position.z,t.position.x,(j?p.left:p.right).ankle.z,(j?p.left:p.right).ankle.x,(j?lf:rf).low].map(r).join('/')))
 }
 const feet=[rf,lf],gap=1000*min(lf.low,rf.low)
 const hand=p.contacts.map(h=>world(h.centre)),head=world(p.head)
 readHuman(k,p,q)
 envelopes(k,q,lo,hi)
 for(let j=0;j<k.dims;j++){
    const v=max(q[j]-hi[j],lo[j]-q[j],0)*deg
    update('rom',v)
    if(v>.08)errors++
 }
 if(prior){
   for(let j=0;j<2;j++){
      const speed=hand[j].distanceTo(prior.hand[j])/dt
      update('handSpeed',speed)
      if(stopping)update('handBrake',speed)
   }
   update('headSpeed',head.distanceTo(prior.head)/dt)
   for(const key of ['armR','armL','foreR','foreL','thighR','thighL','shinR','shinL']){
      if(prior.frames[key])update('angular'+key.replace(/[LR]$/, ''),prior.frames[key].angleTo(p.frames[key])/dt)
   }
 }
 if(stopping){
    trial.slide=max(trial.slide,lf.slip,rf.slip)
    if(a.speed<.05&&a.grounded){
       trial.hover=max(trial.hover,gap)
       if(gap>3.85)trial.violations++
       update('stopped',gap)
    }
    if(a.speed<1.2&&a.grounded)update('settling',gap)
    if(a.grounded&&gap>3.85){trial.flight++;trial.streak=max(trial.streak,trial.flight)}
    else trial.flight=0
    if(i<42*hz/60)trial.trace.push([i,r(a.speed),...feet.flatMap(f=>[r(f.low*1000),r(f.slip),round(f.foot.z*1000)]),r(p.base.y)])
 }
 prior={rf,lf,hand,head,frames:p.frames}
}
function sweep(){
 const modes={walk:{fwd:1,creep:true},run:{fwd:1},dash:{fwd:1,sprint:true}}
 trial={key:'idle'};for(let j=0;j<.7*hz;j++)frame({})
 for(const [key,cmd] of Object.entries(modes)){
   if(which!=='all'&&which!==key)continue
   const period=key==='walk'?.802:key==='dash'?.584:.666
   for(let j=0;j<count;j++){
      trial={key:key+'-'+j,hover:0,slide:0,violations:0,streak:0,flight:0,trace:[]}
      trials.push(trial);i=0
      const duration=.684+period*(j/count)
      for(let a0=0;a0<round(duration*hz);a0++)frame(cmd)
      trial.phi=r(hero.driver.runningCycle%1)
      i=0
      for(let a0=0;a0<round(hz*.92);a0++)frame({},true)
   }
 }
}
try{sweep()}finally{live.dispose()}
const costs=times.slice(Math.floor(times.length*.15)).sort((a,b)=>a-b)
const ms=[.1,.5,.9,.95].map(v=>r(costs[Math.floor(v*costs.length)]))
for(const [key,p] of Object.entries(stats))p.value=r(p.value)
const defects=trials.filter(t=>t.violations>0)
console.log(stats)
console.log(trials.length,'stops',defects.length,'with float',defects.slice(0,8).map(t=>t.key+' '+r(t.hover)+' mm').join(', '))
console.log('violations',errors,'ms',ms,times.length,'ticks')
mkdirSync('output/raid10',{recursive:true})
writeFileSync('output/raid10/'+tag+'.json',JSON.stringify({ms,stats,errors,hz,trials}))
