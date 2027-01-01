# Alternating A/B capture. Hold the simulation frame, report CPU separately.
# In one session this also minimizes browser JIT differences and cache effects.
def warm():
 return run('''async()=>{
    for(let j=0;j<24;j++){
      qa.advance(1)
      if(j%5===0)await qa.look.native.device.queue.onSubmittedWorkDone()
    }
    const st=qa.look.native.streams
    return {geometric:qa.look.stats().geometric,block:st.metric?.blockItems}
 }''')
print('warm',str(warm())[:675],flush=True)
cost=run('''async()=>{
  const g=qa.game,st=qa.look.native.streams,queue=qa.look.native.device.queue
  const before=st.collect,vis=st.visitFrameFn
  let time=0,visit=0
  st.collect=function(...a){const t=performance.now();const v=before.apply(this,a);time=performance.now()-t;return v}
  st.visitFrameFn=function(...a){const t=performance.now();const v=vis.apply(this,a);visit=performance.now()-t;return v}
  let rows=[]
  for(let cycle=0;cycle<7;cycle++)for(const active of (cycle%2?[true,false]:[false,true])){
    st.compileBlocks=active
    for(let i=0;i<26;i++){
      g.camera.view.yaw=Math.PI+.89*Math.sin(i*.21)
      qa.advance(1,{},true)
      if(i>=4)rows.push({cycle,on:active,index:i,ms:time,visit,blocks:st.metric.blockItems,n:st.objects.length,jobs:st.jobCount})
      if(i%5===4)await queue.onSubmittedWorkDone()
    }
  }
  st.collect=before;st.visitFrameFn=vis
  await queue.onSubmittedWorkDone()
  return rows
}''')
from statistics import median
for flag in (True,False):
 rows=[r for r in cost if r['on']==flag and r['cycle']>=1]
 print(flag,[(k,round(median(r[k] for r in rows),2))for k in ['ms','visit','blocks','n','jobs']],flush=True)
 print([round(median(r['ms'] for r in rows if r['cycle']==i),2) for i in range(1,7)])
(dest/'compare.json').write_text(json.dumps(cost,indent=1),'utf-8')
