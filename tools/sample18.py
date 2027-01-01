# Same camera, input and simulation time for both builds. Measure GPU timestamps
# plus CPU submission and elapsed time with limited frames in flight, never RAF FPS.
import math,statistics
result={}
def sampleStats(a):
    return None if not a else [round(f(a),3) for f in (statistics.median,statistics.mean,lambda x:sorted(x)[math.ceil(.95*len(x))-1])]
e("""()=>{
 hud(false)
 const probe=async arg=>{
   const timer=n.timer,q=n.device.queue,inputs=arg.input,nFrm=arg.count
   const before=g.a.x,old=g.a.z
   const tick=async count=>{
      for(let i=0;i<count;i++){
        qa.update(1/60,{fwd:0,side:0})
        if(i%3===2)await q.onSubmittedWorkDone()
      }
      await q.onSubmittedWorkDone()
   }
   await tick(arg.warm)
   const cpu=[],start=timer.frames,t0=performance.now()
   let sample=null
   for(let i=0;i<nFrm;i++){
      const t=performance.now()
      qa.update(1/60,{fwd:0,side:0,...inputs})
      cpu.push(performance.now()-t)
      if(i%3===2)await q.onSubmittedWorkDone()
   }
   await q.onSubmittedWorkDone()
   const elapsed=(performance.now()-t0)/nFrm
   for(let i=0;timer.queued&&i<15;i++)await new Promise(resolve=>setTimeout(resolve,3))
   const records=(timer.samples??[]).filter(r=>r.frame>start)
   const stats=qa.summary(),a=stats.draw
   return {start,cpu,elapsed,records,errors:n.errors.slice(),pos:position(),meters:Math.hypot(g.a.x-before,g.a.z-old),quality:l.quality,dimensions:[a.width,a.height],tris:a.tris,draws:a.draws,bones:stats.bones,
    memory:[a.texturesMiB,a.targetsMiB],people:g.people.all.length,cars:g.city.traffic.cars.length,models:g.people.visual.length,view:qa.pref.reach,materials:a.form,assets:a.assets,
    backend:a.backend,timer:timer.available,custom:n.graph?{stages:n.graph.compiled?.order?.map(o=>o.id??o),skipped:n.graph.compiled?.culled,memory:n.resources?.stats?.(),forest:Array.from(n.frame.forestParams??[]),bundles:a.geometric?.bundles}:null}
 }
 window.bench18=probe
}""")
for tag,place,act in [('lane',['sakura'],{}),('sprint',[442.512,-57.819,-1.577,0,.062,4.15],{'fwd':1,'sprint':True}),('summit',['summit'],{})]:
    e('arg=>pose(arg)',place)
    row=e('arg=>bench18(arg)',{'input':act,'count':int(os.environ.get('BXFRAMES','84')),'warm':int(os.environ.get('BXWARM','36'))})
    assert not row['errors'] and row['quality']=='high' and row['backend']=='WebGPU',row['errors']
    assert row['bones']==123 and row['dimensions']==[1440,810],row['dimensions']
    gpu=[k['total'] for k in row['records'] if k.get('total',0)>0]
    row['gpuMS']=sampleStats(gpu)
    row['cpuMS']=sampleStats(row['cpu'])
    result[tag]=row
    (out/'bench18.json').write_text(json.dumps(result,ensure_ascii=False),encoding='utf8')
    report(tag,'CPU',row['cpuMS'],'GPU',row['gpuMS'],'samples',len(gpu),'wall',round(row['elapsed'],2),'quality',row['quality'],'tri',row['tris'],'move',row['meters'],row['pos']['location'])
    shot('scene-'+tag,ui=False,jpg=False)
e('()=>hud(true)')
