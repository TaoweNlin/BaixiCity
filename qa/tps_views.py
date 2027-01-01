from tps_live import *
with menu('../work/preview.html',(1024,576)) as p:
 ready(p)
 spots=[(731.61,80.142,math.pi),(742.15,67.67,math.pi),(731.61,69.5,math.pi),(734.1,56.3,math.pi),(731.6,80.14,1.107),(729,72.2,-1.55),(683.91,22.64,3.1),(720,71.5,-.92),(727,48,math.pi),(721,80.1,2.97),(730,70.1,3.05),(731.61,80.14,3.02)]
 for i,pnt in enumerate(spots):
    p.evaluate("""async ([x,z,yaw])=>{const game=qa.game;game.jumpTo(x,z,yaw);await game.tps.boot(true)}""",pnt)
    step(p,76);settle(p,7)
    print('point',i,pnt,p.evaluate('({a:[qa.game.a.x,qa.game.a.z],t:eq.range.targets.map(o=>[o.span,o.center.x,o.center.z]),blocked:st.blocked})'),flush=True)
    shot(p,'loc'+str(i))

