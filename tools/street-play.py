"""Short offline drag + sprint smoke test of the shipping loop without #audit."""
from pathlib import Path
import sys,os,time,json,statistics,math
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'qa'))
from verify_ui import check
target=Path(sys.argv[1]).resolve()
out=root/'check'/sys.argv[2]
out.mkdir(parents=True,exist_ok=True)
size=(int(os.environ.get('BXSIZE',2560)),int(os.environ.get('BXH',1440)))
with check(target,size=size) as p:
 p.locator('body[data-ready="yes"],body[data-error]').wait_for(state='attached',timeout=175000)
 assert not p.locator('body').get_attribute('data-error')
 p.locator('#boarding').wait_for(state='detached',timeout=12500)
 p.wait_for_timeout(720)
 assert p.evaluate("typeof qa==='undefined'&&!location.hash&&!navigator.onLine")
 label=p.locator('#district b').inner_text()
 assert label in ('杏花里','Xinghua Lane'),label
 w,h=size
 p.mouse.move(w*.5,h*.54)
 p.evaluate("""()=>{
 const c=document.getElementById('city')
 const s=window.trial={name:document.title,canvas:[c.width,c.height],moves:0,down:[],frames:[],on:true}
 c.addEventListener('pointermove',e=>{if(e.buttons)s.moves++})
 document.addEventListener('keydown',e=>{if(s.on)s.down.push(e.code)})
 const tick=t=>{if(s.on){s.frames.push(performance.now());requestAnimationFrame(tick)}}
 requestAnimationFrame(tick)
 }""")
 try:
    p.keyboard.down('Shift');p.keyboard.down('w')
    p.mouse.down()
    for f in [.66,.43,.71,.46,.57]:
       p.mouse.move(w*f,h*.54,steps=15)
    p.wait_for_timeout(220)
 finally:
    p.mouse.up()
    p.keyboard.up('w');p.keyboard.up('Shift')
 info=p.evaluate("()=>{trial.on=false;return trial}")
 assert info['moves']>15 and 'KeyW' in info['down'] and 'ShiftLeft' in info['down'],info
 frames=info.pop('frames')
 gaps=[round(b-a,2) for a,b in zip(frames,frames[1:])]
 assert len(gaps)>10
 info.update(captured=len(gaps),avgHz=round(1000/statistics.fmean(gaps),2),p95Ms=sorted(gaps)[math.ceil(.95*len(gaps))-1],over50=sum(v>50 for v in gaps),longest=max(gaps))
 p.wait_for_timeout(220)
 p.screenshot(path=out/'street.jpg',type='jpeg',quality=93,timeout=30000)
 p.keyboard.press('m')
 info['walk']=p.locator('[data-location="sakura"] small').inner_text(timeout=6000)
 p.keyboard.press('Escape')
 assert info['walk'] not in ('0 m','0 米'),info
 p.keyboard.press('5')
 p.locator('#district b').filter(has_text=label).wait_for(state='visible',timeout=8000)
 p.wait_for_timeout(260)
 assert p.evaluate('!document.pointerLockElement')
 if os.environ.get('BXRELOAD'):
    p.keyboard.press('o')
    p.locator('[data-do="pref.layers.false"]').click(timeout=5200)
    p.locator('[data-do="pref.regionLight.60"]').click()
    p.locator('#districtFinish summary').click(timeout=4500)
    p.locator('[data-trim="warmth"]').fill('-5')
    fav=p.evaluate("JSON.parse(localStorage.getItem('baixi.city.preferences.1'))")
    assert fav['districtTrims']['xinghua']['warmth']==-5 and fav['layers']==False and fav['regionLight']==60,fav
    p.reload(wait_until='load',timeout=70000)
    p.locator('body[data-ready="yes"],body[data-error]').wait_for(state='attached',timeout=172000)
    p.locator('#boarding').wait_for(state='detached',timeout=12500)
    assert p.evaluate("typeof qa==='undefined'&&!navigator.onLine&&!document.pointerLockElement")
    p.keyboard.press('o')
    p.locator('#districtFinish summary').click(timeout=5500)
    assert p.locator('[data-trim="warmth"]').input_value()=='-5'
    for opt in ['layers.false','regionLight.60']:assert p.locator('[data-do="pref.'+opt+'"]').get_attribute('aria-pressed')=='true'
    p.locator('[data-do="pref.reset"]').click(timeout=5000)
    assert p.locator('[data-trim="warmth"]').input_value()=='0'
    info['prefReloaded']=True
 print(info,flush=True)
 (out/'input.json').write_text(json.dumps({**info,'gaps':gaps},ensure_ascii=False,indent=2),encoding='utf8')
