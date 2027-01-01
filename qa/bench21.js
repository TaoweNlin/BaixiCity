// Instrument the shipping update() under #audit, once per browser rAF. No
// screenshots, video encoding, synchronous GPU waits or simulation speedup.
()=>{
 const {game:g,look,pref}=qa
 const now=()=>performance.now(),queue=look.native.device.queue
 const native=look.native.generator
 const active=(label)=>label==='combat'||label==='sustained'
 let calls=0
 const renderer=g.draw
 g.draw=function(...args){calls++;return renderer.apply(this,args)}
 const stamp=()=>({ms:now(),clock:g.clock,draws:calls,gen:native?.stats(),mode:g.raid?.state.mode,xyz:[g.a.x,g.a.y,g.a.z],yaw:g.camera.view.yaw})
 const due=[
   [0,'raid.cover'],[.84,'tps.aimDown'],[1.52,'tps.fireDown'],[2.15,'tps.fireUp'],[2.19,'tps.aimUp'],[2.52,'tps.reload'],
   [4.83,'tps.fireDown'],[5.49,'tps.fireUp'],[5.82,'tps.aimDown'],[6.69,'tps.aimUp'],[6.73,'tps.next'],
   [7.95,'tps.aimDown'],[8.62,'tps.fireDown'],[8.91,'tps.fireUp'],[9.13,'tps.aimUp']]
 const rAF=()=>new Promise(resolve=>requestAnimationFrame(resolve))
 const face=g.camera.view.yaw
 const zero=()=>({fwd:0,side:0})
 async function run(label,seconds){
   const combat=active(label),travel=label==='street'||label==='orbit'||label==='loop',begin=stamp(),data=[],events=[],gpuSamples=[]
   let cursor=0,miles=0,last={x:g.a.x,z:g.a.z}
   let prior=await rAF(),first=prior
   const origin=g.clock
   while(g.clock-origin<seconds){
     const ts=await rAF(),ms=ts-prior
     prior=ts
     const start=now(),elapsed=g.clock-origin
     let input=zero()
     if(combat){
       if(!g.raid.playing)break
       while(cursor<due.length&&due[cursor][0]<=elapsed){
          const cmd=due[cursor++][1];qa.command(cmd);events.push([cmd,elapsed])
       }
     }else if(travel){
       // Walk both directions past the shop, yaw across the shop windows
       // and sprint while the streaming and camera occlusion systems run.
       const u=label==='loop'?(elapsed%12)/12:elapsed/seconds,dir=u<.48?1:u<.89?-1:0
       const yaw=label==='orbit'?face+Math.PI*4*u:face+.87*Math.sin(u*11.4)+.33*Math.sin(u*29.8)
       g.camera.view.yaw=yaw
       input={side:-Math.sin(face-yaw)*dir,fwd:Math.cos(face-yaw)*dir,sprint:u>.13&&u<.34||u>.59&&u<.75}
     }
     qa.update(Math.min(.1,Math.max(0,ms*.001)),input,ts)
     const dist=Math.hypot(g.a.x-last.x,g.a.z-last.z)
     miles+=dist;last.x=g.a.x;last.z=g.a.z
     const row=[ms,now()-start,calls-begin.draws,g.clock-origin]
     data.push(row)
     if(data.length%17===0){
       gpuSamples.push([data.length,{...look.native.timer?.snapshot?.()?.ms},{...look.native.streams.metric}])
       const before=now()
       queue.onSubmittedWorkDone().then(()=>row[4]=now()-before)
     }
     if(ts-first>seconds*1700+5000)throw Error('Stopped frame clock '+label)
   }
   const end=stamp()
   await queue.onSubmittedWorkDone()
   return {label,begin,end,data,events,gpuSamples,travel:miles,shots:g.tps?.state.stats.shots,errors:look.native.errors,gpu:look.native.timer?.snapshot?.()?.ms}
 }
 async function enter(){
   const mark=now()
   await qa.command('raid.brief')
   const load=now()-mark
   qa.show()
   await queue.onSubmittedWorkDone()
   if(!g.raid?.active||!g.raid.state.ready)throw Error('Briefing unavailable')
   return {loaded:load,firstStable:now()-mark}
 }
 async function deploy(){
   const mark=now()
   await qa.command('raid.start')
   const sent=now()-mark
   if(!g.raid.playing)throw Error('No deployment')
   qa.update(1/60,zero(),now())
   await queue.onSubmittedWorkDone()
   return {command:sent,firstStable:now()-mark}
 }
 async function leave(){
   const mark=now()
   await qa.command('raid.city')
   const sent=now()-mark
   qa.update(1/60,zero(),now())
   await queue.onSubmittedWorkDone()
   if(g.raid.active||g.world.combatSpace)throw Error('Deck remained active')
   return {command:sent,firstStable:now()-mark}
 }
 async function interpolate(){
   qa.command('settings');qa.command('pref.frameGen.true');qa.command('close')
   await native.warming
   await run('prime',1.6)
   if(!native.ready||native.error)throw Error(native.error||'Generator unavailable')
   return run('street',9)
 }
 const cfg=()=>({api:document.body.dataset.api,quality:look.quality,resolution:[look.canvas.width,look.canvas.height],
  hw:navigator.hardwareConcurrency,dpr:devicePixelRatio,tag:g.location,option:look.options,reach:pref.reach,
  chapter:g.raid?.state.mode,frameGen:!!pref.frameGen,grade:look.grade,actors:pref.crowds,cars:pref.cars,
  layers:pref.layers,reflects:pref.reflections,parallax:pref.parallax,shadows:pref.localShadows,profile:pref.mobileLite,maskErrors:look.native.streams.maskErrors||0,
  vendor:look.native.adapter?.info?.vendor,sky:look.native.frame?.lite,errors:look.native.errors,
  boot:qa.boot,audio:qa.sounds.fault})
 window.perf195={run,enter,leave,deploy,interpolate,cfg}
}