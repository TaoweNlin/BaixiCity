"""Verify a two-hand load under real keyboard and pointer input on the quay."""
from raid_control import *
def hold(file,tag):
 (out/tag).mkdir(exist_ok=True)
 with check(file,size=(1440,900),suffix='#audit-raid') as p:
    boot(p)
    step(p,52,False)
    assertjs(p,"rd.ready&&rd.mode==='brief'")
    key(p,'F9',46)
    prop=p.evaluate('rr.study.item?.prop.id')
    print('Practice',prop,flush=True)
    assert prop
    def image(name,n=0):
       if n:step(p,n,False)
       draw(p,4);shot(p,tag+'/'+name)
       result=task(p,"""const t=rr.study,m=t.motor,B=m.body.rig.byName,r=m.body.sim.record;
          const g=t.item.tool,pose=m.pose,deg=180/Math.PI;
          return {fault:t.fault,visible:eq.props.root.visible,id:t.item.prop.id,
             weapon:st.id,ticks:m.body.ticks,grip:g.status.attached,
             gap:g.status.gap*1000,overload:g.status.overload,force:g.status.force,mass:r.mass,
             actual:pose.contacts.map(v=>v.gap*1000),pitch:g.mount.rotation.angleTo(g.desired.rotation)*deg,
             height:B.pelvis.pos.y,error:qa.look.native.errors.length,locked:!!document.pointerLockElement}""")
       print(name,json.dumps(result,ensure_ascii=False),flush=True)
       assert not (result['fault'] or result['locked'] or result['error'])
       return result
    def rotate(n,y=0):
       p.mouse.move(685,490)
       p.mouse.down()
       p.mouse.move(685+n,490+y,steps=4);p.mouse.up()
    def zoom(delta):
       p.mouse.move(724,420);p.mouse.wheel(0,delta);p.wait_for_timeout(72)
    key(p,'g',87)
    image('ready')
    p.keyboard.down('r')
    straight=image('lift',83)
    rotate(164)
    image('profile')
    zoom(-355)
    image('close')
    rotate(289,18)
    image('back')
    rotate(174,-11)
    image('support')
    zoom(355);rotate(226,-7)
    p.keyboard.down('Space')
    low=image('squat',103)
    rotate(172)
    image('squat-side')
    p.keyboard.up('r')
    image('squat-carry',64)
    p.keyboard.up('Space');step(p,85,False)
    p.keyboard.down('q');step(p,65,False);p.keyboard.up('q');image('turn',46)
    p.keyboard.down('w');step(p,75,False);p.keyboard.up('w');image('walk',103)
    p.keyboard.down('c');p.keyboard.down('r')
    knee=image('kneel',220)
    rotate(-193)
    image('kneel-side')
    p.keyboard.up('c');p.keyboard.up('r')
    image('up',213)
    key(p,'f',17);image('force')
    recover=image('recovery',121)
    key(p,'g',74);reset=image('reset')
    assert not reset['visible'] and abs(reset['mass']-57)<.001
    key(p,'g',97);image('again')
    key(p,'Escape',48)
    assertjs(p,"rd.mode==='brief'&&!rr.study&&!hero.pose.articulated&&!qa.look.native.errors.length&&!document.pointerLockElement")
    key(p,'F7',3);until(p,"rr.playing&&!st.loading",32)
    step(p,79,False);p.mouse.move(718,430)
    p.mouse.down(button='right');step(p,38,False)
    p.mouse.down(button='left');step(p,10,False);p.mouse.up();p.mouse.up(button='right')
    draw(p,4);shot(p,tag+'/fire-after')
    assertjs(p,"st.stats.shots>0&&!hero.pose.articulated&&eq.props.root.visible&&!qa.look.native.errors.length")
    for obj in (straight,low,knee,recover):
       assert obj['grip'] and obj['gap']<2 and obj['visible'] and obj['mass']>58
if __name__=='__main__':hold(sys.argv[1] if len(sys.argv)>1 else preview,sys.argv[2] if len(sys.argv)>2 else 'hold')
