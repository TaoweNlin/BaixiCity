from verify_ui import check,root
from bench195 import save
from pathlib import Path
import sys,statistics as s
source=Path(sys.argv[1]).resolve(strict=True)
folder=root/'output/bench21'
with check(source,size=(2560,1440),suffix='#audit') as p:
 p.wait_for_selector('body[data-ready=yes],body[data-error]',state='attached',timeout=180000)
 assert not p.evaluate('document.body.dataset.error')
 p.keyboard.press('Shift')
 d={}
 for label,steps,move in [('book',43,False),('run',76,True)]:
    p.evaluate('''async([count,move])=>{
      for(let i=0;i<count;i++){
        qa.update(1/60,{side:0,fwd:move?1:0,sprint:move},performance.now())
        if(i%3===2)await qa.look.native.device.queue.onSubmittedWorkDone()
      }
      await qa.look.native.device.queue.onSubmittedWorkDone()
    }''',[steps,move])
    r=d[label]=p.evaluate((root/'qa/surface21.js').read_text('utf8'),dict(trials=26,kind=sys.argv[3] if len(sys.argv)>3 else 'profile'))
    save(folder/(sys.argv[2]+'.json'),d)
    rows=sorted([(round(s.mean(v),3),i)for i,v in enumerate(zip(*r['frames']))],reverse=True)
    print(label,r['base'].get('geometry'),len(r['labels']),sum(v for v,j in rows),flush=True)
    for v,i in rows[:15]:print(v,r['labels'][i][:53],'' if i<2 else str(r['rows'][i-2]['first'])[:66],flush=True)
