from verify_ui import check,root
from bench195 import save
from pathlib import Path
import sys,statistics as s
source=Path(sys.argv[1]).resolve(strict=True)
folder=root/'output/bench21'
with check(source,size=(2560,1440),suffix='#audit') as p:
 p.on('console',lambda m: print(m.text[:200],flush=True) if m.type=='warning' else None)
 p.wait_for_selector('body[data-ready=yes],body[data-error]',state='attached',timeout=180000)
 assert not p.evaluate('document.body.dataset.error')
 print('scene ready',flush=True)
 p.keyboard.press('Shift')
 import json
 p.evaluate('''async()=>{for(let i=0;i<15;i++){qa.update(1/60,{side:0,fwd:0},performance.now());if(i%5===4)await Promise.race([qa.look.native.device.queue.onSubmittedWorkDone(),new Promise((_,fail)=>setTimeout(()=>fail(Error("GPU warm timed out "+i)),15000))])}}''')
 print('GPU updated',flush=True)
 test=(root/'qa/sky21.js').read_text('utf8')
 d=p.evaluate('async a=>Promise.race([('+test+')(a),new Promise((_,fail)=>setTimeout(()=>fail(Error("sky capture timeout")),55000))])',dict(frames=92,modes=json.loads(sys.argv[3]) if len(sys.argv)>3 else [{}, {'tightCloudBounds':True,'pairedSkyLight':True,'gatherSkyAtlas':True}]))
 save(folder/(sys.argv[2]+'.json'),d)
 for k in d['results']:print(k['mode'],k['total'],k.get('pixels')==d['results'][0].get('pixels'),flush=True)
