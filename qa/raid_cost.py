"""Sample the same production update loop in a fresh offline GPU context.
The only additions are user timing counters, issued deterministically on RAF.
No scene toggles, input warps, fake actors, device overrides or quality changes.
"""
from raid_live import check,boot,until,root,deploy
from pathlib import Path
import time,sys,json,statistics,hashlib,subprocess,os
out=root/'output/raid10/perf';out.mkdir(parents=True,exist_ok=True)
script=r'''()=>{
 const {game:g,look,ui,keys}=qa,{hero:h,raid:r,tps:t,city:c}=g
 const now=()=>performance.now(), records=[], hooked=[], frames=[], long=[]
 let stack=null,bucket=null,calls=null,serial=0,steps=0
 const mark=(o,k,name)=>{
    if(!o||typeof o[k]!=='function')return
    const f=o[k]
    const intercept=function(...args){
       if(!bucket)return f.apply(this,args)
       if(name==='step')steps++
       const parent=stack,key=bucket,all=calls
       const layer={children:0}
       stack=layer
       const a=now()
       try{return f.apply(this,args)}
       finally{
          const n=now()-a
          if(parent)parent.children+=n
          key[name]=(key[name]||0)+n-layer.children
          all[name]=(all[name]||0)+1
          stack=parent
       }
    }
    try{o[k]=intercept;if(o[k]===intercept)hooked.push(name)}catch{}
 }
 const group=(o,tag,list)=>list.split(' ').forEach(k=>mark(o,k,tag?tag+'.'+k:k))
 group(g,'','step draw')
 group(r,'raid','before after draw command')
 group(r.game,'mission','accept flush abandon measure signal')
 group(r.rig,'rig','clear')
 group(t,'weapons','boot exit')
 group(t.props,'props','preload claim show')
 group(r.squad,'enemies','reset spawn')
 group(r.quay,'quay','reset gate')
 group(look.native.frame,'frame','reset')
 group(g.camera,'camera','read aim')
 group(g.people,'pedestrians','step animate')
 group(c,'city','update')
 group(g.world,'world','sync')
 group(c.district,'district','prepare')
 group(t,'weapons','step before after')
 group(h,'actor','update')
 group(h.stride,'stride','solve dress')
 group(h.stride?.motion?.motor,'motion','solve')
 group(h.rig,'skin','set')
 group(h.grip,'grip','solve')
 group(h.physical,'physical','solve')
 group(h.terrain,'terrain','solve update')
 group(h.rig.hairRig,'hair','update step solve')
 group(h.wardrobe.pieces,'wardrobe','update')
 group(g.fx,'motionFx','advance')
 group(r.arena,'arena','sync')
 group(r.cover,'cover','update')
 group(r.traversal,'travel','update')
 group(r.quay,'quay','tick')
 group(r.squad,'enemies','update')
 group(r.rig,'rig','tick animate pose act update flush')
 group(r.fields,'bullets','tick')
 group(r.feedback,'impact','finish')
 group(ui,'hud','render')
 group(look,'renderer','draw')
 group(look.native.streams,'stream','collect encode draw configure resources')
 group(look.native.streams.actor,'characters','prepare draw shadow')
 group(look.native.streams,'traversal','visitFrameFn')
 group(look.native.streams.materials,'materials','prepare')
 group(c.district,'district','update')
 group(c.ring,'ring','update')
 group(c.district?.flow,'traffic','update')
 group(g.world,'colliders','sync')
 group(r.rig,'foes','spawn prime')
 const create=[]
 const d=look.native.device
 for (const name of ['createRenderPipeline','createRenderPipelineAsync','createComputePipeline','createComputePipelineAsync','createShaderModule']){
    const orig=d[name]
    if(!orig)continue
    d[name]=function(opts){
      const t=now(),res=orig.apply(this,arguments)
      const item={name,time:t,dt:now()-t,label:opts.label||opts.vertex?.entryPoint,scene:r.state.mode,tick:qa.tick.tick}
      if(res?.then)res.then(()=>item.done=now()-t,()=>{})
      create.push(item)
      return res
    }
 }
 for(const name of ['createBuffer','createTexture','createBindGroup'])mark(d,name,'gpu.'+name)
 group(d.queue,'gpu','submit')
 group(look.native.assets,'assets','record submitted')
 group(look.native.timer,'timer','finish')
 group(look.native.frame,'frame','prepare')
 group(qa.sounds,'sound','frame enabled play')
 group(r,'raid','onMode')
 if(PerformanceObserver.supportedEntryTypes.includes('longtask'))new PerformanceObserver(list=>list.getEntries().forEach(v=>long.push([v.startTime,v.duration]))).observe({type:'longtask'})
 let stamp,previous
 const queue=look.native.device.queue
 const run=(label,count,mode='fixed',cmd=null)=>new Promise((resolve,reject)=>{
    let i=0,first=true,drops=0
    const cb=ts=>{
      try{
       const t0=now(),dt=first||!stamp?16.66666667:ts-stamp
       stamp=ts
       if(cmd&&cmd[i])cmd[i]()
       steps=0;stack=null;bucket={};calls={}
       const start=now()
       if(mode==='cpu')g.step(1/60,{fwd:0,side:0})
       else if(mode==='render')g.draw(1/60)
       else qa.update((mode==='real'?Math.min(100,dt):1000/60)*.001)
       const cpu=now()-start,trim=now()-t0
       const row={label,i,ts,dt,cpu,trim,steps,clock:g.clock,cost:bucket,calls,submit:look.native.frame.frameIndex,
        alive:r.people.filter(m=>m.alive).length,cover:t.state.cover?.state,shots:t.state.stats.shots,hp:r.health?.hp,
        state:r.state.mode,heap:performance.memory?.usedJSHeapSize}
       previous=row;bucket=null;calls=null;stack=null
       if(mode!=='cpu'&&i%11===0){
          const a=now()
          queue.onSubmittedWorkDone().then(()=>row.drain=now()-a)
          row.gpu=look.native.timer.snapshot()
       }
       if(!first)records.push(row)
       first=false
       if(++i>=count||cmd?.done?.()||r.state.mode==='fail'){resolve([label,r.state.mode,g.clock,t.state.stats.shots]);return}
       if(mode==='cpu'&&i%15)cb(ts+1000/60)
       else requestAnimationFrame(cb)
      }catch(e){reject(e)}
    }
    requestAnimationFrame(cb)
 })
 const take=()=>({records,hooked,long,create,meta:{opt:look.options,quality:look.quality,night:look.night,hw:navigator.hardwareConcurrency,
   pref:qa.pref,gpu:look.stats(),timings:look.native.timer.snapshot(),boot:qa.boot}})
 window.bench09={run,take,records,queue,hooked,
   measure(){stack=null;bucket={};calls={}},
   measured(){const res={cost:bucket,calls};bucket=null;calls=null;return res}}
}'''
def q(x,p):
 if not x:return None
 return round(sorted(x)[round((len(x)-1)*p)],3)
