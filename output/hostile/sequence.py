import os,sys,subprocess,base64,time,json,datetime,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
here=Path(__file__).resolve().parent;os.chdir(here)
sys.path.insert(0,str(here.parents[1]/'qa'))
from safe_page import offline_page
subprocess.run(['../../node_modules/@esbuild/win32-x64/esbuild.exe','sequence.js','--bundle','--format=iife','--outfile=scene.js','--log-level=error'],check=True)
Path('scene.html').write_text('<!doctype html><meta charset="utf-8"><style>*{margin:0}</style><canvas></canvas><script src="scene.js"></script>')
test='test' in sys.argv
dest=Path('steps');dest.mkdir(exist_ok=True)
started=time.monotonic()
indices=[0,26,41,74,101,136,167,195,224,247,279,316,333] if test else range(360)
with sync_playwright() as p:
 browser=p.chromium.launch(channel='chrome',headless=True,args=['--mute-audio','--disable-background-networking','--disable-features=Translate','--no-first-run'])
 try:
  page=offline_page(browser,offline=True,viewport={'width':1536,'height':864})
  page.on('pageerror',lambda e:print('error',str(e)[:400],flush=True))
  page.on('console',lambda m:print(m.type,m.text[:480]) if m.type=='error' else None)
  page.goto(Path('scene.html').resolve().as_uri())
  page.wait_for_function('window.loaded||window.failed',timeout=26000)
  if page.evaluate('window.failed'):raise ValueError(page.evaluate('window.failed'))
  for i in indices:
   if time.monotonic()-started>64:raise RuntimeError('capture deadline')
   jpg=page.evaluate('n=>window.capture(n,.952)',i)
   (dest/('%03d.jpg'%i)).write_bytes(base64.b64decode(jpg))
   if not i%90:print(i,len(jpg),round(time.monotonic()-started,1),flush=True)
  data=page.evaluate('window.finish()')
  print(data['rendered'],data['err'],round(time.monotonic()-started,2),flush=True)
  (dest/'render.json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf8')
 finally:
  browser.close()
  Path('scene.html').unlink(missing_ok=True);Path('scene.js').unlink(missing_ok=True)
if not test:
 subprocess.run([shutil.which('ffmpeg'),'-hide_banner','-loglevel','error','-y','-framerate','30','-i','steps/%03d.jpg','-c:v','libx264','-threads','3','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart','战役02_断潮步态_终版.mp4'],check=True,creationflags=subprocess.CREATE_NO_WINDOW)
