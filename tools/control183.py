"""Check in-game UI controls, locales, per-district isolation and reset."""
import re
checkpoints={}
def tick():
    e("async()=>{qa.show();await n.device.queue.onSubmittedWorkDone()}")
def press(k):
    p.keyboard.press(k)
    tick()
def click(q):
    p.locator(q).click(timeout=6000)
    tick()
def choose(q):
    click('[data-do="pref.'+q+'"]')
def grab():
    return e("""()=>({flags:Array.from(n.frame.data.slice(252,255)),extra:qa.pref.districtTrims,title:document.getElementById('trimArea').textContent,area:n.frame.regions.status().dominant,profile:n.frame.regions.status().profiles,shadows:qa.summary().draw.lights.localShadows,grade:n.frame.regions.data[1],lighting:n.frame.regions.data[0]})""")
def grabpanel(name):
    e("""()=>{let q=document.querySelector('#districtFinish');q.scrollIntoView({block:"end"})}""")
    p.wait_for_timeout(110)
    shot(name,ui=True,jpg=False)
    checks=e("""()=>[...document.querySelectorAll('#settings .optRail,#trimKnobs label, #settings .optRow, #settings .optBody')].filter(q=>q.scrollWidth>q.clientWidth+2).map(q=>[q.className,q.innerText.slice(0,48),q.clientWidth,q.scrollWidth])""")
    assert not checks, checks
    checkpoints[name]=grab()
def change(key,value):
    p.locator('[data-trim="'+key+'"]').fill(str(value),timeout=3300)
    tick()
e("async()=>{hud(true);await pose(['sakura'])}")
press('o')
assert e("qa.state.panel==='settings'")
click('#districtFinish summary')
grabpanel('panel-zh')
assert grab()['flags']==[1,1,1] and grab()['title']=='杏花里'
for key in ['parallax','layers','localShadows']:choose(key+'.false')
assert grab()['flags']==[0,0,0] and not grab()['shadows']['enabled']
choose('regionLight.60')
choose('regionGrade.0')
assert abs(grab()['lighting']-.60)<.001 and grab()['grade']==0 and p.locator('[data-trim="warmth"]').is_disabled()
choose('regionGrade.135')
assert abs(grab()['grade']-1.35)<.001
choose('reset')
before=grab()
change('warmth',9)
change('bulbs',-14)
after=grab()
assert after['extra']=={'xinghua':{'warmth':9,'bulbs':-14}}
assert before['profile']['bookshop']==after['profile']['bookshop']
assert before['profile']['xinghua']!=after['profile']['xinghua']
choose('language.en')
grabpanel('panel-en')
englishSettings=p.locator('#settings').inner_text().replace("简体中文","")
assert not re.search(r'[\u3400-\u9fff]',englishSettings),englishSettings
press('o')
e("async()=>{await pose([450.15,-43.1,1.272,.06,.11,2.89])}")
press('o')
click('#districtFinish summary')
assert grab()['title']=='Qinghai Books',grab()['title']
change('fill',7)
change('chroma',-5)
assert grab()['extra']['bookshop']=={'fill':7,'chroma':-5}
grabpanel('panel-room')
click('#trimReset')
assert grab()['extra']==after['extra']
choose('reset')
choose('language.zh')
assert grab()['extra']=={} and grab()['flags']==[1,1,1]
press('o')
assert not e('qa.state.panel')
(out/'tune.json').write_text(json.dumps(checkpoints,indent=2,ensure_ascii=False),encoding='utf8')
show(['settings passed',list(checkpoints)])
# Exercise runtime resize / tier changes with a real shadow atlas and a
# night light, then return to the original profile.
e("async()=>{l.switchTime(true);await pose([449.8,-45.93,-2.46,.06,.325,3.78])}")
tiers={}
for key,limit in [('low',4),('medium',9),('high',16)]:
    r=e("""async quality=>{
        l.choose(quality)
        await ease(11)
        const s=qa.summary().draw
        return {quality:s.quality,lights:s.lights.localShadows,flags:Array.from(n.frame.data.slice(252,255)),canvas:[l.canvas.width,l.canvas.height],errors:n.errors}
    }""",key)
    assert not r['errors'] and r['quality']==key and 0<r['lights']['maps']<=limit
    assert r['lights']['capacity']==limit and r['flags']==[1,1,1]
    if key=='high':assert r['lights']['leadLamps']>=1
    tiers[key]=r
(out/'tiers.json').write_text(json.dumps(tiers,indent=2),encoding='utf8')
show(['runtime atlas resizing passed',list(tiers)])
