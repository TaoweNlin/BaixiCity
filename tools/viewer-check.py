from pathlib import Path
import sys,json
here=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(here/'qa'))
from verify_ui import check
file=Path(sys.argv[1]).resolve()
out=here/'check'/sys.argv[2]
out.mkdir(parents=True,exist_ok=True)
with check(file,size=(1560,920),suffix='#audit')as p:
 p.set_default_timeout(5600)
 p.locator('body[data-ready=yes],body[data-error]').wait_for(state='attached',timeout=32000)
 if p.evaluate("document.body.dataset.error"):raise RuntimeError(p.evaluate("document.body.dataset.error")[:600])
 def shot(n):
    p.evaluate("async()=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));await workbench.engine.device.queue.onSubmittedWorkDone()}")
    p.wait_for_timeout(300)
    p.screenshot(path=out/(n+'.jpg'),type='jpeg',quality=95,timeout=15000)
    name=p.locator('#asset').get_attribute('data-asset')
    print(n,name,p.evaluate("()=>[document.documentElement.scrollWidth,innerWidth,workbench.engine.errors?.length]"),flush=True)
    assert not p.evaluate('document.body.dataset.error')
 shot('coupe')
 assert p.locator('#asset').get_attribute('data-asset')=='fleet.coupe',p.locator('body').inner_text()[-500:]
 p.locator('[data-op="details"]').first.click()
 shot('details')
 p.keyboard.press('Escape')
 def view(key):
    fam=key.split('.')[0]
    if p.evaluate('workbench.ui.state.family')!=fam:p.locator('[data-family="'+fam+'"]').first.click()
    opt=p.locator('[data-key="'+key+'"]').first
    opt.click()
    p.locator('#asset[data-asset="'+key+'"]').wait_for(state='attached',timeout=6500)
 for name in ('fleet.transform','street.storefront','character.resident.courier','foliage.cherry','surface.asphalt'):
    view(name);shot(name)
 view('fleet.coupe')
 p.set_viewport_size({'width':412,'height':850})
 shot('small')
 assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
