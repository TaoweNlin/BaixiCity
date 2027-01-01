"""Actual WebGPU frames from the two offline release files at a fixed simulation rate."""
from raid_stage import *
import subprocess as sp,os
flags=sp.BELOW_NORMAL_PRIORITY_CLASS|sp.CREATE_NO_WINDOW if os.name=='nt' else 0
def capture(file,name,side=1280):
 path=out/name
 size=(side,side*5//8)
 enc=sp.Popen(['ffmpeg','-nostdin','-hide_banner','-y','-loglevel','error','-threads','2',
    '-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-an','-c:v','libx264','-crf','17',
    '-preset','fast','-threads','3','-pix_fmt','yuv420p','-movflags','+faststart',str(path)],
    stdin=sp.PIPE,creationflags=flags)
 def save(p):
    enc.stdin.write(p.screenshot(type='jpeg',quality=93))
 try:
    with check(file,size=size,suffix='#audit') as p:
       boot(p)
       n=p.evaluate("lab.session.state().program.duration")
       count=0
       for i in range(0,n,4):
          # Switch only the user-facing lenses and diagnostic overlays.
          ok=p.evaluate("""i=>{
            if(i===116){lab.angle("side");lab.showBone();lab.showForce()}
            if(i===524){lab.angle("three");lab.showBone()}
            if(i===1060){lab.showForce();lab.angle("side")}
            if(i===1432){lab.angle("three");lab.showForce()}
            if(i===1800){lab.angle("side")}
            if(i===2160)lab.angle("front")
            lab.advance(i===0?0:4)
            return lab.session.state().stable
          }""",i)
          assert ok,i
          save(p);count+=1
          if count%120==0:print('motion frames',count,flush=True)
       p.evaluate("""()=>{lab.select("rest");lab.reset();lab.angle("three");lab.advance(8,true)}""")
       for i in range(84):
          p.evaluate("""i=>{if(i===13)lab.session.impulse(7.05,17.9);lab.advance(4)}""",i)
          save(p);count+=1
       assert p.evaluate('lab.session.state().stable&&lab.session.state().intent.recoveries>0')
       print('frames',count,'fps',30,'seconds',count/30,flush=True)
 finally:
    enc.stdin.close();enc.wait(timeout=30)
 assert enc.returncode==0
 sp.run(['ffmpeg','-v','error','-xerror','-threads','2','-i',str(path),'-f','null','-'],creationflags=flags,check=True)
if __name__=='__main__':capture(sys.argv[1],sys.argv[2] if len(sys.argv)>2 else '白汐市_青岚_全身动力学实机06.mp4')
