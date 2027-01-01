"""Identical weather, flight and lens on both sides of a sky comparison."""
e("""async()=>{
   g.jumpTo(-532,-605,-1.664,686)
   g.takeoff('jet')
   g.camera.view.yaw=2.82
   g.camera.view.pitch=-.31
   g.camera.view.length=4.73
   await walk(38,{},3,12)
   Object.assign(window,{flyShot:async(yaw,pitch,grade)=>{
     if(l.grade!==grade) l.switchTime(grade==='gold'?2:grade==='night'?1:false)
     const v=g.camera.view;v.yaw=yaw;v.pitch=pitch
     n.frame.reset()
     for(let i=0;i<26;i++){
       g.draw(1/60)
       if(i%4===3)await n.device.queue.onSubmittedWorkDone()
     }
     await n.device.queue.onSubmittedWorkDone()
     return [g.a.status,...c.position.toArray(),...c.getWorldDirection(c.position.clone()).toArray(),c.fov,l.grade,qa.summary().draw.sky]
   }})
}""")
shots={'north':[2.82,-.31,'day'],'bay':[.64,-.245,'day'],'west':[-1.43,-.36,'day'],'zenith':[2.73,-.468,'day'],'backlit':[-.4,-.39,'day'],'sundown':[1.53,-.22,'gold'],'moon':[3.46,-.29,'night']}
results={}
for name in os.environ.get('BXANGLES','north,bay,west,backlit,sundown,moon').split(','):
 s=e('a=>flyShot(...a)',shots[name])
 report(name,s[:9])
 results[name]=s
 shot(name,ui=False,jpg=False)
 e('()=>hud(true)')
assert not e('n.errors.length')
if os.environ.get('BXTIME'):
 run=e("""async()=>{
  const v=g.camera.view
  l.switchTime(false)
  await flyShot(2.82,-.31,'day')
  const start=n.timer.frames,rows=[]
  const next=()=>new Promise(requestAnimationFrame)
  await next()
  for(let i=0;i<146;i++){
    const t=performance.now()
    v.yaw+=.041;v.pitch=-.31+.072*Math.sin(i*.063)
    qa.update(1/30,{fwd:0,side:0})
    await next();rows.push(performance.now()-t)
  }
  await n.device.queue.onSubmittedWorkDone()
  return {rows,frames:n.timer.samples.filter(f=>f.frame>start),stats:qa.summary().draw.sky}
 }""")
 results['timing']=run
 for k in ['rows','sky','total']:
    data=sorted(run['rows']if k=='rows'else [v[k]for v in run['frames']if k in v])
    if data:report(k,[round(n,3)for n in [sum(data)/len(data),data[int(.95*len(data))],max(data)]])
if os.environ.get('BXEXTRA'):
 for name,args in [('ridge',[.726,-.158,'day']),('arc',[1.74,-.114,'gold'])]:
    results[name]=e('a=>flyShot(...a)',args)
    shot(name,ui=False,jpg=False)
    e('()=>hud(true)')
 e("""async()=>{
    l.switchTime(false)
    await pose(['sakura',0,0,0,-.28,4.52])
    await ease(8)
 }""")
 shot('street',ui=True,jpg=False)
 e("""async()=>{
    const a=g.city.climate
    if(!a)throw Error('Missing weather')
    const saved=a.mode
    a.set(1,true)
    n.sky.invalidate()
    await ease(10)
    window.originalCover=saved
 }""")
 shot('rain',ui=False,jpg=False)
 results['rain']=e('()=>qa.summary().draw.sky')
 e('()=>{g.city.climate.set(window.originalCover,true);hud(true)}')
(out/'skies.json').write_text(json.dumps(results,ensure_ascii=False,indent=1),encoding='utf8')
