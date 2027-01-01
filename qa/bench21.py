"""Repeatable high-quality traversal, with an optional separate diagnostic mode."""
from bench195 import segment,save,now,q
from verify_ui import check,root
from raid_observe import LoadProbe
import json,time,hashlib,os,argparse
from pathlib import Path

def perf(file,mode,out):
 source=file.resolve(strict=True)
 data=dict(input=file.name,length=file.stat().st_size,sha256=hashlib.sha256(file.read_bytes()).hexdigest(),mode=mode,segments={},summary={})
 dev=mode in ('inspect','profile','trace','motion','budget','isolate')
 width=int(os.environ.get('BX_FRAME_WIDTH','1440'))
 extent=(width,width*9//16)
 t=now()
 with LoadProbe() as bootProbe,check(source,size=extent,suffix='#audit') as p:
    p.wait_for_selector("body[data-ready=yes],body[data-error]",state='attached',timeout=180000)
    if p.evaluate('document.body.dataset.error'):raise RuntimeError(p.locator('body').inner_text()[:550])
    p.evaluate('async()=>{await qa.look.native.device.queue.onSubmittedWorkDone()}')
    data['readyWall']=round(now()-t,3)
    data['bootLoad']=bootProbe.rows[:]
    bootProbe.close()
    data['spans']={}
    data['readyNavigation']=p.evaluate('performance.now()/1000')
    p.evaluate((root/'qa/bench21.js').read_text('utf8'))
    if mode=='trace':p.evaluate((root/'qa/trace21.js').read_text('utf8'))
    data['cfg']=cfg=p.evaluate("perf195.cfg()")
    print('file',file.name,'boot',data['readyWall'],'view',cfg['resolution'],'quality',cfg['quality'],'lite',cfg.get('sky'),'reach',cfg['reach'],'gpu',cfg.get('vendor'),flush=True)
    assert cfg['resolution']==list(extent) and cfg['api']=='webgpu' and cfg['quality']=='high' and not cfg.get('sky') and not cfg['errors'] and cfg['reach']>=13000 and not cfg['frameGen']
    p.keyboard.press('Shift')
    def inspect(name):
       data[name]=p.evaluate((root/'qa/inspect21.js').read_text('utf8'))
       if mode in ('inspect','motion','budget','isolate'):data[name]['extra']=p.evaluate((root/'qa/analyze21.js').read_text('utf8'))
       save(out,data)
    def run(label,action):
       mark=time.monotonic()-probe.then
       if mode=='trace':p.evaluate("trace195.length=0")
       result=p.evaluate(action)
       if mode=='trace':result["costs"]=p.evaluate("trace195.splice(0)")
       data['spans'][label]=[mark,time.monotonic()-probe.then]
       data['segments'][label]=result
       data['summary'][label]=metrics=segment(result)
       gpu=[s['total'] for n,s,m in result.get('gpuSamples',[]) if 'total' in s]
       metrics.update(gpu50=q(gpu,.5),gpu95=q(gpu,.95),over33=sum(r[0]>33.45 for r in result['data']),over50=sum(r[0]>50.1 for r in result['data']))
       print(label,'FPS',metrics['drawHz'],'p95',metrics['p95'],'>33ms',metrics['over33'],'cpu',metrics['cpu50'],metrics['cpu95'],'gpu',metrics['gpu50'],metrics['gpu95'],'m',metrics['metres'],flush=True)
       save(out,data)
       assert not result['errors'] and not metrics['generated'] and metrics['native']==metrics['frames']
       if label=='combat':assert result['shots'] and result['end']['mode']=='play'
    with LoadProbe() as probe:
       # Optional short wait for diagnostic runs. Do not hide competing
       # headless browser samples from the recorded overlap counts.
       until=now()+(3 if dev else float(os.environ.get('BX_ISOLATE_SECONDS','125')))
       while now()<until:
          if len(probe.rows)>=3 and all(row.get('headless',1)==1 for row in probe.rows[-3:]):break
          p.wait_for_timeout(180)
       data['measureFrom']=time.monotonic()-probe.then
       print('isolation wait',round(data['measureFrom'],2),'s',flush=True)
       p.evaluate("perf195.run('warm',1.8)")
       if dev:
          inspect('start')
          if mode=='profile':
             c=p.context.new_cdp_session(p)
             c.send("Profiler.enable");c.send("Profiler.setSamplingInterval",dict(interval=530));c.send("Profiler.start")
       if mode in ('motion','isolate'):p.evaluate((root/'qa/motion21-page.js').read_text('utf8'))
       run('street',"perf195.run('street',12)")
       if mode=='isolate':
          data['isolate']=p.evaluate((root/'qa/isolate21.js').read_text('utf8'))
          save(out,data)
       if mode in ('motion','isolate'):data['motion']=p.evaluate('motion21.stop()')
       if mode=='budget':
          p.evaluate((root/'qa/trace21.js').read_text('utf8'))
          p.evaluate((root/'qa/budget21.js').read_text('utf8'))
          data['fixed']=p.evaluate('budget21(500)')
          data['costs']=p.evaluate('trace195.splice(0)')
       if mode=='profile':
          trace=c.send("Profiler.stop")['profile'];c.send("Profiler.disable")
          save(out.with_suffix('.cpuprofile'),trace)
       if dev:inspect('end')
       if mode in ('orbit','long','suite'):
          run('orbit',"perf195.run('orbit',12)")
          if mode in ('long','suite'):
             p.evaluate("qa.command('goto.sakura')")
             p.evaluate("perf195.run('warm',1.8)")
             run('loop',"perf195.run('loop',48)")
       if mode in ('suite','both'):
          p.evaluate("qa.command('goto.sakura')")
          p.evaluate("perf195.run('warm',1.4)")
          data['go']=p.evaluate('perf195.enter()')
          p.evaluate("perf195.run('brief',1.3)")
          assert p.evaluate('qa.game.raid.state.ready')
          data['deploy']=p.evaluate('perf195.deploy()')
          run('combat',"perf195.run('combat',11)")
          data['back']=p.evaluate('perf195.leave()')
          p.evaluate("perf195.run('warm',2)")
          run('returned',"perf195.run('street',12)")
    data['load']=probe.rows
    data['overlap']=sum(1 for row in probe.rows if row['t']>=data['measureFrom'] and row.get('headless',1)>1)
    for label,(start,end) in data['spans'].items():
       data['summary'][label]['otherBrowserSamples']=sum(row.get('headless',1)>1 for row in probe.rows if start-.26<=row['t']<=end+.26)
    data['outcome']=p.evaluate("perf195.cfg()")
    assert not data['outcome']['errors'] and not data['outcome'].get('audio') and not data['outcome']['maskErrors']
    print('observations',len(probe.rows),'peak MiB',max((x.get('memMB',0) for x in probe.rows),default=0),'overlap',data['overlap'],flush=True)
 save(out,data)
if __name__=='__main__':
 a=argparse.ArgumentParser()
 a.add_argument('file',type=Path)
 a.add_argument('mode',choices=['city','orbit','both','suite','long','trace','profile','inspect','motion','budget','isolate'])
 a.add_argument('name')
 arg=a.parse_args()
 perf(arg.file,arg.mode,root/'output'/'bench21'/(arg.name+'.json'))
