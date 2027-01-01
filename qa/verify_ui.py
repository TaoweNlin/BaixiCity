"""Isolated headless browser test for locally portable distributions."""
from pathlib import Path
from contextlib import contextmanager
import sys, os, json, time
from playwright.sync_api import sync_playwright
from safe_page import offline_page
root=Path(__file__).resolve().parents[1]
out=root/'output'/'checks'
out.mkdir(parents=True,exist_ok=True)
def shot(p,name,quality=92):
 return p.screenshot(path=out/(name+'.jpg'),type="jpeg",quality=quality,timeout=18000)
@contextmanager
def check(file,*,size=(1440,900),suffix='',browser='chrome',mobile=False):
 with sync_playwright() as pw:
  b=pw.chromium.launch(channel=browser,headless=True,args=['--mute-audio','--disable-background-networking','--disable-features=Translate','--no-first-run'])
  try:
   p=offline_page(b,offline=True,viewport={'width':size[0],'height':size[1]},device_scale_factor=1,has_touch=mobile,is_mobile=mobile)
   errors=[];warnings=[];urls=[]
   def record(msg):
    if msg.type in ['warning','error']:
     (errors if msg.type=='error' else warnings).append(msg.text)
     if msg.type=='error':print('ERROR',msg.text[:2400],flush=True)
   p.on('console',record)
   p.on('pageerror',lambda e:(errors.append(str(e)),print('PAGEERROR',str(e),e.stack[:620] if e.stack else '',flush=True)))
   p.on('request',lambda r:urls.append(r.url[:180]) if r.url.startswith(('http:','https:','wss:','ws:')) else None)
   safe="!navigator.onLine&&!document.pointerLockElement&&typeof Element.prototype.requestPointerLock==='undefined'"
   assert p.evaluate(safe)
   dest=root/'dist'/file
   query=os.environ.get('BX_QUERY','')
   assert not query or (query.startswith('?') and all(c.isalnum() or c in '?=&_-.' for c in query))
   p.goto(dest.resolve().as_uri()+query+suffix,wait_until='load',timeout=60000)
   assert p.evaluate(safe)
   yield p
   print('checked',file,browser,'errors',len(errors),'warnings',len(warnings),'external',len(urls),flush=True)
   if warnings:print(str(warnings[:4])[:560])
   assert not errors and not urls and p.evaluate(safe),(str(errors)[:1200],urls)
  finally:b.close()
