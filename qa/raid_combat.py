"""Live input regressions for arm, leg, torso and head feedback, the
commander's breakable charge, linked explosions and shoulder-switch."""
from raid_checkpoints import *
def interrupt(p):
 author(p)
 until_stage(p,'captain',120)
 before=p.evaluate('''()=>{
   let frames=0
   while(rr.playing&&rd.boss.hp===rd.boss.maxHp&&frames++<314)routeTest.frame()
   routeTest.fire(false);routeTest.ads(true)
   while(rr.playing&&!rd.boss.charging&&frames++<531){routeTest.reticle(rd.boss.muzzle);go(1)}
   for(let n=0;n<20;n++){routeTest.reticle(rd.boss.muzzle);go(1)}
   const seen=eq.trace.resolve()
   return [rd.boss.attack,rd.boss.charging,st.id,st.mags[st.id],rd.boss.hp,seen?.hit?.part,seen?.body?.id,rd.boss.charge]
 }''')
 print('charge',before,flush=True)
 save(p,'core-aim')
 data=p.evaluate('''()=>{
  const m=rd.boss,trace=[]
  for(let n=0;rr.playing&&n<84&&!m.disabled;n++){
   routeTest.reticle(m.muzzle)
   const seen=eq.trace.resolve()
   routeTest.fire(seen?.hit?.part==='core'&&m.charging)
   if(n%6===0)trace.push([m.attack,+m.charge.toFixed(2),m.core,st.held,st.stats.shots,seen.hit?.part,seen.body?.id])
   go(1)
  }
  routeTest.fire(false)
  return {trace,count:rr.game.run?.metrics.interrupts,disabled:m.disabled,charge:m.charge,shotIn:m.shotIn,now:rd.now,mode:rd.mode}
 }''')
 save(p,'core-cut')
 print('cut',data,flush=True)
 (out/'interrupt.json').write_text(json.dumps({'charge':before,'result':data},ensure_ascii=False,indent=1),encoding='utf8')
 return data.get('count',0)>0 and data['disabled']>data['now']
def burst(p):
 restart(p)
 task(p,"go(77);routeTest.ads(true);go(26)")
 shots=p.evaluate("""()=>{
   const result=[]
   for(const id of ['quay.fuel.0','quay.fuel.2']){
     const b=rr.quay.solids.find(v=>v.id===id)
     for(let n=0;n<42;n++){
       const pt=eq.lens.eye.clone().set(b.x,b.y+.69,b.z)
       routeTest.reticle(pt)
       if(n===18)result.push([id,eq.trace.resolve().body?.id])
       routeTest.fire(n>=19&&b.active&&!b.fuse)
       go(1)
       if(!b.active)break
     }
     routeTest.fire(false)
   }
   go(7)
   return result
 }""")
 save(p,'chain1')
 step(p,11,False);save(p,'chain2')
 step(p,27,False);save(p,'chain3')
 h=p.evaluate("({metrics:rr.game.run.metrics,destroyed:rr.arena.solids.filter(o=>!o.active&&o.kind!=='gate').map(o=>o.id),glow:qa.look.native.errors.slice(0,2)})")
 print('chain',shots,h,flush=True)
 return h.get('metrics',{}).get('barrels',0)>=3
def anatomy(p):
 # Move down the left service aisle to clear the low barrier. Track the
 # nearest visible limb volumes with the view, then click once per zone.
 results={}
 for part in ['leg','arm','torso','head']:
  restart(p)
  data=p.evaluate("""wanted=>{
    go(76,{side:-.87,fwd:.386})
    go(12);routeTest.ads(true);go(24)
    const actor=rr.people[0]
    let shot=null,landed=null,log=[]
    const predict=(m,point)=>{
     const delta=point.clone().sub(eq.lens.eye)
     const near=rr.trace(eq.lens.eye,delta.normalize(),29)
     return near?.actor===m&&near.part===wanted&&!rr.arena.segment(eq.lens.eye,point,.001,.045)
    }
    for(let n=0;n<175&&rr.playing&&!landed;n++){
      let subject=null,spot=null
      for(const m of rr.people){
        if(!m.alive)continue
        const e=rr.rig.inspect(m)
        for(const h of e.hulls){
          if(h.part!==wanted||!h.size)continue
          const pt=h.a.clone().lerp(h.b,.43)
          if(!predict(m,pt))continue
          subject=m;spot=pt;break
        }
        if(subject)break
      }
      if(subject){
        routeTest.reticle(spot)
        const contact=eq.trace.resolve()
        if(contact.hit?.part===wanted&&contact.hit.actor===subject&&!st.blocked){
         routeTest.fire(true)
         if(!shot)shot=[subject.id,rd.now]
        } else routeTest.fire(false)
      }
      go(1,subject?{}:{side:-.15,fwd:.81})
      if(rr.health.last){
        const m=rr.people.find(q=>q.id===rr.health.last.target)
        landed=[rr.health.last.part,rr.health.last.damage,m?.legUntil,m?.armUntil,m?.hurtUntil,rd.now]
      }
    }
    routeTest.fire(false);return {wanted,shot,landed}
  }""",part)
  print('limb',data,flush=True);results[part]=data
  if data['landed']:save(p,'part-'+part)
 (out/'parts.json').write_text(json.dumps(results,indent=1),encoding='utf8')
 return all(v['landed'] and v['landed'][0]==k for k,v in results.items())
if __name__=='__main__':
 with check(sys.argv[1] if len(sys.argv)>1 else preview,size=(1440,810),suffix='#audit-raid') as p:
  boot(p);deploy(p)
  core=interrupt(p)
  chain=burst(p)
  hits=anatomy(p)
  restart(p);tall(p,True);low(p,True)
  print('interrupt',core,'chain',chain,'body',hits,flush=True)
  assertjs(p,"!qa.look.native.errors.length")
  assert core and chain and hits

