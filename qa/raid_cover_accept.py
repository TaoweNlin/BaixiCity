"""Production input, physical shot gating, drill isolation and checkpoint survival."""
from raid_drills import *
from raid_checkpoints import until_stage

def journal(p):
 return p.evaluate('''()=>({points:rr.game.points,instance:rr.game.run?.instance,
 age:rr.game.run?.age,metrics:rr.game.run?.metrics,stage:rr.game.stage?.id,
 at:rr.game.checkpoint,storage:rr.game.persistence.mode})''')
def hub(p):
 key(p,'Escape',1)
 assertjs(p,"rd.mode==='pause'")
 task(p,"cmd('raid.brief')")
 until(p,"rd.mode==='brief'&&rd.ready",38)
 step(p,22,False)
def inspect_run(p):
 boot(p);deploy(p);author(p)
 until_stage(p,'shed',96)
 hub(p)
 before=journal(p)
 assert before['at']=='shed' and before['metrics']['kills']==5 and before['storage']=='saved'
 events={}
 def note(name,photo=False):
  events[name]=p.evaluate("""()=>({...coach.info(),points:rr.game.points,hits:rd.practice?.hits,
   plates:rd.practice?.bulls,clear:st.cover?.clearGun,reason:st.obstruction,station:rd.practice?.index,
   speed:a.speed,ammo:st.mags[st.id]?.loaded,offset:st.cover?.edge,orbit:v.yaw,diagnostic:rd.practice?.diagnostics})""")
  print(name,[events[name].get(k) for k in ['state','side','shots','ammo','hits','plates','reason','station']],flush=True)
  if photo:save(p,'accept-'+name)
 def tap():
  p.mouse.down(button='left');step(p,1,False);p.mouse.up(button='left');step(p,64,False)
 def face(turn=0,pitch=.017):
  p.evaluate("""([yaw,pitch])=>{for(let i=0;i<35;i++){routeTest.aim(a.yaw+yaw,pitch);go(1)}}""",[turn,pitch])
 drill(p,0)
 key(p,'Space',0)
 task(p,'go(89,{sprint:true,fwd:1});go(4)')
 note('heldSprint')
 assertjs(p,"st.cover?.mode==='post'&&st.cover?.low&&!st.cover.exposure")
 key(p,'F8',7);draw(p,2)
 note('probe',True)
 assertjs(p,"rd.practice.diagnostics&&!document.querySelector('.r-probes').hidden&&st.cover?.box.id==='quay.a.stop'")
 key(p,'F8',3)
 tap();note('singleTop')
 assertjs(p,"st.stats.shots===1&&st.mags[st.id].loaded===29&&st.cover.blind<.01")
 step(p,50,False)
 p.mouse.down(button='right');step(p,40,False)
 task(p,'for(let i=0;i<23;i++){routeTest.reticle(rr.practice.targets[1].center);go(1)}')
 p.mouse.down(button='left');step(p,2,False);p.mouse.up(button='left');step(p,4,False)
 note('plate',True)
 assertjs(p,"st.cover.peek>.99&&rd.practice.bulls>0&&rd.practice.hits>0&&rd.practice.shots===2")
 p.mouse.up(button='right');step(p,42,False)
 key(p,'e',20)
 note('transfer')
 assertjs(p,"st.cover.mode==='rush'&&a.speed>2")
 key(p,'Space',26)
 note('cancel')
 assertjs(p,"!st.cover&&!st.queuedShot")
 drill(p,1);key(p,'c',80)
 assertjs(p,"!st.cover.low&&st.cover.side===-1")
 tap();note('singleSide')
 assertjs(p,"st.stats.shots===1&&st.mags[st.id].loaded===29")
 p.mouse.down(button='right');step(p,71,False)
 note('left')
 assertjs(p,"st.cover.ready&&!st.blocked&&st.cover.side===-1&&st.cover.port==='side'")
 p0=p.evaluate('[a.x,a.z,st.shoulder]')
 key(p,'q',35);note('cameraOnly')
 assertjs(p,'st.cover.side===-1&&!st.cover.auto&&st.shoulder==='+str(-p0[2]))
 assert p.evaluate('([x,z])=>Math.hypot(a.x-x,a.z-z)',p0[:2])<.003
 assertjs(p,'st.blocked')
 tap();note('insideBlocked')
 assertjs(p,'st.blocked&&!st.queuedShot&&st.stats.shots===1&&st.mags[st.id].loaded===29')
 cross_edge(p,124);note('right')
 assertjs(p,"st.cover.ready&&!st.blocked&&st.cover.side===1&&st.cover.port==='side'")
 face(.75)
 note('barrier',True)
 assertjs(p,"st.blocked&&st.cover.ready")
 p.mouse.down(button='left');step(p,29,False);p.mouse.up(button='left')
 face()
 note('releasedTrigger')
 assertjs(p,"st.stats.shots===1&&st.mags[st.id].loaded===29&&!st.blocked&&!st.queuedShot")
 # A rapid mouse turn moves the reticle first. No stray bullet if released
 # before the wrist realigns; normal taps from rest are exercised above.
 p.mouse.down(button='left')
 task(p,"routeTest.aim(a.yaw-.74,.025,.78);go(1)")
 note('tracking')
 assertjs(p,"st.coverTracking&&st.stats.shots===1&&st.cover.ready")
 p.mouse.up(button='left')
 step(p,29,False)
 assertjs(p,"!st.coverTracking&&!st.queuedShot&&st.stats.shots===1")
 face()
 task(p,'go(148,{side:-1})')
 note('across')
 assertjs(p,"st.cover.ready&&st.cover.side===-1")
 p.mouse.up(button='right');step(p,53,False)
 key(p,'e',92);note('around')
 assertjs(p,"st.cover.mode==='post'&&Math.abs(Math.cos(a.yaw))>.99")
 task(p,'go(25,{sprint:true,side:1})')
 assertjs(p,"!st.cover")
 drill(p,2);key(p,'Space',72)
 note('shared')
 assertjs(p,"st.cover.face.members.length===2&&!st.cover.exposure")
 task(p,"go(66,{side:-1});go(20)")
 beforeTurn=p.evaluate('a.yaw')
 key(p,'e',96);note('return')
 assertjs(p,"st.cover.mode==='post'&&st.cover.low&&rr.arena.clear(a.x,a.z,.312)")
 assert abs(math.cos(beforeTurn-p.evaluate('a.yaw')))<.01
 assert journal(p)==before
 hub(p)
 after=journal(p);assert before==after,(before,after)
 deploy(p,'continue');step(p,3,False)
 resumed=journal(p)
 # Campaign.retry issues a fresh serial to reject late signals from the
 # previous combat instance. Only Continue is allowed to advance it.
 assert resumed['instance']==before['instance']+1 and resumed['metrics']['kills']==5,(before,resumed)
 assert resumed['metrics']['revives']==before['metrics']['revives'] and resumed['points']==before['points']
 assert resumed['at']==resumed['stage']==before['at']
 assertjs(p,"rd.zone===1&&!rd.practice&&!rr.practice&&a.x===737&&!qa.look.native.errors.length")
 save(p,'accept-resume')
 (out/'cover-accept.json').write_text(json.dumps(dict(before=before,after=after,resumed=resumed,events=events),indent=1,ensure_ascii=False),encoding='utf8')
 print('Saved run and controller checks passed',resumed,flush=True)
if __name__=='__main__':
 with check(sys.argv[1] if len(sys.argv)>1 else release,size=(1360,768),suffix='#audit-raid-persist') as p:
  inspect_run(p)
