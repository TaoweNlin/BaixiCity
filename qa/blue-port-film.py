"""Continuous in-game route. The audit clock steps presentation at 30 Hz.
No cinematic replacement camera, no external audio and no profile capture."""
from raid_live import boot,until
from raid_paths import stepper
import hashlib,subprocess,math
assert audit and not mobile and (w,h)==(1440,810)
boot(p)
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
    mouse.style.opacity=(qa.state.panel||['brief','pause'].includes(document.body.dataset.raid))?'1':'0'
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
}""")
xy=[1040,410]
held=False
assert run("!rr.active&&qa.look.quality==='high'&&qa.look.canvas.width===1440")
source=file.resolve()
fps=30
name='白汐市19.5_杏花里到外港'
movie=dest/(name+'.mp4')
args=['ffmpeg','-y','-v','error','-nostdin','-f','image2pipe','-vcodec','mjpeg','-r',str(fps),'-i','-','-an',
  '-vf','scale=in_range=full:out_range=limited:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
  '-c:v','libx264','-crf','15','-preset','fast','-threads','3','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',str(dest/'picture.mp4')]
pipe=subprocess.Popen(args,stdin=subprocess.PIPE,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
count=0
marks={}
def mark(k):
  marks[k]=count
  print(k,count,round(elapsed(),1),flush=True)
def record():
  global count
  run('async a=>{await qa.look.native.device.queue.onSubmittedWorkDone();advanceAnimation(...a)}',[round(1000*count/fps),*xy,held])
  frame=p.screenshot(type='jpeg',quality=96,timeout=20000,scale='css')
  if count%45==0:(dest/('take%04d.jpg'%count)).write_bytes(frame)
  pipe.stdin.write(frame)
  count+=1
def stand(n):
  for _ in range(n):
    run('go(2,{},true)')
    record()
def onmenu(n):
  # Only the DOM is moving while the city is paused.
  for _ in range(n):record()
def toward(s,n=9):
  rect=p.locator(s+':visible').first.bounding_box(timeout=5000)
  sx,sy=xy
  for i in range(1,n+1):
    u=.5-.5*math.cos(math.pi*i/n)
    xy[:]=[sx+(rect['x']+rect['width']*.48-sx)*u,sy+(rect['y']+rect['height']*.5-sy)*u]
    p.mouse.move(*xy)
    record()
def selectR(s,n=8):
  global held
  toward(s,n)
  p.mouse.down();held=True
  record();record()
  p.mouse.up();held=False
try:
  mark('杏花里')
  run('window.filmYaw=v.yaw')
  for i in range(74):
    run("""i=>{
       const phase=i/74
       v.yaw=filmYaw+.22*Math.sin(Math.PI*phase)
       go(2,{fwd:phase>.12&&phase<.79?1:0,side:0},true)
    }""",i)
    record()
  home=run('[a.x,a.z,v.yaw]')
  mark('城市委托')
  key('F2',8)
  onmenu(22)
  selectR('button[data-action="harbor"]',17)
  until(p,"rd.mode==='brief'&&rd.ready&&!qa.field.preparing",65)
  xy[:]=[w*.85,h*.83]
  p.mouse.move(*xy)
  mark('外港')
  stand(42)
  key('i',10);stand(5)
  mark('敌情')
  stand(39)
  key('Escape',12);stand(9)
  run((root/'qa/raid_route.js').read_text('utf8'))
  for j,item in enumerate(['09','02']):
    selectR('[data-r="slot.%d"]'%j);stand(3)
    if run('rd.weapons[%d]'%j)!=item:
      selectR('[data-r="weapon.%s"]'%item)
    stand(9)
  toward('.r-start [data-r=start]',11)
  assert run("rd.weapons.join(',')==='09,02,41'")
  run((root/'qa/raid_port_run.js').read_text('utf8'),'center')
  p.mouse.down();held=True;record();record();p.mouse.up();held=False
  until(p,"rr.playing&&!st.loading",32)
  mark('中路')
  assert run("rd.zone===0&&rr.game.stage.id==='pier'&&!rr.game.run.metrics.kills")
  base=count/fps
  for _ in range(1300):
    d=run(stepper,[2,True])
    if d['count']>0:record()
    if count%150==0:print('combat',count,d['tick'],d['stage'],flush=True)
    if d['loading']:
      until(p,'!st.loading',20)
      if not d['count']:continue
    if not d['count'] or d['stage']=='shed' or d['mode']!='play':break
  frameInfo=run('()=>({summary:playTest.summary(),events:playTest.events,cues:playTest.sound})')
  ix=frameInfo['summary'];print('exit',ix['stage'],ix['metrics'],flush=True)
  assert ix['stage']=='shed' and ix['metrics']['kills']==5 and not ix['metrics'].get('revives')
  assert all(ix['metrics'][k] for k in ['barrels','slide','suppressStops'])
  stand(16)
  cut=count/fps
  mark('暂停')
  xy[:]=[w*.57,h*.67]
  key('Escape',25);step(2)
  onmenu(23)
  selectR('.r-summary [data-r=city]')
  assert run('!rr.active&&!eq.active&&!g.city.raidFixtures')
  mark('回到杏花里')
  back=run('[a.x,a.z,v.yaw]')
  assert all(abs(i-j)<.001 for i,j in zip(home,back))
  for i in range(57):
    run("""i=>{v.yaw=filmYaw-.185*(1-Math.cos(i/57*Math.PI));go(2,{fwd:i>=9&&i<40?1:0},true)}""",i)
    record()
finally:
  pipe.stdin.close()
  assert pipe.wait(timeout=40)==0
data=dict(source=source.name,sha256=hashlib.sha256(source.read_bytes()).hexdigest(),
  clockHz=60,fps=fps,frames=count,seconds=count/fps,marks=marks,home=home,back=back,
  info=ix,events=frameInfo['events'],cues=[[t+base,c,cut] for t,c in frameInfo['cues'] if t+base<cut])
(dest/'timeline.json').write_text(json.dumps(data,ensure_ascii=False,indent=1),'utf8')
# Sound effects and the user's shipped in-game voices at their own event times.
subprocess.run(['node','--no-maglev','qa/raid_mix.mjs',str(dest),'--48k'],check=True,cwd=root)
subprocess.run(['ffmpeg','-y','-v','error','-nostdin','-i',str(dest/'picture.mp4'),'-f','s16le','-ar','48000','-ac','2','-i',str(dest/'mix.pcm'),
 '-c:v','copy','-c:a','aac','-b:a','192k','-ar','48000','-af','volume=-4.7dB','-shortest','-movflags','+faststart',str(movie)],check=True)
print('saved',movie.name,movie.stat().st_size,flush=True)
