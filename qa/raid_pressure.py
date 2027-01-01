"""Replay a continuous press, expose, burst and swap session. GPU queue drains
are sampled asynchronously, never awaited in a frame. All post passes stay on.
"""
from raid_cost import *
from raid_observe import LoadProbe
scenes=r'''async ({hz,seconds})=>{
 const queue=bench09.queue,log=bench09.records
 const at=()=>performance.now(),ops=[],events=[]
 const cmd=k=>{ops.push([k,at(),g.clock]);return qa.command(k)}
 const schedule=[
   [0,'raid.cover'],[.84,'tps.aimDown'],[1.52,'tps.fireDown'],
   [2.15,'tps.fireUp'],[2.19,'tps.aimUp'],[2.52,'tps.reload'],
   [4.83,'tps.fireDown'],[5.49,'tps.fireUp'],[5.82,'tps.aimDown'],[6.69,'tps.aimUp'],
   [6.73,'tps.next'],[7.95,'tps.aimDown'],[8.62,'tps.fireDown'],[8.91,'tps.fireUp'],[9.13,'tps.aimUp']
 ]
 bench09.measure()
 const tr=at()
 await cmd('raid.start')
 const accepted=at()-tr
 while(g.raid.state.mode!=='play'&&at()-tr<6000)await new Promise(resolve=>setTimeout(resolve,6))
 const entry=at()-tr,begin=g.clock,t0=at(),entryTrace=bench09.measured()
 let cursor=0
 const input=new Proxy({}, {get(o,k){
    if(k==='done')return ()=>g.clock-begin>=seconds
    return ()=>{
      const elapsed=g.clock-begin
      while(cursor<schedule.length&&schedule[cursor][0]<=elapsed)cmd(schedule[cursor++][1])
    }
 }})
 await bench09.run('engage',hz===185?1200:hz,'real',input)
 const run=at()-t0
 return {ops,accepted,entry,entryTrace,active:navigator.userActivation?.hasBeenActive,audio:qa.sounds.raid(),fault:qa.sounds.fault,begin,run,last:g.clock,mode:g.raid.state.mode,clip:st.mags[st.id]?.loaded,shots:st.stats.shots,seconds}
}'''
def perf(file,tag,count=185):
 data=dict(file=file,sha256=hashlib.sha256((root/'dist'/file).read_bytes()).hexdigest(),idleGPU=readgpu())
 then=time.monotonic()
 with check(file,size=(1440,810),suffix='#audit-raid') as p:
    boot(p)
    data['bootSeconds']=time.monotonic()-then
    p.evaluate(script)
    print(data,flush=True)
    p.evaluate("bench09.run('brief',34,'real')")
    with LoadProbe() as probe:
       data['press']=p.evaluate(scenes,dict(hz=count,seconds=11))
    data['system']=probe.rows
    data.update(p.evaluate('bench09.take()'))
    print('press',data['press'],flush=True)
    data['summary']=summarize(data)
    for n in range(1,7):
      rows=[r for r in data['records'] if r['steps']==n and r['label']=='engage']
      if not rows:continue
      print(n,len(rows),'step CPU(med/max)',q([r['cpu'] for r in rows],.5),q([r['cpu'] for r in rows],1),'heavy',[(k,round(sum(r['cost'].get(k,0) for r in rows)/len(rows),2)) for k in ['city.update','renderer.draw','stride.dress','motion.solve','enemies.update','district.prepare','rig.tick']])
    (out/(tag+'.json')).write_text(json.dumps(data,ensure_ascii=False),encoding='utf8')
    print('gpu',data['meta']['timings']['ms'],flush=True)
if __name__=='__main__':perf(sys.argv[1],sys.argv[2],int(sys.argv[3]) if len(sys.argv)>3 else 185)
