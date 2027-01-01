"""Check embedded-only Wasm games without using any input locking."""
import sys,time
from pathlib import Path
from verify_ui import check,root
source=Path(sys.argv[1]).resolve(strict=True)
folder=root/'output/playwright'/sys.argv[2]
folder.mkdir(exist_ok=True,parents=True)
with check(source,size=(1440,810)) as p:
 end=time.monotonic()+85
 while time.monotonic()<end:
   if p.evaluate("!!window.__ARC_QA__?.ready"):break
   p.wait_for_timeout(150)
 else:
   p.screenshot(path=folder/'issue.png')
   raise RuntimeError('Not ready: '+str(p.evaluate("document.body.innerText.slice(0,350)")))
 first=p.evaluate('__ARC_QA__.frame')
 p.wait_for_timeout(870)
 frame=p.evaluate('__ARC_QA__.frame')
 print(first,frame,p.evaluate("document.pointerLockElement===null"))
 assert frame>first
 p.screenshot(path=folder/'live.png',timeout=20000)
