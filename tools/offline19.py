"""Actual file URL, pointer-lock guard and normal input. No audit object."""
from pathlib import Path
import sys,os,time,json
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'qa'))
from verify_ui import check
out=root/'check'/sys.argv[2]
out.mkdir(parents=True,exist_ok=True)
record={}
target=Path(sys.argv[1]).resolve()
with check(target,size=(int(os.environ.get('BXSIZE',1536)),int(os.environ.get('BXH',864)))) as p:
 p.set_default_timeout(12500)
 def ready():
    p.locator('body[data-ready="yes"],body[data-error]').wait_for(state='attached',timeout=180000)
    assert not p.locator('body').get_attribute('data-error')
    p.locator('#boarding').wait_for(state='detached')
    assert p.evaluate("typeof qa==='undefined'&&!location.hash&&!navigator.onLine")
    p.wait_for_timeout(380)
 def snap(name):
    p.wait_for_timeout(338)
    p.screenshot(path=out/(name+'.png'))
    print(name,flush=True)
 def click(op):
    p.locator('#j-modal [data-job="'+op+'"]').first.click()
 def label(selector):
    return p.locator(selector).first.inner_text()
 def read():
    return p.evaluate("""()=>{
      const rows=Object.keys(localStorage).filter(k=>k.startsWith('af2:campaign:')).map(k=>JSON.parse(localStorage[k])).sort((a,b)=>b.seq-a.seq)
      if(!rows.length)return null
      const top=JSON.parse(rows[0].payload)
      return {slots:rows.length,serial:top.serial,points:top.points,stage:top.run?.graph.currentNode,media:Object.keys(top.album),keys:top.run?.counts}
    }""")
 ready()
 record['start']=label('#district b')
 snap('start')
 assert record['start']=='杏花里'
 p.keyboard.press('F2')
 p.locator('#j-modal .j-book').wait_for()
 snap('jobs')
 click('pick.frames');click('travel')
 p.locator('#context:has-text("开始取景")').wait_for()
 snap('exhibit')
 p.keyboard.press('e')
 p.locator('#j-lens button:enabled').wait_for()
 p.wait_for_timeout(772)
 p.keyboard.press('e')
 p.locator('#j-print:visible').wait_for()
 record['photo']=read()
 assert 'pages' in record['photo']['media']
 snap('saved')
 p.keyboard.press('F2')
 with p.expect_download() as report:
    click('export')
 download=report.value
 save=out/'progress.json'
 download.save_as(save)
 assert save.stat().st_size>6000
 record['export']=save.stat().st_size
 click('abandon');click('abandonNow')
 assert not read().get('stage')
 p.keyboard.press('F2')
 with p.expect_file_chooser() as dialog:click('import')
 dialog.value.set_files(str(save))
 click('replaceNow')
 p.locator('#j-modal .j-book').wait_for()
 assert read()['keys']==record['photo']['keys']
 snap('restored')
 p.keyboard.press('Escape')
 p.keyboard.press('o')
 p.locator('button[data-do="pref.language.en"]').click()
 p.keyboard.press('Escape')
 p.keyboard.press('F2')
 snap('english')
 assert 'City commissions' in label('#j-modal h1')
 assert not p.evaluate("""()=>/[\u3400-\u9fff]/.test(document.querySelector('#j-modal').innerText)""")
 p.set_viewport_size({'width':844,'height':474})
 snap('compact')
 record['compact']=p.evaluate("""()=>{const b=document.querySelector('.j-book');return {overflow:b.scrollWidth-b.clientWidth,width:b.offsetWidth,height:b.offsetHeight}}""")
 assert not record['compact']['overflow']
 assert record['compact']['height']<=474,record['compact']
 p.set_viewport_size({'width':1366,'height':768})
 p.reload(wait_until='load',timeout=60000)
 ready()
 record['reload']=read()
 assert record['reload']['keys']==record['photo']['keys'] and record['reload']['points']==record['photo']['points']
 assert p.locator('html').get_attribute('lang')=='en'
 snap('resume')
 p.keyboard.press('F2')
 click('abandon');click('abandonNow')
 p.keyboard.press('F2')
 click('pick.current');click('travel')
 p.locator('#context:has-text("Start countdown")').wait_for()
 p.keyboard.press('e')
 p.locator('body[data-air="yes"]').wait_for(state='attached',timeout=20000)
 p.keyboard.down('w')
 try:p.locator('#j-track strong:has-text("02")').wait_for(timeout=16000)
 finally:p.keyboard.up('w')
 snap('flying')
 record['flight']=read()
 p.keyboard.press('F2');click('retry');click('retryNow')
 p.locator('#context:has-text("Start countdown")').wait_for()
 p.keyboard.press('F2');click('abandon');click('abandonNow')
 record['exit']=read()
 assert not record['exit'].get('stage')
 assert not p.evaluate('!!document.pointerLockElement')
 (out/'report.json').write_text(json.dumps(record,ensure_ascii=False,indent=1),encoding='utf8')
 print(record,flush=True)
