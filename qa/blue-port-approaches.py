"""Exercise each entrance, starting at the actual jobs board."""
from types import SimpleNamespace
from raid_live import boot,until
from raid_paths import run as playLane
assert audit and not mobile
boot(p)
ck("!rr.active && g.location==='杏花里'")
key('F2');click('harbor')
until(p,"rd.mode==='brief'&&rd.ready&&!qa.field.preparing",60)
opt=SimpleNamespace(tag='ship10',fps=30,limit=2700,video=False,shots=True,stride=24,hard=False)
for lane,signals,weapons in [
    ('center',['barrels','slide','suppressStops'],['02','09']),
    ('left',['jammed','arrival_lost'],['36','08']),
    ('right',['winch','vault','evade'],['02','41'])]:
    track=playLane(p,file,lane,opt)
    info=track['info']
    m=info['metrics']
    assert info['mode']=='play' and info['stage']=='shed' and m['kills']==5 and not m.get('revives')
    assert all(m.get(k) for k in signals)
    assert {e[2][0] for e in track['events'] if e[1]=='round'}.issuperset(weapons)
    log.append(lane+' reached shed / zero revives / five hostiles / '+','.join(signals))
key('Escape');step(2)
click('.r-summary [data-r=city]');step(7)
ck("!rr.active&&!eq.active&&!g.city.raidFixtures&&!g.world.combatSpace")
