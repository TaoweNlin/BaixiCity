# python qa/shadow21.py <timed.html> <result-stem> [trials] [query]
# A fixed-pose diagnostic. Each replay writes a private depth surface.
from verify_ui import check,root
from bench195 import save
from pathlib import Path
import sys
source=Path(sys.argv[1]).resolve(strict=True)
folder=root/'output/bench21'
trials=int(sys.argv[3]) if len(sys.argv)>3 else 12
suffix=('?'+sys.argv[4].lstrip('?') if len(sys.argv)>4 else '')+'#audit'
with check(source,size=(2560,1440),suffix=suffix) as p:
 p.wait_for_selector('body[data-ready=yes],body[data-error]',state='attached',timeout=180000)
 assert not p.evaluate('document.body.dataset.error')
 p.keyboard.press('Shift')
 data={}
 for label,steps,move in [('book',43,False),('run',76,True)]:
    p.evaluate('''async([count,move])=>{
      for(let i=0;i<count;i++){
        qa.update(1/60,{side:0,fwd:move?1:0,sprint:move},performance.now())
        if(i%3===2)await qa.look.native.device.queue.onSubmittedWorkDone()
      }
      await qa.look.native.device.queue.onSubmittedWorkDone()
    }''',[steps,move])
    r=data[label]=p.evaluate((root/'qa/shadow21.js').read_text('utf8'),dict(trials=trials))
    save(folder/(sys.argv[2]+'.json'),data)
    print(label,'policy',r['policy'],'indices',r.get('indexStats'),'depth differences',[a['depthMismatches'] for a in r['layers']],flush=True)
    print('camera', r.get('shell'), {k:round(v,4) for k,v in r['ms'].items() if k.startswith('prepass/')},flush=True)
    for i in range(len(r['layers'])):
       print(i,{name.split('/')[1]:round(ms,4) for name,ms in r['ms'].items() if name.startswith('s'+str(i)+'/')},flush=True)
