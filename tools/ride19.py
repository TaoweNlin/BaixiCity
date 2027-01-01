def run(code):
    return e('async()=>{'+code+'}')
def snap(k):
    shot(k,ui=True,jpg=False)
run("""const j=qa.jobs,m=j.model,cc=m.campaign,host=m.depot.host,a=g.a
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
j.open('board','parcel');j.press('travel');await eye(10)""")
for x,z in [(447.8,-43),(454.42,-44.95),(460.8,-44.95),(460.65,-42.58),(462.22,-35.4)]:
    show(run("return await go("+str(x)+","+str(z)+")"))
snap('arrived')
assert run("return m.nav.check('desk',a)"),'Unable to walk to checkout'
run("g.use();qa.show()")
snap('conversation')
run("j.press('agree');await eye(7);g.use();qa.advance(143,{},false);await eye(7)")
snap('outbound')
assert run("return cc.stage.id==='outbound'&&cc.run.items.proof===1")
for x,z in [(460.64,-36.26),(460.51,-44.65),(454.53,-44.94),(454.53,-50.95),(454.53,-56.672)]:
    show(run("return await go("+str(x)+","+str(z)+")"))
show(run("""g.camera.view.yaw=Math.PI/2;qa.command('bike');await eye(4);g.use();qa.advance(154,{},false);await eye(6);return ms()"""))
snap('start-ride')
if not run("return a.status==='ride'"):
    report('restore pickup for test',run("return ms()"))
    run("j.open('board');j.press('retry');j.press('retryNow');await eye(12);await go(454.53,-56.672);g.camera.view.yaw=Math.PI/2;qa.command('bike');await eye(4);g.use();qa.advance(163,{},false);await eye(6)")
assert run("return a.status==='ride'")
show(run("""let max=0
  for(let i=0;i<1200;i++){
    const u=Math.max(0,Math.min(1,(a.x+8-480)/96)),z=-58+8*u*u*(3-2*u)
    const desired=Math.atan2(8,z-a.z)
    const diff=Math.atan2(Math.sin(desired-a.yaw),Math.cos(desired-a.yaw))
    qa.advance(1,{fwd:1,sprint:true,side:Math.min(1,Math.max(-1,-diff*3.4))},i%22===0)
    if(i%110===0)await n.device.queue.onSubmittedWorkDone()
    if((cc.run.metrics.riding??0)>120)break
  }
  await eye(6)
  return ms()"""))
snap('road')
test=run("""qa.advance(110,{brake:true},true);g.use();qa.advance(145,{},true);await eye(5)
j.open('board');const left=cc.remaining;qa.advance(310);const pause=cc.remaining===left;j.press('close')
return {pause,bytes:cc.exportData().length,...ms()}""")
show(test)
assert test['pause']
show(run("""if(a.status==='free')qa.command('takeoff')
    if(a.status!=='air')return {reason:document.querySelector('#note')?.innerText,transition:g.movingBetween,inside:g.inside,...ms()}
    qa.advance(280,{ascend:true,sprint:true},true);await eye(7)
    const flyTo=async(x,z)=>{
      for(let i=0;i<820;i++){
        const dx=x-a.x,dz=z-a.z,dist=Math.hypot(dx,dz)
        const yaw=Math.atan2(dx,dz)
        const v=Math.hypot(a.vx,a.vz)
        if(dist<.41&&v<1.8)break
        g.camera.view.yaw=yaw;g.camera.view.pitch=.42
        const fwd=dist<v*v/99?0:Math.min(1,dist*.093)
        qa.advance(1,{fwd},i%22===0)
        if(i%88===0)await n.device.queue.onSubmittedWorkDone()
      }
    }
    await flyTo(850.5,31.6)
    return ms()"""))
snap('arrival-air')
show(run("""if(a.status==='air')qa.command('takeoff');g.camera.view.yaw=0;g.camera.view.pitch=.067
 for(let i=0;i<600&&a.status==='air';i++)qa.advance(1,{},i%32===0)
 await eye(16)
 return ms()"""))
show(run("return await go(850.56,36.69)"))
snap('recipient')
if run("return m.nav.check('dispatch',a)"):
    run("g.use();qa.advance(128,{},false);await eye(6)")
else:
    report('Blocked',run("return ms()"))
    raise AssertionError('Guided delivery did not reach the recipient')
snap('payout')
report('delivery',run("return cc.records.parcel"))
assert run("return cc.records.parcel?.clears===1&&cc.records.parcel?.bonuses===1")
(out/'ride.json').write_text(json.dumps(run("return {record:cc.records.parcel,pause:true,stats:ms()}"),ensure_ascii=False),encoding='utf8')
run("j.open('board','relay');j.press('travel');await eye(20)")
outcome=[]
for n19 in range(3):
    if n19>0:
        run("if(j.getPage())j.press('close');j.open('board','relay');j.press('travel');await eye(9)")
    p.keyboard.press('e')
    p.locator('body[data-room=yes]').wait_for(state='attached',timeout=48000)
    run('await eye(11)')
    show(run("return {...ms(),order:host.current?.order.map(s=>s.letter)}"))
    if not run("return g.inScene"):break
    if n19==0:
        snap('loaded')
        run("qa.command('goto.sakura');qa.command('takeoff');qa.command('photo');qa.command('zx.call');qa.command('map');await eye(17)")
        report('guard',run("return ms()"))
        p.keyboard.press('F2');run("qa.show()");p.wait_for_timeout(300);snap('pause')
        run("j.press('retry');j.press('retryNow');await eye(16)")
        report('retry',run("return ms()"))
        p.keyboard.press('e')
        p.locator('body[data-room=yes]').wait_for(state='attached',timeout=44000)
        run('await eye(10)')
    if n19==1:
        run("cc.tick(cc.remaining);qa.show()")
        report('timeout',run('return ms()'))
        p.wait_for_timeout(300);snap('failed')
        run("j.press('abandonNow');await eye(10)")
    elif n19==2:
        run("j.open('board');j.press('abandon');j.press('abandonNow');await eye(10)")
    else:
        for part in range(3):
            q=run('const v=host.current.order[host.current.progress];return [v.x,v.z-1.57,v.letter]')
            x,z=q[0],q[1]
            for pt in [(0,run('return a.z')),(0,z),(x,z)]:
                show(run("return await go("+str(pt[0])+","+str(pt[1])+",{room:true,jump:true})"))
            if not run("return !!g.context"):break
            run('g.camera.view.yaw=0;g.camera.view.pitch=.166;await eye(25)')
            snap('terminal'+str(part))
            p.keyboard.press('e');run('qa.advance(46,{},true);await eye(5)')
            report('passed',run("return host.current?.progress"))
        if run("return host.current?.progress===3"):
            show(run("return await go(0,a.z,{room:true,jump:true})"))
            show(run("return await go(0,9.24,{room:true,jump:true})"))
            snap('door')
            show(run("return await go(0,14.7,{room:true,jump:true})"))
            p.wait_for_timeout(350);snap('complete')
        else:
            snap('blocked')
            report('missed',run('return ms()'))
            run("cc.abandon()")
    result=run("""const draw=qa.summary().draw;return {...ms(),actors:g.people.all.length,children:l.scene.children.length,geometries:draw.geometries,textures:draw.textures,points:cc.points,record:cc.records.relay,guard:!document.body.dataset.room}""")
    show(result)
    outcome.append(result)
(out/'visits.json').write_text(json.dumps(outcome,ensure_ascii=False,indent=2),encoding='utf8')
