# python qa/leaf21.py <timed.html> <output stem> [trials]
# Run on the same revision as the input HTML. No changes to the shipped game.
from verify_ui import check,root
from bench195 import save
from pathlib import Path
import sys,json,subprocess
source=Path(sys.argv[1]).resolve(strict=True)
folder=root/'output/bench21'
trials=int(sys.argv[3]) if len(sys.argv)>3 else 12
programs=json.loads(subprocess.check_output(['node','--no-maglev','qa/leaf21-source.mjs'],cwd=root,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0)))
with check(source,size=(2560,1440),suffix='#audit') as p:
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
    r=data[label]=p.evaluate((root/'qa/leaf21.js').read_text('utf8'),dict(programs=programs,trials=trials))
    save(folder/(sys.argv[2]+'.json'),data)
    print(label,r['meta'],flush=True)
    for mode,ms in r['ms'].items():
       print(mode,round(ms['leaf'],4),round(ms['bark'],4),r['differences'][mode],flush=True)
