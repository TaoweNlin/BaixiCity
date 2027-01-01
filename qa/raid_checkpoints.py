"""No mission API calls in this playthrough. Validates persistence across
document reload, both gates, rifle selection and the captain's attacks."""
from raid_control import *

def until_stage(p,stage,limit=85):
 summary=p.evaluate("""([stage,limit])=>{
  while(rr.playing&&rr.game.stage?.id!==stage&&rd.now<limit&&!st.loading)routeTest.frame()
  return routeTest.info()
 }""",[stage,limit])
 print('arrive',stage,summary,flush=True)
 if summary.get('stage')!=stage or summary['mode']!='play':
  save(p,'stopped-'+stage);report(p,'stuck-'+stage);raise AssertionError(stage)
def die(p,name):
 task(p,"routeTest.fire(false);routeTest.ads(false);if(st.cover)cmd('raid.cover');go(34);for(let n=0;rr.playing&&n<39;n++)go(60);go(70)")
 save(p,name)
 assertjs(p,"rd.mode==='fail'&&rr.health.hp===0&&st.down>=.99")
def status(p):
 return p.evaluate('''()=>({stage:rr.game.stage.id,instance:rr.game.run.instance,
  checkpoint:rr.game.checkpoint,metrics:rr.game.run.metrics,storage:rr.game.persistence,
  loc:[a.x,a.z],
  actors:rr.people.filter(m=>m.alive).map(m=>[m.id,m.citizen,m.rank,m.role,m.zone]),
  bodies:rr.people.filter(m=>!m.alive).map(m=>[m.id,m.citizen,m.zone,m.deathAge]),
  gates:rr.quay.solids.filter(x=>x.kind==="gate").map(o=>o.active)})''')
def verify(p):
 boot(p);deploy(p);author(p)
 until_stage(p,'shed')
 snapshots={'shed':status(p)}
 save(p,'check-shed')
 assertjs(p,"rr.game.run.metrics.kills===5&&rr.game.checkpoint==='shed'&&rr.game.persistence.mode==='saved'")
 die(p,'check-death')
 snapshots['death']=status(p)
 # A new document in the same isolated offline context.
 p.reload(wait_until='load',timeout=60000)
 boot(p);draw(p,3);shot(p,'check-journal')
 print('reload',status(p),flush=True)
 deploy(p,'continue')
 step(p,3);author(p);snapshots['loaded']=status(p)
 assertjs(p,"rr.game.run.metrics.kills===5&&rr.game.run.metrics.revives===1&&rr.game.stage.id==='shed'&&rd.zone===1&&a.x===737")
 # Crossing a gate can leave a recent fall visible for three seconds.
 # A checkpoint restores the full live roster, never a dying unit.
 print('crossing / restored',[(k,snapshots[k]['actors'],snapshots[k]['bodies']) for k in ('shed','loaded')],flush=True)
 initial=snapshots['shed']['actors']
 assert [m[0] for m in initial]==['u1w0n'+str(i) for i in range(4)]
 assert all(m[1] is not None and m[4]==1 for m in initial)
 assert [m[3] for m in initial]==['rifle','flanker','support','radio']
 assert all(m[2]==0 and m[3]<3.05 for m in snapshots['shed']['bodies'])
 assert snapshots['loaded']['actors']==initial and not snapshots['loaded']['bodies']
 until_stage(p,'captain')
 snapshots['firstBoss']=status(p);save(p,'check-boss')
 assertjs(p,"rr.game.run.metrics.kills===12&&rr.game.checkpoint==='captain'&&rd.boss.alive")
 # Remain behind the third barrier. The captain changes fire modes when he
 # loses the line of sight. Follow the entire shell descent into the blast.
 p.evaluate("""()=>{
    routeTest.ads(false);routeTest.fire(false)
    routeTest.aim(Math.PI/2,.031,4);go(33,{fwd:1});cmd('raid.cover');go(85)
    for(let n=0;rr.playing&&n<595;n++){go(1);if(rd.boss.charging&&rd.boss.charge>.78)break}
 }""")
 print('under fire',p.evaluate('[rd.mode,st.cover?.box?.id,rd.boss.attack,rd.boss.charge,rr.health.hp,rr.health.shield]'),flush=True)
 save(p,'check-warning')
 assertjs(p,"rd.boss.attack==='mortar'&&rd.boss.charging&&st.cover")
 task(p,"for(let i=0;i<64&&!rr.fields.warnings.length;i++)go(1)")
 assertjs(p,"rr.fields.warnings.length>=2")
 save(p,'check-barrage')
 step(p,39,False);save(p,'check-impact')
 die(p,'check-bossdown')
 deploy(p,'retry');step(p,2);author(p);snapshots['retry']=status(p)
 assertjs(p,"rr.game.run.metrics.kills===12&&rr.game.run.metrics.revives===2&&rd.zone===2&&a.x===779")
 assert snapshots['retry']['gates']==[False,False]
 assert snapshots['retry']['actors']==snapshots['firstBoss']['actors'] and not snapshots['retry']['bodies']
 (out/'checkpoints.json').write_text(json.dumps(snapshots,ensure_ascii=False,indent=1),encoding='utf8')
 print('gates/rollback verified',snapshots['retry'],flush=True)
 result=run(p,'rollback',False,120)
 assert result['mode']=='win'
 assert result['receipt']['metrics']['kills']==17 and not result['receipt']['bonus']
 assertjs(p,"rr.game.points===1200&&rr.game.run===null&&rr.operation.settlement.metrics.revives===2")
if __name__=='__main__':
 with check(sys.argv[1] if len(sys.argv)>1 else preview,size=(1360,768),suffix='#audit-raid-persist') as p:
  verify(p)

