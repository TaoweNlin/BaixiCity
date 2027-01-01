from tps_live import *
import base64
# Same 60 Hz input and lens. V1 never drops an RMB drag here because the
# mouse is released before each new direction, as in the original controls.
dest=out/'matching'
dest.mkdir(parents=True,exist_ok=True)
versions={'01':'白汐市_18.3_青岚TPS_01.html','02':dist}
samples=[
 ('flash','枪口侧面','沙汐','火焰沿枪口向外展开，近端集中，末端分开。'),
 ('night','夜间开火','烬潮','观察准星左下的火舌和枪身边缘的暖色反光。'),
 ('over','越肩首发','沙汐','枪口没有遮挡远处靶点，命中亮点与火星从碰撞处出现。'),
 ('fracture','靶机击破','沙汐','护圈、核心和两侧舱体沿不同方向翻滚。'),
 ('zoom','高倍镜','雪脊','镜内保留落点烟气和碎片，隐藏近处枪焰。'),
 ('water','射击海面','雪脊','水滴沿不同的轨迹回落，海面反射随水波改变。'),
 ('air','余烟','烬潮','观察枪口前的烟气和远景边缘。'),
 ('form','背部召唤','沙汐','粒子落在模型自身表面，光沿枪身推进。')]
def snap(p,edition,code):
    p.evaluate('qa.look.native.device.queue.onSubmittedWorkDone()')
    p.screenshot(path=dest/(edition+'-'+code+'.jpg'),type='jpeg',quality=94)
def collect(ed,file):
    with menu(file,(1440,810)) as p:
        ready(p)
        m=p.mouse;k=p.keyboard
        m.move(717,388)
        settle(p,7);snap(p,ed,'form');step(p,70);settle(p,7)
        m.down(button='right');step(p,25);settle(p,3);m.down();step(p);snap(p,ed,'over')
        for _ in range(11):step(p)
        m.up()
        for _ in range(6):step(p)
        snap(p,ed,'fracture')
        k.down('f');step(p,30);settle(p,11);m.down();step(p);snap(p,ed,'flash');m.up()
        k.up('f');m.up(button='right');step(p,32)
        equip(p,'4')
        k.press('F3');until(p,'!st.loading');step(p,83);equip(p,'4')
        m.down(button='right');step(p,26)
        # Angular displacement corresponding to target centre. Single
        # mouse drag for both archived and current build, never snap a hit.
        def centre(i):
            dx,dy=p.evaluate("""i=>{const a=eq.lens,p=eq.range.targets[i].pos.clone().sub(a.eye),z=p.dot(a.axis)
            return [Math.atan2(p.dot(a.right),z)/.00406/.164,-Math.atan2(p.dot(a.up),z)/.00345/.164]}""",i)
            return round(717+dx),round(388+dy)
        xy=centre(0);m.move(*xy,steps=3);step(p,5);m.down();step(p,2);m.up();step(p,3);snap(p,ed,'zoom')
        print(ed,'scope hit',p.evaluate('st.stats'),flush=True)
        m.up(button='right');m.move(717,380);step(p,66)
        m.down(button='right');step(p,24)
        shift=p.evaluate('(.122-qa.game.camera.view.pitch)/.00345/.164')
        m.move(717,round(380+shift),steps=6);step(p,9);m.down();step(p,1);m.up()
        for _ in range(6):step(p)
        print(ed,'water',p.evaluate('st.detail'),flush=True);snap(p,ed,'water')
        m.up(button='right');step(p,40)
        k.press('F3');until(p,'!st.loading');step(p,79)
        for _ in range(3):
            if p.evaluate('qa.look.grade')=='night':break
            k.press('t');step(p,6)
        equip(p,'3')
        m.move(717,388);m.down(button='right');step(p,31);settle(p,12)
        m.down();step(p);snap(p,ed,'night')
        step(p,14);m.up();k.down('f');step(p,27);settle(p,11)
        m.down();step(p,21);m.up();step(p,6)
        snap(p,ed,'air')
        k.up('f');m.up(button='right')
        assert not p.evaluate('qa.look.native.errors.length')
if __name__=='__main__':
    for ed,file in versions.items():
        if len(sys.argv)>1 and ed not in sys.argv:continue
        collect(ed,file)

