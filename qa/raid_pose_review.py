"""Matched simulation ticks, no authored transforms. Compare visible skin and support."""
from raid_drills import *
def review(p,tag):
 folder=out/tag
 folder.mkdir(parents=True,exist_ok=True)
 frames={}
 def see(name,*shots):
  frames[name]=p.evaluate('coach.info()')
  for lens in shots:
   p.evaluate("k=>{coach.watch(k);coach.watch(k);coach.watch(k)}",lens)
   shot(p,tag+'/'+name+'-'+lens,96)
  p.evaluate("coach.watch('play')")
 def take(label,n,axis,views):
  old=0
  for i in n:
   if i>old:task(p,'go('+str(i-old)+',{side:'+str(axis)+'})')
   see(label+str(i).zfill(2),*views)
   old=i
 boot(p);drill(p,0)
 key(p,'Space',82);see('a00','low','leg','bend','bside')
 turn_guard(p,0)
 take('b',[3,6,9,12,15,18,21,24,29,39,54],0,['low','leg'])
 task(p,'routeTest.ads(true)')
 take('c',[4,8,12,17,24],0,['standing'])
 task(p,'routeTest.ads(false);go(48)')
 turn_guard(p,0);step(p,56,False)
 take('d',[4,9,14,20,28,39,47,55,65,75],1,['bend'])
 step(p,40,False);see('e00','bend','low','leg')
 task(p,'routeTest.ads(true)')
 take('e',[10,18,26,35,50],0,['bend','low'])
 task(p,'routeTest.ads(false);go(65)')
 drill(p,1)
 key(p,'Space',83);see('g00','standing','waist','rear')
 turn_guard(p,0)
 take('h',[2,4,6,8,9,10,12,14,16,18,20,24,30,40,52],0,['standing','waist'])
 task(p,'routeTest.ads(true);go(92)')
 see('j00','standing','waist')
 cross_edge(p,0)
 take('k',[5,9,14,18,22,25,28,31,36,45,60,80,95,110],0,['standing'])
 if 'extra' in sys.argv:
  task(p,'routeTest.ads(false);go(50)')
  drill(p,2);drill(p,0)
  key(p,'Space',0)
  take('m',[6,12,16,19,22,25,29,34,38,45,55,64,72],0,['bend'])
  task(p,'routeTest.fire(true)')
  take('n',[4,8,12,16,20,25],0,['bend','bside'])
  task(p,'routeTest.fire(false)')
  take('o',[2,5,7,9,12,15,18,21,26,30],0,['bend','bside'])
  turn_guard(p,55)
  task(p,'routeTest.fire(true)')
  take('p',[4,8,12,16,20,25],0,['bend','bside'])
  task(p,'routeTest.fire(false);go(65)')
  drill(p,1);key(p,'Space',0)
  take('t',[4,7,10,13,16,18,21,24,28,33,36,42,49],0,['standing','rear'])
 assertjs(p,"!qa.look.native.errors.length")
 (folder/'ticks.json').write_text(json.dumps(frames,ensure_ascii=False),encoding='utf8')
if __name__=='__main__':
 with check(sys.argv[1] if len(sys.argv)>1 else release,size=(936,848),suffix='#audit-raid') as p:
  review(p,sys.argv[2] if len(sys.argv)>2 else 'check04')
