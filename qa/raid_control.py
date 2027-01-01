"""Offline control and collision probes with physical input and normal shots."""
from raid_route import *
def key(p,id,n=1):
 p.keyboard.press(id)
 if n:step(p,n,False)
def cross_edge(p,n=0):
 # Confirm the real input at 60 Hz. The remaining steps belong to the
 # actual crossing, so the old joint and weapon samples keep their timing.
 p.keyboard.down('q')
 try:step(p,20,False)
 finally:p.keyboard.up('q')
 if n:step(p,n,False)
def turn_guard(p,n=0):
 # Stationary authoring turn without a camera gesture or travel order.
 task(p,"rr.cover.side('guard')",n)
def task(p,script,n=0):
 value=p.evaluate('()=>{'+script+'}')
 if n:step(p,n,False)
 return value
def assertjs(p,expr):
 if not p.evaluate('!!('+expr+')'):
  report(p,'control-error')
  raise AssertionError(expr)
def restart(p):
 if p.evaluate('rr.playing'):key(p,'Escape',0)
 p.evaluate("()=>cmd('raid.start')")
 until(p,"rr.playing&&!st.loading",25)
 assertjs(p,'rd.now<.2&&st.stats.shots===0')
 step(p,1)
def smoke_loadout(p):
 cfg=p.evaluate('rd.weapons')
 print('loadout default',cfg,flush=True)
 assert cfg==['02','36','41']
 def click(id):p.locator('.r-intro button[data-r="'+id+'"]').click(timeout=3500);step(p)
 click('weapon.08');click('weapon.09');click('heat.1')
 assertjs(p,"rd.weapons.join()==='08,09,41'&&rd.difficulty===1")
 save(p,'controls-equip')
 p.locator('.r-intro button[data-r=start]').click(timeout=3500)
 until(p,'rr.playing&&!st.loading',25)
 step(p,79,True)
 assertjs(p,"st.id==='08'&&getComputedStyle(document.querySelector('#city')).cursor==='none'&&!document.pointerLockElement")
 key(p,'4',4);key(p,'5',4);key(p,'F2',1)
 assertjs(p,"st.swap<0&&st.id==='08'&&rr.playing")
 print('top layer',p.evaluate("document.elementFromPoint(660,333).id"),flush=True)
 p.mouse.move(660,333);step(p,1,False)
 before=p.evaluate('v.yaw')
 p.mouse.move(740,333,steps=4);step(p,1,False)
 after=p.evaluate('v.yaw')
 assert abs(after-before)>.1,(after,before)
 print('turn',before,after,flush=True)
 for button,want in [('2','09'),('3','41'),('1','08')]:
  key(p,button,37);until(p,'!st.loading',20);step(p,32,False)
  assertjs(p,"st.id==='"+want+"'")
  print('weapon',want,p.evaluate('st.mags[st.id].loaded'),flush=True)
 key(p,'Escape')
 assertjs(p,"rd.mode==='pause'")
 old=p.evaluate('rd.now')
 step(p,35)
 assert p.evaluate('rd.now')==old
 task(p,"cmd('raid.brief')")
 until(p,"rd.mode==='brief'&&rd.ready",30)
 step(p,86)
 click('heat.0');click('slot.0');click('weapon.02');click('weapon.36')
 assertjs(p,"rd.weapons.join()==='02,36,41'")
 deploy(p,'start')
 step(p,1)
def tall(p,strict=False):
 # Start moving before the opposition raises its weapons. Face the power unit.
 task(p,"go(108,{side:.96,fwd:.25});go(14,{})")
 print('near',p.evaluate('[rr.cover.near?.box?.id,a.x,a.z]'),flush=True)
 key(p,'Space',53)
 report(p,'high-wall')
 assertjs(p,"st.cover&&!st.cover.low&&st.cover.box.id==='quay.a.substation'")
 save(p,'high-wall')
 side=p.evaluate('st.cover.side')
 yaw=p.evaluate('v.yaw')
 p.mouse.down(button='right')
 step(p,80,False);save(p,'high-edge1');report(p,'high-edge1')
 assert abs(p.evaluate('v.yaw')-math.pi/2)<.02
 assertjs(p,"st.cover.peek>.965")
 p.mouse.down(button='left');step(p,13,False);p.mouse.up(button='left')
 n=p.evaluate('st.stats.shots')
 if strict:assert n>0
 cross_edge(p,108)
 save(p,'high-edge2');report(p,'high-edge2')
 assertjs(p,"st.cover&&st.cover.peek>.965&&st.cover.side==="+str(-side))
 p.mouse.down(button='left');step(p,14,False);p.mouse.up(button='left')
 if strict:assert p.evaluate('st.stats.shots')>n
 p.mouse.up(button='right');step(p,22,False)
 n=p.evaluate('st.stats.shots')
 p.mouse.down(button='left');step(p,34,False)
 save(p,'high-blind');report(p,'high-blind')
 p.mouse.up(button='left')
 if strict:assert p.evaluate('st.stats.shots')>n
 task(p,"go(28,{});go(15,{fwd:-1})")
 assertjs(p,"!st.cover||st.cover.weight<1")
