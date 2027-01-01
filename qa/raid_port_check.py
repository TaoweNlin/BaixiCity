"""Exercise the chapter index and media controls from file: URLs while offline."""
import json
from pathlib import Path
from urllib.parse import unquote,urlsplit
from verify_ui import check,root
from raid_port_view import name,out
def verify():
 with check('../output/raid10/'+name,size=(1440,900)) as p:
    p.wait_for_function("document.querySelector('video')?.readyState>0",timeout=20000)
    assert p.locator('.route').count()==3
    assert p.locator('nav button').count()==5
    target=unquote(urlsplit(p.locator('.link').evaluate('a=>a.href')).path)
    release=json.loads((root/'game/game.json').read_text(encoding='utf8'))['output']
    assert target.endswith('/dist/'+release)
    results={}
    for width,height in [(1440,900),(1280,720),(820,920),(390,844),(340,740)]:
       p.set_viewport_size(dict(width=width,height=height))
       dims=p.evaluate("""()=>{
         const v=document.querySelector("video").getBoundingClientRect()
         return {maxWidth:document.documentElement.scrollWidth,window:innerWidth,clip:[v.width,v.height],
            controls:Array.from(document.querySelectorAll("nav button")).map(b=>b.scrollWidth-b.clientWidth)}
       }""")
       assert dims['maxWidth']<=width+1,dims
       assert max(dims['controls'])<2,dims
       results[str(width)]=dims
       if width in (1440,390):p.screenshot(path=out/('replay-'+str(width)+'.jpg'),quality=91,type='jpeg',full_page=True)
    p.set_viewport_size(dict(width=1440,height=900))
    tests=0
    p.locator('.time button').nth(1).click()
    for i in [1,2,0]:
       p.locator('.route').nth(i).click()
       p.wait_for_function("document.querySelector('video').readyState>=2&&!document.querySelector('video').seeking",timeout=12000)
       p.wait_for_function("document.querySelector('video').currentTime>.04",timeout=10000)
       assert p.evaluate("document.querySelector('video').playbackRate===.5&&document.querySelector('#error').hidden")
       assert p.locator('.route').nth(i).get_attribute('aria-pressed')=='true'
       for j in [4,2,3,1,0]:
          button=p.locator('nav button').nth(j)
          t=float(button.locator('small').inner_text().split()[0])
          button.click()
          p.wait_for_function("!document.querySelector('video').seeking&&document.querySelector('video').readyState>=2",timeout=15000)
          actual=p.evaluate("()=>{const v=document.querySelector('video');v.pause();return v.currentTime}")
          assert abs(t-actual)<.52,(t,actual)
          tests+=1
    p.keyboard.press('2')
    assert p.locator('#current').inner_text()=='中路爆破'
    p.wait_for_function("document.querySelector('video').readyState>1")
    p.locator('.time button').first.click()
    assert p.evaluate("document.querySelector('video').playbackRate===.25")
    print(tests,'seeks, sizes',list(results),'playback speeds 0.25,0.5')
    (out/'preview-check.json').write_text(json.dumps(results,indent=2),encoding='utf8')
if __name__=='__main__':verify()
