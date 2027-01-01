"""Matching movement rooms. Only the lens and caption are set by this test."""
from raid_stage_movie import *
def record(file,label,tag):
 path=out/(tag+'.mp4')
 samples=[]
 with check(file,size=(768,838),suffix='#audit') as p:
    boot(p)
    p.evaluate("""label=>{
      lab.pure(true);lab.draw()
      const b=document.createElement('div')
      b.id='caption'
      b.style.cssText='position:absolute;z-index:10000;top:33px;left:34px;padding:10px 18px;border-radius:7px;background:#122942ef;color:white;font:600 19px/1.4 Microsoft YaHei,sans-serif;letter-spacing:2px;pointer-events:none;border-left:5px solid '+(label==='修复前'?'#ffa14d':'#36d4cb')
      b.textContent=label
      document.body.appendChild(b)
    }""",label)
    with sp.Popen(['ffmpeg','-nostdin','-hide_banner','-y','-loglevel','error','-threads','2','-f','image2pipe',
       '-framerate','30','-vcodec','mjpeg','-i','-','-an','-c:v','libx264','-crf','14','-preset','fast',
       '-threads','2','-pix_fmt','yuv420p',str(path)],stdin=sp.PIPE,creationflags=flags) as enc:
       for key,start,n,r,h,z,yaw in [('knee',65,156,2.89,.601,-.157,1.571),
             ('squat',86,108,2.13,.608,.016,1.527),('knee',908,98,2.13,.492,.037,-1.571)]:
          p.evaluate("([key,t])=>{lab.select(key);lab.reset();lab.advance(t,true)}",[key,start])
          for i in range(n):
             sample=p.evaluate("""([r,h,z,yaw])=>{
                const {session,view,lens}=lab
                session.advance(4)
                const s=session.state()
                if(!s.stable)throw Error('motion lost')
                lens.target.set(0,h,z);lens.radius=r;lens.azimuth=yaw;lens.tilt=.028
                view.draw(session.live,s.clock,lens)
                return [...s.knee.map(x=>Math.round(x*1000)),s.t]
             }""",[r,h,z,yaw])
             samples.append(sample)
             enc.stdin.write(p.screenshot(type='jpeg',quality=95))
          print(label,key,len(samples),flush=True)
       enc.stdin.close();enc.wait(timeout=35)
       assert enc.returncode==0
 return path,samples
def comparison(before,after):
 old,samples=record(before,'修复前','leg-old')
 new,current=record(after,'修复后','leg-new')
 assert current==samples
 movie=out/'白汐市_青岚_大腿屈伸修复对比06.mp4'
 sp.run(['ffmpeg','-nostdin','-hide_banner','-y','-loglevel','error','-threads','2','-i',str(old),'-i',str(new),
       '-filter_complex','[0:v][1:v]hstack=inputs=2,drawbox=x=767:y=0:w=2:h=ih:c=white:t=fill',
       '-an','-c:v','libx264','-crf','16','-preset','fast','-threads','3','-pix_fmt','yuv420p','-movflags','+faststart',str(movie)],creationflags=flags,check=True)
 sp.run(['ffmpeg','-v','error','-xerror','-threads','2','-i',str(movie),'-f','null','-'],creationflags=flags,check=True)
 print('Matched simulation ticks and knees',len(samples),'frames',flush=True)
if __name__=='__main__':comparison(sys.argv[1],sys.argv[2])