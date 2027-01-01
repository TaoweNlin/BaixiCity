"""Offline skin / motion continuity sampling of the same rendered actor."""
from raid_stage import *
def record(file,tag):
 folder=out/tag;folder.mkdir(exist_ok=True,parents=True)
 with check(file,size=(896,934),suffix='#audit') as p:
    boot(p)
    p.evaluate("lab.pure(true)")
    frames=[]
    def track(id,name,at,start=0,n=10,step=26,lens=''):
       p.evaluate("()=>{lab.select('"+name+"');lab.reset();lab.angle('"+at+"');"+lens+";lab.advance("+str(start)+",true)}")
       for i in range(n):
          r=p.evaluate("""(n)=>{lab.advance(n,true);const s=lab.session.state();return [s.t,s.stable,s.steps,s.intent.recoveries,s.left,s.air,s.knee,s.gap,s.com.toArray(),s.intent.stepPhase]}""",step if i else 0)
          photo(p,folder,id+'_'+str(i).zfill(2))
          frames.append([id,i,*r])
          if not r[1]:raise SystemExit(str(r))
       print(id,frames[-1][:6],flush=True)
    track("side","squat","side",80,11,38)
    track("step","stride","front",20,18,12)
    track("step3","stride","three",371,18,12)
    track("low","low","front",226,20,12)
    track("high","hand","three",8,18,16)
    track("cross","hand","front",1080,16,18)
    track("push","rest","three",4,17,11,'lab.session.impulse(9.35,18.5)')
    (folder/'series.json').write_text(json.dumps(frames),'utf8')
if __name__=='__main__':record(sys.argv[1],sys.argv[2])