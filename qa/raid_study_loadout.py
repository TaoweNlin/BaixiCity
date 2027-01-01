"""Change the briefing's active weapon and exercise the actual F9/F7 path."""
from raid_control import *
def verify(file,tag):
 (out/tag).mkdir(parents=True,exist_ok=True)
 with check(file,size=(1440,900),suffix='#audit-raid') as p:
    boot(p);step(p,53,False);draw(p,3)
    def click(name):
       p.locator('[data-r="'+name+'"]').click(timeout=4000)
       step(p,2,False);draw(p,1)
    def inspect(name,n):
       step(p,n,False);draw(p,3)
       data=task(p,"""const t=rr.study,s=t.item,g=s.tool,k=t.motor.body.rig,B=k.byName;
        return {art:hero.pose.articulated,ok:!t.fault,assigned:rr.weapons[0],training:s.prop.id,base:eq.props.current.id,
            shown:eq.props.root.children.filter(n=>n.visible).map(m=>m.name),
            joint:g.status.attached,gap:g.status.gap*1000,detached:g.status.overload,
            tilt:g.desired.rotation.angleTo(g.mount.rotation)*57.2958,pressure:t.motor.body.sim.record.normal,
            height:B.pelvis.pos.y,knee:t.motor.intent.kneel,phase:t.motor.intent.lowering,
            noErrors:!document.pointerLockElement&&!qa.look.native.errors.length}""")
       print(name,json.dumps(data,ensure_ascii=False),flush=True)
       shot(p,tag+'/'+name)
       assert data['ok'] and data['art'] and data['noErrors']
       assert data['training']==data['assigned'] and data['base']==initial and len(data['shown'])==1
       assert not data['detached'] and data['joint'] and data['gap']<2
       return data
    initial=p.evaluate('eq.props.current.id')
    for equip in ['36','08','02','09']:
       click('slot.0');click('weapon.'+equip)
       assert p.evaluate('rr.weapons[0]')==equip
       key(p,'F9',1)
       key(p,'g',1)
       until(p,'!!rr.study?.item',15)
       ready=inspect(equip+'-ready',95)
       p.keyboard.down('r')
       high=inspect(equip+'-up',79)
       p.keyboard.down('Space')
       low=inspect(equip+'-squat',95)
       assert low['height']<high['height']-.19
       p.keyboard.up('Space');step(p,96,False)
       p.keyboard.down('c')
       knee=inspect(equip+'-knee',234)
       assert knee.get('phase',0)>.97 and knee['height']<.56
       p.keyboard.up('c');p.keyboard.up('r')
       up=inspect(equip+'-rise',215)
       assert up['height']>.84 and not up.get('knee')
       key(p,'Escape',7);draw(p,3)
       assertjs(p,"!rr.study&&rd.mode==='brief'&&!hero.pose.articulated&&eq.props.root.children.length===1")
       assert p.evaluate('eq.props.current.id')==initial
    key(p,'F7',3)
    until(p,'rr.playing&&!st.loading',32)
    step(p,87,False);draw(p,3)
    assertjs(p,"st.id==='09'&&eq.props.current.id==='09'&&!hero.pose.articulated&&eq.props.root.children.length===1")
    p.mouse.move(710,451);p.mouse.down(button='right');step(p,27,False)
    p.mouse.down(button='left');step(p,17,False);p.mouse.up();p.mouse.up(button='right')
    draw(p,4);shot(p,tag+'/drill')
    assertjs(p,'!document.pointerLockElement&&st.stats.shots>0&&!qa.look.native.errors.length')
    print('returned',p.evaluate('({id:st.id,shots:st.stats.shots})'))
if __name__=='__main__':verify(sys.argv[1],sys.argv[2])
