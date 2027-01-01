"""Open the portable movement room in an offline, muted WebGPU context."""
from verify_ui import check,root
from pathlib import Path
import sys, json,time
default='../work/stage.html'
out=root/'output/raid10'
def boot(p):
 for i in range(640):
    if p.evaluate("document.body.dataset.ready||document.body.dataset.error"):break
    p.wait_for_timeout(100)
 assert p.evaluate("document.body.dataset.ready==='yes'&&!document.body.dataset.error"),p.evaluate("document.body.dataset")
def photo(p,out,k,w=96):
 p.evaluate("()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))")
 p.screenshot(path=out/(k+'.jpg'),type='jpeg',quality=w,timeout=25000)
def inspect(file,tag):
 folder=out/tag;folder.mkdir(exist_ok=True,parents=True)
 with check(file,size=(1440,900),suffix='#audit') as p:
    boot(p)
    def show(k,expr='',n=0):
       p.evaluate("()=>{"+expr+';lab.advance('+str(n)+',true)}')
       photo(p,folder,k)
       print(k,p.evaluate("()=>{const s=lab.session.state();return [s.id,s.t,s.stable,s.steps,s.knee.map(Math.round),Math.round(s.normal),Math.round(s.gap*1000)]}"),flush=True)
       assert p.evaluate("lab.session.state().stable")
    show('initial')
    show('squat','lab.select("squat")',240)
    show('bones','lab.showBone();lab.showForce();lab.angle("side")')
    show('turn','lab.showBone();lab.select("turn");lab.angle("front")',280)
    show('hand','lab.select("hand");lab.angle("three")',152)
    show('target','lab.select("free");lab.angle("front")',362)
    show('free','lab.session.free.target.set(-.32,1.435,1.13);lab.angle("side")',464)
    show('back','lab.select("rest");lab.showForce();lab.angle("three")',395)
    show('force','lab.select("force");lab.showForce();lab.showBone()',149)
    assert p.evaluate("lab.view.stats().drawCalls>0")
    print('ready',p.evaluate('lab.view.stats().triangles'))
    p.set_viewport_size({'width':402,'height':852});show('phone','lab.select("rest");lab.showForce();lab.showBone()',123)
if __name__=='__main__':inspect(sys.argv[1] if len(sys.argv)>1 else default,sys.argv[2] if len(sys.argv)>2 else 'studio')
