"""Exercise real live port tactics using ordinary game commands only."""
from raid_live import *
import argparse,subprocess,hashlib
kits={'center':['09','02'],'left':['36','08'],'right':['02','08']}
labels={'center':'中路爆破','left':'左路断讯','right':'右路吊装'}
stepper="""([ticks,draw])=>{
 const run=playTest
 let count=0
 for(let i=0;i<ticks;i++){
    if(!run.frame())break
    count++
    if(i%6===5&&i<ticks-1&&draw==='sample')go(0,{},true)
 }
 if(draw)go(0,{},true)
 return {count,loading:st.loading,...run.summary()}
}"""
def store(file,d,tag,video,fps,frames):
 data=d.evaluate("()=>({events:playTest.events,steps:playTest.samples,marks:playTest.times,sound:playTest.sound,info:playTest.summary(),errors:qa.look.native.errors,view:[qa.look.canvas.width,qa.look.canvas.height],quality:qa.look.quality})")
 data['sha256']=hashlib.sha256((root/'dist'/file).read_bytes()).hexdigest()
 data['fps']=fps
 data['seconds']=frames/fps if video else data['info']['tick']/60
 data['kit']=kits[tag.name]+['41']
 data['cues']=[[t,e,data['seconds']] for t,e in data.pop('sound')]
 (tag/'timeline.json').write_text(json.dumps(data,ensure_ascii=False,indent=1),encoding='utf8')
 print('end',tag.name,data['info']['stage'],data['seconds'],data['info']['metrics'],flush=True)
 assert data['quality']=='high' and not data['errors']
 if video:
    assert data['info']['stage']=='shed' and data['info']['mode']=='play'
    m=data['info']['metrics']
    assert m['kills']==5 and not m['revives']
    assert abs(data['seconds']-data['info']['tick']/60)<1/fps
    conditions={'left':['jammed','arrival_lost'],'center':['barrels','slide','suppressStops'],'right':['winch','vault','evade']}
    assert all(m.get(k,0)>0 for k in conditions[tag.name])
    used={a[0] for t,e,a in data['events'] if e=='round'}
    assert used.issuperset({'left':{'36','08'},'center':{'09','02'},'right':{'41','02'}}[tag.name]),used
 return data
def init(p,lane,heat=0):
 if p.evaluate("rd.mode!=='brief'"):
   p.evaluate("()=>{if(rr.playing)cmd('raid.pause');cmd('raid.brief')}")
 until(p,"rd.mode==='brief'&&rd.ready",60)
 p.evaluate((root/'qa/raid_route.js').read_text(encoding='utf8'))
 p.evaluate("n=>cmd('raid.heat.'+n)",heat)
 p.evaluate("""kit=>{
   for(let i=0;i<2;i++){
    cmd('raid.slot.'+i)
    if(rd.weapons[i]!==kit[i])cmd('raid.weapon.'+kit[i])
   }
   go(0,{},true)
 }""",kits[lane])
 assert p.evaluate('rd.weapons')==kits[lane]+['41']
 p.evaluate((root/'qa/raid_port_run.js').read_text(encoding='utf8'),lane)
 if p.evaluate('!!rr.game.run'):
    p.evaluate("cmd('raid.start')")
    until(p,"rd.mode==='play'&&!st.loading",32)
 else:deploy(p)
 assert p.evaluate("rd.zone===0&&rr.game.stage.id==='pier'&&!rr.game.run.metrics.kills")
def mux(tag,lane):
 dest=out/('白汐市10_外港_'+labels[lane]+'.mp4')
 subprocess.run(['node','--no-maglev','qa/raid_mix.mjs',str(tag),'--48k'],cwd=root,check=True)
 subprocess.run(['ffmpeg','-v','error','-nostdin','-y','-i',str(tag/'silent.mp4'),'-f','s16le','-ar','48000','-ac','2','-i',str(tag/'mix.pcm'),'-c:v','copy','-c:a','aac','-b:a','192k','-ar','48000','-af','volume=-4.7dB','-shortest','-movflags','+faststart',str(dest)],check=True)
 print(dest,dest.stat().st_size,flush=True)
def run(p,file,lane,opts):
 tag=out/'runs'/opts.tag/lane;tag.mkdir(exist_ok=True,parents=True)
 init(p,lane,int(opts.hard));pipe=None;frames=0
 if opts.video:
    from raid_showcase import render_args
    pipe=subprocess.Popen(render_args(opts.fps,tag/'silent.mp4','null'),stdin=subprocess.PIPE,
     creationflags=(subprocess.CREATE_NO_WINDOW|subprocess.BELOW_NORMAL_PRIORITY_CLASS) if os.name=='nt' else 0)
 prior='';stall=0;k=0;advance=60//opts.fps if opts.video else opts.stride
 try:
    while k<opts.limit:
       st=p.evaluate(stepper,[advance,True if opts.video else 'sample'])
       if not st['count'] and st['loading']:
          until(p,'!st.loading',12)
          continue
       k=st['tick']
       change=prior!=st['beat']
       snap=change or k%60<advance or st.get('motion') and k%12<advance
       if opts.video or opts.shots and snap:
          if snap:p.evaluate("qa.look.native.device.queue.onSubmittedWorkDone()")
          jpg=p.screenshot(type='jpeg',quality=95,timeout=30000)
          if snap:(tag/('%04d-'%k+st['beat']+'.jpg')).write_bytes(jpg)
          if pipe:pipe.stdin.write(jpg);frames+=1
       if change or k%120<advance:
          print(lane,k,st['beat'],st['where'],st['weapon'],st.get('post','-'),st['hp'],st['shield'],st['counter'],st['stats']['shots'],st.get('call'),st.get('reason'),flush=True)
       prior=st['beat']
       if st['mode']!='play' or st['stage']=='shed':break
       if st['loading']:until(p,'!st.loading',12)
       stall=stall+1 if st['count']==0 else 0
       if stall>4:raise RuntimeError(str(st))
 finally:
    if pipe:
       pipe.stdin.close();assert pipe.wait(timeout=45)==0
    result=store(file,p,tag,opts.video,opts.fps,frames)
 if opts.video:mux(tag,lane)
 return result
if __name__=='__main__':
 ap=argparse.ArgumentParser()
 ap.add_argument('file');ap.add_argument('tag');ap.add_argument('lanes',nargs='*')
 ap.add_argument('--limit',type=int,default=2700);ap.add_argument('--video',action='store_true')
 ap.add_argument('--shots',action='store_true');ap.add_argument('--width',type=int,default=1440)
 ap.add_argument('--stride',type=int,default=24)
 ap.add_argument('--hard',action='store_true')
 ap.add_argument('--fps',type=int,choices=[30,60],default=60)
 arg=ap.parse_args()
 with check(arg.file,size=(arg.width,arg.width*9//16),suffix='#audit-raid') as page:
    boot(page)
    for lane in arg.lanes or list(kits):run(page,arg.file,lane,arg)
