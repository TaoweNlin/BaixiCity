from tps_live import *
with menu(dist if 'release' in sys.argv else '../work/preview.html',(1440,810)) as p:
 ready(p)
 settle(p);step(p,73)
 p.keyboard.down('f');step(p,27)
 shot(p,'inspect02')
 p.mouse.move(742,405);p.mouse.down(button='right');step(p,25);shot(p,'side-02')
 p.mouse.down(button='left');step(p,1);shot(p,'fire-02');step(p,19);shot(p,'fire-02b');report(p)
 p.mouse.up(button='left');p.mouse.up(button='right');p.keyboard.press('r');step(p,42);shot(p,'rl-02');step(p,89)
 for i in '2345':
    equip(p,i);shot(p,'inspect'+i)
    p.mouse.down(button='right');step(p,22);shot(p,'side-'+i)
    p.mouse.down(button='left');step(p,1);shot(p,'fire-'+i);step(p,10)
    p.mouse.up(button='left');p.mouse.up(button='right');p.keyboard.press('r');step(p,29);shot(p,'rl-'+i);step(p,125)
 p.keyboard.up('f');step(p,30);shot(p,'back-game')
 p.keyboard.press('F4');until(p,"!st.loading");step(p,91);settle(p,10)
 shot(p,'inland');p.mouse.down(button='right');step(p,21);shot(p,'inland-ads')
 p.keyboard.press('q');step(p,35);shot(p,'shoulder');p.mouse.up(button='right')
 print(p.evaluate('({where:qa.game.a.x,errors:qa.look.native.errors})'))

