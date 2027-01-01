"""Recorded WebGPU renderer. Local page, no mouse access, no network."""
import os,json,time,sys
from pathlib import Path
here=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(here/'qa'))
from verify_ui import check
W=int(os.environ.get('BXSIZE',1168))
H=int(os.environ.get('BXH',round(W*9/16)))
stage=sys.argv[1]
inside=Path(stage) if Path(stage).is_absolute() else here/'dist'/(stage+'.html')
out=here/'check'/(os.environ.get('BXOUT',inside.stem))
out.mkdir(parents=True,exist_ok=True)
setup=r"""async()=>{
 const {game:g,look:l}=qa
 const c=l.cam,n=l.native,d=g.city.district
 await qa.bakingIdle()
 const ease=async(k=6)=>{
    for(let i=0;i<k;i++){
       g.draw(1/60)
       if(i%3===2){await n.device.queue.onSubmittedWorkDone();await new Promise(resolve=>setTimeout(resolve,62))}
    }
    await n.device.queue.onSubmittedWorkDone()
 }
 const walk=async(k,control={},stride=8,settle=6)=>{
   for(let i=0;i<k;i++){
     qa.advance(1,{fwd:0,side:0,...control},i%stride===0||i===k-1)
     if(i%(stride*4)===0)await n.device.queue.onSubmittedWorkDone()
   }
   await ease(settle)
 }
 function position(){
   const {x,y,z,yaw,status}=g.a
   return {x,y,z,yaw,status,eye:c.position.toArray(),fov:c.fov,location:g.location,errors:n.errors.slice(-4),queue:d.cells.stats.queued}
 }
 const pose=async([x,z,yaw,y,pitch=.074,L=4.63,t=8])=>{
   if(typeof x==='string')g.reset(x)
   else g.jumpTo(x,z,yaw,y??qa.roadFloor(x,z,0))
   g.camera.view.pitch=pitch;g.camera.view.actual=g.camera.view.length=L
   g.hero.root.visible=true
   await walk(t,{},3,0)
   for(let i=0;i<110;i++){
     d.prepare(c,g.a,l)
     if(i>3&&!d.cells.stats.queued&&!d.metro.status.queued)break
   }
   await ease(12)
   return position()
 }
 const lens=async([x,y,z,X,Y,Z,fov=53,show=false])=>{
   const viewer={...g.a,x,y,z,yaw:Math.atan2(X-x,Z-z),status:'free'}
   c.position.set(x,y,z);c.lookAt(X,Y,Z);c.fov=fov;c.updateProjectionMatrix();c.updateMatrixWorld()
   c.userData={...c.userData,scope:false,updateStep:1/60,flying:0,blur:0}
   if(!show)g.hero.root.visible=false
   n.frame.reset()
   for(let i=0;i<185;i++){
      d.prepare(c,viewer,l)
      if(i%12===11)await new Promise(resolve=>setTimeout(resolve,16))
       if(i>2&&!d.cells.stats.queued&&!d.metro.status.queued)break
   }
   g.city.update(.016,g.clock,viewer,g.people.all,l.night,[])
   g.people.step(1/60,g.clock,viewer)
   for(let i=0;i<13;i++){
     g.people.animate(1/60,g.clock,l.night,l.quality,c)
     l.draw(g.city,g.hero,viewer,g.clock)
     if(i%3===2){await n.device.queue.onSubmittedWorkDone();await new Promise(resolve=>setTimeout(resolve,62))}
   }
   await n.device.queue.onSubmittedWorkDone()
   return {eye:[x,y,z],queue:d.cells.stats.queued,errors:n.errors.slice(-4)}
 }
 let clean=document.createElement('style')
 clean.textContent='body.pg-shot *:not(.pg-cv):not(:has(.pg-cv)){display:none!important;transition:none!important;backdrop-filter:none!important} body.pg-shot canvas.pg-cv{visibility:visible!important}body.pg-shot *:before,body.pg-shot *:after{display:none!important}';document.head.append(clean)
 l.canvas.classList.add('pg-cv')
 function hud(on){document.body.classList.toggle('pg-shot',!on)}
 Object.assign(window,{walk,ease,pose,lens,g,l,c,n,d,hud,position})
 return {quality:l.quality,models:d.town?.blocks?.length,cells:d.cells.cells.length,people:g.people.all.length,contacts:g.city.contacts.length,cars:g.city.traffic.cars.length,
         source:l.canvas.tagName+':'+l.canvas.id,resolution:[l.canvas.width,l.canvas.height],...position()}
}"""
def report(*a):
    print(*a,flush=True)
def show(item):
    report(json.dumps(item,ensure_ascii=False,default=str)[:1550])
start=time.monotonic()
with check(inside,size=(W,H),suffix=os.environ.get('BXHASH','#audit'),browser=os.environ.get('BXBROWSER','chrome')) as p:
    if os.environ.get('BXLOAD'):
        p.wait_for_selector('#boarding .b-print',state='visible',timeout=80000)
        p.wait_for_timeout(1370)
        p.screenshot(path=out/'boot.jpg',type='jpeg',quality=97,timeout=45000)
    deadline=time.monotonic()+168
    while time.monotonic()<deadline:
        if hasattr(p,'page_errors'):
            early=p.page_errors()
            if early:raise RuntimeError(str(early[-1])[:460])
        if p.evaluate("!!document.querySelector('body[data-ready=yes],body[data-error]')"):break
        p.wait_for_timeout(790)
    else:raise TimeoutError('WebGPU boot')
    e=p.evaluate
    if e('!!document.body.dataset.error'):
        report(e('document.body.innerText.slice(-720)'))
        raise RuntimeError('Page error')
    show(e(setup))
    report('boot',round(time.monotonic()-start,2))
    def shot(name,cam=None,play=False,ui=False,jpg=True):
        if cam is not None:
            x=e('async arg=>await '+('pose' if play else 'lens')+'(arg)',cam)
            assert not x['errors'],x
            show(x)
        e('on=>hud(on)',ui)
        time.sleep(.06)
        dest=out/(name+('.jpg' if jpg else '.png'))
        p.screenshot(path=dest,timeout=35000,**({'type':'jpeg','quality':96} if jpg else {'type':'png'}))
        with dest.open('rb+')as saved:os.fsync(saved.fileno())
        time.sleep(.27)
        report(name,round(time.monotonic()-start,2))
    if len(sys.argv)<3:
        shot('first',ui=True)
    else:
        for scenario in sys.argv[2:]:
            code=here/'tools'/(scenario+'.py')
            exec(compile(code.read_text(encoding='utf8'),str(code),'exec'))
    assert not e('n.errors.length'),e('n.errors.slice(-2)')
