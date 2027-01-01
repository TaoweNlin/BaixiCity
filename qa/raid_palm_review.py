"""Compare the issued sidearm and both equipped rifles on the two posts."""
from raid_drills import *
def review(p,folder):
 (out/folder).mkdir(parents=True,exist_ok=True)
 boot(p)
 for station in [0,1]:
  drill(p,station)
  key(p,'Space',87)
  for i in [3,1,2]:
   key(p,str(i),38)
   until(p,'!st.loading',20)
   step(p,65,False)
   gun=p.evaluate('st.id')
   assert gun==['02','36','41'][i-1]
   tag=('h' if station else 'l')+gun
   def take(n,*views):
    for view in views:
     p.evaluate('v=>{coach.watch(v);coach.watch(v)}',view)
     shot(p,folder+'/'+tag+n+'-'+view,95)
    p.evaluate('coach.watch("play")')
   views=['glove','grip','reverseGrip','standing'] if station else ['handLow','leftLow','low','bend']
   take('a',*views)
   turn_guard(p,58);take('b',*views)
   task(p,'routeTest.ads(true);go(87)')
   take('aim','standing','grip','reverseGrip','play')
   task(p,'routeTest.fire(true);go(4)')
   take('shot','standing','sleeve')
   task(p,'routeTest.fire(false);routeTest.ads(false);go(63)')
   turn_guard(p,67)
   if station:task(p,'go(97,{side:.72});go(43)')
  assertjs(p,"!qa.look.native.errors.length")
if __name__=='__main__':
 with check(sys.argv[1] if len(sys.argv)>1 else release,size=(908,820),suffix='#audit-raid') as p:review(p,sys.argv[2] if len(sys.argv)>2 else 'palms')
