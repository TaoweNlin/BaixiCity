"""Play the default release in real time using only its desktop UI.
Uses fresh headless offline Chrome. Native capture is disabled before launch."""
import statistics
from raid_live import *
def wait_live(p,js,t=15):
 until(p,js,t)
def frameprobe(p):
 p.evaluate("""()=>{window.clocks=[];const mark=t=>{if(clocks.length<2100){clocks.push(t);requestAnimationFrame(mark)}};requestAnimationFrame(mark)}""")
def metrics(p):
 times=p.evaluate('clocks.splice(0)')
 if len(times)<3:return {}
 dt=sorted(b-a for a,b in zip(times,times[1:]))
 return dict(samples=len(dt),elapsed=round((times[-1]-times[0])/1000,2),fps=round(len(dt)*1000/(times[-1]-times[0]),1),
  medianMs=round(statistics.median(dt),2),p95Ms=round(dt[round(.95*(len(dt)-1))],2),
  spikes100ms=sum(n>100 for n in dt),worstMs=round(dt[-1],1))
def real(p):
 rpt={}
 t=time.monotonic()
 wait_live(p,"document.body.dataset.ready==='yes'||document.body.dataset.error",150)
 assert not p.evaluate('document.body.dataset.error')
 rpt['bootAfterLoad']=round(time.monotonic()-t,2)
 rpt['build']=p.evaluate('({api:document.body.dataset.api,quality:document.body.dataset.quality,audit:!!window.qa,w:document.querySelector("#city").width,mode:document.body.dataset.raid})')
 assert rpt['build']['api']=='webgpu' and not rpt['build']['audit'] and not rpt['build'].get('mode')
 p.keyboard.press('F2')
 p.locator('[data-action=harbor]').click()
 wait_live(p,"document.body.dataset.raid==='brief'&&!document.querySelector('#fieldTransfer:not([hidden])')&&!document.querySelector('.r-start [data-r=start]').disabled",60)
 p.wait_for_timeout(1200)
 frameprobe(p)
 p.keyboard.press('i')
 p.wait_for_timeout(1400)
 shot(p,'real-dossier',skip=True)
 p.mouse.move(1110,385);p.mouse.down();p.mouse.move(950,391,steps=12);p.mouse.up()
 p.wait_for_timeout(550)
 p.keyboard.press('Escape')
 wait_live(p,'!document.querySelector(".r-sheet").hidden')
 p.wait_for_timeout(900);shot(p,'real-brief',skip=True)
 rpt['brief']=metrics(p)
 print('menu',rpt,flush=True)
 p.locator('.r-intro [data-r=start]').click()
 wait_live(p,"document.body.dataset.raid==='play'")
 assert p.evaluate('getComputedStyle(document.querySelector("#city")).cursor==="none"&&!document.pointerLockElement')
 wait_live(p,"!document.querySelector('.tps-dot').hidden")
 p.keyboard.press('Space')
 wait_live(p,"document.querySelector('.r-id span').textContent.includes('低位')")
 p.wait_for_timeout(420)
 shot(p,'real-cover',skip=True)
 rpt['engage']=metrics(p)
 p.mouse.move(590,300)
 p.mouse.down(button='right');p.wait_for_timeout(440)
 p.mouse.move(600,307,steps=4)
 p.mouse.down();p.wait_for_timeout(480);p.mouse.up()
 p.mouse.up(button='right');p.wait_for_timeout(450)
 rpt['shots']=30-int(p.locator('.tps-count strong').text_content())
 assert rpt['shots']>0
 p.keyboard.press('r')
 wait_live(p,"document.querySelector('.tps-count strong').textContent==='30'",18)
 p.keyboard.down('a');p.wait_for_timeout(590);p.keyboard.up('a')
 p.mouse.down();p.wait_for_timeout(500);p.mouse.up()
 rpt['combat']=metrics(p)
 p.keyboard.press('Escape')
 wait_live(p,'document.body.dataset.raid==="pause"')
 shot(p,'real-menu',skip=True)
 p.wait_for_timeout(380)
 p.keyboard.press('Enter');wait_live(p,'document.body.dataset.raid==="play"')
 p.keyboard.press('3')
 wait_live(p,"document.querySelector('.tps-id b').textContent==='夜泊'")
 p.wait_for_timeout(650)
 shot(p,'real-sidearm',skip=True)
 p.keyboard.press('Escape');wait_live(p,'document.body.dataset.raid==="pause"')
 p.locator('.r-summary [data-r=city]').click()
 wait_live(p,"!document.body.dataset.raid&&!document.body.dataset.tps")
 p.wait_for_timeout(360)
 rpt['city']=p.evaluate("({cursor:getComputedStyle(document.querySelector('#city')).cursor,lock:!!document.pointerLockElement})")
 assert not rpt['city']['lock'] and rpt['city']['cursor']!='none'
 p.keyboard.press('F6');wait_live(p,'document.body.dataset.raid==="brief"')
 wait_live(p,"!document.querySelector('.r-start [data-r=continue]').hidden")
 print('real',rpt,flush=True)
 (out/'realtime.json').write_text(json.dumps(rpt,ensure_ascii=False,indent=1),encoding='utf8')
if __name__=='__main__':
 with check(sys.argv[1] if len(sys.argv)>1 else preview,size=(1440,810),suffix='') as p:
  real(p)

