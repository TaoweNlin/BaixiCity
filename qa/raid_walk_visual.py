"""Continuous travel using the hero controller without moving its parent."""
from raid_stage import *
def record(file,tag):
 folder=out/tag;folder.mkdir(exist_ok=True,parents=True)
 with check(file,size=(768,896),suffix='#audit') as p:
    boot(p)
    p.evaluate("""()=>{lab.pure(true)
      const s=lab.session,live=s.live,b=live.body,B=b.rig.byName
      const vec=(x=0,y=0,z=0)=>B.pelvis.pos.clone().set(x,y,z)
      window.testDrive=(x,z,h,t,a)=>{
         for(let n=0;n<t;n+=2){
            live.advance({center:vec(x,0,z),heading:h},1/60)
         }
         lab.lens.target.copy(B.pelvis.pos);lab.lens.target.y=.864
         lab.lens.azimuth=a;lab.lens.tilt=.05;lab.lens.radius=4.98
         lab.view.draw(live,s.clock+b.ticks/120,lab.lens)
         const q=b.sim.state.q
         return {position:B.pelvis.pos.toArray(),steps:live.planner.travel,
            knee:[q[B.shinL.first],q[B.shinR.first]].map(v=>Math.round(v*180/Math.PI)),
            force:b.sim.record.normal,lead:live.intent?.support,phase:live.intent?.stepPhase,
            hands:[B.handL.pos.toArray(),B.handR.pos.toArray()]}
      }
      testDrive(0,4,0,186,-1.57)
    }""")
    records=[]
    for i in range(23):
       for a,prefix in [(-1.57,'side'),(0,'front')]:
          r=p.evaluate('a=>testDrive(0,4,0,a[0],a[1])',[6 if a else 0,a])
          if a:records.append(r)
          photo(p,folder,prefix+str(i).zfill(2))
    for i in range(26):
       r=p.evaluate('()=>testDrive(0,0,0,9,-.77)')
       records.append(r)
       photo(p,folder,'stop'+str(i).zfill(2))
    (folder/'sample.json').write_text(json.dumps(records),'utf8')
if __name__=='__main__':record(sys.argv[1],sys.argv[2])
