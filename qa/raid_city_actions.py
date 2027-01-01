"""Check a surveyed city obstacle and mission start with the same live actor.
The inspector's position helper is used only to set up the street fixture.
All measured motions use real input edges and the shipped controller."""
from raid_live import *
from raid_shared import capture
dest=out/'continuity'
dest.mkdir(exist_ok=True,parents=True)
survey=r"""()=>{
 const w=g.world,set=new Set(),result=[],counts={}
 for(const bin of w.grid.values())for(const b of bin){
   if(set.has(b)||b.section||!(b.mask&1))continue
   set.add(b)
   if(b.h<.58||b.h>1.18||Math.max(b.d,b.w)<.9||Math.min(b.d,b.w)>1.326)continue
   counts[b.id]=(counts[b.id]||0)+1
   if(!/^(bench|seat|fence|rail|barrier|wall|planter|parapet)(\.|$)/.test(b.id))continue
   if(Math.abs(b.y)>1.2)continue
   const over=b.w>b.d,depth=over?b.d:b.w
   for(const sign of [-1,1]){
     const dx=sign*(over?b.s:b.c),dz=sign*(over?b.c:-b.s)
     const x=b.x-(depth/2+.91)*dx,z=b.z-(depth/2+.91)*dz
     const ex=b.x+(depth/2+.994)*dx,ez=b.z+(depth/2+.994)*dz
     const y=w.walkFloor(x,z,b.y)
     if(Math.abs(w.walkFloor(ex,ez,b.y)-y)>.057||b.y+b.h<y+.65||b.y+b.h>y+1.15||
        !w.clear(x,y,z,.37,2)||!w.clear(ex,y,ez,.37,2))continue
     result.push({id:b.id,yaw:Math.atan2(dx,dz),x,y,z,ex,ez,depth,s:Math.hypot(x,z),height:b.y+b.h-y})
   }
 }
 result.sort((a,b)=>a.s-b.s)
 return {counts,n:result.length,points:result.slice(0,64)}
}"""
def verify(file):
 with check(file,size=(1440,810),suffix='#audit-raid') as p:
    boot(p);p.evaluate("cmd('raid.city')");until(p,'!rr.active&&!st.active',20)
    step(p,50,False);p.evaluate(capture)
    data=p.evaluate(survey)
    (dest/'candidates.json').write_text(json.dumps(data,ensure_ascii=False,indent=1),encoding='utf8')
    print('city sites',data['n'],data['points'][:1],flush=True)
    def prepare(site):
       return p.evaluate("""p=>{
          qa.pose(p.x,p.z,p.yaw,p.y)
          go(21,{},false)
          return g.traversal.available&&Math.abs(a.y-p.y)<.12
       }""",site)
    site=next((b for b in data['points'] if prepare(b)),None)
    assert site,data['counts']
    print('held site',site,flush=True)
    def sample(n,label,shotAt=28):
       result=p.evaluate("""([n,label])=>{
        const samples=[]
        for(let i=0;i<n;i++){
          const r=shared.clip(1,null,label)
          samples.push({tick:shared.n,op:st.traversal?.kind,phase:st.traversal?.phase,active:hero.stride.active,same:r.same,dims:r.solver,
            cloth:r.clothPoints,y:a.y,pos:[a.x,a.z],clip:st.mags[st.id]?.loaded,held:st.held,floor:a.grounded,shot:st.stamp})
        }
        go(0,{},true)
        return samples
       }""",[n,label])
       if shotAt:shot(p,'continuity/'+label)
       return result
    results=[]
    for gun in [False,True]:
       name='city-armed' if gun else 'city-free'
       if gun:
          assert prepare(site)
          p.keyboard.press('Backquote');step(p,1,False);until(p,'st.active&&!st.loading',26)
          step(p,84,False)
          p.keyboard.press('v')
       else:
          p.keyboard.down('w');p.keyboard.press('Space')
       rows=sample(28,name);p.keyboard.up('w')
       if gun:p.mouse.click(641,384)
       rows+=sample(68,name+'-ready')
       assert sum(r.get('op')=='vault' for r in rows)>40,rows[0]
       assert rows[-1]['floor'] and math.dist(rows[-1]['pos'],[site['ex'],site['ez']])<.7,rows[-1]
       if gun:assert not rows[-1]['shot']
       results+=rows
    p.keyboard.down('w');p.keyboard.press('x')
    rows=sample(19,'city-evade');p.keyboard.up('w');rows+=sample(54,'city-settle',0)
    assert any(r.get('op')=='evade' for r in rows),rows[0]
    results+=rows
    p.keyboard.press('Backquote');step(p,16,False)
    p.keyboard.press('F6');until(p,"rd.mode==='brief'&&rd.ready",45)
    deploy(p)
    p.keyboard.down('w');p.keyboard.down('Shift')
    results+=sample(18,'run',0);p.keyboard.press('Space');results+=sample(28,'slide')
    p.keyboard.up('w');p.keyboard.up('Shift')
    results+=sample(31,'tucked')
    assert p.evaluate("st.cover?.mode==='post'&&rr.traversal.available")
    p.keyboard.press('v');results+=sample(33,'raid-vault')
    p.mouse.click(572,342)
    results+=sample(69,'raid-recover')
    assert p.evaluate("!st.held&&!st.queuedShot&&st.stamp===0&&rd.mode==='play'&&a.grounded")
    p.keyboard.down('d');p.keyboard.press('x');results+=sample(12,'evade')
    p.keyboard.up('d');p.keyboard.press('Escape');step(p,1,False)
    v=p.evaluate("rr.traversal.active&&[rd.now,st.traversal.phase]")
    assert v
    step(p,19,False)
    assert p.evaluate('[rd.now,st.traversal.phase]')==v
    p.keyboard.press('Enter');results+=sample(61,'end',0)
    (dest/'measure.json').write_text(json.dumps(results,ensure_ascii=False),encoding='utf8')
    bad=[r for r in results if not(r['active'] and r['same'] and r['dims']==50 and r.get('cloth')==8074)]
    print('samples',len(results),'state',results[-1],'errors',bad[:1],flush=True)
    assert not bad and not p.evaluate('qa.look.native.errors')
    assert {r.get('op')for r in results}>={'vault','evade','slide'}
if __name__=='__main__':verify(sys.argv[1] if len(sys.argv)>1 else release)
