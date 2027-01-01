from tps_live import *
with menu(dist if 'release' in sys.argv else '../work/preview.html',(1260,708)) as p:
 ready(p)
 m=p.mouse;k=p.keyboard
 p.evaluate("""()=>{
 window.moves=[];
 for(const name of ['mousedown','mouseup','mousemove','pointerdown','pointerup','pointercancel','gotpointercapture','lostpointercapture','pointermove','contextmenu']){
    window.addEventListener(name,e=>moves.push([name,e.button,e.buttons,e.clientX,e.clientY,e.target.id]),true)
 }
 }""")
 def show(tag):
    print(tag,p.evaluate("""()=>[qa.game.camera.view.pitch,qa.game.camera.view.yaw,st.sighted,st.inspect,st.held,moves.splice(0)]"""),flush=True)
 step(p,90);m.move(621,363);m.down(button='right');step(p,29);show('ADS')
 m.move(626,376);step(p,3);show('first drag')
 m.down();step(p,12);m.up();step(p,10);show('shot')
 m.move(629,402);step(p,5);show('after shot')
 assert p.evaluate('qa.game.camera.view.pitch>.06&&st.sighted')
 k.down('f');step(p,24)
 m.down();step(p,1);m.up();step(p,13);k.up('f');step(p,25);show('profile')
 m.move(631,470,steps=3);step(p,4);show('water')
 assert p.evaluate('qa.game.camera.view.pitch>.17&&st.sighted')
 m.down();step(p,3);m.up();step(p,1)
 print(p.evaluate('({v:eq.lens.axis,d:st.detail,metrics:eq.range.stats()})'),flush=True)
 shot(p,'mouse-water')
 m.up(button='right');show('up')
 step(p,8);m.down(button='right');m.move(637,460,steps=2);step(p,6);show('repeat')
 m.up(button='right')

