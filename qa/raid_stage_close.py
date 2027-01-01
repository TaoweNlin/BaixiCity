"""Reproducible WebGPU close-up angles, identical lens across revisions."""
from raid_stage import *
def inspect(file,tag):
 folder=out/tag;folder.mkdir(exist_ok=True,parents=True)
 with check(file,size=(804,790),suffix='#audit') as p:
    boot(p);p.evaluate("lab.pure(true)")
    def capture(action,tm,bone,ang,detail):
       p.evaluate("""([action,tm])=>{lab.select(action);lab.reset();lab.advance(tm,true)}""",[action,tm])
       for i,j in enumerate(ang):
          frame=p.evaluate("""([part,off,r])=>{
            const l=lab.lens,s=lab.session,k=s.body.rig
            l.target.copy(k.byName[part].pos)
            if(part==="pelvis")l.target.y+=.002
            l.radius=r;l.tilt=.046;l.azimuth=s.body.sim.state.q[3]+off
            lab.view.draw(s.live,s.state().clock,l)
            return [s.state().stable,s.state().steps]
          }""",[bone,j,detail])
          assert frame[0]
          photo(p,folder,action+'-'+str(tm)+'-'+str(i))
       print(action,tm,frame,flush=True)
    capture('low',190,'pelvis',[0,1.05,1.56,2.46,3.14],1.745)
    capture('low',342,'pelvis',[0,1.19,2.36,3.14],1.95)
    capture('turn',472,'pelvis',[0,1.15,2.41,3.14],1.82)
    capture('hand',59,'armR',[-.59,-1.48,-2.6],1.706)
    capture('hand',418,'armR',[-.59,-1.48,-2.6],1.706)
    capture('squat',203,'shinR',[0,-.75,-1.57],1.626)
if __name__=='__main__':inspect(sys.argv[1],sys.argv[2])