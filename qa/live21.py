"""Normal pointer-safe, offline, non-audit entry. Time actual canvas acquisitions.
Key events enter the browser's real input handlers. No screenshots during samples.
"""
import argparse, os, statistics, json, time
from pathlib import Path
from verify_ui import check,root
from raid_observe import LoadProbe
from bench195 import q,save
a=argparse.ArgumentParser()
a.add_argument('file',type=Path);a.add_argument('tag');a.add_argument('--repeat',type=int,default=2)
a.add_argument('--profile',action='store_true',help='record CPU samples, timings are diagnostic only')
a.add_argument('--route',action='store_true',help='drive the normal mouse drag & key listeners via the DOM clock')
a.add_argument('--width',type=int,default=1440)
a.add_argument('--timeline',action='store_true',help='attribute browser and compositor tasks on the isolated render only')
a.add_argument('--diagnostics',action='store_true',help='collect long tasks on a clock-enabled development build')
arg=a.parse_args()
if arg.timeline:arg.diagnostics=True
extent=(arg.width,arg.width*9//16)
out=root/'output/live21'/(arg.tag+'.json')
shot=root/'output/playwright'/arg.tag
shot.mkdir(exist_ok=True,parents=True)
start=time.monotonic()
with check(arg.file.resolve(strict=True),size=extent) as p:
 p.wait_for_selector('body[data-ready=yes],body[data-error]',state='attached',timeout=180000)
 assert not p.evaluate('document.body.dataset.error'),p.locator('body').inner_text()[-450:]
 assert p.evaluate("([w,h])=>typeof qa==='undefined' && document.body.dataset.api==='webgpu' && city.width===w && city.height===h",list(extent))
 pref=p.evaluate("JSON.parse(localStorage.getItem('baixi.city.preferences.1')||'{}')")
 assert not pref.get('frameGen') and not pref.get('mobileLite') and pref.get('quality','high')=='high'
 data=dict(file=arg.file.name,pref=pref,readyWall=time.monotonic()-start,segments=[])
 print('ready',round(data['readyWall'],1),pref.get('quality','auto'),flush=True)
 p.evaluate("""()=>{
    const ctx=city.getContext('webgpu'), fn=ctx.getCurrentTexture
    const trace=window.liveTrace={samples:[],frames:[],running:false}
    ctx.getCurrentTexture=function(){
      const surface=fn.apply(this,arguments)
      if(trace.running&&trace.last!==surface) {
        trace.samples.push(performance.now())
        trace.last=surface
      }
      return surface
    }
    const raf=ts=>{if(trace.running)trace.frames.push([ts,performance.now()]);requestAnimationFrame(raf)}
    requestAnimationFrame(raf)
    trace.reset=()=>{trace.samples=[];trace.frames=[];trace.stages=[];trace.builds=[];trace.running=true}
    trace.end=()=>{trace.running=false;return {frames:trace.frames,samples:trace.samples,stages:trace.stages,builds:trace.builds}}
 }""")
 p.keyboard.press('Shift')
 p.wait_for_timeout(2700)
 def segment(label,fn):
    p.evaluate('liveTrace.reset()')
    fn()
    obs=p.evaluate('liveTrace.end()')
    v=obs['samples'];dt=[y-x for x,y in zip(v,v[1:])]
    vs=[r[0]for r in obs['frames']]
    tick=[y-x for x,y in zip(vs,vs[1:])]
    assert len(dt)>20 and abs(len(dt)-len(tick))<6, (len(dt),len(tick))
    s=dict(label=label,hz=round(1000/statistics.mean(dt),2),p50=q(dt,.5),p95=q(dt,.95),p99=q(dt,.99),max=q(dt,1),vsync95=q(tick,.95),count=len(dt),slow=sum(x>33.45 for x in dt))
    print(s,flush=True)
    data['segments'].append(dict(summary=s,observed=obs));save(out,data)
 def play():
    p.keyboard.down('w')
    p.keyboard.down('Shift')
    p.keyboard.down('ArrowLeft')
    p.wait_for_timeout(250)
    p.keyboard.up('ArrowLeft')
    p.wait_for_timeout(1160)
    p.keyboard.down('ArrowRight')
    p.wait_for_timeout(536)
    p.keyboard.up('ArrowRight')
    p.wait_for_timeout(1140)
    p.keyboard.up('Shift')
    p.keyboard.up('w')
    p.keyboard.down('s')
    p.keyboard.down('ArrowLeft')
    p.wait_for_timeout(420)
    p.keyboard.up('ArrowLeft')
    p.wait_for_timeout(1550)
    p.keyboard.down('Shift')
    p.keyboard.down('ArrowRight')
    p.wait_for_timeout(300)
    p.keyboard.up('ArrowRight')
    p.wait_for_timeout(780)
    p.keyboard.up('s')
    p.keyboard.up('Shift')
    p.wait_for_timeout(300)
 def yaw():
    for key in ('ArrowLeft','ArrowRight'):
       p.keyboard.down(key);p.wait_for_timeout(2640);p.keyboard.up(key)
 if arg.diagnostics:
    trace=p.context.new_cdp_session(p)
    traces=[]
    def events(ev):
       for row in ev['value']:
          if row.get('dur',0)>=(60 if arg.timeline else 1200) or row['name'] in ('TracingStartedInBrowser','process_name','thread_name','bx-drag-start','bx-drag-end'):
             traces.append(dict(dur=row.get('dur',0),name=row['name'],ts=row.get('ts'),pid=row.get('pid'),tid=row.get('tid'),arg=row.get('args',{}).get('name')))
    trace.on('Tracing.dataCollected',events)
    trace.send('Tracing.start',dict(categories='devtools.timeline,v8,blink.user_timing,disabled-by-default-v8.gc'+(',gpu,cc,toplevel' if arg.timeline else ''),transferMode='ReportEvents'))
    p.evaluate("()=>{liveTrace.diagnostics=true;performance.mark('bx-drag-start')}")
    data["diagnostic"]=True
 if arg.profile:
    client=p.context.new_cdp_session(p)
    client.send("Profiler.enable")
    client.send("Profiler.setSamplingInterval",dict(interval=570))
    client.send("Profiler.start")
    data["diagnostic"]=True
 with LoadProbe() as load:
    if arg.route:
       # Begin the drag with a real browser event in the isolated viewport.
       # There is no OS pointer lock. Dispatch moves on that same pointer
       # and use the ordinary keyboard handlers. Do not touch game state.
       x,y=extent[0]//2,extent[1]//2
       p.evaluate("city.addEventListener('pointerdown',e=>liveTrace.pointer=e.pointerId,{once:true})")
       p.mouse.move(x,y)
       p.mouse.down()
       try:
          for i in range(arg.repeat):
             segment('drag'+str(i),lambda:p.evaluate((root/'qa/travel21.js').read_text('utf-8')))
       finally:p.mouse.up()
    else:
       segment('standing',lambda:p.wait_for_timeout(4350))
       for i in range(arg.repeat):
          segment('turn'+str(i),yaw)
          segment('move'+str(i),play)
 if arg.profile:
    samples=client.send("Profiler.stop")["profile"]
    client.send("Profiler.disable")
    save(out.with_suffix(".cpuprofile"),samples)
 if arg.diagnostics:
    p.evaluate("()=>performance.mark('bx-drag-end')")
    completed=[]
    trace.on('Tracing.tracingComplete',lambda _:completed.append(True))
    trace.send('Tracing.end')
    tries=0
    while not completed and tries<70:
       p.wait_for_timeout(150);tries+=1
    save(out.with_suffix('.long.json'),traces)
    if p.evaluate("!!liveTrace.catalog"): save(out.with_suffix(".map.json"),p.evaluate("liveTrace.catalog"))
    print('recorded',len(traces),'complete',bool(completed),flush=True)
 data['load']=load.rows
 data['finish']=p.evaluate("({res:[city.width,city.height],state:document.body.dataset.gpuState,panel:document.body.dataset.panel,frame:document.querySelector('#bx-frame-rate')?.innerText})")
 print('final',data['finish'],'overlap',sum(x.get('headless',1)>1 for x in load.rows),flush=True)
 save(out,data)
 assert data['finish']['res']==list(extent) and data['finish']['state']=='ready'
 p.screenshot(path=shot/'player.png',scale='css',timeout=30000)
