"""Extended movement trial. Use the actual release, with no image retouching."""
from raid_stage_movie import *
def render(file,name):
 path=out/name
 with check(file,size=(1280,800),suffix='#audit') as p:
   boot(p)
   with sp.Popen(['ffmpeg','-nostdin','-hide_banner','-y','-loglevel','error','-threads','2',
    '-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-an','-c:v','libx264','-crf','17',
    '-preset','fast','-threads','3','-pix_fmt','yuv420p','-movflags','+faststart',str(path)],
    stdin=sp.PIPE,creationflags=flags) as enc:
     count=0
     for prog,takes in [
       ('walk', [('side',False,False,0,135),('three',False,True,0,114),('front',False,True,0,119)]),
       ('knee', [('three',False,False,0,111),('side',True,True,0,93),('front',False,True,0,96),('three',False,False,0,89)]),
       ('weight',[('front',False,True,0,114),('three',False,True,0,112),('side',False,True,0,172)])
     ]:
       p.evaluate('key=>{lab.select(key);lab.reset()}',prog)
       for angle,bones,force,skip,n in takes:
          p.evaluate("""([a,b,f,skip])=>{
             if(lab.opt.bones!==b)lab.showBone()
             if(lab.opt.pressure!==f)lab.showForce()
             lab.angle(a);lab.advance(skip,true)
          }""",[angle,bones,force,skip])
          for i in range(n):
             ok=p.evaluate("()=>{lab.advance(4);return lab.session.state().stable}")
             assert ok,[prog,i]
             enc.stdin.write(p.screenshot(type='jpeg',quality=94))
             count+=1
          print(prog,angle,count,flush=True)
     enc.stdin.close()
     enc.wait(timeout=35)
     assert enc.returncode==0
 sp.run(['ffmpeg','-v','error','-xerror','-threads','2','-i',str(path),'-f','null','-'],creationflags=flags,check=True)
 print('frames',count,'seconds',round(count/30,2),flush=True)
if __name__=='__main__':render(sys.argv[1],sys.argv[2] if len(sys.argv)>2 else '白汐市_青岚_行走换膝与负重06.mp4')
