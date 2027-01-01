"""Offline SVG proofs from original vectors, no reference art compositing."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(base/'game'/'test'))
try:from safe_page import offline_page
except ImportError:
 def offline_page(b,**kw):return b.new_page(**kw)
def screen(tab,name,width,clip=None,file=None):
 tab.goto(Path(name).resolve().as_uri())
 tab.evaluate('document.fonts.ready')
 dims=tab.evaluate("""([w,c])=>{let s=document.documentElement, p=c||s.getAttribute('viewBox').split(/[ ,]/).map(Number)
 let h=Math.round(w*p[3]/p[2]);s.setAttribute('width',w);s.setAttribute('height',h);s.setAttribute('viewBox',p.join(' '));return [w,h]}""",[width,clip])
 tab.set_viewport_size(dict(zip(['width','height'],dims)))
 tab.screenshot(path=file or Path(name).with_suffix('.png'),timeout=60000)
def renders(fn):
 with sync_playwright() as pw:
  b=pw.chromium.launch(channel='chrome',headless=True,args=['--mute-audio','--disable-background-networking','--no-first-run'])
  try:
   page=offline_page(b,offline=True,viewport={'width':1500,'height':900},device_scale_factor=1)
   errors=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.on('request',lambda e:errors.append(e.url)if e.url.startswith('http')else None)
   fn(page)
   assert not errors,errors[:2]
  finally:b.close()
if __name__=='__main__':
 def proof(tab):
  for row in sys.argv[1:]:
   what,w,*args=row.split(',')
   screen(tab,what+'.svg',int(w),list(map(float,args[:4]))if args else None,args[4]+'.png' if len(args)>4 else None)
 renders(proof)