def summarize(d):
 out={}
 for label in dict.fromkeys(r['label'] for r in d['records']):
  g=[r for r in d['records'] if r['label']==label]
  def quant(k):return [q([o[k] for o in g if k in o],p) for p in [.5,.95,1]]
  steps=sum(r['steps'] for r in g)
  keys=set().union(*(r['cost'].keys() for r in g))
  times=sorted([(round(sum(r['cost'].get(k,0) for r in g)/len(g),3),k) for k in keys],reverse=True)
  cost={k:v for v,k in times}
  row=dict(n=len(g),cpu=quant('cpu'),raf=quant('dt'),steps=steps,above100=sum(r['dt']>100 for r in g),queue=quant('drain'),cost=cost)
  out[label]=row
  print(label,len(g),'CPU',row['cpu'],'RAF',row['raf'],'steps',steps,'drain',row['queue'],times[:7],flush=True)
 return out
def readgpu():
 try:return subprocess.check_output(['nvidia-smi','--query-gpu=name,utilization.gpu,memory.used,power.draw','--format=csv,noheader'],encoding='utf-8',creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0),timeout=3).strip()
 except Exception:return ''
def profile(file,tag):
 data=dict(file=file,sha256=hashlib.sha256((root/'dist'/file).read_bytes()).hexdigest(),idleGPU=readgpu())
 then=time.monotonic()
 with check(file,size=(1440,810),suffix='#audit-raid') as p:
    boot(p)
    data['bootSeconds']=time.monotonic()-then
    p.evaluate(script)
    print(data,p.evaluate('bench09.hooked'),flush=True)
    def run(label,count,mode='fixed'):
       print('phase',p.evaluate('a=>bench09.run(...a)',[label,count,mode]),flush=True)
    def dump():
       data.update(p.evaluate('bench09.take()'))
       (out/(tag+'.json')).write_text(json.dumps(data,ensure_ascii=False),encoding='utf8')
    run('brief',40)
    run('briefCpu',60,'cpu')
    dump()
    deploy(p)
    p.keyboard.press('Space')
    run('entry',52)
    run('covered',62)
    p.mouse.down(button='right')
    run('expose',37)
    p.mouse.down()
    run('burst',35)
    p.mouse.up();p.mouse.up(button='right')
    run('hide',29)
    run('stationaryRender',50,'render')
    run('combatCpu',100,'cpu')
    dump()
    run('live',72,'real')
    dump()
    data['summary']=summarize(data)
    (out/(tag+'.json')).write_text(json.dumps(data,ensure_ascii=False),encoding='utf8')
    print('end',data['meta']['timings'],flush=True)
if __name__=='__main__':profile(sys.argv[1],sys.argv[2])
