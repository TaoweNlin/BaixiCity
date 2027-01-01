# Real browser presentation intervals. Use the normal UI, camera and tick path.
# Hand the camera the same array of mouse deltas in every version.
import math,statistics
def stats(x):
 v=sorted(x)
 return [round(statistics.fmean(v),3),round(statistics.median(v),3),round(v[math.ceil(.95*len(v))-1],3),round(v[-1],3)] if v else None
e('v=>window.BX_PROBE=v',bool(os.environ.get('BX_PROBE')))
e("""()=>{
 const meter={},realOrbit=qa.keys.orbit
 const builds=[],demand=d.cells.approach.demand
 const spikes=[]
 const watch=(o,k,desc)=>{
   const fn=o[k]
   o[k]=function(a,b,...rest){
     const t=performance.now()
     const result=fn.call(this,a,b,...rest)
     const ms=performance.now()-t
     if(ms>.64)spikes.push([n.timer.frames,k,+ms.toFixed(3),desc(a,b)])
     return result
   }
 }
 if(window.BX_PROBE){
   watch(n.streams,'resources',g=>[g.id,g.name,g.attributes.position.count,g.index?.count])
   watch(n.streams,'register',o=>[o.geometry.id,o.name,o.parent?.name,o.parent?.parent?.name,o.count])
   watch(n.streams.materials,'resolve',(o,m)=>[o.geometry.id,o.name,o.parent?.name,m?.name])
   watch(n.streams,'visitFrameFn',()=>null)
 }
 d.cells.approach.demand=function(cell,level){
   const t=performance.now(),val=demand.call(this,cell,level)
   builds.push({id:cell.id,x:cell.x,z:cell.z,level,frame:n.timer.frames,wall:performance.now()-t})
   return val
 }
 const tap=(o,k,name)=>{
   if(!o||typeof o[k]!=='function')return
   const fn=o[k]
   o[k]=function(...args){
    const t=performance.now()
    const result=fn.apply(this,args)
    meter[name]=(meter[name]||0)+(performance.now()-t)
    return result
   }
 }
 for(const a of [[g,'step','step'],[g.camera,'aim','cam'],[g.people,'step','crowd'],[g.people,'animate','pose'],[g.city,'update','city'],[d.flow,'update','traffic'],[g,'draw','draw'],[l,'draw','render'],[d,'prepare','prepare'],[d.cells,'prepare','cells'],[d.cells,'activate','load'],[d.metro,'update','metro'],[n.frame,'prepare','frame'],[n.streams,'collect','collect'],[n.streams,'visitFrameFn','walkList'],[n.frame.localLight,'update','updateLights'],[n.frame.localLight?.local,'update','projectors'],[n.frame.localLight?.local?.casters,'collect','occluders'],[n.streams,'draw','groups'],[n.streams.actor,'prepare','bones'],[n.assets,'update','pages'],[n.assets,'begin','assetScan'],[n.probe,'update','gi'],[qa.ui,'render','ui'],[n.device.queue,'submit','submit']]) tap(...a)
 window.motionTrial=async(mode)=>{
   const queue=n.device.queue,timer=n.timer
   const raf=()=>new Promise(r=>requestAnimationFrame(r))
   const rows=[],live=mode==='live',steps=(mode==='idle'?45:mode==='live'?112:mode==='flick'?80:128)
   builds.length=0;spikes.length=0
   let dx=0,dy=0
   qa.keys.orbit=dt=>({dx,dy,dz:0,manual:!!(dx||dy)})
   const first=timer.frames
   await queue.onSubmittedWorkDone()
   let prev=performance.now(),lastRAF=await raf(),last=performance.now(),cpu=0,prevStats=null
   const start=last
   for(let i=0;i<=steps;i++){
      const scroll=await raf()
      const now=performance.now(),gap=now-last,frameGap=scroll-lastRAF
      if(rows.length){rows.at(-1).interval=gap;rows.at(-1).raf=frameGap;rows.at(-1).between=gap-cpu}
      last=now;lastRAF=scroll
      if(i===steps)break
      const k=i/steps
      dx=mode==='orbit'?Math.PI*2/steps:
         mode==='strafe'?Math.cos(4*Math.PI*k)*.056:
         mode==='flick'?(i%10<3?(i%20<10?1:-1)*Math.PI/3:0):
         live?(i<28?.077:i<68?-.097:i<96?.089:0):0
      dy=mode==='orbit'?.003*Math.cos(2*Math.PI*k):live?.006*Math.sin(.077*i):0
      const run=mode==='strafe'||live&&i<94
      const input={side:0,fwd:run?1:0,sprint:!!run}
      const dt=live?Math.min(.1,Math.max((scroll-prev)*.001,.001)):1/30
      prev=scroll
      for(const key in meter)meter[key]=0
      const t0=performance.now(),before=qa.tick.tick,prior=n.streams.changedPackets
      qa.update(dt,input)
      cpu=performance.now()-t0
      const b=n.streams.metric||{}
      rows.push({...meter,i,dt:dt*1000,cpu,tick:qa.tick.tick-before,idx:timer.frames,yaw:g.camera.view.yaw,pitch:g.camera.view.pitch,
        x:g.a.x,z:g.a.z,cx:c.position.x,cz:c.position.z,queued:d.cells.stats.queued,visible:g.people.visual.length,
        nodes:b.objects,jobs:b.jobs,active:b.active,characters:b.characters,reused:b.reusedStatic,bundles:n.streams.changedPackets-prior,
        calls:n.streams.groups.length,tiles:n.assets.sent,process:n.assets.completed, 
        near:g.people.nearby.length,hero:g.hero.root.position.toArray(),history:n.frame.history,
        size:n.streams.batchCount,entries:n.streams.entries.size,geometry:n.streams.geo.size,
        held:g.people.visual.filter(a=>a.model?.root?.visible).length,projected:n.streams.actor.stats().geometries,
        added:n.streams.added?.length,blocks:n.streams.bundles.get('opaque0')?.commands.length,
        ref:b.modelRows,dyn:n.streams.actor.stats().memoryBytes,
        frameEpoch:n.streams.bundleEpoch,swapped:n.streams.actor.stats().staticBytes})
   }
   const ms=performance.now()-start
   await queue.onSubmittedWorkDone()
   await new Promise(r=>setTimeout(r,36))
   qa.keys.orbit=realOrbit
   const samples=(timer.samples||[]).filter(r=>r.frame>first)
   const gpuByFrame=new Map(samples.map(r=>[r.frame,r]))
   for(const r of rows)r.gpu=gpuByFrame.get(r.idx)?.total
   const stats=qa.summary().draw
   const streams=n.streams,load={frozen:0,frozenNow:0,entry:0,frozenEntries:0,onscreen:streams.objects.length,pipeline:{}}
   for(const row of streams.entries.values()){
     if(row.last!==streams.serial)continue
     if(row.frozen){load.frozen++;if(row.object.parent?.afSurvey)load.frozenNow++; if(row.primary?.geo?.entry)load.frozenEntries++}
     if(row.primary?.geo?.entry)load.entry++
     let kind=row.object.parent?.userData?.afStationary?'batch':row.object.parent?.name
     load.pipeline[kind]=(load.pipeline[kind]||0)+1
   }
   load.main=Object.entries(load.pipeline).sort((a,b)=>b[1]-a[1]).slice(0,10);delete load.pipeline
   return {mode,steps,ms,rows,builds,load,spikes,trafficWarm:qa.warm?.find(m=>m.id==='traffic.buffers'),fitting:qa.citizens?.status?.()?.fitting,gpu:samples,person:[g.a.x,g.a.z],resolution:[l.canvas.width,l.canvas.height],active:stats.actor,errors:n.errors,grade:stats.quality,geo:stats.geometric,targetsMiB:stats.targetsMiB,texturesMiB:stats.texturesMiB}
 }
}""")
all_runs={}
for name in os.environ.get('BXPATHS','idle,orbit,strafe,live,flick').split(','):
 if name in ['strafe','live','flick']:
    e("async()=>{await pose([442.512,-57.819,-1.577,0,.062,4.15])}")
 if name=='idle':e("async()=>{await walk(42,{},1,3)}")
 r=e('s=>motionTrial(s)',name)
 assert not r['errors'] and r['grade']=='high', r['errors']
 rows=r['rows']
 r['summary']={key:stats([row[key]for row in rows if isinstance(row.get(key),(float,int))])for key in set().union(*(row for row in rows))}
 s=r['summary']
 r['over50']=sum(row['interval']>50 for row in rows)
 r['over80']=sum(row['interval']>80 for row in rows)
 all_runs[name]=r
 (out/'turns.json').write_text(json.dumps(all_runs,ensure_ascii=False),encoding='utf8')
 report(name,r['resolution'],round(1000*r['steps']/r['ms'],1),'Hz',r['over50'],'>50ms',r['over80'],'>80ms',*[k+'='+str(s.get(k))for k in ['interval','cpu','gpu']])
 report('costs',*[k+'='+str(s[k][0])for k in ['step','draw','pose','collect','render','prepare','pages','groups','ui','walkList','updateLights','projectors','occluders']if s.get(k)])
 if name in ('orbit','strafe'):shot('held-'+name,ui=False,jpg=False);e('()=>hud(true)')
