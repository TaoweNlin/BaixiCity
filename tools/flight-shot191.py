"""Two WebGPU takes. Orbit on the launch pad, followed by a fixed-step
controlled flight. No frames from the illustrated concept are composited."""
def take(code):
 return e('async()=>{'+code+'}')
take("""
const j=qa.jobs,m=j.model,cc=m.campaign,a=g.a,view=g.camera.view
j.open('board','current')
j.press('travel')
await walk(16,{},4,5)
qa.show()
const gate=m.nav.targets.get('gate.1')
const {x,y,z,radius:R,normal:N}=gate
hud(false)
g.hero.root.visible=false
const orbit=async f=>{
  qa.advance(2,{},false)
  const u=f/80
  const pan=-1.25+u*1.84
  const range=3.22-u*.642
  const v=-.113+.191*u
  c.position.set(x+(pan*N.z-N.x*range)*R,y+v*R,z+(-pan*N.x-N.z*range)*R)
  c.lookAt(x,y,z)
  c.fov=54;c.updateProjectionMatrix();c.updateMatrixWorld()
  c.userData.updateStep=1/30;c.userData.blur=0;c.userData.lens=null;c.userData.scope=false
  if(!f)n.frame.reset()
  l.draw(g.city,g.hero,a,g.clock)
  await n.device.queue.onSubmittedWorkDone()
}
const launch=async()=>{
  g.hero.root.visible=true
  qa.show()
  g.use()
  await walk(187,{},6,4)
  hud(true)
}
const pilot=async f=>{
  for(let k=0;k<2;k++){
    const t=m.nav.goal
    let input={fwd:1}
    if(t?.index!=null){
      const dx=t.x-a.x-a.vx*.273,dz=t.z-a.z-a.vz*.273
      const turn=Math.atan2(dx,dz)
      const delta=Math.atan2(Math.sin(turn-view.yaw),Math.cos(turn-view.yaw))
      const off=t.y-a.y-1.02-a.vy*.265
      view.yaw+=Math.max(-.034,Math.min(.034,delta))
      const targetPitch=Math.min(.066,-.176+f*.0056)
      view.pitch+=(targetPitch-view.pitch)*.081
      input.ascend=off>1.4
      input.descend=off< -1.4
    }
    qa.advance(1,input,k===1)
  }
  await n.device.queue.onSubmittedWorkDone()
  return [cc.stage?.id, a.status, a.x, a.y, a.z,cc.run?.metrics.centred]
}
Object.assign(window,{j,m,cc,a,orbit,launch,pilot})
for(let k=0;k<9;k++)await orbit(0)
""")
frames=out/'frames'
frames.mkdir(exist_ok=True)
deltas=[]
for f in range(270):
 if f==81:
    take('await launch()')
    assert take('return cc.stage?.id==="gate.1"')
 if f<81:
    e('async f=>await orbit(f)',f)
 else:
    point=e('async f=>await pilot(f)',f-81)
    deltas.append(point)
 p.screenshot(path=frames/('%04d.jpg'%f),type='jpeg',quality=96,timeout=30000)
 if f%45==0:report('recording',f,(deltas[-1][:2] if deltas else 'orbit'))
stats={'rate':30,'overview':81,'flow':len(deltas),'stages':list(dict.fromkeys(x[0] for x in deltas)),
       'last':deltas[-1],'trace':deltas,'errors':e('n.errors')}
(out/'flight-shot.json').write_text(json.dumps(stats,ensure_ascii=False,indent=1),encoding='utf8')
assert not stats['errors'] and 'gate.3' in stats['stages'],stats['stages']
report(stats['stages'])
