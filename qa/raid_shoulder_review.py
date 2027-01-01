"""Play the production controls through each shoulder exchange. The coach
camera only observes. A return to normal view precedes every simulation tick."""
from raid_drills import *
def inspect(p,tag):
 folder=out/tag
 folder.mkdir(parents=True,exist_ok=True)
 boot(p)
 traces={}
 def film(label,frames,views):
  start=0
  for end in frames:
   task(p,'go('+str(end-start)+')')
   k=label+str(end).zfill(2)
   traces[k]=p.evaluate('coach.info()')
   for view in views:
    p.evaluate("v=>{coach.watch(v);coach.watch(v)}",view)
    shot(p,tag+'/'+k+'-'+view,94)
   p.evaluate("coach.watch('play')")
   start=end
 for level in [0,1]:
  drill(p,level)
  key(p,'Space',0)
  film(('low' if not level else 'high')+'enter',[5,9,11,14,17,20,24,27,30,33,38,44,49],['guard','back'])
  task(p,'go(54)')
  for lr in [0,1]:
   if lr:turn_guard(p,63)
   side=p.evaluate('st.cover.side')
   left=side<0
   name=('l' if not level else 'h')+('l' if left else 'r')
   obs=['guard','bside' if left else 'bend'] if not level else ['standing','waist']
   task(p,'routeTest.ads(true)')
   film(name+'up',[1,3,5,6,7,8,9,10,11,12,13,14,17,22,32,55],obs)
   task(p,'go(21)')
   film(name+'ads',[1],['play','side','opposite','high'])
   task(p,'routeTest.ads(false);go(67);routeTest.fire(true)')
   film(name+'blind',[1,3,4,5,6,8,9,12,16,20,28,36],['guard','rear' if left else 'back'])
   task(p,'routeTest.fire(false)')
   film(name+'recover',[4,8,11,14,17,19,22,29,47],['guard'])
   task(p,'go(68)')
  assertjs(p,"!qa.look.native.errors.length")
 (folder/'timeline.json').write_text(json.dumps(traces,ensure_ascii=False),encoding='utf8')
if __name__=='__main__':
 with check(sys.argv[1] if len(sys.argv)>1 else release,size=(828,840),suffix='#audit-raid') as p:
  inspect(p,sys.argv[2] if len(sys.argv)>2 else 'shoulder')
