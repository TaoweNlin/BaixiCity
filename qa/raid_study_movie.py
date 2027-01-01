"""Actual F9 play with normal keys. No joint pose, transform or force overrides."""
from raid_control import *
import subprocess as sp
from raid_stage_movie import flags
def record(file,name):
 path=out/name;count=0
 with check(file,size=(1280,800),suffix='#audit-raid') as p:
    boot(p);step(p,62,False)
    key(p,'F9',42);draw(p,5)
    with sp.Popen(['ffmpeg','-nostdin','-hide_banner','-y','-loglevel','error','-threads','2','-f','image2pipe',
     '-framerate','30','-vcodec','mjpeg','-i','-','-an','-c:v','libx264','-crf','17','-preset','fast','-threads','2',
     '-pix_fmt','yuv420p','-movflags','+faststart',str(path)],stdin=sp.PIPE,creationflags=flags) as enc:
       def take(n):
          nonlocal count
          for i in range(n):
             ok=p.evaluate("""()=>{
               qa.advance(2,undefined,true)
               const t=rr.study
               return t&&!t.fault&&!t.item.tool.status.overload&&!qa.look.native.errors.length&&!document.pointerLockElement
             }""")
             assert ok,count
             enc.stdin.write(p.screenshot(type='jpeg',quality=94))
             count+=1
          print('frames',count,flush=True)
       def orbit(dx):
          p.mouse.move(661,412);p.mouse.down();p.mouse.move(661+dx,412,steps=5);p.mouse.up()
          draw(p,4)
       take(8);key(p,'g',0);take(45)
       p.keyboard.down('r');take(32)
       orbit(165)
       p.keyboard.down('Space');take(43)
       p.keyboard.up('Space');take(38)
       p.keyboard.down('c');take(91)
       p.keyboard.up('c');take(88)
       p.keyboard.up('r')
       orbit(-225)
       p.keyboard.down('q');take(28)
       p.keyboard.up('q');take(19)
       key(p,'f',0);take(43)
       key(p,'g',0);take(33)
       enc.stdin.close();enc.wait(timeout=36)
       assert enc.returncode==0
    assertjs(p,"!eq.props.root.visible&&!rr.study.fault&&hero.pose.articulated")
    key(p,'Escape',30);assertjs(p,"!rr.study&&!hero.pose.articulated&&rd.mode==='brief'")
 sp.run(['ffmpeg','-v','error','-xerror','-threads','2','-i',str(path),'-f','null','-'],creationflags=flags,check=True)
 print('F9 practice',count,round(count/30,3),flush=True)
if __name__=='__main__':record(sys.argv[1],sys.argv[2])