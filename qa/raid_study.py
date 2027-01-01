"""Exercise the quay practice room, return to the stock drill and fire."""
from raid_control import *
def study(file,tag):
 (out/tag).mkdir(exist_ok=True)
 with check(file,size=(1440,900),suffix='#audit-raid') as p:
    boot(p)
    def image(name):
       draw(p,4);shot(p,tag+'/'+name)
    def muscle(name,n):
       step(p,n,False)
       data=p.evaluate("""()=>{const t=rr.study,m=t.motor,k=m.body.rig,B=k.byName;
         return {ok:!!(hero.pose.articulated&&t&&hero.pose===m.pose&&!t.fault&&!eq.props.root.visible&&!document.pointerLockElement),
          steps:m.planner.travel,pressure:m.body.sim.record.normal,heading:m.body.sim.state.q[3],height:B.pelvis.pos.y,
          knee:m.body.sim.state.q[B.shinR.first]*180/Math.PI,ticks:m.body.ticks,reach:m.intent.hands.R?.weight,
          catch:m.intent.recoveries,draw:qa.look.native.errors.slice(0,2)}}""")
       print(name,json.dumps(data,ensure_ascii=False),flush=True)
       assert data['ok'] and not data['draw']
       image(name)
       return data
    step(p,55);image('brief')
    assertjs(p,"rd.ready&&rd.mode==='brief'")
    key(p,'F9',2)
    assertjs(p,"rd.study&&rr.study")
    base=muscle('stance',63)
    p.keyboard.down('Space')
    low=muscle('low',72)
    assert low['knee']>90 and base['height']>low['height']+.26
    p.keyboard.down('q');step(p,71,False);p.keyboard.up('q')
    turn=muscle('turn',37)
    assert turn['steps']>0
    p.keyboard.up('Space');step(p,78,False)
    p.keyboard.down('w');step(p,96,False);p.keyboard.up('w')
    walk=muscle('walk',96)
    assert walk['steps']>turn['steps']
    p.keyboard.down('r')
    high=muscle('high',123)
    assert high['reach']>.55
    p.keyboard.up('r')
    step(p,97,False)
    p.keyboard.down('c')
    drop=muscle('knee',146)
    if drop['height']>.62:drop=muscle('hold',129)
    assert drop['height']<.57
    p.keyboard.down('r')
    muscle('kneel-hand',74)
    p.keyboard.up('r');p.keyboard.up('c')
    assert muscle('rise',195)['height']>.92
    p.mouse.move(375,500);p.mouse.down();p.mouse.move(682,513,steps=4);p.mouse.up()
    p.keyboard.press('Home');step(p,24,False)
    p.keyboard.press('f')
    muscle('force',16)
    recover=muscle('recover',155)
    assert recover['catch']>=1
    key(p,'Escape',4)
    assertjs(p,"!rr.study&&!rd.study&&rd.mode==='brief'&&!hero.pose.articulated&&eq.props.root.visible&&!document.pointerLockElement")
    step(p,50,False);image('resume')
    p.locator('[data-r=study]').click(timeout=5000)
    step(p,16);assertjs(p,"rd.study&&hero.pose.articulated")
    p.locator('.kin-close').click(timeout=3500)
    step(p,12);assertjs(p,'!rr.study&&!rd.study&&!hero.pose.articulated')
    p.evaluate("""()=>{window.actions=[];for(const t of ['pointerdown','mousedown','mouseup','click','keydown']){
       window.addEventListener(t,e=>actions.push([t,e.code||e.button,e.target.closest('[data-r]')?.dataset.r||e.target.id||e.target.tagName,rd.mode]),true)
    }}""")
    key(p,'F7',0)
    until(p,"rd.mode==='play'&&rd.practice?.index===0&&!st.loading",26)
    step(p,82,False)
    print('target before rendering',p.evaluate("()=>{const r=document.querySelector('[data-r=city]').getBoundingClientRect();return [rd.mode,r.x,r.y,document.querySelector('.r-intro').hidden]}"),flush=True)
    assertjs(p,"!document.querySelector('.r-intro').getClientRects().length")
    p.evaluate("document.querySelector('[data-r=city]').click()")
    assertjs(p,"rd.mode==='play'")
    image('enter-drill')
    key(p,'Space',81)
    draw(p,2);p.mouse.move(718,434)
    assertjs(p,"rd.mode==='play'&&st.cover?.weight>.9")
    p.mouse.down(button='right');step(p,58,False)
    p.mouse.down(button='left');step(p,12,False);p.mouse.up()
    image('fire')
    print('actions',p.evaluate('actions'),flush=True)
    print('after drill',p.evaluate("({shots:st.stats.shots,cover:st.cover?.weight,aim:st.aim,errors:qa.look.native.errors.length})"),flush=True)
    assertjs(p,"!hero.pose.articulated&&st.stats.shots>0&&st.cover.weight>.9&&st.aim>.85&&!qa.look.native.errors.length&&!document.pointerLockElement")
if __name__=='__main__':study(sys.argv[1] if len(sys.argv)>1 else preview,sys.argv[2] if len(sys.argv)>2 else 'lesson')
