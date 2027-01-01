"""Runs only an isolated, headless, offline Chrome instance. No cursor locking."""
from pathlib import Path
import time,sys,json,math,os
from verify_ui import check,root
out=root/'output'/'tps'
out.mkdir(exist_ok=True,parents=True)
dist='白汐市_18.3_青岚TPS_02_枪械光效.html'
def step(p,n=1,show=True):
    p.evaluate('([n,r])=>{qa.advance(n,undefined,r)}',[n,show])
def until(p,query,timeout=100):
    then=time.monotonic()
    while not p.evaluate('!!('+query+')'):
        if time.monotonic()-then>timeout:raise TimeoutError(query)
        p.wait_for_timeout(40)
def ready(p):
    until(p,"window.qa || document.body.dataset.gpuState==='interrupted'")
    if not p.evaluate('!!window.qa'): raise RuntimeError(p.locator('body').inner_text()[:550])
    print('ready',p.evaluate("({q:qa.look.quality,adapter:qa.look.native.adapter?.info?.vendor,status:qa.game.a.status,tps:qa.game.tps.active})"),flush=True)
    p.evaluate('()=>{window.eq=qa.game.tps;window.st=eq.state}')
def shot(p,name):
    p.evaluate('qa.look.native.device.queue.onSubmittedWorkDone()')
    p.screenshot(path=out/(name+'.jpg'),type="jpeg",quality=94,timeout=20000)
def report(p):
    r=p.evaluate("""()=>{const s=st,a=qa.game.a;return {id:s.id,mag:s.mags[s.id],aim:s.aim,d:s.draw,fire:s.fire,k:s.kick,load:s.reload,sw:s.swap,block:s.blocked,at:s.onTarget?.index,shots:s.stats.shots,hits:s.stats.hits,kills:s.stats.kills,where:[a.x,a.y,a.z,a.yaw],eye:eq.lens.eye,gun:eq.trace.muzzle,dir:eq.lens.axis,contact:s.detail,errors:qa.look.native.errors.slice(0,2)}}""")
    print(json.dumps(r,ensure_ascii=False,default=str)[:940],flush=True);return r
def menu(file,size=(1280,720),suffix='#audit-tps',mobile=False):
    return check(file,size=size,suffix=suffix,mobile=mobile)
def equip(p,key):
    p.keyboard.press(key)
    step(p,33,False)
    until(p,'!st.loading',20)
    step(p,40)
def settle(p,n=14):
    for i in range(n): step(p)
    p.evaluate('qa.look.native.device.queue.onSubmittedWorkDone()')
def run(p):
    ready(p)
    settle(p,10)
    shot(p,'01form')
    step(p,18);shot(p,'02back')
    step(p,20);shot(p,'03draw')
    step(p,30);settle(p,6);shot(p,'04hip');report(p)
    print('targets',p.evaluate("eq.range.targets.map(o=>[o.pos,o.span,o.alive])"))
    p.mouse.move(660,377);p.mouse.down(button='right')
    step(p,23);shot(p,'05ads');report(p)
    p.mouse.down(button='left')
    step(p,1);shot(p,'06fire');report(p)
    step(p,23);shot(p,'07burst');report(p)
    p.mouse.up(button='left');p.mouse.up(button='right')
    p.keyboard.press('r');step(p,47);shot(p,'08reload');report(p)
    step(p,77)
    for i in '2345':
        equip(p,i)
        shot(p,'09slot'+i);report(p)
        p.mouse.down(button='right');step(p,21)
        shot(p,'10sight'+i)
        p.mouse.up(button='right')
    p.keyboard.press('b');step(p,27);shot(p,'11holster')
    p.keyboard.press('F2');step(p,28);shot(p,'12roam')
    print('post',p.evaluate('({gpu:qa.look.native.errors,active:st.active,root:eq.props.root.visible,lock:!!document.pointerLockElement})'))
if __name__=='__main__':
    with menu(dist if 'release' in sys.argv else '../work/preview.html') as p:
        try:run(p)
        except:
            print(p.locator('body').inner_text()[:570],flush=True)
            p.screenshot(path=out/'error.jpg')
            raise
