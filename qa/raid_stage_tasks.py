from raid_stage import *
def tasks(file,tag):
 folder=out/tag;folder.mkdir(exist_ok=True,parents=True)
 with check(file,size=(1440,900),suffix='#audit') as p:
    boot(p)
    def show(label,t,epsilon=None):
       state=p.evaluate("""n=>{
          lab.advance(n,true)
          const s=lab.session.state()
          const a=s.cut.goal.hands
          const gap=a?[s.hands[0].distanceTo(a.L.position),s.hands[1].distanceTo(a.R.position)]:[]
          return {id:s.id,t:s.t,steps:s.steps,knee:Math.round(s.kneeLoad),k:s.intent.kneel,s:s.stable,m:s.weights.map(x=>x.mass),
           F:s.normal,kg:lab.session.body.sim.record.mass,left:s.left,gap,root:s.peaks}
       }""",t)
       print(label,json.dumps(state,ensure_ascii=False),flush=True)
       assert state['s'] and state['root']<1e-5
       if epsilon is not None:assert abs(state['F']-state['kg']*9.81)<epsilon
       photo(p,folder,label)
       return state
    show('initial',3)
    p.evaluate('lab.select("walk");lab.reset();lab.angle("side")')
    show('walk',247)
    p.evaluate('lab.angle("front")')
    q=show('mid',174);assert q['steps']>3
    show('turn',358)
    p.evaluate('lab.select("knee");lab.reset();lab.angle("three");lab.showForce()')
    a=show('right',394,9);assert a['knee']>48 and a['k']=='R'
    p.evaluate('lab.showBone(); lab.angle("side")')
    show('profile',0)
    p.evaluate('lab.showBone();lab.angle("front")')
    b=show('left',760,9);assert b['knee']>48 and b['k']=='L'
    p.evaluate('lab.select("weight");lab.reset();lab.angle("three")')
    r=show('rightload',421,9)
    p.evaluate('lab.angle("front")')
    l=show('leftload',337,9)
    d=show('both',245,9)
    p.evaluate('lab.angle("side")')
    u=show('lift',258,9)
    assert r['left']<l['left'] and d['kg']>63 and max(d['gap'])<.045
    p.evaluate("lab.angle('three');lab.reset();lab.session.tuning.load=lab.opt.load=5")
    m=show('maximum',992,10)
    assert abs(m['kg']-67)<.01
    p.set_viewport_size({'width':960,'height':600})
    show('small',0)
    p.set_viewport_size({'width':402,'height':852});show('phone',0)
if __name__=='__main__':tasks(sys.argv[1],sys.argv[2])
