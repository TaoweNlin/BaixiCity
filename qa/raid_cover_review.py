from raid_control import *
from pathlib import Path
def prepare(p):
 author(p)
 p.evaluate((root/'qa/raid_cover_lens.js').read_text(encoding='utf8'))
def inspect(p,label):
 boot(p);deploy(p);prepare(p)
 stats={}
 def still(id,*kinds):
  if not kinds:kinds=['play','side']
  stats[id]=p.evaluate('coach.info()')
  for k in kinds:
   p.evaluate("k=>{for(let i=0;i<3;i++)coach.watch(k)}",k)
   shot(p,label+'-'+id+'-'+k)
  p.evaluate('coach.watch("play")')
 key(p,'Space',38);still('00in','opposite')
 step(p,63,False);still('01rest','play','side','opposite')
 task(p,'go(25,{side:.87})');still('02step','opposite')
 step(p,25,False);still('03end','opposite')
 task(p,'routeTest.ads(true);go(27)');still('04over','play','side')
 task(p,'routeTest.ads(false);go(24);routeTest.fire(true);go(25)');still('05blind','side','play')
 task(p,'routeTest.fire(false);go(26)')
 restart(p)
 task(p,'go(108,{side:.96,fwd:.25});go(14,{})')
 key(p,'Space',64);still('06hold','side','back','play')
 task(p,'routeTest.ads(true);go(59)');still('07lean','play','side')
 task(p,'routeTest.fire(true);go(13);routeTest.fire(false);cmd("tps.shoulderDown");go(20);cmd("tps.shoulderUp");go(24)');still('08switch','back')
 step(p,114,False);still('09right','opposite','play')
 task(p,'routeTest.ads(false);go(27);routeTest.fire(true);go(31)');still('10blind','opposite','play')
 task(p,'routeTest.fire(false);go(31)')
 (out/(label+'.json')).write_text(json.dumps(stats,ensure_ascii=False,indent=1),encoding='utf8')
 assertjs(p,"!qa.look.native.errors.length")
 print('poses',[(k,x.get('held'),x.get('side'),x.get('shots')) for k,x in stats.items()])
if __name__=='__main__':
 with check(sys.argv[1] if len(sys.argv)>1 else preview,size=(1320,744),suffix='#audit-raid') as p:
  inspect(p,sys.argv[2] if len(sys.argv)>2 else 'probe')
