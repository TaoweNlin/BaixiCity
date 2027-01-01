// Fixed-step workload for attributing CPU and GPU time only. Never use
// this section to compute or report production FPS or presentation pace.
()=>{
 const {look,game:g}=qa,t=look.native,s=t.streams,gpu=t.device.queue
 const yaw0=g.camera.view.yaw
 globalThis.budget21=async steps=>{
   const rows=[]
   for(let index=0;index<steps;index++){
     const ts=await new Promise(resolve=>requestAnimationFrame(resolve))
     const u=index/steps,dir=u<.48?1:u<.89?-1:0
     const yaw=yaw0+.87*Math.sin(u*11.4)+.33*Math.sin(u*29.8)
     g.camera.view.yaw=yaw
     const input={side:-Math.sin(yaw0-yaw)*dir,fwd:Math.cos(yaw0-yaw)*dir,sprint:u>.13&&u<.34||u>.59&&u<.75}
     const start=performance.now()
     const before=s.changedPackets
     qa.update(1/60,input,ts)
     const m=s.metric
     const snapshot={...globalThis.__cost21,cpu:performance.now()-start,ops:s.changedPackets-before,groups:m.groups,active:m.active,resident:m.residentItems,cells:g.city.district.cells.stats.buildMs,chars:m.characters}
     if(index%12===0)snapshot.gpu=t.timer?.snapshot?.()?.ms
     rows.push(snapshot)
   }
   await gpu.onSubmittedWorkDone()
   return rows
 }
}