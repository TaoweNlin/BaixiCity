"""Alternating stationary coverage proof, GPU timestamps and CPU recording. Not a throughput test."""
import argparse,json,time,statistics as st
from pathlib import Path
from verify_ui import root,check
from bench195 import q,save
from raid_observe import LoadProbe
a=argparse.ArgumentParser()
a.add_argument('source',type=Path)
a.add_argument('tag')
a.add_argument('--cycles',type=int,default=2)
args=a.parse_args()
folder=root/'output/playwright'/args.tag
folder.mkdir(exist_ok=True,parents=True)
with check(args.source.resolve(strict=True),suffix='#audit',size=(1440,810)) as p:
 p.wait_for_selector('body[data-ready=yes],body[data-error]',state='attached',timeout=180000)
 assert not p.evaluate('document.body.dataset.error')
 p.evaluate("""async()=>{
   for(let i=0;i<73;i++){qa.update(1/60,{side:0,fwd:0},performance.now());if((i&3)===3)await qa.look.native.device.queue.onSubmittedWorkDone()}
   window.windowPass=async(on,passes=64)=>{
    let g=qa.game,t=qa.look.native,d=t.device,s=t.streams,timer=t.timer
    const start=g.clock
    t.frame.settings.splitWindows=on
    const cpu=[]
    await d.queue.onSubmittedWorkDone()
    let since=timer.samples.at(-1)?.frame??0
    for(let i=0;i<passes;i++){
       await new Promise(r=>requestAnimationFrame(r))
       const now=performance.now()
       g.draw(0,false)
       cpu.push(performance.now()-now)
       if(i===15){await d.queue.onSubmittedWorkDone();since=timer.samples.at(-1)?.frame??0}
    }
    await d.queue.onSubmittedWorkDone()
    await new Promise(r=>setTimeout(r,40))
    if(g.clock!==start)throw Error("Unfrozen simulation")
    return {mode:on,cpu:cpu.slice(16),rows:timer.samples.filter(x=>x.frame>since),stats:s.stats(),errors:t.errors,gen:t.generator.stats()}
   }
 }""")
 cases={}
 with LoadProbe() as load:
  for phase in ('noon','night'):
   if phase=='night':
      p.evaluate("qa.command('time')")
      if p.evaluate("qa.look.grade!=='night'"):p.evaluate("qa.command('time')")
   p.evaluate("windowPass(false,48)")
   for j,on in enumerate([False,True,True,False]*args.cycles):
     mode='split' if on else 'default'
     block=p.evaluate('on=>windowPass(on)',on)
     if not block['rows']:raise Exception('timestamp-query unavailable')
     assert not block['errors'] and not block['stats'].get('maskErrors')
     assert bool(block['stats']['indexRanges'].get('windows'))==on
     if j<2:
       print(phase,mode,block['stats']['indexRanges'],flush=True)
       p.screenshot(path=folder/(phase+'-'+mode+'.png'),timeout=20000)
       probe=p.evaluate((root/'qa/index-ranges21.js').read_text('utf8'))
       save(folder/('ranges-'+phase+'-'+mode+'.json'),probe)
       if phase=='noon' and on:save(folder/'ranges-test.json',probe)
       print('net triangles',probe.get('savings'),flush=True)
     cases.setdefault(phase+'-'+mode,[]).append(block)
   for which in (phase+'-default',phase+'-split'):
     rows=[v for b in cases[which] for v in b['rows']]
     cpu=[v for b in cases[which] for v in b['cpu']]
     print(which,len(rows),'cpu',q(cpu,.5),q(cpu,.95),'gpu',[(k,q([x.get(k,0)for x in rows],.5),q([x.get(k,0)for x in rows],.95))for k in ['total','cull','geometry','shadow0','shadow1','shadow2']],flush=True)
   save(folder/'proof.json',dict(cases=cases,load=load.rows))
 print('overlap',sum(row.get('headless',1)>1 for row in load.rows))
