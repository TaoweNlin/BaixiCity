"""Measured against the real WebGPU update loop. Keep recordings out of this process."""
import argparse,os,json,time,hashlib,statistics,subprocess
from pathlib import Path
from verify_ui import check,root
from raid_observe import LoadProbe
def q(xs,p):
 if not xs:return None
 return round(sorted(xs)[round((len(xs)-1)*p)],3)
def segment(d):
 dt=[r[0] for r in d['data']]
 cpu=[r[1] for r in d['data']]
 gpu=[r[4] for r in d['data'] if len(r)>4 and r[4]!=None]
 assert dt
 span=sum(dt)/1000
 n=d['end']['draws']-d['begin']['draws']
 def value(k): return (d['end'].get('gen')or{}).get(k,0)-(d['begin'].get('gen')or{}).get(k,0)
 return dict(ms=round(span*1000),frames=len(dt),native=n,generated=value('generated'),drawHz=round(n/span,2),
    callbackHz=round(len(dt)/span,2),p50=q(dt,.5),p95=q(dt,.95),p99=q(dt,.99),worst=q(dt,1),
    cpu50=q(cpu,.5),cpu95=q(cpu,.95),gpuQueueMedian=q(gpu,.5),spikes100=sum(x>100 for x in dt),
    elapsed=round(d['end']['clock']-d['begin']['clock'],2),metres=round(d['travel'],1),shots=d.get('shots'),mode=d['end'].get('mode'))
def save(p,d):
 p.parent.mkdir(exist_ok=True,parents=True)
 p.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')),'utf8')
def now():return time.monotonic()
def perf(file,mode,out):
 source=file.resolve(strict=True)
 data=dict(input=file.name,length=file.stat().st_size,sha256=hashlib.sha256(file.read_bytes()).hexdigest(),mode=mode,segments={},summary={})
 t=now()
 with LoadProbe() as bootProbe,check(source,size=(1440,810),suffix='#audit-raid' if mode=='raid' else '#audit') as p:
    p.wait_for_selector("body[data-ready=yes],body[data-error]",state='attached',timeout=180000)
    if p.evaluate('document.body.dataset.error'):raise RuntimeError(p.locator('body').inner_text()[:550])
    p.evaluate('async()=>{await qa.look.native.device.queue.onSubmittedWorkDone()}')
    data['readyWall']=round(now()-t,3)
    data['bootLoad']=bootProbe.rows[:]
    bootProbe.close()
    data['spans']={}
    data['readyNavigation']=p.evaluate('performance.now()/1000')
    p.evaluate((root/'qa/bench195.js').read_text('utf8'))
    trace=os.environ.get('TRACE195')=='1'
    if trace:p.evaluate((root/'qa/trace195.js').read_text('utf8'))
    data['cfg']=cfg=p.evaluate("perf195.cfg()")
    print('file',file.name,'boot',data['readyWall'],'view',cfg['resolution'],'quality',cfg['quality'],'lite',cfg.get('sky'),'reach',cfg['reach'],'gpu',cfg.get('vendor'),flush=True)
    assert cfg['resolution']==[1440,810] and cfg['api']=='webgpu' and cfg['quality']=='high' and not cfg.get('sky') and not cfg['errors'] and cfg['reach']>=13000 and not cfg['frameGen']
    p.keyboard.press('Shift')
    def run(label,action):
       mark=time.monotonic()-probe.then
       if trace:p.evaluate("trace195.length=0")
       result=p.evaluate(action)
       if trace:result["costs"]=p.evaluate("trace195.splice(0)")
       data['spans'][label]=[mark,time.monotonic()-probe.then]
       data['segments'][label]=result
       data['summary'][label]=metrics=segment(result)
       print(label,metrics,flush=True)
       save(out,data)
       assert not result['errors']
       if label=='combat':assert result['shots'] and result['end']['mode']=='play'
       if label=='gen2':assert metrics['generated']>20
    with LoadProbe() as probe:
       if os.environ.get('ISOLATE','1')=='1':
          until=now()+125
          while now()<until:
             if len(probe.rows)>=3 and all(row.get('headless',1)==1 for row in probe.rows[-3:]):break
             p.wait_for_timeout(180)
          data['waited']=round(now()-probe.then,2)
          print('headless guard',data['waited'],flush=True)
       data['measureFrom']=time.monotonic()-probe.then
       if mode in ('city','both','gen'):
          p.evaluate("perf195.run('warm',1.8)")
          run('street',"perf195.run('street',12)")
          if mode=='gen':
             run('gen2',"perf195.interpolate()")
       if mode in ('both','raid','battle'):
          if mode!='raid':
             if mode=='both':
                p.evaluate("qa.command('goto.sakura')")
                p.evaluate("perf195.run('warm',1.4)")
             data['go']=p.evaluate('perf195.enter()')
             print('entry',data['go'],flush=True)
          p.evaluate("perf195.run('brief',1.3)")
          assert p.evaluate('qa.game.raid.state.ready')
          data['deploy']=p.evaluate('perf195.deploy()')
          run('combat',"perf195.run('combat',11)")
          data['back']=p.evaluate('perf195.leave()')
          print('deploy',data['deploy'],'back',data['back'],flush=True)
          if mode!='raid':
             p.evaluate("perf195.run('warm',2)")
             run('returned',"perf195.run('street',12)")
             data['again']=p.evaluate('perf195.enter()')
             data['exit2']=p.evaluate('perf195.leave()')
             print('re-enter',data['again'],data['exit2'],flush=True)
    data['load']=probe.rows
    data['overlap']=sum(1 for row in probe.rows if row['t']>=data['measureFrom'] and row.get('headless',1)>1)
    for label,(start,end) in data['spans'].items():
       data['summary'][label]['otherBrowserSamples']=sum(row.get('headless',1)>1 for row in probe.rows if start-.26<=row['t']<=end+.26)
    data['outcome']=p.evaluate("perf195.cfg()")
    assert not data['outcome']['errors'] and not data['outcome'].get('audio')
    print('load observations',len(probe.rows),'peak memory device MiB',max((x.get('memMB',0) for x in probe.rows),default=0),'headless',max((x.get('headless',0) for x in probe.rows),default=0),flush=True)
 save(out,data)
if __name__=='__main__':
 a=argparse.ArgumentParser()
 a.add_argument('file',type=Path)
 a.add_argument('mode',choices=['city','raid','both','battle','gen'])
 a.add_argument('name')
 arg=a.parse_args()
 perf(arg.file,arg.mode,root/'output'/'bench195'/(arg.name+'.json'))