def low(p,strict=False):
 restart(p);step(p,1);key(p,'c',96)
 assertjs(p,"st.cover&&st.cover.low&&st.cover.weight>.99")
 hp=p.evaluate('[rr.health.hp,rr.health.shield]')
 step(p,60,False)
 assert hp==p.evaluate('[rr.health.hp,rr.health.shield]')
 p.mouse.down(button='left');step(p,25,False);save(p,'low-blind')
 report(p,'low-blind')
 assertjs(p,'st.cover.blind>.9&&st.stats.shots>=1&&!st.coverBreach')
 p.mouse.up(button='left');step(p,26,False)
 assertjs(p,'st.cover.blind<.015')
 p.mouse.down(button='right');step(p,32,False)
 assertjs(p,'st.cover.peek>.99&&st.aim>.94')
 p.mouse.up(button='right');step(p,24,False)
 assertjs(p,'st.cover.peek<.01&&st.aim<.026')
 key(p,'Space',17);assertjs(p,'!st.cover')
def objects(p,strict=False):
 restart(p)
 task(p,"go(78);routeTest.ads(true);go(29);window.aimBox=(id,n=22,y=.54)=>{const o=rr.quay.solids.find(o=>o.id===id);const pt=eq.lens.eye.clone().set(o.x,o.y+y,o.z);for(let i=0;i<n;i++){routeTest.reticle(pt);go(1)};return eq.trace.resolve().body?.id}")
 for tag,label,frames in [('quay.fuel.0','fuel',12),('quay.packing.0','wood',16)]:
  hit=p.evaluate("t=>aimBox(t)",tag)
  print(tag,hit,flush=True)
  if strict:assert tag==hit
  task(p,"routeTest.fire(true);go("+str(frames)+");routeTest.fire(false);go(4)")
  save(p,'impact-'+label)
  state=p.evaluate("t=>{const box=rr.quay.solids.find(b=>b.id===t);return [box.active,box.hp,rr.arena.space.boxes.some(b=>b.ref===box),qa.look.native.errors.slice(0,2)]}",tag)
  print('destroy',tag,state,flush=True)
  if strict:assert not state[0] and not state[2]
  step(p,18,False);save(p,'impact-'+label+'2')
 print('mission',p.evaluate('rr.game.run.metrics'),flush=True)
 assertjs(p,'!qa.look.native.errors.length')
def finish(p):
 task(p,"cmd('raid.city')")
 step(p,3)
 assertjs(p,"!rr.active&&!eq.active&&!rr.quay.root.visible&&!rr.rig.group.visible&&!g.world.combatSpace&&!document.body.dataset.tps")
 save(p,'restored')
 key(p,'F3',0);until(p,"st.active&&st.training&&!st.loading",18)
 step(p,84);save(p,'range')
 key(p,'F2',5);assertjs(p,'!eq.active')
 key(p,'F6',0);until(p,"rd.ready&&rd.mode==='brief'",20)
 step(p,81);save(p,'resume')
 assertjs(p,"!!rr.game.run&&!qa.look.native.errors.length")
if __name__=='__main__':
 with check(sys.argv[1] if len(sys.argv)>1 else preview,size=(1440,810),suffix='#audit-raid') as p:
  boot(p);author(p)
  strict=len(sys.argv)>2 and sys.argv[2]=='strict'
  smoke_loadout(p);tall(p,strict);low(p,strict);objects(p,strict);finish(p)

