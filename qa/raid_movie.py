"""Real native WebGPU cuts from the shipping game. Every position, shot,
gate and damage event comes from normal game controls and fixed steps."""
from raid_combat import *
import subprocess
folder=out/'recording'
folder.mkdir(parents=True,exist_ok=True)
video=folder/'webgpu.mp4'
dest=out/'断讯泊位04_实机战斗.mp4'
fps=30
dry='dry' in sys.argv
class Capture:
 def __init__(self,p):
  self.p=p;self.index=0;self.cues=[];self.shots=[]
  self.proc=None
  if not dry:
    self.proc=subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-framerate',str(fps),'-vcodec','mjpeg','-i','-','-an','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:v','libx264','-preset','veryfast','-threads','2','-crf','16','-movflags','+faststart',str(video)],stdin=subprocess.PIPE)
  author(p)
  p.evaluate("""()=>{
   window.recordStart=()=>{
     window.snd=[]
     window.offset=g.clock
     st.onCue=(id,t)=>snd.push([g.clock-offset,id])
     rr.onCue=(e,t)=>snd.push([g.clock-offset,e])
   }
   window.followBox=id=>{
    const obj=rr.quay.solids.find(o=>o.id==='quay.fuel.'+id)
    const spot=eq.lens.eye.clone().set(obj.x,obj.y+.69,obj.z)
    routeTest.reticle(spot)
    return obj
   }
   window.roll=(count,part)=>{
    const aim=routeTest.ads,fire=routeTest.fire
    for(let j=0;j<count;j++){
      const i=movieTick++
      if(part==='record'){
        if(rr.playing)routeTest.frame()
        else break
      }else if(part==='profile'){
        if(i<99)rr.display.move(-.0091)
        if(i===70)rr.display.move(0,.48)
        go(1)
      }else if(part==='idle'){
        go(1)
      }else if(part==='fuel'){
        if(i===27)cmd('raid.cover')
        if(i===101)aim(true)
        if(i>=103&&i<231){
          const box=followBox(i<161?'0':'2')
          fire((i>=138&&i<161||i>=187)&&box.active&&!box.fuse)
        }
        if(i===235){fire(false);aim(false)}
        if(i===268)fire(true)
        if(i===309)fire(false)
        go(1)
      }else if(part==='shoulder'){
        if(i===0)cmd('raid.cover')
        if(i===62)aim(true)
        if(i>71&&i<137){
          const actor=rr.people.find(m=>m.alive)
          if(actor)routeTest.reticle(actor.head)
          fire(i>104&&i<130)
        }
        if(i===135){fire(false);aim(false)}
        if(i>=135&&i<161)routeTest.aim(Math.PI/2,.04,.047)
        if(i===150)cmd('tps.shoulderDown')
        if(i===170)cmd('tps.shoulderUp')
        if(i===230)fire(true)
        if(i===274)fire(false)
        go(1)
      }else if(part==='interrupt'){
        const m=rd.boss
        fire(false);aim(true)
        if(m.charging&&m.charge>.48||m.disabled){
          if(m.disabled)routeTest.reticle(m.head)
          else routeTest.reticle(m.muzzle)
          if(m.charging&&eq.trace.resolve().hit?.part==='core'||m.disabled&&i<212)fire(true)
        }else routeTest.reticle(m.muzzle)
        go(1)
      }else if(part==='warning'){
        if(i===33)cmd('raid.cover')
        if(i>33&&i<156)routeTest.aim(Math.PI/2,.135,.041)
        go(1,i<33?{fwd:1}:{})
      }
    }
   }
   recordStart()
  }""")
 def play(self,part,ticks,tag,skip=0):
  p=self.p
  if skip:p.evaluate("count=>go(count)",skip)
  p.evaluate("""keepIntro=>{if(!keepIntro)recordStart();window.movieTick=0}""",part=='fuel')
  start=self.index/fps
  for k in range(ticks//2):
    keep=not dry or k in [0,8,round(ticks*.143),round(ticks*.25),round(ticks*.42),ticks//2-1]
    p.evaluate("""([part,keep])=>{
       if(part==='field'){
         cameraTest.step(2);movieTick+=2
         if(keep)cameraTest.draw(movieTick<146?'guard':movieTick<570?'lane':'play')
       }else{
         roll(2,part)
         if(keep)go(0,{},true)
       }
    }""",[part,keep])
    if keep:
      img=p.screenshot(type='jpeg',quality=94,timeout=18000)
      if dry or k in [12,round(ticks*.256),ticks//2-7]:
        (folder/('%04d-%s.jpg'%(self.index,tag))).write_bytes(img)
      if self.proc:self.proc.stdin.write(img)
    self.index+=1
  end=self.index/fps
  info=p.evaluate("""()=>({st:rd.mode,t:rd.now,key:rr.game.stage?.id,kills:rr.game.run?.metrics.kills??rr.operation.settlement?.metrics?.kills,
   audio:snd,dmg:rr.game.run?.metrics.damage,interrupts:rr.game.run?.metrics.interrupts,mortar:rd.boss?.attack,charge:rd.boss?.charge,
   hp:rr.health.hp,errors:qa.look.native.errors.slice(0,2),guns:st.stats.shots})""")
  for at,cue in info.pop('audio'):
    if tag in ['侧掩体','绕侧'] and isinstance(cue,dict) and cue.get('voice') in ['start','arrival']:continue
    self.cues.append([at+start,cue,end])
  self.shots.append([tag,start,end,info])
  print(tag,round(end,2),info,flush=True)
  assert not info['errors']
 def finish(self):
  if self.proc:
    self.proc.stdin.close();assert self.proc.wait()==0
  (folder/'timeline.json').write_text(json.dumps(dict(seconds=self.index/fps,hz=60,fps=fps,cues=self.cues,cuts=self.shots),ensure_ascii=False,indent=1),encoding='utf8')
def take(p):
 boot(p)
 c=Capture(p)
 try:
  key(p,'i',23);draw(p,4)
  c.play('profile',128,'锚王')
  key(p,'Escape',13)
  c.play('idle',54,'配装')
  p.evaluate("recordStart()")
  deploy(p)
  c.play('fuel',354,'连爆')
  restart(p);author(p)
  p.evaluate((root/'qa'/'raid_camera.js').read_text(encoding='utf8'))
  c.play('field',566,'绕侧')
  p.evaluate('cameraTest.reset()')
  restart(p)
  task(p,"go(108,{side:.96,fwd:.25});go(14,{})")
  c.play('shoulder',284,'侧掩体')
  restart(p);author(p)
  # Preserve the entire ordinary run in simulation, recording selected windows.
  until_stage(p,'carry')
  task(p,"for(let j=0;j<336&&rr.game.stage.id==='carry';j++)routeTest.frame()")
  c.play('record',284,'转运仓')
  until_stage(p,'signal')
  task(p,"for(let j=0;j<588&&rr.playing&&!rd.interact;j++)routeTest.frame()")
  c.play('record',184,'解码')
  until_stage(p,'captain')
  task(p,"routeTest.fire(false);routeTest.ads(false);routeTest.aim(Math.PI/2,.05,4)")
  c.play('warning',422,'迫击')
  if p.evaluate("rd.mode==='fall'"):step(p,74,False)
  if p.evaluate('rr.playing'):key(p,'Escape',0)
  deploy(p,'retry');author(p)
  task(p,"for(let j=0;j<367&&rr.playing&&rd.boss.hp===rd.boss.maxHp;j++)routeTest.frame()")
  c.play('interrupt',222,'打断')
  task(p,"routeTest.fire(false);routeTest.ads(false)")
  if p.evaluate('rr.playing'):
   c.play('record',604,'过载')
  if p.evaluate('rr.playing'):
   until_stage(p,'record',95)
   task(p,"for(let j=0;j<566&&rr.playing&&!rd.interact;j++)routeTest.frame()")
   c.play('record',424,'回传')
   print('end',p.evaluate('rd.mode'),flush=True)
   assertjs(p,"rd.mode==='win'&&rr.operation.settlement.metrics.kills===17")
   assert any(shot[3].get('interrupts') for shot in c.shots)
  else:raise RuntimeError('player down before securing the recorder')
 finally:c.finish()
def encode():
 subprocess.run(['node','--no-maglev','qa/raid_mix.mjs',str(folder)],cwd=root,check=True)
 subprocess.run(['ffmpeg','-v','error','-nostdin','-y','-i',str(video),'-f','s16le','-ar','24000','-ac','2','-i',str(folder/'mix.pcm'),'-c:v','copy','-c:a','aac','-b:a','160k','-ar','48000','-af','volume=-1.6dB','-shortest','-movflags','+faststart',str(dest)],check=True)
 print(dest,dest.stat().st_size,flush=True)
if __name__=='__main__':
 if 'audio' not in sys.argv:
  with check(preview if 'preview' in sys.argv else '../output/raid10/candidate/'+release if 'candidate' in sys.argv else release,size=(1360,768) if dry else (1440,810),suffix='#audit-raid') as p:take(p)
 if not dry:encode()

