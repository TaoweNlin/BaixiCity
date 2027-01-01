"""Use a fresh, offline, pointer-lock-disabled browser context for each route."""
from verify_ui import check,root
from pathlib import Path
from time import monotonic
import sys,json,os
name=sys.argv[1]
dest=root/'output/playwright'/name
dest.mkdir(parents=True,exist_ok=True)
w,h=[int(v) for v in os.environ.get('BXSIZE','1600x900').split('x')]
mobile=os.environ.get('BXTOUCH')=='1'
audit=os.environ.get('BXLIVE')!='1'
release=os.environ.get('BXRELEASE')=='1'
file=(root/'dist'/json.loads((root/'game/game.json').read_text('utf8'))['output']) if release else root/'work/preview.html'
if override:=os.environ.get('BXFILE'):
 file=Path(override).resolve(strict=True)
log=[]
start=monotonic()
with check(file,size=(w,h),suffix=os.environ.get('BXHASH','#audit' if audit else ''),mobile=mobile) as p:
 def elapsed():return round(monotonic()-start,2)
 def run(js,arg=None):return p.evaluate(js,arg)
 def wait(ms):p.wait_for_timeout(ms)
 def key(k,ms=148):
    p.keyboard.press(k)
    wait(ms)
 def report():
    return run("""()=>({state:window.qa?.state,job:window.qa?.jobs.getPage(),status:window.qa?.game.a.status,active:document.activeElement?.dataset?.action,screen:document.querySelector('#stage')?.dataset.page,heading:document.querySelector('#view h1,#view h2')?.innerText,dlg:document.querySelector('#modal')?.innerText?.slice(0,80)})""")
 def click(action,ms=152):
    css=action if action[0] in '.#[' else 'button[data-action="'+action+'"]'
    target=p.locator(css+':visible').first
    if mobile:target.tap(timeout=3000)
    else:target.click(timeout=3000)
    wait(ms)
 def step(n=1,extra='null'):
    return run('(()=>{qa.advance('+str(n)+','+extra+');return qa.game.a.status})()')
 def show():
    if audit:run('async()=>{qa.show();await qa.look.native.device.queue.onSubmittedWorkDone()}')
 def snap(title,ms=393):
    if not mobile and not run("document.body.dataset.tps==='on'"):p.mouse.move(3,2)
    run("async()=>Promise.allSettled(Array.from(document.images).filter(i=>i.src).map(i=>i.decode()))")
    wait(ms)
    p.screenshot(path=dest/(title+'.png'),scale='css',timeout=30000)
    print('shot',title,elapsed(),flush=True)
 def ck(js):
    v=run(js)
    assert v,(js,v,report())
    log.append(js)
 def size(x,y):
    p.set_viewport_size(dict(width=x,height=y));wait(136)
 try:
    if os.environ.get('BXBOOT')=='1':
        p.wait_for_selector('#boarding',state='visible',timeout=90000)
        wait(1065)
        snap('boarding',100)
    p.wait_for_selector('body[data-ready=yes],body[data-error]',state='attached',timeout=185000)
    assert not run('document.body.dataset.error'),run('document.body.dataset.error')
    print('ready',elapsed(),report(),flush=True)
    if not audit:wait(900)
    if audit:show()
    for task in sys.argv[2:]:
       source=(root/'qa'/('blue-'+task+'.py')).read_text('utf8')
       exec(compile(source,'blue-'+task+'.py','exec'))
    if audit:
       assert not run("qa.look.native.errors"),run("qa.look.native.errors")
    ck("document.body.dataset.gpuState==='ready'")
    print('verified',len(log),elapsed(),flush=True)
 except Exception:
    print(report(),flush=True)
    p.screenshot(path=dest/'problem.png',timeout=30000)
    raise
 finally:
    (dest/'checks.json').write_text(json.dumps(log,ensure_ascii=False,indent=1),'utf8')
