// Offline crowd solver timing and equivalence check. Uses real clothing probes,
// graded skeletons and the same presentation clock as game/client/people.js.
// Optional --against=<release-root> reads an unmodified previous game.
import * as T from 'three'
import {strict as assert} from 'node:assert'
import {Session} from 'node:inspector/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {setPriority,constants} from 'node:os'
setPriority(0,constants.priority.PRIORITY_BELOW_NORMAL)
const option=name=>process.argv.find(x=>x.startsWith('--'+name+'='))?.slice(name.length+3)
const flag=name=>process.argv.includes('--'+name)
const number=Number(option('actors')||82)
const durations=Number(option('frames')||240)
const ticks=Number(option('ticks')||1)
const attachments=flag('props')
const startStop=flag('starts')
const root=new URL('../',import.meta.url)
const source=dir=>dir?pathToFileURL(resolve(dir)+'/'):root
const project=source(option('project'))
const styles=['day','stroll','carry','rush','jog']
const speeds=[1.43,1.14,1.23,1.74,2.81]
const clean=x=>JSON.parse(JSON.stringify(x,(k,v)=>typeof v==='number'?+v.toFixed(6):v))
async function prepare(url){
 const from=name=>import(new URL('game/actors/cast/'+name+'.js',url))
 const props=attachments?(await from('variety/belongings')).belongings:null
 const [{identity},{grade,scaleSole},{buildRig},{createMotion,loadSole},{createKit},{coatSamples},{topVariant},{bottomVariant},{streetPose}]=await Promise.all([
  from('variety/identity'),from('variety/grade'),from('rig'),from('motion'),from('core'),from('envelope'),
  from('variety/tops'),from('variety/bottoms'),from('../../pipeline/pedestrian-pose')])
 const memo=new Map()
 function rows(spec,slot,index){
   const key=spec.id+slot+index
   if(!memo.has(key)){
      const kit=createKit(spec)
      ;(slot==='jackets'?topVariant:bottomVariant)(kit,index)
      for(const b of kit.parts)b.section=slot
      memo.set(key,clean(coatSamples(kit)))
   }
   return memo.get(key)
 }
 return i=>{
   const person=identity(333+i),fit=grade(person)
   const top=rows(fit.source,'jackets',person.coat),bottom=rows(fit.source,'lower',person.bottom)
   const samples=[0,1].map(j=>top[j].concat(bottom[j]))
   const rig=buildRig(fit.source,fit),root=new T.Group()
   const sole=scaleSole(clean(loadSole(fit.source)),fit.t)
   const role=['commuter','passenger','courier','clerk'][i%4],style=styles[i%5]
   const motion=createMotion(rig,root,{seed:person.seed,style,role,samples,sole})
   root.add(rig.top);rig.top.bxDrawJoints=rig.list.map(j=>j.b)
   const pose=streetPose({rig})
   motion.frame(1/60);motion.driver.start=false
   return {i,root,rig,pose,motion,style,props:props?.(root,rig,motion,fit,role),count:samples[0].length+samples[1].length,sole:sole.values.length,
      interval:i<11?1:i<34?3:6,x:i,z:0,yaw:0,debt:0,time:0,blink:0}
 }
}
const modes=['idle','talk','phone','lean','sit','walk','greet','walk','jog','reach','jump','ride','reply','walk','wipe','wait','sip','beckon']
function advance(a,tick,extensive=false){
 const {i,interval,root,pose,rig,motion,style}=a
 const n=Math.floor((tick+1)*ticks),elapsed=n-Math.floor(tick*ticks)
 const dt=elapsed/60
 const mode=startStop?(tick<37||tick>169?'idle':style==='jog'?'jog':'walk'):attachments&&i<2&&tick<116?'walk':extensive?modes[(i+Math.floor(tick/31))%modes.length]:(i%7===0?'idle':i%13===0?'talk':style==='jog'?'jog':'walk')
 const speed=mode==='walk'?speeds[i%5]:mode==='jog'?2.81:0
 const turn=.08*Math.sin(.6*a.time+i)+(tick%73>59?1.32:0)
 a.time+=dt;a.yaw+=turn*dt;a.x+=Math.sin(a.yaw)*speed*dt;a.z+=Math.cos(a.yaw)*speed*dt
 root.rotation.y=a.yaw;root.position.set(a.x,0,a.z)
 a.debt+=dt
 if(tick&&(n+i)%interval>=elapsed&&a.debt*60<interval-.001)return false
 const state={drawn:true,precise:interval===1,low:interval!==1,poseLater:false,speed,forward:speed,turn,
   clock:a.time,phase:tick%31/60,mode,partner:i%2,seatDepth:.46,seatHeight:.46,
   umbrella:attachments&&i===0&&tick<92?Math.max(0,Math.min((tick-19)/25,1,(91-tick)/15)):0,
   bouquet:attachments&&i===1&&tick>=17&&tick<92?1:0,
   prop:mode==='phone'?'phone':mode==='sip'||mode==='wait'||mode==='talk'&&i%2?'cup':undefined}
 pose.sample++
 const lod=interval===1?0:interval===3?1:2
 a.props?.before(Math.min(a.debt,.109),state,lod)
 rig.useLocalOnly(!a.scalar);a.blink=motion.frame(Math.min(a.debt,.109),state);rig.useLocalOnly(false)
 a.props?.after(state,lod,lod!==2)
 a.debt=0
 pose.prepare(rig.top,true);pose.writeLocal()
 return true
}
function street(make,count=number){return Array.from({length:count},(_,i)=>make(i))}
function describe(a){return {actors:a.length,meanProbes:a.reduce((y,b)=>y+b.count,0)/a.length,solePoints:a[0].sole,joints:a[0].rig.list.length}}
function benchmark(crowd,frames,extended=false){
 const times=[]
 let updates=0
 for(let j=0;j<frames;j++){
   const t=performance.now()
   for(const actor of crowd)updates+=Number(advance(actor,j,extended))
   times.push(performance.now()-t)
 }
 times.sort((a,b)=>a-b)
 const ms=times.reduce((a,b)=>a+b,0)
 return {updates,ms,p50:times[Math.floor(.5*times.length)],p95:times[Math.floor(.95*times.length)],usPerUpdate:ms*1e3/updates}
}
async function profile(make){
 const crowd=street(make)
 benchmark(crowd,100)
 const session=new Session()
 session.connect()
 await session.post('Profiler.enable')
 await session.post('Profiler.setSamplingInterval',{interval:100})
 await session.post('Profiler.start')
 const results=benchmark(crowd,durations)
 const {profile:{nodes,samples}}=await session.post('Profiler.stop')
 session.disconnect()
 const map=new Map()
 for(const node of nodes){
    const f=node.callFrame
    const key=(f.functionName||'~')+' '+f.url.split('/').slice(-2).join('/')+':'+(f.lineNumber+1)
    map.set(key,(map.get(key)||0)+node.hitCount)
 }
 const percent=Object.fromEntries([...map].sort((a,b)=>b[1]-a[1]).slice(0,38).map(([k,v])=>[k,+(v/samples.length*100).toFixed(2)]))
 console.log(JSON.stringify({results,percent},null,2))
}
async function compare(make,audit){
 const current=street(make,Math.min(number,38)),reference=street(audit,current.length)
 if(flag('verify'))for(const a of reference){
   a.scalar=true
   a.motion.driver.compiledReach=a.motion.driver.fingerSampler=a.motion.driver.restSampler=null
 }
 let updates=0,max=0,blink=0,nonidentical=0,poseError=0,attachmentsChecked=0,sourceError=0
 for(let t=0;t<durations;t++){
   for(let i=0;i<current.length;i++){
     const a=current[i],b=reference[i]
     const sampled=advance(a,t,true)
     assert.equal(sampled,advance(b,t,true))
     if(!sampled)continue
     updates++
     const aa=a.pose.local,bb=b.pose.local
     for(let j=0;j<aa.length;j++){
       if(aa[j]!==bb[j])nonidentical++
       max=Math.max(max,Math.abs(aa[j]-bb[j]))
     }
     blink=Math.max(blink,Math.abs(a.blink-b.blink))
     if(attachments){
       const items=r=>r.root.children.filter(x=>x!==r.rig.top&&x.visible)
       const left=items(a),right=items(b)
       assert.equal(left.length,right.length)
       for(let j=0;j<left.length;j++){
          const u=left[j],v=right[j]
          assert.equal(u.name,v.name)
          assert.ok(u.position.distanceTo(v.position)<1e-9&&u.scale.distanceTo(v.scale)<1e-9&&Math.abs(u.quaternion.dot(v.quaternion))>1-1e-9)
          attachmentsChecked++
       }
       if(flag('inspect'))for(const key of ['kn-1_1','dip1_2','thumb1','thumbTip-1']){
          const p=a.motion.source.bones[key],q=b.motion.source.bones[key]
          sourceError=Math.max(sourceError,p.pos.distanceTo(q.pos),Math.abs(p.q.x-q.q.x),Math.abs(p.q.y-q.q.y),Math.abs(p.q.z-q.q.z),Math.abs(p.q.w-q.q.w))
       }
       if(t%11===0){
          a.pose.complete();b.pose.complete()
          for(let j=0;j<a.rig.list.length;j++){
             const am=a.rig.list[j].b.matrixWorld.elements,bm=b.rig.list[j].b.matrixWorld.elements
             for(let c=0;c<16;c++)assert.ok(Math.abs(am[c]-bm[c])<2e-8,'Hierarchy mismatch at '+j)
          }
       }
     }
     for(let j=0;j<a.rig.list.length;j++){
       const v=a.rig.list[j],w=b.rig.list[j]
       if(flag('trace')&&Math.max(v.pos.distanceTo(w.pos),Math.abs(v.q.x-w.q.x),Math.abs(v.q.y-w.q.y),Math.abs(v.q.z-w.q.z),Math.abs(v.q.w-w.q.w))>1e-7){
          const life=a.motion.driver.life
          console.log({t,i,j,key:v.key,qA:v.q.toArray(),qB:w.q.toArray(),grip:life.hands.map(x=>[x?.weight,x?.fingerWeight,x?.rain,x?.flower]),mode:a.motion.driver.mode})
          throw Error('Pose diverged')
       }
       poseError=Math.max(poseError,v.pos.distanceTo(w.pos),Math.abs(v.q.x-w.q.x),Math.abs(v.q.y-w.q.y),Math.abs(v.q.z-w.q.z),Math.abs(v.q.w-w.q.w))
     }
   }
 }
 console.log(JSON.stringify({updates,nonidentical,max,blink,poseError,attachmentsChecked,sourceError}))
 assert(max<=1e-6&&blink<1e-10&&poseError<2e-7&&sourceError<2e-7)
 if(attachments)assert(attachmentsChecked>0)
}
const make=await prepare(project)
if(flag('count')){
 const crowd=street(make)
 let total=0,active=0,direct=0,damped=0,observed=0,watchers=0,blocks=0
 const roles={}
 for(let j=0;j<durations;j++){
    for(const a of crowd){
       if(!advance(a,j))continue
       const d=a.motion.driver
       total++;roles[d.mode]=(roles[d.mode]||0)+1
       if(d.amount===1)direct++
       else if(d.amount>.9999997)damped++
       if(d.amount>0)active++
       observed+=d.digitChains[0].fingers[0].kn.observed?1:0
       watchers+=a.rig.watchers.length
       blocks+=a.count
    }
 }
 console.log(JSON.stringify({total,active,direct,damped,observed,watchers,roles,probes:blocks/total,
   watched:crowd[0].rig.watchers.map(o=>o.key),used:crowd[0].rig.list.filter(o=>o.probe).map(o=>o.key)}))
}
else if(flag('arm-cost')){
 const size=Math.min(number,5),plain=street(make,size),native=street(make,size)
 for(const a of plain)a.motion.driver.compiledReach=null
 function pass(group,count){
   let sum=0
   for(let i=0;i<count;i++){
     const t=performance.now()
     for(const a of group){
       a.motion.driver.arm(1,a.motion.source.bones.chest,a.motion.profile.style,{},i*.013,.3,1/60,false)
       a.motion.driver.arm(-1,a.motion.source.bones.chest,a.motion.profile.style,{},i*.013,.3,1/60,false)
     }
     sum+=performance.now()-t
   }
   return sum*1000/(2*count*size)
 }
 for(const list of [plain,native]){benchmark(list,9);pass(list,150)}
 for(let i=0;i<4;i++){
    const result=(i%2?[native,plain]:[plain,native]).map(group=>pass(group,durations))
    console.log(JSON.stringify({usPerArm:i%2?result.reverse():result}))
 }
}
else if(option('ab')){
 const other=await prepare(source(option('ab')))
 const baseline=street(other),current=street(make)
 console.log(JSON.stringify(describe(current)))
 // Alternate ABBA in one process. This keeps transient workstation load
 // from being mistaken for a win across two separate Node launches.
 benchmark(baseline,120);benchmark(current,120)
 const rows=[]
 for(let i=0;i<6;i++){
   const pair=i%2?[current,baseline]:[baseline,current]
   const result=pair.map(c=>benchmark(c,durations))
   const [before,after]=i%2?result.reverse():result
   rows.push({before,after})
 }
 const median=(key,col)=>rows.map(row=>row[key][col]).sort((a,b)=>a-b).slice(2,4).reduce((a,b)=>a+b)/2
 for(const key of ['before','after'])console.log(JSON.stringify({key,p50:median(key,'p50'),p95:median(key,'p95'),usPerUpdate:median(key,'usPerUpdate')}))
 if(flag('verbose'))console.log(JSON.stringify(rows))
}
else if(flag('verify')||option('against'))await compare(make,flag('verify')?make:await prepare(source(option('against'))))
else if(flag('profile'))await profile(make)
else{
 const crowd=street(make)
 console.log(JSON.stringify(describe(crowd)))
 benchmark(crowd,120)
 for(let i=0;i<3;i++)console.log(JSON.stringify(benchmark(crowd,durations)))
}
