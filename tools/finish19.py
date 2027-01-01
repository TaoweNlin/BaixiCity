# Continue the flight from contracts19, without resetting the plane or prescribing positions.
assert run("return cc.stage?.id==='gate.2'&&cc.records.parcel.earned===180&&cc.records.frames.clears===1")
run("""const gates=[{id:'gate.1',centre:cc.run.metrics.centred}],a=g.a,view=g.camera.view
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
}})""")

for k in range(15):
    statuses=run('return await testFlight(92)')
    show(statuses)
    if k in [1,3,6,9,12] or statuses[3]=='idle':snap('course'+str(k))
    if statuses[3]=='idle':break
show(run("return {gates,record:cc.records.current,p:g.a.status,errors:n.errors}"))
(out/'flight.json').write_text(json.dumps(run('return {gates,record:cc.records.current,errors:n.errors}'),ensure_ascii=False,indent=1),encoding='utf8')

assert run("return cc.status==='idle'&&cc.records.current?.clears===1&&gates.length===10")
result=run("return {records:cc.records,points:cc.points,photos:Object.fromEntries(Object.entries(cc.album).map(([k,v])=>[k,v.length])),errors:n.errors,strict:!navigator.onLine&&!document.pointerLockElement}")
assert result['strict'] and len(result['photos'])==3 and not result['errors']
(out/'scores.json').write_text(json.dumps(result,ensure_ascii=False,indent=1),encoding='utf8')
run("qa.jobs.press('close');await eye19();async function eye19(){qa.advance(33,{},true);await n.device.queue.onSubmittedWorkDone()}")
show(run("return {off:document.getElementById('j-hud').hidden,nav:qa.ui.goal,panel:qa.state.panel,air:g.a.status}"))
