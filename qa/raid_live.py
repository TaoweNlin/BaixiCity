"""Offline, isolated native WebGPU raid inspection. Never requests a pointer lock."""
from pathlib import Path
import os,time,sys,json,math
from verify_ui import check,root
from tps_live import until,settle,step
if os.name=='nt':
 import ctypes
 k=ctypes.windll.kernel32
 k.SetPriorityClass(k.GetCurrentProcess(),0x4000)
out=root/'output'/'raid10'
out.mkdir(exist_ok=True,parents=True)
preview='../work/preview.html'
release=os.environ.get('BAIXI_FILE',json.loads((root/'game/game.json').read_text('utf8'))['output'])
def boot(p):
 until(p,"window.qa || document.body.dataset.error || document.body.dataset.gpuState==='interrupted'||document.getElementById('error')?.textContent.length>5",120)
 if not p.evaluate('!!window.qa'):raise RuntimeError(p.locator('body').inner_text()[:950])
 p.evaluate("""()=>{const g=qa.game;Object.assign(window,{g,rr:g.raid,rd:g.raid.state,eq:g.tps,st:g.tps.state,
   hero:g.hero,a:g.a,v:g.camera.view,cam:qa.look.cam,cmd:qa.command,go:(n=1,input,refresh=false)=>{qa.advance(n,input,refresh)},
   snap:()=>({mode:rd.mode,time:rd.now,chapter:rr.game.stage?.id,loading:st.loading,draw:st.draw,clip:st.mags[st.id]?.loaded,
    sight:st.aim,shots:st.stats.shots,hit:st.stats.hits,sw:st.swap,blocked:st.blocked,wall:st.wallStop,hp:rr.health.hp,shield:rr.health.shield,
    dir:[v.yaw,v.pitch],pos:[a.x,a.y,a.z],eye:eq.lens.eye,down:st.down,hand:st.coverLine,breach:st.coverBreach,
    cover:st.cover&&[st.cover.box.id,st.cover.weight,st.cover.peek,st.cover.blind,st.cover.dist,st.cover.edge],
    enemies:rr.people.map(m=>[m.id,m.hp,Math.round((m.x-696)*100)/100,Math.round((m.z-102)*100)/100,m.aim,m.visible,m.citizen]),
    err:qa.look.native.errors.slice(0,3),audio:qa.sounds.raid()})})}""")
 print('ready',p.evaluate("({q:qa.look.quality,adapter:qa.look.native.adapter?.info?.vendor,mode:rd.mode,width:qa.look.canvas.width})"),flush=True)
def shot(p,name,quality=94,skip=False):
 if not skip:p.evaluate('qa.look.native.device.queue.onSubmittedWorkDone()')
 p.screenshot(path=out/(name+'.jpg'),type='jpeg',quality=quality,timeout=20000)
 print('shot',name,flush=True)
def report(p,name=''):
 data=p.evaluate('snap()')
 print(name,json.dumps(data,ensure_ascii=False)[:1600],flush=True)
 if name:(out/(name+'.json')).write_text(json.dumps(data,ensure_ascii=False,indent=1),encoding='utf8')
 return data
def deploy(p,op='start'):
 if op=='start':p.keyboard.press('Enter')
 else:p.evaluate('id=>cmd("raid."+id)',op)
 until(p,"['play','fail'].includes(rd.mode)&&!st.loading",30)
 assert p.evaluate("rd.mode==='play'"),p.evaluate('snap()')
def scene(p):
 boot(p)
 settle(p,6)
 shot(p,'00-brief')
 report(p,'brief')
 deploy(p)
 step(p,36);settle(p,5)
 shot(p,'01-draw')
 step(p,48);settle(p,5)
 shot(p,'02-open');report(p,'open')
 p.keyboard.press('Space')
 step(p,65);settle(p,4);shot(p,'03-cover');report(p,'cover')
 p.mouse.down(button='right')
 step(p,28);settle(p,6);shot(p,'04-ads');report(p,'ads')
 p.mouse.down(button='left')
 step(p,12);settle(p,2);shot(p,'05-shots');report(p,'shots')
 p.mouse.up(button='left');p.mouse.up(button='right')
 step(p,30);shot(p,'06-return')
 p.keyboard.press('Escape');step(p)
 shot(p,'07-pause')
 p.keyboard.press('Enter');step(p,5)
 print('pause test',p.evaluate('rd.mode'))
 step(p,230);shot(p,'08-duck');report(p,'duck')
 if p.evaluate('!!st.cover'):p.keyboard.press('Space')
 for i in range(16):
  if p.evaluate("rd.mode==='fail'"):break
  step(p,90,False)
 step(p);shot(p,'09-end');report(p,'fail')
 if p.evaluate("rd.mode==='fail'"):
  deploy(p,'retry');step(p,90);report(p,'retry')
 assert p.evaluate("!qa.look.native.errors.length")
if __name__=='__main__':
 with check(sys.argv[1] if len(sys.argv)>1 else preview,size=(1440,810),suffix='#audit-raid') as page:
  scene(page)

