from raid_live import until
import re
def untranslated(label,scope='#raidUi'):
    raw=run("""scope=>[...document.querySelectorAll(scope)].filter(e=>e.getClientRects().length).map(e=>e.innerText).join(' ')""",scope)
    missing=[s for s in raw.splitlines() if re.search('[\u3400-\u9fff]',s)]
    print(label,missing or 'English',flush=True)
    if missing: untranslated.rows[label]=missing
untranslated.rows={}
key('o');click('pref:0');click('opt:lang:1');key('Escape');step(4)
ck("document.documentElement.lang==='en'&&!qa.state.panel")
key('F2');snap('jobs')
click('harbor');until(p,"qa.game.raid.state.ready&&!qa.field.preparing",60);step(7)
untranslated('intro');snap('intro')
click('[data-r=intel]');step(4);snap('intel')
for i in range(6):
    click('[data-r="profile.'+str(i)+'"]',65);step(1)
    untranslated('intel'+str(i))
    if i==2:snap('anchor')
click('[data-r=back]');step(3)
click('[data-r=study]');step(35);untranslated('workshop');snap('workshop')
key('Escape');step(7)
until(p,'qa.game.raid.state.ready',18)
click('.r-intro [data-r=start]');until(p,"qa.game.raid.playing",25);step(84)
untranslated('combat','#raidUi,#tpsUi');snap('battle')
key('Space');step(48);untranslated('cover','#raidUi,#tpsUi');snap('cover')
key('Escape');step(3);untranslated('pause');snap('pause')
click('.r-summary [data-r=city]');step(7)
ck("!qa.game.raid.active")
key('o');click('pref:0');click('opt:lang:0');key('Escape');step(4)
key('F6');until(p,"qa.game.raid.state.ready&&!qa.field.preparing",60);step(6);snap('reset')
ck("document.querySelector('.r-copy h1').innerText==='断讯泊位'&&document.documentElement.lang==='zh-CN'")
click('.r-topright [data-r=city]');step(3)
assert not untranslated.rows,untranslated.rows
