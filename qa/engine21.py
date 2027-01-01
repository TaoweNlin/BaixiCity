"""Offline public sample on the separately distributed ArcForge 2.1."""
import sys,json,time
from pathlib import Path
from verify_ui import check,root
source=Path(sys.argv[1]).resolve(strict=True)
save=root/'output/playwright'/sys.argv[2];save.mkdir(exist_ok=True,parents=True)
with check(source,size=(1440,810)) as p:
 def wait(expr,timeout):
    end=time.monotonic()+timeout/1000
    while time.monotonic()<end:
       if p.evaluate(expr):return
       p.wait_for_timeout(80)
    raise TimeoutError(expr)
 try:
    wait("window.__ARC_QA__?.frame>=6 || !!window.__ARC_QA__?.error",timeout=75000)
    assert not p.evaluate('__ARC_QA__.error')
    print(p.evaluate('__ARC_QA__.stats()'))
    data={}
    for i,grade,label in [(0,'day','lane'),(1,'gold','station'),(2,'day','overlook'),(0,'night','night')]:
        stamp=p.evaluate('''([i,grade])=>{ const q=window.__ARC_QA__; q.pause(true); q.setView(i,true); q.setGrade(grade);q.setTime(2.4); return q.frame }''',[i,grade])
        wait('__ARC_QA__.frame>='+str(stamp+22),timeout=30000)
        p.screenshot(path=save/(label+'.png'),timeout=20000)
        s=data[label]=p.evaluate('__ARC_QA__.stats()')
        print(label,str(s)[:231],flush=True)
        assert not p.evaluate('__ARC_QA__.error')
    (save/'sample.json').write_text(json.dumps(data,ensure_ascii=False,indent=1),'utf8')
    assert data['lane']['pages'] and data['lane']['backend'].lower()=='webgpu'
 except Exception:
    print(p.evaluate('({body:document.body.innerText.slice(0,310), error:String(window.__ARC_QA__?.error)})'))
    p.screenshot(path=save/'failure.png')
    raise
