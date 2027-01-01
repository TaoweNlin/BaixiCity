"""Collect a local Chromium performance timeline around one real-time fight."""
from raid_pressure import *
from pathlib import Path
import base64
def timeline(file,tag):
 data=dict(file=file,sha256=hashlib.sha256((root/'dist'/file).read_bytes()).hexdigest(),idleGPU=readgpu())
 then=time.monotonic()
 with check(file,size=(1440,810),suffix='#audit-raid') as p:
    boot(p)
    data['bootSeconds']=time.monotonic()-then
    p.evaluate(script.replace('const t0=now(),dt=',"performance.mark('step'+label+i);const t0=now(),dt="))
    print(data,flush=True)
    p.evaluate("bench09.run('brief',34,'real')")
    # Diagnostic isolation only. Never used for reported game timings.
    if '--no-hud' in sys.argv:p.add_style_tag(content='#raidUi,#tpsUi,#hud{visibility:hidden!important}')
    c=p.context.new_cdp_session(p)
    events=[]
    c.on("Tracing.tracingComplete",lambda row:events.append(row))
    c.send('Tracing.start',dict(categories='devtools.timeline,disabled-by-default-devtools.timeline.frame,v8,blink.user_timing,blink,cc,gpu,disabled-by-default-v8.gc,renderer.scheduler,disabled-by-default-gpu.service',transferMode='ReturnAsStream'))
    data['press']=p.evaluate(scenes,dict(hz=185,seconds=11))
    data.update(p.evaluate('bench09.take()'))
    c.send('Tracing.end')
    data['summary']=summarize(data)
    (out/(tag+'.json')).write_text(json.dumps(data,ensure_ascii=False),encoding='utf8')
    then=time.monotonic()
    while not events and time.monotonic()-then<22:p.wait_for_timeout(80)
    stream=events[0]['stream']
    dest=out/(tag+'.trace')
    with dest.open('wb') as w:
        while True:
            item=c.send('IO.read',dict(handle=stream))
            w.write(base64.b64decode(item['data']) if item.get('base64Encoded') else item['data'].encode())
            if item['eof']:break
    c.send('IO.close',dict(handle=stream))
    print('trace',dest.stat().st_size,flush=True)
if __name__=='__main__':timeline(sys.argv[1],sys.argv[2])
