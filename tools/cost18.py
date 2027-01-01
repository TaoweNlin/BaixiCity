# Focused four-second diagnostic, shared with the 17.1 reference build.
import statistics,math
e("""()=>{
 const stats=(window.costs={})
 function mark(o,k,nm=k){
   if(!o||typeof o[k]!=='function')return
   const fn=o[k]
   o[k]=function(...args){
     const start=performance.now()
     const x=fn.apply(this,args)
     stats[nm]=(stats[nm]||0)+performance.now()-start
     return x
   }
 }
 for(const a of [[g,'step'],[g.people,'step','crowd'],[g.people,'animate','anim'],[g.city,'update','city'],[g,'draw'],[l,'draw','submit'],[d,'prepare'],[d.cells,'prepare','cells'],[d.flow,'update','traffic'],[n.frame,'prepare','frame'],[n.streams,'collect'],[n.streams,'visitFrameFn','visit'],[n.streams,'draw','packets'],[n.streams.actor,'prepare','bones'],[n.assets,'update','pages'],[n.assets,'begin','pageOpen'],[n.probe,'update','probes'],[n.probe,'encode','indirect'],[n.enclosure,'update','reflection'],[qa.ui,'render','hud'],[n.device.queue,'submit','queue']])mark(...a)
 window.benchCost=async([warm,count])=>{
   const q=n.device.queue,timer=n.timer,arr=[]
   const keys={fwd:0,side:0}
   for(let i=0;i<warm;i++){qa.update(1/60,keys);if(i%3===2)await q.onSubmittedWorkDone()}
   await q.onSubmittedWorkDone()
   const start=timer.frames,t0=performance.now()
   for(let i=0;i<count;i++){
     for(const k in stats)stats[k]=0
     const t=performance.now()
     qa.update(1/60,keys)
     arr.push({cpu:performance.now()-t,...stats})
     if(i%3===2)await q.onSubmittedWorkDone()
   }
   await q.onSubmittedWorkDone()
   const elapsed=(performance.now()-t0)/count
   await new Promise(resolve=>setTimeout(resolve,50))
   const samples=(timer.samples??[]).filter(r=>r.frame>start)
   const result=qa.summary().draw
   return {arr,samples,elapsed,geo:result.geometric,draws:result.draws,tris:result.tris,bodies:g.people.all.length,resolution:[l.canvas.width,l.canvas.height]}
 }
}""")
a={}
for tag,key in [('lane','sakura'),('summit','summit')]:
    e('x=>pose([x])',key)
    row=e('x=>benchCost(x)',[72,132])
    assert row['resolution']==[1440,810]
    a[tag]=row
    (out/'cost.json').write_text(json.dumps(a,ensure_ascii=False),encoding='utf8')
    report(tag,round(row['elapsed'],2),row['draws'],row['tris'],{k:round(statistics.mean(v.get(k,0)for v in row['arr']),2)for k in row['arr'][-1]})
