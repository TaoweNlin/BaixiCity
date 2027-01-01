"""Fixed-step recording of the shipping HTML. QA advances only the simulator clock.
The cursor marker records click targets and is never included in the game."""
import subprocess,math,time
from datetime import datetime,timedelta,timezone
out=dest
movie=out/'白汐市_19.5_实机界面演示.mp4'
trial=False
FPS=30
size=(w,h)
ticks=0
cursorXY=[int(size[0]*.62),int(size[1]*.79)]
frames=[]
def progress(name):
   print(name,ticks,round(ticks/FPS,3),round(time.perf_counter()-start,2),flush=True)
   frames.append({'section':name,'frame':ticks,'seconds':round(ticks/FPS,3)})
if True:
 origin=datetime(2026,12,26,18,0,0,tzinfo=timezone.utc)
 p.clock.install(time=origin)
 p.clock.pause_at(origin+timedelta(seconds=1))
 p.evaluate("""async()=>{
  // Camera-only pointer marker. No other display geometry is added.
  const mouse=document.createElement('div')
  mouse.style='position:fixed;left:0;top:0;width:26px;height:32px;pointer-events:none;filter:drop-shadow(0 2px 2px #0316338f);z-index:9999;transform-origin:2px 2px'
  mouse.innerHTML='<svg width="26" height="31" viewBox="0 0 26 31"><path fill="#f7fcff" stroke="#081d41" stroke-width="1.7" stroke-linejoin="round" d="M2 2 23 17 14 18 19 26 14 29 10 21 4 26Z"/><path fill="#34cfc7" d="M6 10 15 16 9 17 6 21Z"/></svg>'
  document.body.appendChild(mouse)
  window.camMarker=mouse
  window.activityMap=new WeakMap()
  window.graphTime=0
  window.advanceAnimation=(time,x,y,push)=>{
    window.graphTime=time
    mouse.style.translate=(x-2)+'px '+(y-2)+'px'
    mouse.style.opacity=qa.state.panel?'1':'0'
    mouse.style.scale=push?'0.79':'1'
    for(const a of document.getAnimations()){
       if(a.playState==='idle'||!a.effect)continue
       if(!activityMap.has(a)){
          activityMap.set(a,time)
          try{a.pause()}catch{}
       }
       const t=time-activityMap.get(a)
       const end=a.effect.getComputedTiming().endTime
       try{
         if(t>=end&&Number.isFinite(end)){
            a.currentTime=end
            if(a.playState!=='finished')a.finish()
         }else a.currentTime=Math.max(0,t)
       }catch{}
    }
  }
  // Run movement only in the live world. No authored camera or panel images here.
  window.driveBayside=()=>{
    const j=qa.jobs,m=j.model,g=qa.game,a=g.a,view=g.camera.view
    if(qa.state.panel)return
    const t=m.nav.goal
    if(t?.index!=null&&a.status==='air'){
      for(let i=0;i<2;i++){
        const dx=t.x-a.x-a.vx*.272,dz=t.z-a.z-a.vz*.272
        const turn=Math.atan2(dx,dz),delta=Math.atan2(Math.sin(turn-view.yaw),Math.cos(turn-view.yaw))
        const off=t.y-a.y-1.02-a.vy*.258
        view.yaw+=Math.max(-.052,Math.min(.052,delta))
        view.pitch=.045
        qa.advance(1,{fwd:1,ascend:off>1.4,descend:off< -1.4},i===1)
      }
    }else qa.advance(2)
  }
 }""")
 pipe=subprocess.Popen(['ffmpeg','-nostdin','-loglevel','error','-y','-f','image2pipe','-framerate',str(FPS),'-vcodec','mjpeg','-threads','2','-i','pipe:0','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-an','-c:v','libx264','-threads','3','-crf','16','-preset','fast','-movflags','+faststart',str(movie)],stdin=subprocess.PIPE,creationflags=subprocess.CREATE_NO_WINDOW)
 held=False
 def step():
    global ticks
    startAt=round(1000*ticks/FPS)
    dt=round(1000*(ticks+1)/FPS)-startAt
    p.clock.run_for(dt)
    p.evaluate('([t,x,y,h])=>{driveBayside();advanceAnimation(t,x,y,h)}',[startAt,*cursorXY,held])
    raw=p.screenshot(type='jpeg',quality=96,timeout=10000)
    pipe.stdin.write(raw)
    if ticks%45==0: (out/('moment%04d.jpg'%ticks)).write_bytes(raw)
    ticks+=1
 def rest(n):
    for i in range(n): step()
 def progressTo(x,y,n):
    sx,sy=cursorXY
    for i in range(1,n+1):
       t=i/n
       blend=.5-.5*math.cos(t*math.pi)
       px=sx+(x-sx)*blend
       py=sy+(y-sy)*blend-math.sin(t*math.pi)*min(16,abs(px-sx)*.04)
       cursorXY[:]=[round(px),round(py)]
       p.mouse.move(*cursorXY)
       step()
 def center(act):
    locator=p.locator('[data-action="'+act+'"]:visible')
    box=(locator.last if act=='continue' else locator.first).bounding_box(timeout=4000)
    if not box: raise RuntimeError(act)
    return box['x']+.5*box['width'],box['y']+.5*box['height']
 def aim(act,n=13):
    progressTo(*center(act),n)
 def push(after=12):
    global held
    held=True;p.mouse.down();rest(3)
    held=False;p.mouse.up();rest(after)
 def select(act,n=13,after=14):
    aim(act,n)
    rest(2)
    assert p.evaluate('([x,y])=>document.elementFromPoint(x,y)?.closest("button")?.dataset?.action',[*cursorXY])==act,act
    push(after)
 def key(k,n=12):
    p.keyboard.press(k);rest(n)
 def frame():
    return p.evaluate("document.getElementById('stage').dataset.page")
 try:
    p.mouse.move(*cursorXY)
    progress('杏花里')
    rest(26)
    key('Tab',29)
    assert frame()=='home'
    progress('蓝调时刻')
    select('time',14,23)
    aim('map',13);rest(5)
    aim('garage',10);rest(5)
    select('showjob:1',13,14)
    progress('城市委托')
    select('board',10,23)
    assert frame()=='board'
    select('pick:2',14,21)
    select('pick:0',13,15)
    key('Escape',18)
    progress('转动全功能菜单')
    select('overview',14,20)
    assert frame()=='overview'
    box=p.locator('.rotaryPad').bounding_box()
    cx,cy=box['x']+box['width']/2,box['y']+box['height']/2
    radius=box['width']*.393
    progressTo(cx-radius,cy,14)
    held=True;p.mouse.down();rest(3)
    for j in range(1,23):
       theta=math.pi-(1-math.cos(math.pi*j/22))*.5*(math.pi*2/9)*1.91
       cursorXY[:]=[round(cx+math.cos(theta)*radius),round(cy+math.sin(theta)*radius)]
       p.mouse.move(*cursorXY);step()
    rest(4);held=False;p.mouse.up();rest(18)
    key('ArrowRight',14)
    select('dial:6',14,20)
    select('dial:7',14,18)
    select('launchSelected',15,20)
    assert frame()=='settings'
    progress('拖动镜头视野')
    r=p.locator('input[data-value=fov]').bounding_box()
    v=p.evaluate("+document.querySelector('input[data-value=fov]').value")
    ratio=(v-35)/55
    progressTo(r['x']+12+(r['width']-24)*ratio,r['y']+r['height']*.5,12)
    held=True;p.mouse.down();rest(2)
    progressTo(r['x']+r['width']*.78,cursorXY[1],11)
    progressTo(r['x']+r['width']*.43,cursorXY[1],9)
    held=False;p.mouse.up();rest(6)
    select('autoFov',9,7)
    select('pref:1',14,18)
    select('pref:4',10,11)
    progress('唱片与衣装')
    select('music',15,18)
    select('track:1',14,20)
    key('Escape',10)
    key('Escape',13)
    key('Escape',16)
    assert frame()=='home'
    select('style',15,17)
    select('outfit:2',13,18)
    select('favorite',15,15)
    key('f',14)
    key('Escape',14)
    assert frame()=='home'
    select('time',14,17)
    select('continue',14,15)
    ck("qa.game.hero.outfit==='lune'&&!qa.state.panel")
    progress('返回穿着新衣的角色')
    p.keyboard.down('w');rest(27);p.keyboard.up('w');rest(12)
    key('F2',15)
    select('pick:2',11,18)
    select('travel',14,21)
    ck("qa.jobs.getPage()==='ready'")
    progress('起飞')
    select('startRun',12,24)
    rest(183)
    ck("qa.game.a.status==='air'&&qa.jobs.model.campaign.stage.id.startsWith('gate.')")
    progress('片尾')
 finally:
    pipe.stdin.close()
    rc=pipe.wait()
    (out/('trial.json' if trial else 'chapters.json')).write_text(json.dumps(frames,ensure_ascii=False,indent=1),'utf8')
    assert rc==0,rc
print('saved',movie,movie.stat().st_size,ticks)

