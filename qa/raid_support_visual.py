from raid_stage import *
def poses(file,tag):
 folder=out/tag;folder.mkdir(exist_ok=True,parents=True)
 with check(file,size=(879,890),suffix='#audit') as p:
    boot(p)
    p.evaluate("""()=>{lab.pure(true)
      const s=lab.session,l=s.live,b=l.body,B=b.rig.byName
      window.lower=(t,id,az=0,detail=false)=>{
       for(let i=0;i<t;i+=2)l.advance(id==='up'?{}:{kneel:id},1/60)
       lab.lens.target.copy(detail?B.shinR.pos:B.pelvis.pos)
       lab.lens.target.y=detail?.222:lab.lens.target.y*.595+.268
       lab.lens.azimuth=az;lab.lens.radius=detail?2.22:5.03;lab.lens.tilt=.123
       lab.view.draw(l,s.clock+b.ticks/120,lab.lens)
       const state=b.sim.record
       return [l.intent?.lowering??0,B.shinR.pos.y,B.shinL.pos.y,B.pelvis.pos.y,state.normal]
      }
    }""")
    data=[]
    def show(id,t,mode,az,d=False):
       data.append(p.evaluate('v=>lower(...v)',[t,mode,az,d]))
       photo(p,folder,id)
    for i in range(16):show('slide'+str(i).zfill(2),16,'R',-1.56)
    for i,v in enumerate([0,-.7,-2.4,3.14]):show('pose'+str(i),0,'R',v)
    for i,v in enumerate([-1.57,-.43,-2.16]):show('leg'+str(i),0,'R',v,True)
    for i in range(16):show('rise'+str(i).zfill(2),16,'up',-.65)
    for i in range(16):show('left'+str(i).zfill(2),16,'L',.66)
    print('rest',data[15],data[38],data[-1],flush=True)
    (folder/'sample.json').write_text(json.dumps(data),'utf8')
if __name__=='__main__':poses(sys.argv[1],sys.argv[2])
