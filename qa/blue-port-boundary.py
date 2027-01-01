from raid_live import until
# The operation may be cancelled before asynchronous warm-up completes.
assert audit
run("""()=>{
 const {game:g}=qa
 window.jobVisibleAtQuay=qa.jobs.root.visible
 window.cityActor=g.hero
 window.atQuay=[g.a.x,g.a.y,g.a.z,g.a.yaw]
 window.firstOpen=qa.command('raid.brief')
 qa.command('raid.city')
}""")
until(p,'!qa.field.preparing',56)
step(5)
ck("!qa.game.raid.active&&!qa.game.tps.active&&!qa.game.world.combatSpace&&!qa.game.city.raidFixtures&&qa.jobs.root.visible===window.jobVisibleAtQuay")
ck("qa.game.hero===window.cityActor&&Math.hypot(qa.game.a.x-atQuay[0],qa.game.a.z-atQuay[2])<.002")
key('p');step(2)
key('F6',72)
ck("qa.state.photo&&!qa.game.raid.active")
key('Escape')
ck("!qa.state.photo")
key('F1');snap('harborguide')
key('Escape')
for _ in range(3):
    if not run("qa.state.panel"):break
    key('Escape')
key('F2');key('F6')
until(p,"qa.game.raid.state.ready&&!qa.field.preparing",56)
ck("qa.game.raid.state.mode==='brief'&&!qa.state.panel&&qa.game.hero===window.cityActor")
key('Enter')
until(p,"qa.game.raid.playing",24)
step(80)
p.keyboard.down('w');p.keyboard.down('Shift')
p.mouse.move(w*.52,h*.51);p.mouse.down(button='right');p.mouse.down()
step(12)
key('Escape');step(1)
ck("qa.game.raid.state.mode==='pause'&&!qa.game.tps.state.held&&!qa.game.tps.state.sighted")
ck("!qa.keys.motion().sprint&&qa.keys.motion().fwd===0")
p.mouse.up();p.mouse.up(button='right');p.keyboard.up('w');p.keyboard.up('Shift')
click('.r-summary [data-r=city]');step(4)
ck("!qa.game.raid.active&&!qa.game.tps.active&&!qa.game.world.combatSpace&&!document.pointerLockElement")
ck("qa.game.hero===window.cityActor&&Math.hypot(qa.game.a.x-atQuay[0],qa.game.a.z-atQuay[2])<.002")
print('Cancelled preparation, photo guard, F6 from board, simultaneous fire and pause, input ownership OK')
