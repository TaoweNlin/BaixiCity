from tps_live import *
file=dist if 'release' in sys.argv else '../work/preview.html'
results={}
def must(tag,expr,more=None):
 assert p.evaluate("!!("+expr+")"), (tag,expr,report(p))
 results[tag]=True if more is None else p.evaluate(more)
 print(tag,str(results[tag])[:225],flush=True)
def swap(i):
 equip(p,str(i))
 must('equip'+str(i),'st.id==="'+['02','08','09','36','41'][i-1]+'" && st.draw===1 && st.swap===-1')
def landmark():
 return p.evaluate("""()=>{
 const {world}=qa.game
 const boxes=world.near(731,78,48,2).boxes.slice()
 for(const b of boxes.filter(b=>b.h>=1.9&&b.y<.35&&b.y+b.h>1.92&&Math.max(b.w,b.d)>3&&!b.section)){
  for(const [x,z,r] of [[b.c,-b.s,b.w*.5],[b.s,b.c,b.d*.5]]){
   for(const sign of [-1,1]){
    const dx=x*sign,dz=z*sign,xx=b.x+(r+.36)*dx,zz=b.z+(r+.36)*dz
    if(Math.abs(qa.roadFloor(xx,zz,0))>.28)continue
    if(world.clear(xx,.09,zz,.315,1.71)&&world.clear(xx+1.68*dx,.12,zz+1.68*dz,.42,1.68)){
     return [xx,zz,Math.atan2(-dx,-dz),b.id,dx,dz]
    }
   }
  }
 }
}""")
with menu(file) as p:
 ready(p);settle(p,10)
 m=p.mouse;k=p.keyboard
 m.move(612,327)
 step(p,65)
 must('origin','st.active&&st.id==="02"&&eq.range.targets.every(t=>t.alive)&&st.forming===1&&st.draw>.999')
 m.down(button='right');step(p,20);m.down();step(p,13)
 must('both_buttons','st.aim>.97&&st.held&&st.mags["02"].loaded===27&&st.stats.kills>=1','st.stats')
 m.up();step(p,8);must('keep_aim','st.sighted&&!st.held&&st.mags["02"].loaded===27')
 k.press('r');step(p,47)
 must('detached','st.reload>.4&&st.reload<.5&&!!st.magHand&&st.prop.mag.position.length()>.056&&st.mags["02"].loaded===27')
 step(p,72)
 must('balance','st.reload===-1&&st.mags["02"].loaded===30&&st.mags["02"].spare===177&&st.prop.mag.position.length()<.001')
 m.up(button='right')
 swap(2);m.down();step(p,34);m.up()
 must('burst','st.mags["08"].loaded===27')
 k.press('r');step(p,24)
 swap(3)
 must('interrupt','st.mags["08"].loaded===27&&st.mags["08"].spare===180&&st.reload===-1')
 m.down();step(p,19);m.up()
 must('auto','st.mags["09"].loaded<29&&st.mags["09"].loaded>25')
 swap(4);m.down(button='right');step(p,18);m.down();step(p,74);m.up()
 must('optic','st.scope&&st.mags["36"].loaded===4&&!qa.game.hero.root.visible')
 m.up(button='right');step(p,23)
 must('restore_hero','!st.scope&&qa.game.hero.root.visible')
 swap(5);m.down();step(p,40);m.up()
 must('semi','st.mags["41"].loaded===14')
 m.click(612,327);step(p,17)
 must('quick_tap','st.mags["41"].loaded===13')
 k.press('b');step(p,31)
 must('back','st.stocked&&!st.draw&&st.prop.root.visible')
 m.click(612,327);step(p,51)
 must('draw_fire','st.draw===1&&st.mags["41"].loaded===12')
 m.down(button='right');step(p,22)
 pos=p.evaluate('[qa.game.a.x,qa.game.a.z,qa.game.a.yaw]')
 k.down('a');step(p,31);k.up('a')
 now=p.evaluate('[qa.game.a.x,qa.game.a.z,qa.game.a.yaw]')
 results['lateral']=[math.dist(pos[:2],now[:2]),abs(now[2]-pos[2])]
 assert results['lateral'][0]>.51 and results['lateral'][1]<.055
 shot(p,'strafe')
 k.down('s');step(p,22);k.up('s')
 must('backpedal','st.forward<-.8&&st.aim>.99')
 k.press('q');step(p,28)
 must('switch_shoulder','st.shoulder===-1&&st.aim>.99')
 k.down('f');step(p,27);must('free_view','st.inspect&&st.observing');k.up('f');step(p,29)
 m.move(584,324);step(p,5)
 must('drag','Math.abs(qa.game.camera.view.yaw-1.14)>.01')
 m.down();step(p,2);k.press('Tab');step(p,4)
 must('pause','qa.state.panel==="help"&&!st.held&&!st.sighted')
 m.up();m.up(button='right');k.press('Escape');step(p,5)
 k.press('p');step(p,2);must('photo','qa.state.photo&&!st.held');k.press('Escape');step(p,3)
 k.press('F4');until(p,'!st.loading');step(p,83);settle(p,7)
 must('inland','st.training&&!st.shore&&Math.abs(qa.game.a.z-69.5)<.12')
 k.down('Shift');k.down('w');step(p,23);shot(p,'sprint')
 must('sprint','qa.game.a.speed>5.3&&st.sprint>.9')
 k.up('Shift');k.press('Space');step(p,10)
 must('jump','!qa.game.a.grounded')
 k.up('w');step(p,56)
 must('ground','qa.game.a.grounded')
 for key in ['4','3','2','5']:k.press(key);step(p,4,False)
 for j in range(5):
    step(p,34,False);until(p,'!st.loading')
 step(p,12)
 must('queue','st.id==="41"&&st.swap===-1&&st.draw===1&&eq.props.root.children.length===1')
 m.wheel(0,146);step(p,33,False);until(p,'!st.loading');step(p,42)
 must('wheel','st.id==="02"')
 m.down();step(p,199);m.up()
 must('empty_reload','st.mags["02"].loaded===0&&st.reload>0','[st.reload,st.mags["02"]]')
 step(p,123)
 must('replenished','st.mags["02"].loaded===30&&st.mags["02"].spare===150')
 m.click(600,330,button='middle');step(p,10)
 must('middle_exit','!st.active&&!eq.props.root.visible&&eq.range.targets.every(o=>!o.alive)')
 m.click(600,330,button='middle');until(p,'!st.loading');step(p,83)
 must('city','st.active&&!st.training&&st.draw===1&&eq.props.root.visible')
 wall=landmark();print('wall',wall,flush=True)
 if not wall: raise AssertionError('No test wall')
 p.evaluate("async a=>{qa.game.jumpTo(a[0],a[1],a[2]);qa.game.camera.view.pitch=0;await qa.game.combat()}",wall)
 step(p,83);m.down(button='right');step(p,20);m.down();step(p,17);m.up()
 must('wall_gate','st.wallStop&&st.blocked&&st.mags["02"].loaded===30','[st.wallBlend,st.wallStop,st.blocked,st.mags["02"]]')
 shot(p,'wall');k.down('f');step(p,27);shot(p,'wall-inspect');k.up('f')
 k.down('s');step(p,58);k.up('s');step(p,10)
 m.click(600,330);step(p,3);m.up(button='right')
 must('wall_impact','!st.wallStop&&st.mags["02"].loaded===29&&st.detail.wall','st.detail')
 shot(p,'solid')
 k.press('F2');step(p,28)
 must('off','!st.active&&!eq.props.root.visible&&qa.game.a.status==="free"&&!document.pointerLockElement')
 k.press('r');step(p,10);must('city_bind','!st.active&&Math.abs(qa.game.a.x-731)>1')
 k.press('F3');until(p,'!st.loading');step(p,76);must('trial_restart','st.active&&st.training&&st.stats.shots===0')
 k.press('g');step(p,3);must('transfer','!st.active&&!eq.props.root.visible','qa.game.a.status')
 must('gpu','qa.look.native.errors.length===0&&!qa.sounds.fault')
 results['wall']=wall
 (out/('input-release.json' if 'release' in sys.argv else 'input-preview.json')).write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf8')

