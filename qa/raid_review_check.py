"""Validate the local film, all chapter seeks, transport and the relative launch link."""
from verify_ui import check,root
import json
page='../output/raid10/白汐市09_外港实机回放.html'
with check(page,size=(1440,900),suffix='') as p:
    p.wait_for_function("document.querySelector('video').readyState>0",timeout=20000)
    assert p.locator('.jump').count()==6
    result={}
    for width,height in [(1440,900),(390,844)]:
       p.set_viewport_size(dict(width=width,height=height))
       dims=p.evaluate("""()=>{const r=document.querySelector("video").getBoundingClientRect();return [document.documentElement.scrollWidth,Math.round(r.width),Math.round(r.height)]}""")
       assert dims[0]<=width
       result[str(width)]=dims
    p.set_viewport_size(dict(width=1440,height=900))
    for i in [5,4,1,2,3,0]:
       b=p.locator('.jump').nth(i)
       b.click()
       p.wait_for_function("!document.querySelector('video').seeking&&document.querySelector('video').readyState>=2",timeout=12000)
       assert b.get_attribute('aria-current')=='true'
    p.locator('[data-speed=".5"]').click()
    assert p.evaluate('video.playbackRate===.5')
    p.locator('.jump').nth(1).click()
    p.wait_for_function("video.currentTime>4.02&&!video.seeking",timeout=8500)
    p.evaluate("video.pause()")
    p.locator('#next').click()
    p.wait_for_function("!video.seeking")
    now=p.evaluate("video.currentTime")
    p.locator('#prev').click()
    p.wait_for_function("!video.seeking")
    assert abs(now-p.evaluate("video.currentTime")-1/30)<.003
    assert p.evaluate("decodeURIComponent(document.querySelector('a').href)").endswith('/dist/'+json.loads((root/'game/game.json').read_text('utf8'))['output'])
    p.screenshot(path=root/'output/raid10/review.jpg',type='jpeg',quality=94)
    result['media']=p.evaluate("({duration:video.duration,width:video.videoWidth,height:video.videoHeight})")
    print(result)
