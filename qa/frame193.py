"""Repeat the live delivery HUD regression on a built offline 19.4 file."""
from pathlib import Path
import json,sys
from verify_ui import check,root,out
activate="""async ()=>{
 const q=qa, c=q.jobs.model.campaign
 q.command('settings')
 q.command('pref.frameMeter.true')
 q.command('pref.frameGen.true')
 q.command('close')
 await q.look.native.generator.warming
 const ok=c.accept('parcel')
 if(!ok)throw Error('accept')
 for(const type of ['talk','handoff']){
    if(!c.signal({type,target:'desk',instance:c.run.instance,epoch:c.epoch}))throw Error(type)
 }
 c.measure('riding',45); c.tick(2040)
 for(let j=0;j<8;j++){q.update(1/60);if(j%2)await q.look.native.device.queue.onSubmittedWorkDone()}
 await new Promise(done=>{let start=performance.now(),last=start;function run(now){q.update(Math.max(0,Math.min(.1,(now-last)*.001)));last=now;if(now-start<1300)requestAnimationFrame(run);else done()}requestAnimationFrame(run)})
 await q.look.native.device.queue.onSubmittedWorkDone()
 return [c.stage.id,c.remaining,document.getElementById('j-track').innerText,q.look.native.generator.stats()]
}"""
rects="""()=>{
 const read=sel=>{const x=document.querySelector(sel);if(!x||!x.checkVisibility({visibilityProperty:true,opacityProperty:true}))return null;
 const b=x.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom].map(n=>+n.toFixed(1))}
 const bound=['#bx-frame-rate','#j-track','#map-btn','#district','#tools','#way','#j-marker','#stick','#mobility','#j-message','#note.on','#altimeter']
 const rs=Object.fromEntries(bound.map(k=>[k,read(k)]));let overlap=[]
 const m=rs['#bx-frame-rate'],track=rs['#j-track']
 if(!m||!track||m[0]<0||m[1]<0||m[2]>innerWidth||m[3]>innerHeight)overlap.push('missing or clipped')
 else for(const [k,r]of Object.entries(rs).slice(1))if(r&&Math.min(r[2],m[2])-Math.max(m[0],r[0])>0&&Math.min(r[3],m[3])-Math.max(m[1],r[1])>0)overlap.push(k)
 return {rs,overlap,meter:document.getElementById('bx-frame-rate').innerText,task:document.getElementById('j-track').innerText}
}"""

def verify(mobile):
 file=root/'work/preview.html' if '--preview' in sys.argv else json.loads((root/'game/game.json').read_text('utf8'))['output']
 sizes=[(390,844),(320,568),(568,320),(844,390)] if mobile else [(1366,768),(1024,768),(720,480),(1920,1080)]
 with check(file,size=sizes[0],suffix='#audit',mobile=mobile) as p:
  p.wait_for_selector("body[data-ready=yes]",state='attached',timeout=180000)
  stage,_,title,status=p.evaluate(activate)
  assert stage=='outbound' and '02' in title and status['ready'],(stage,title,status)
  for lang in ('zh','en'):
   p.evaluate("k=>{qa.command('settings');qa.command('pref.language.'+k);qa.command('close');qa.update(1/60)}",lang)
   for width,height in sizes:
    p.set_viewport_size(dict(width=width,height=height))
    p.wait_for_timeout(230)
    p.evaluate("async()=>{for(let i=0;i<6;i++)qa.update(1/60); await qa.look.native.device.queue.onSubmittedWorkDone()}")
    state=p.evaluate(rects)
    assert not state['overlap'],(width,height,lang,state)
    p.screenshot(path=out/f'counter-{width}-{lang}.png',scale='css')
  assert not p.evaluate("qa.look.native.errors")
if __name__=='__main__':
 for mode in ([sys.argv[1]] if len(sys.argv)>1 else ['desktop','mobile']):verify(mode=='mobile')
