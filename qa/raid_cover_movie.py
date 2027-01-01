"""Shipping scene. Cut only cameras/stations, keep simulation speed at 60 Hz."""
from raid_drills import *
from raid_cover_accept import hub
import raid_movie as movie

movie.folder=out/('cover-dry' if movie.dry else 'cover-take')
movie.folder.mkdir(exist_ok=True,parents=True)
movie.video=movie.folder/'webgpu.mp4'
movie.dest=out/'白汐市_掩体射击05_实机演示.mp4'

class CoverCapture(movie.Capture):
 def film(self,part,ticks):
  p=self.p
  if part!='pier':p.evaluate('recordStart()')
  p.evaluate((root/'qa/raid_cover_take.js').read_text(encoding='utf8'))
  start=self.index/movie.fps
  for k in range(0,ticks,2):
   extra=(part=='low' and k in [114,206,276,350,406,480,528] or
       part=='high' and k in [86,126,203,294,401] or part=='pier' and k in [148,217,321])
   keep=not movie.dry or k%48==0 or extra or k==ticks-2
   p.evaluate('([s,k])=>coverTake.step(s,k)',[part,keep])
   if keep:
    img=p.screenshot(type='jpeg',quality=93,timeout=21000)
    if movie.dry or extra or k%112==0:(movie.folder/(part+'-%03d.jpg'%k)).write_bytes(img)
    if self.proc:self.proc.stdin.write(img)
   self.index+=1
  end=self.index/movie.fps
  info=p.evaluate('coverTake.finish()')
  for t,cue in info.pop('cues'):self.cues.append([t+start,cue,end])
  self.shots.append([part,start,end,info])
  moves=[v[1] for v in info['stances']]
  print('clip',part,info['modes'],moves,'shots',info['bullets'],'hits',info['hits'],'stats',info.get('ledger'),'errors',info['errors'],flush=True)
  assert not info['errors'] and info['code']=='play'
  if part=='low':
   assert set(['crouch','over','blind','right','corner'])<=set(moves)
   assert info['hits']
  elif part=='high':
   assert set(['guard','left','right','blind'])<=set(moves)
   assert info['hits']
  elif part=='travel':assert 'rush' in moves and moves[-1]=='crouch'
  elif part=='pier':assert info['ledger'].get('barrels',0)>0 and info['bullets']>4
def take(p):
 boot(p)
 c=CoverCapture(p)
 try:
  drill(p,0);c.film('low',554)
  drill(p,1);c.film('high',438)
  drill(p,2);drill(p,0);key(p,'Space',83)
  c.film('travel',238)
  hub(p);p.evaluate('recordStart()');deploy(p);prepare(p)
  c.film('pier',374)
 finally:c.finish()
if __name__=='__main__':
 if 'audio' not in sys.argv:
  with check(sys.argv[1] if len(sys.argv)>1 else release,size=(1280,720),suffix='#audit-raid') as p:take(p)
 if not movie.dry:movie.encode()