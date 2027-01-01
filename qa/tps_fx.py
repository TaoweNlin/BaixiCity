"""Snapshot the city, pose, depth and both effect layers in one renderer."""
from tps_live import *
import pathlib
edition='release' if 'release' in sys.argv else 'preview'
storage=out/('fx02-'+edition);storage.mkdir(parents=True,exist_ok=True)
file=dist if edition=='release' else '../work/preview.html'
def snap(p,name):
    p.evaluate("qa.look.native.device.queue.onSubmittedWorkDone()")
    p.screenshot(path=storage/(name+'.jpg'),type='jpeg',quality=96,timeout=22000)
    data=p.evaluate("""()=>({id:st.id,shots:st.stats.shots,kills:st.stats.kills,where:st.detail?.where,hp:st.damage,
        form:st.forming,draw:st.draw,grade:qa.look.grade,metrics:eq.range.stats(),errors:qa.look.native.errors.slice(0,3)})""")
    print(name,data['id'],data.get('where'),data['kills'],data['metrics'],str(data['errors'])[:332],flush=True)
    assert not data['errors'] and data['metrics']['dropped']==0
    audit[name]=data
def waitfor(n):
    for _ in range(n):step(p)
audit={}
with menu(file,(1360,765)) as p:
    ready(p);m=p.mouse;k=p.keyboard
    waitfor(5);snap(p,'assemble')
    waitfor(9);snap(p,'assemble-late')
    step(p,21);snap(p,'unsling');step(p,40);waitfor(5)
    m.move(680,382);m.down(button='right');step(p,24);waitfor(5);snap(p,'sight')
    m.down();step(p,1);snap(p,'spark');waitfor(3);snap(p,'spark2')
    waitfor(8);m.up();snap(p,'burst');waitfor(5);snap(p,'fracture')
    step(p,9);snap(p,'wreck');step(p,20);snap(p,'wreck2')
    k.down('f');step(p,31);waitfor(6);snap(p,'side')
    m.down();step(p,1);m.up();snap(p,'flare');step(p,2);snap(p,'flare2');waitfor(7);snap(p,'vapor')
    k.up('f');step(p,25)
    m.move(706,442,steps=7);step(p,15)
    m.down();step(p,2);m.up();snap(p,'harbor');waitfor(5);snap(p,'splash');step(p,8);snap(p,'rings')
    assert audit['splash']['where']=='sea',p.evaluate('st.detail')
    m.up(button='right');step(p,32)
    if 'full' in sys.argv:
        for i in ['2','3','4','5']:
            equip(p,i);k.down('f');step(p,28)
            m.down(button='right');step(p,23);waitfor(3)
            m.down();step(p,1);m.up();snap(p,'flame-'+i);step(p,2);snap(p,'gas-'+i)
            k.up('f');m.up(button='right');step(p,24)
        equip(p,'1')
    for _ in range(3):
        if p.evaluate('qa.look.grade')=='night':break
        k.press('t');step(p,4)
    k.press('F3');until(p,'!st.loading');waitfor(13);snap(p,'night-summon')
    step(p,64);waitfor(7)
    m.down(button='right');step(p,20);waitfor(5);snap(p,'night-ads')
    m.down();step(p,1);snap(p,'night-fire')
    waitfor(11);m.up();snap(p,'night-hit')
    k.down('f');step(p,24);waitfor(9);snap(p,'night-side')
    m.down();step(p,1);m.up();snap(p,'night-flare')
    waitfor(4);snap(p,'night-embers')
    k.up('f');m.up(button='right');step(p,30)
    k.press('F2');step(p,2)
    assert p.evaluate('!eq.range.stats().lamps&&!eq.range.stats().glow&&!eq.range.stats().active')
    (storage/'summary.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2),encoding='utf8')

