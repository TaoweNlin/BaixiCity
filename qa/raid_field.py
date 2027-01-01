"""Live squad behavior over real deck navigation, with spectator cameras."""
from raid_control import *
def prepare(p):
 author(p)
 p.evaluate((root/'qa'/'raid_camera.js').read_text(encoding='utf8'))
def reportField(p,name='tactical'):
 rows=p.evaluate('cameraTest.summary()')
 (out/(name+'.json')).write_text(json.dumps(rows,ensure_ascii=False,indent=1),encoding='utf8')
 for r in rows:print({k:v for k,v in r.items() if k!='positions'},flush=True)
 return rows
def demo(p):
 boot(p);deploy(p);prepare(p)
 stepno=0
 for n,views in [(55,['bird','aim']),(133,['guard','press','aim']),(183,['bird','lane','rear']),(250,['lane','approach']),(325,['lane','approach','press']),(388,['lane','bird']),(490,['press','lane','aim','bird']),(546,['play','lane']),(658,['bird','guard']),(760,['play'])]:
  p.evaluate('n=>cameraTest.step(n)',n-stepno);stepno=n
  for kind in views:
   p.evaluate('f=>{for(let j=0;j<5;j++)cameraTest.draw(f)}',kind)
   shot(p,'tactic-'+kind+str(n),91)
  if not p.evaluate('rr.playing'):break
 rows=reportField(p)
 print('state',p.evaluate('[rd.mode,rd.now,rr.health.hp,rr.health.shield]'))
 assert not p.evaluate('qa.look.native.errors.length')
if __name__=='__main__':
 with check(sys.argv[1] if len(sys.argv)>1 else preview,size=(1280,720),suffix='#audit-raid') as p:demo(p)

