from raid_control import *
def intel(p):
 step(p,9);shot(p,'brief-current')
 key(p,'i',36);draw(p,6);shot(p,'intel-boss')
 assertjs(p,"rd.dossier===2&&!hero.root.visible&&rr.display.actor.rank==='boss'&&!rr.people.length")
 p.mouse.move(1044,399)
 p.mouse.down();p.mouse.move(981,408,steps=8);p.mouse.up()
 p.mouse.wheel(0,-705);p.wait_for_timeout(42);step(p,33,False);save(p,'intel-close')
 assertjs(p,'rr.display.zoom>.9')
 for idx,role,life,armor in [(4,'support',156,98),(5,'radio',116,0),(6,'flanker',118,0)]:
  key(p,str(idx),22)
  assertjs(p,f"rr.display.actor.role==='{role}'&&rr.display.actor.maxHp==={life}&&rr.display.actor.maxArmor==={armor}&&!rr.people.length")
  save(p,'intel-'+role)
 for name,idx in [('elite',2),('guard',1)]:
  key(p,str(idx),19)
  save(p,'intel-'+name)
  assertjs(p,"rr.display.actor.rank==='"+name+"'")
 key(p,'Escape',3)
 draw(p);assertjs(p,"hero.root.visible&&!rr.display.actor&&rr.rig.size===0&&rd.mode==='brief'")
 print('dossier OK',p.evaluate('rr.rig.weaponStats()'),flush=True)
if __name__=='__main__':
 with check(sys.argv[1] if len(sys.argv)>1 else preview,size=(1440,810),suffix='#audit-raid-persist') as p:
  boot(p);intel(p)
  deploy(p);run(p,'current',True,116)

