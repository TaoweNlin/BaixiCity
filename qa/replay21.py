from verify_ui import check,root
from bench195 import save
from pathlib import Path
import sys,statistics as s
source=Path(sys.argv[1]).resolve(strict=True)
folder=root/'output/bench21'
with check(source,size=(2560,1440),suffix='#audit') as p:
 p.on('console',lambda m:print(m.text[:246],flush=True) if m.type=='warning' else None)
 p.wait_for_selector('body[data-ready=yes],body[data-error]',state='attached',timeout=180000)
 assert not p.evaluate('document.body.dataset.error')
 print('scene ready',flush=True)
 p.keyboard.press('Shift')
 d={}
 for label,steps,move in [('book',43,False),('run',76,True)]:
    p.evaluate('''async([count,move])=>{
      for(let i=0;i<count;i++){
        qa.update(1/60,{side:0,fwd:move?1:0,sprint:move},performance.now())
        if(i%3===2)await Promise.race([qa.look.native.device.queue.onSubmittedWorkDone(),new Promise((_,fail)=>setTimeout(()=>fail(Error('GPU timeout')),19000))])
      }
      await qa.look.native.device.queue.onSubmittedWorkDone()
    }''',[steps,move])
    import json
    if sys.argv[3]!='census21':
      store=folder/(sys.argv[2]+'-census.json')
      census=json.loads(store.read_text('utf8')) if store.exists() and label=='run' else {}
      census[label]=p.evaluate((root/'qa/census21.js').read_text('utf8'))
      save(store,census)
    test=(root/'qa'/(sys.argv[3]+'.js')).read_text('utf8')
    args=json.loads(sys.argv[4]) if len(sys.argv)>4 else {}
    print('Testing',label,flush=True)
    r=d[label]=p.evaluate('async a=>Promise.race([('+test+')(a),new Promise((_,f)=>setTimeout(()=>f(Error("replay timeout")),35000))])',args)
    save(folder/(sys.argv[2]+'.json'),d)
    print(label,str(r.get('summary',r))[:750],flush=True)
