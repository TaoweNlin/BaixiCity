from tps_live import *
dst=out/'surfaces';dst.mkdir(exist_ok=True)
def capture(name):shot(p,'surfaces/'+name)
def telemetry():
 return p.evaluate("""()=>{
 const {point}=st.detail||{},q=qa.look.cam
 const wp=q.position.clone().copy(st.detail.impact)
 return {at:wp.clone(),kind:st.detail.where,
    pitch:qa.game.camera.view.pitch,screen:wp.clone().project(q),
    solid:eq.range.stats(),eye:q.position,err:qa.look.native.errors}
 }""")
with menu(dist if 'release' in sys.argv else '../work/preview.html',(1392,783)) as p:
 ready(p);step(p,84);settle(p,8)
 m=p.mouse;k=p.keyboard;m.move(688,344);m.down(button='right');step(p,25)
 m.move(702,413,steps=5);step(p,16);capture('sea-before')
 m.down();step(p,1);m.up()
 first=telemetry();print(first,flush=True)
 assert first['kind']=='sea'
 step(p,4);capture('sea-4')
 step(p,4);capture('sea-8')
 # Inspect the actual projected collision and the sea's depth at close range.
 p.evaluate("""()=>{window.normalLens=eq.render;eq.render=()=>{
  normalLens()
  const camera=qa.look.cam
  const point=camera.position.clone().copy(st.detail.impact)
  camera.position.copy(point).add({x:1.74,y:1.34,z:.68})
  camera.lookAt(point);camera.fov=39;camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
 }}""")
 step(p,1);settle(p,2);capture('inspect-sea')
 p.evaluate('()=>{eq.render=normalLens}')
 step(p,29);m.down()
 for i in range(10):
    step(p,8)
    print('burst',i, p.evaluate('eq.range.stats()'),flush=True)
    if i in (2,7,9):capture('sea-burst'+str(i))
 m.up();m.up(button='right')
 step(p,80)
 equip(p,'4');m.down(button='right');step(p,21);capture('water-scope-before')
 m.down();step(p,1);m.up();step(p,6);capture('water-scope')
 print('scope',telemetry(),flush=True)
 step(p,15);capture('water-scope2');m.up(button='right');step(p,24)
 equip(p,'1')
 # Aim down at the actual dock edge, then onto the pavement.
 m.down(button='right');step(p,22);m.move(703,470,steps=6);step(p,13)
 m.down();step(p,3);m.up();capture('rail')
 print('rail',telemetry(),flush=True)
 m.move(705,669,steps=10);step(p,23);m.down();step(p,4);m.up();capture('ground')
 print('near',telemetry(),flush=True)
 step(p,9);capture('ground2')
 m.up(button='right')

