"""Run gameplay, cover, boss, collision and field probes in a single offline session."""
from raid_combat import *
from raid_intel import intel
from raid_field import prepare,reportField

def field(p):
 restart(p)
 prepare(p)
 t=0
 for tick,cam in [(131,'guard'),(181,'lane'),(261,'lane'),(344,'lane'),(490,'lane'),(538,'lane'),(760,'play')]:
  p.evaluate('n=>cameraTest.step(n)',tick-t)
  t=tick
  p.evaluate('mode=>{for(let i=0;i<5;i++)cameraTest.draw(mode)}',cam)
  shot(p,'final-'+cam+str(tick))
  if not p.evaluate('rr.playing'):break
 rows=reportField(p,'field-final')
 p.evaluate('cameraTest.reset()')
 assert len(rows)>=3
 assert sum(r['wrong'] for r in rows)<int(.017*sum(r['travel'] for r in rows))
 assert sum('flank' in r['roles'] for r in rows)>0
 return rows

def inspect(p):
 boot(p);intel(p)
 author(p);smoke_loadout(p)
 tall(p,True);low(p,True);objects(p,True)
 field(p);restart(p)
 flow=run(p,'final',True,150)
 assert flow['mode']=='win' and flow['receipt']['metrics']['kills']==17
 audio=p.evaluate('qa.sounds.raid()')
 assert audio['seconds']>130 and not audio['fault']
 restart(p)
 assert interrupt(p)
 assert burst(p)
 assert anatomy(p)
 finish(p)
 assertjs(p,'!qa.look.native.errors.length')
 print('Regression passed',audio,flush=True)

if __name__=='__main__':
 with check(sys.argv[1] if len(sys.argv)>1 else release,size=(1440,810),suffix='#audit-raid-persist') as p:inspect(p)

