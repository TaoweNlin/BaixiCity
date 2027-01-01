run("""async()=>{const g=qa.game,n=qa.look.native
Object.assign(window,{g,n})
const j=qa.jobs,m=j.model,cc=m.campaign,host=m.depot.host,a=g.a
const eye=async(t=6)=>{for(let i=0;i<t;i++){qa.advance(1,{},true);if(i%5===0)await n.device.queue.onSubmittedWorkDone()}}
const ms=()=>({panel:j.getPage(),inRoom:g.inScene,page:qa.state.panel,stage:cc.stage?.id,context:g.context?.title,agent:a.status,active:host.current?.title,hits:cc.run?.metrics,where:[a.x,a.y,a.z],errors:n.errors.slice(-2)})
const go=async(x,z,opts={})=>{
 let remaining,old,stuck=0,dist=0
 for(let i=0;i<520;i++){
   const dx=x-a.x,dz=z-a.z
   remaining=Math.hypot(dx,dz)
   if(remaining<(opts.stop??.426))break
   if(i>6&&Math.abs(remaining-old)<.001)stuck++
   else stuck=0
   if(stuck>12||qa.state.panel)break
   old=remaining
   const view=g.camera.view
   const dir=Math.atan2(dx,dz)
   const delta=Math.atan2(Math.sin(dir-view.yaw),Math.cos(dir-view.yaw))
   view.yaw+=Math.min(.071,Math.max(-.071,delta))
   const align=view.yaw-dir
   const t=host.current?.timer
   const beam=-.207+3.18*Math.sin(t*1.24-.5)
   const lookAhead=Math.sign(dz)*.371
   const jump=opts.jump&&a.grounded&&Math.abs(beam-a.z-lookAhead)<.87
   qa.advance(1,{fwd:Math.cos(align),side:Math.sin(align),sprint:remaining>1.8,jump},i%22===0)
   if(i%110===0)await n.device.queue.onSubmittedWorkDone()
   if(opts.room&&!g.inScene)break
 }
 await eye(13)
 return {stop:[a.x,a.z],remaining,stuck,context:g.context?.title}
}
Object.assign(window,{j,m,cc,host,ms,go,eye,a})
if(cc.run)cc.abandon()

}""")
key('F2');click('pick:2');click('travel')
ck("j.getPage()==='ready'")
key('e')
step(53);snap('launch')
step(131);snap('air')
ck("g.a.status==='air'&&cc.stage.id==='gate.1'")
key('g')
ck("j.getPage()==='leaveAir'")
snap('leave-race')
key('Escape');ck("!qa.state.panel&&cc.status==='active'")
run("""async()=>{const gates=[],view=g.camera.view
Object.assign(window,{gates,testFlight:async(frames=65)=>{
for(let i=0;i<frames;i++){
  const t=m.nav.goal
  if(!t||t.index==null)break
  const bal=.272
  const dx=t.x-a.x-a.vx*bal,dz=t.z-a.z-a.vz*bal
  const turn=Math.atan2(dx,dz)
  const delta=Math.atan2(Math.sin(turn-view.yaw),Math.cos(turn-view.yaw))
  const off=t.y-a.y-1.02-a.vy*.258
  view.yaw+=Math.max(-.052,Math.min(.052,delta));view.pitch=.045
  const k=cc.stage.id
  qa.advance(1,{fwd:1,ascend:off>1.4,descend:off< -1.4},i%16===0||i===frames-1)
  if(k!==cc.stage?.id)gates.push({id:k,t:cc.run?.age??cc.records.current?.last?.ticks,p:[a.x,a.y,a.z].map(q=>Math.round(q)),centre:cc.run?.metrics.centred})
  if(i%48===0)await n.device.queue.onSubmittedWorkDone()
}
for(let r=0;r<5;r++)qa.show()
await n.device.queue.onSubmittedWorkDone()
return [a.status,cc.stage?.id,cc.run?.clock?.elapsed,cc.status,Math.floor(a.y),Math.floor(a.x),Math.floor(a.z)]
}})}""")
for k in range(20):
    status=run('testFlight(92)')
    print('gate',k,status,flush=True)
    if k in [2,5] or status[3]=='idle':snap('course'+str(k))
    if status[3]=='idle':break
ck("cc.status==='idle'&&cc.records.current?.clears===1")
snap('finishSky')
click('again');key('e');step(202)
ck("g.a.status==='air'")
run("cc.tick(cc.remaining);qa.show()")
snap('timeout')
ck("cc.status==='failed'")
click('retryNow');step(16);ck("cc.status==='active'&&cc.stage.id==='launch'")
key('F2');click('abandon');click('leaveNow')
key('F2');click('pick:0');click('travel');step(10)
run('qa.pose(462.26,-35.68,1.57)')
step(10);key('e');show();click('agree');step(9)
key('e');step(128)
run("qa.pose(850.6,36.1,0)")
step(12);key('e');step(136)
ck("cc.records.parcel.clears===1")
click('more');click('pick:3');click('travel');snap('sort')
key('e')
p.wait_for_selector('body[data-room=yes]',state='attached',timeout=50000)
step(12)
snap('depot')
ck("g.inScene&&cc.run.id==='relay'")
key('F2');snap('pause')
click('retry');click('retryNow');step(16)
key('e');p.wait_for_selector('body[data-room=yes]',state='attached',timeout=44000)
step(10);ck('g.inScene')
def goto(x,z):
    return run('([x,z])=>go(x,z,{room:true,jump:true})',[x,z])
for part in range(3):
    x,z,station=run("(()=>{const v=host.current.order[host.current.progress];return [v.x,v.z-1.57,v.letter]})()")
    for pt in [(0,run('a.z')),(0,z),(x,z)]:goto(*pt)
    ck("!!g.context")
    run("g.camera.view.yaw=0;g.camera.view.pitch=.166;eye(21)")
    snap('terminal'+str(part));key('e')
    step(51)
    print('station',station,run("host.current.progress"))
ck('host.current.progress===3')
goto(0,run("a.z"));goto(0,9.24)
snap('door')
goto(0,14.6)
snap('dispatch')
ck("!g.inScene&&cc.records.relay.clears===1")
click('finish');show()
ck('qa.state.panel===null')
print('final',run('cc.records'))
