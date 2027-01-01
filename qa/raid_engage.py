"""Real-time telemetry for an entire encounter, including breakage, reinforcements and the shutter.
Drive the same actions and keys at the fixed input boundary, using the stock RAF update path.
"""
from raid_cost import *
from raid_observe import LoadProbe
from statistics import median
def engage(file,tag):
 data=dict(file=file,sha256=hashlib.sha256((root/'dist'/file).read_bytes()).hexdigest(),idleGPU=readgpu())
 then=time.monotonic()
 with check(file,size=(1440,810),suffix='#audit-raid') as p:
    boot(p)
    data['bootSeconds']=time.monotonic()-then
    p.evaluate(script)
    p.evaluate((root/'qa/raid_route.js').read_text(encoding='utf8').replace('go(1,input)','window.harborStep(input)'))
    p.evaluate("bench09.run('brief',34,'real')")
    p.evaluate("""()=>{
      const gesture=window.trialGesture={}
      window.addEventListener('keydown',()=>gesture.begin=performance.now(),{capture:true,once:true})
      window.addEventListener('keydown',()=>gesture.end=performance.now(),{once:true})
      const base=performance.now()
      window.realOps=[]
      const raw=window.cmd
      window.cmd=k=>{realOps.push([k,performance.now(),g.clock]);return raw(k)}
      routeTest.theatre(true)
      bench09.measure()
      gesture.start=performance.now()
    }""")
    # Browser-dispatched keyboard event unlocks the normal sound graph.
    deploy(p)
    data['gesture']=p.evaluate("""()=>({...trialGesture,observed:performance.now(),cost:bench09.measured(),sfx:qa.sounds.raid(),fault:qa.sounds.fault})""")
    print('gesture',data['gesture'],flush=True)
    with LoadProbe() as probe:
       data['press']=p.evaluate("""async()=>{
         const raw=g.step,begin=g.clock,start=performance.now()
         let hits=0,completed=0
         const pass=()=>{
            if(rr.game.stage?.id==='shed'&&!completed)completed=rd.now
            return rd.now>32||completed&&rd.now>=completed+.53||rd.mode==='fail'
         }
         const f=new Proxy({},{get(o,k){return k==='done'?pass:undefined}})
         g.step=(dt,input,present)=>{
           if(st.loading||!rr.playing)return raw.call(g,dt,input,present)
           window.harborStep=action=>raw.call(g,dt,{fwd:0,side:0,...action},present)
           routeTest.frame()
         }
         try{await bench09.run('engage',2500,'real',f)}
         finally{g.step=raw}
         return {entry:trialGesture.end-trialGesture.begin,ops:realOps,begin,seconds:rd.now,
            elapsed:performance.now()-start,shots:st.stats.shots,hits:st.stats.hits,
            events:routeTest.hist,info:routeTest.info(),end:snap(),sfx:qa.sounds.raid(),fault:qa.sounds.fault,
            mode:rd.mode,completed}
       }""")
    data['system']=probe.rows
    data.update(p.evaluate('bench09.take()'))
    data['summary']=summarize(data)
    (out/(tag+'.json')).write_text(json.dumps(data,ensure_ascii=False),encoding='utf8')
    a=data['press']
    print('run',{k:a[k] for k in ('entry','elapsed','seconds','shots','hits','mode','completed','sfx')},flush=True)
    print('events',[(t,k,x)for t,k,x in a['events'] if k in ('down','barrel','rush','supply','stage')],flush=True)
    assert a['completed'] and not a['end']['err'] and not a['fault'] and a['sfx']['voiceCount']>0
if __name__=='__main__':engage(sys.argv[1],sys.argv[2])
