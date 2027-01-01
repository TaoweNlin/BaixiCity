"""Run a packaged 18.0 HTML in a fresh offline profile, without #audit.
Usage: python -B tools/verify18.py path/to/file.html [output_dir]
"""
from pathlib import Path
import sys,json,time
base=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(base/'qa'))
from verify_ui import check
file=Path(sys.argv[1]).resolve()
out=Path(sys.argv[2]).resolve() if len(sys.argv)>2 else base/'check'/'offline18'
out.mkdir(parents=True,exist_ok=True)
result={}
def record(k,v):
 result[k]=v
 (out/'play.json').write_text(json.dumps(result,ensure_ascii=False,indent=1),encoding='utf8')
 print(k,str(v)[:208],flush=True)
def ready(lang):
 p.locator('body[data-ready="yes"],body[data-error]').wait_for(state='attached',timeout=170000)
 assert not p.locator('body').get_attribute('data-error'),p.locator('body').get_attribute('data-error')
 p.locator('#boarding').wait_for(state='detached',timeout=12000)
 p.locator('html[lang="'+lang+'"]').wait_for(state='attached',timeout=4800)
 street=info('#district b')
 assert street==('杏花里' if lang=='zh-CN' else 'Xinghua Lane'),street
 assert p.locator('#city').is_visible()
 return [p.title(),street,round(time.monotonic()-start,2)]
def info(sel):return p.locator(sel).inner_text(timeout=4000).strip()
def shot(label):p.screenshot(path=out/(label+'.jpg'),type='jpeg',quality=96,timeout=35000)
def tap(k):p.keyboard.press(k)
def button(op):p.locator('[data-do="'+op+'"]').filter(visible=True).click(timeout=6500)
def read():return p.evaluate("JSON.parse(localStorage.getItem('baixi.city.preferences.1'))")
def pressed(op):return p.locator('[data-do="'+op+'"]').get_attribute('aria-pressed')=='true'
start=time.monotonic()
with check(file,size=(1440,810))as p:
 p.set_default_timeout(12000)
 record('clean',ready('zh-CN'))
 shot('open')
 tap('o')
 p.locator('#settings').wait_for(state='visible')
 assert pressed('pref.language.zh')
 button('pref.blur.2')
 button('pref.language.en')
 assert pressed('pref.blur.2') and pressed('pref.language.en')
 assert info('#optsHeading')=='Settings'
 record('saved',read())
 assert read()['language']=='en' and read()['blur']==2
 p.wait_for_timeout(220) # CSS option transition
 shot('settings')
 p.locator('#settings footer [data-do="close"]').click(timeout=5500)
 p.locator('#hud:not(.off) #district b').wait_for(state='visible',timeout=9500)
 record('after-close-'+p.locator('html').get_attribute('lang'),info('#district b'))
 assert info('#district b')=='Xinghua Lane'
 tap('m')
 p.locator('#guide-inlet').click()
 assert 'Qinghai Books' in info('#points button:first-child')
 record('highlights',p.locator('#points button').count())
 assert result['highlights']==23
 p.locator('[data-location="sakura"]').click()
 p.locator('#guide-card').wait_for(state='visible')
 record('entry',info('#guide-card'))
 shot('map')
 tap('Escape')
 p.locator('#atlas').wait_for(state='hidden')
 p.locator('#hud:not(.off)').wait_for(state='visible')
 # Measure the live keyboard and HUD while walking a short distance.
 p.keyboard.down('w')
 try:p.wait_for_timeout(735)
 finally:p.keyboard.up('w')
 p.wait_for_timeout(300);tap('m')
 walk=info('[data-location="sakura"] small')
 record('distance',walk)
 assert walk!='0 m'
 tap('Escape')
 tap('5');p.wait_for_timeout(620)
 p.locator('#district b').filter(has_text='Xinghua Lane').wait_for(state='visible')
 shot('returned')
 start=time.monotonic()
 p.reload(wait_until='load',timeout=95000)
 p.locator('#boarding').wait_for(state='visible',timeout=45000)
 record('english-boarding',info('#boarding'))
 assert 'Next stop · Xinghua Lane' in result['english-boarding']
 shot('english-boarding')
 record('reload',ready('en'))
 tap('o');p.locator('#settings').wait_for(state='visible')
 assert pressed('pref.language.en') and pressed('pref.blur.2')
 # Validate constrained layouts in the same WebGPU context.
 p.set_viewport_size({'width':960,'height':600})
 p.wait_for_timeout(250)
 record('height-600',p.locator('#settings .optBody').evaluate('(d)=>[d.scrollHeight,d.clientHeight]'))
 shot('small-settings')
 p.set_viewport_size({'width':412,'height':846})
 p.wait_for_timeout(250)
 shot('narrow-settings')
 tap('m')
 p.locator('#guide-inlet').click()
 p.wait_for_timeout(180)
 for width in (412,360,320):
    p.set_viewport_size({'width':width,'height':846})
    p.wait_for_timeout(180)
    boxes=p.evaluate("""()=>Object.fromEntries(['.atlasBrand','.atlasHead nav','#guide-index','#atlas-list'].map(s=>{
      const r=document.querySelector(s).getBoundingClientRect()
      return [s,[r.left,r.top,r.right,r.bottom]]
    }))""")
    record('width-'+str(width),boxes)
    assert boxes['.atlasHead nav'][2]<=width and boxes['.atlasBrand'][2]<=boxes['.atlasHead nav'][0]
    assert boxes['#atlas-list'][2]<=boxes['#guide-index'][2] and boxes['.atlasBrand'][3]<boxes['#guide-index'][1]
    shot('narrow-map-'+str(width))
 p.set_viewport_size({'width':1440,'height':810})
 tap('Escape');tap('o');p.locator('#settings').wait_for(state='visible')
 button('pref.language.zh')
 assert pressed('pref.language.zh') and read()['language']=='zh'
 assert info('#optsHeading')=='漫游设置'
 p.locator('#settings footer [data-do="close"]').click(timeout=5500)
 p.locator('#hud:not(.off) #district b').wait_for(state='visible',timeout=9500)
 record('after-close-'+p.locator('html').get_attribute('lang'),info('#district b'))
 assert info('#district b')=='杏花里'
 assert p.evaluate("!document.pointerLockElement && !navigator.onLine")
 record('final',[p.title(),info('#district b'),read()['language'],read()['blur']])
record('passed',True)
