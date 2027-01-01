"""The same camera and integration times are used before and after a contour bake."""
from raid_stage import *
def detail(file,tag):
 folder=out/tag;folder.mkdir(exist_ok=True,parents=True)
 with check(file,size=(1320,880),suffix='#audit') as p:
    boot(p)
    p.evaluate("lab.pure(true);lab.draw()")
    def setclip(key,t):
       p.evaluate("([key,n])=>{lab.select(key);lab.reset();lab.advance(n,true)}",[key,t])
    def expose(name,yaw,height,z=0,radius=1.8,tilt=.017):
       result=p.evaluate("""([a,h,z,r,t])=>{
        const {lens,view,session}=lab
        lens.azimuth=a;lens.tilt=t;lens.radius=r
        lens.target.set(0,h,z)
        const s=session.state()
        view.draw(session.live,s.clock,lens)
        return {stable:s.stable,angle:s.knee.map(v=>+v.toFixed(3)),step:s.t}
       }""",[yaw,height,z,radius,tilt])
       assert result['stable']
       print(name,result,flush=True)
       photo(p,folder,name,98)
    setclip('knee',394)
    expose('profile',1.570796,.431,-.015,1.456)
    expose('outside',1.018,.494,-.005,1.61,.19)
    expose('whole',1.570796,.653,-.09,3.1)
    expose('reverse',-1.522,.441,-.034,1.632,.051)
    expose('front',.217,.427,-.052,1.754,.1)
    setclip('knee',1154)
    expose('opposite',-1.570796,.431,-.015,1.456)
    setclip('squat',240)
    expose('squat',1.571,.49,-.032,1.53)
    expose('bend',.748,.516,-.032,1.67,.077)
    setclip('walk',245)
    x=p.evaluate('lab.session.body.rig.byName.pelvis.pos.z')
    expose('walk',1.571,.649,x,2.06)
    setclip('rest',107)
    expose('rest',1.571,.698,0,1.56)
    expose('straight',0,.632,0,1.777)
if __name__=='__main__':detail(sys.argv[1],sys.argv[2])