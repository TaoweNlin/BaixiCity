"""Offline same simulation checkpoints, with no renderer or input patches."""
from pathlib import Path
import argparse,json
from verify_ui import check,root
a=argparse.ArgumentParser()
a.add_argument('file',type=Path)
a.add_argument('tag')
a.add_argument('--quick',action='store_true')
a.add_argument('--release',action='store_true',help='exercise the mission panel and harbor return after the image checkpoints')
args=a.parse_args()
dest=root/'output/playwright'/args.tag
dest.mkdir(exist_ok=True,parents=True)
def sample(p,title,frames=38,move=False):
   s=p.evaluate("""async ({frames,move})=>{
     const g=qa.game,d=qa.look.native.device
     const yaw=g.camera.view.yaw
     for(let i=0;i<frames;i++){
       const u=i/frames
       if(move)g.camera.view.yaw=yaw-.006*i
       qa.update(1/60,{fwd:move?1:0,side:0,sprint:move},performance.now())
       if(i%3===2)await d.queue.onSubmittedWorkDone()
     }
     await d.queue.onSubmittedWorkDone()
     const t=qa.look.native
     return {grade:qa.look.grade,place:g.location,position:[g.a.x,g.a.y,g.a.z],clock:g.clock,
       camera:qa.look.cam.position.toArray(),view:[g.camera.view.yaw,g.camera.view.pitch],
       frames,generated:t.generator?.stats()?.generated,quality:qa.look.quality,far:qa.pref.reach,
       res:[qa.look.canvas.width,qa.look.canvas.height],world:g.city.district.metro.stats.staticWorld,
       maskErrors:t.streams.maskErrors||0,errors:t.errors,water:t.frame.tide.enabled,api:document.body.dataset.api}
   }""",dict(frames=frames,move=move))
   p.wait_for_timeout(350)
   p.screenshot(path=dest/(title+'.png'),scale='css',timeout=30000)
   assert s['api']=='webgpu' and not s['maskErrors'] and not s['errors'] and s['res']==[1440,810] and s['quality']=='high' and not s['generated']
   s['stats']=p.evaluate((root/'qa/analyze21.js').read_text('utf8'))
   if (root/'qa/multi-draw-probe.js').exists():
      s['multi']=p.evaluate((root/'qa/multi-draw-probe.js').read_text('utf8'))
   if s["stats"]["perf"].get("indexRanges",{}).get("groups") and (root/'qa/index-ranges21.js').exists():
      runs=p.evaluate((root/'qa/index-ranges21.js').read_text('utf8'))
      (dest/('ranges-'+title+'.json')).write_text(json.dumps(runs,ensure_ascii=False),'utf8')
   if title=='lane':s['warm']=p.evaluate("qa.warm.filter(q=>q.id==='turn')")
   print('capture',title,s['place'],s['grade'],'mirror',s['water'],s['stats']['frusta'][4]['impact'],'tris',s['stats']['frusta'][0]['impact'],flush=True)
   return s
with check(args.file.resolve(strict=True),size=(1440,810),suffix='#audit') as p:
 p.wait_for_selector('body[data-ready=yes],body[data-error]',state='attached',timeout=180000)
 assert not p.evaluate('document.body.dataset.error'),p.locator('body').inner_text()[-450:]
 p.keyboard.press('Shift')
 s={}
 def capture(k,*args):
    s[k]=sample(p,k,*args)
    (dest/'samples.json').write_text(json.dumps(s,ensure_ascii=False,indent=1),'utf8')
 capture('lane',72)
 capture('sprint',69,True)
 if not args.quick:
    p.evaluate("qa.command('time')")
    if p.evaluate("qa.look.grade!=='night'"):p.evaluate("qa.command('time')")
    capture('night',36)
    p.evaluate("qa.command('time')")
 p.evaluate("qa.command('goto.echo')")
 capture('bridge',46)
 if not args.quick:
    p.evaluate("qa.command('goto.tide')")
    capture('tide',42)
    p.evaluate("qa.command('goto.skyorca')")
    capture('view',46)
    p.evaluate("qa.command('goto.sakura')")
    capture('back',33)
 if p.evaluate("!!qa.look.native.frame.tide.consumers"):
    assert any(x['stats']['frusta'][4]['impact']>0 for x in s.values()),'No visible water case'

 if args.release:
    p.evaluate((root/'qa/bench21.js').read_text('utf8'))
    status={}
    p.keyboard.press('F2')
    p.wait_for_timeout(380)
    status['panel']=p.evaluate("document.body.dataset.panel")
    assert status['panel'],status
    p.screenshot(path=dest/'missions.png')
    p.keyboard.press('Escape')
    p.wait_for_timeout(230)
    if p.evaluate("!!qa.state.panel"):p.evaluate("qa.command('close')")
    p.evaluate("perf195.run('warm',.4)")
    status['brief']=p.evaluate('perf195.enter()')
    p.evaluate("perf195.run('brief',.9)")
    status['deploy']=p.evaluate("perf195.deploy()")
    result=p.evaluate("perf195.run('combat',2.6)")
    status['shots']=result['shots']
    assert result['shots'] and result['end']['mode']=='play' and not result['errors']
    p.screenshot(path=dest/'harbor.png')
    status['returned']=p.evaluate('perf195.leave()')
    p.evaluate("perf195.run('warm',.5)")
    status['state']=p.evaluate("({place:qa.game.location,raid:qa.game.raid.active,errors:qa.look.native.errors,solver:qa.game.city.district.flow.solver?.kind,mask:qa.look.native.streams.maskErrors||0})")
    assert not status['state']['raid'] and not status['state']['errors'] and not status['state']['mask']
    (dest/'release.json').write_text(json.dumps(status,ensure_ascii=False,indent=1),'utf8')
    print('mission',status['panel'],'shots',status['shots'],'return',status['state'],flush=True)
