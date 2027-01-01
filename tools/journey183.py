"""Exercise real walking across lit joints and doorways at the same fixed tick.
Only game controls and the normal draw path are used after each initial pose."""
import math
rows=[]
e("""()=>{window.zoneProbe=()=>{
 let f=n.frame, b=f.regions.status()
 const log=qa.summary().draw.lights.localShadows
 return {eye:c.position.toArray(),facing:g.a.yaw,location:g.location,area:b.dominant,inside:b.indoor,
        actor:[g.a.x,g.a.y,g.a.z],shadow:log, time:g.clock,history:f.history,
        errors:n.errors.length}
}}""")
def drive(id,where,grade,count,run=False):
    e("async a=>{l.switchTime(a[1]); await pose(a[0]);await ease(7)}",[where,grade])
    path=[]
    for i in range(count):
        row=e("""async a=>{
          qa.advance(2,{fwd:1,side:0,sprint:a[1]},true)
          await n.device.queue.onSubmittedWorkDone()
          return zoneProbe()
        }""",[i,run])
        assert row['errors']==0
        path.append(row)
        if os.environ.get('BXCLIP')in (id,'*') or i in (0,count//4,count//2,count*3//4,count-1):
            e("()=>hud(false)")
            p.screenshot(path=out/(id+'-%03d.jpg'%i),type='jpeg',quality=96,timeout=30000)
    result={'name':id,'path':path,'areas':list(dict.fromkeys(item['area']for item in path))}
    result['maxShift']=max(abs(a['inside']-b['inside']) for a,b in zip(path,path[1:]))
    result['worstCamera']=max(math.dist(a['eye'],b['eye']) for a,b in zip(path,path[1:]))
    result['lead']=sum(bool(item['shadow'].get('leadLamps')) for item in path)
    result['mainStreetLights']=max(item['shadow']['road']for item in path)
    result['headlights']=max(item['shadow']['headlamps']for item in path)
    if id in ('store','cross','door'):
        assert result['areas'][0]=='xinghua' and result['areas'][-1]=='bookshop'
        assert result['maxShift']<.14 and result['worstCamera']<.45
    if id in ('store','night','lane'):
        assert result['lead']>=count*.55
    rows.append(result)
    (out/'path.json').write_text(json.dumps(rows,ensure_ascii=False),encoding='utf8')
    show([{k:v for k,v in result.items() if k!='path'},path[0]['actor'],path[-1]['actor']])
    e("()=>hud(true)")
for name in os.environ.get('BXROUTE','cross,night,store').split(','):
    if name=='day':drive('day',[441.274,-32.56,3.12,.01,.219,4.17],False,100)
    if name=='cross':drive('cross',[441.92,-43.01,math.pi*.5,.01,.14,3.31],False,113)
    if name=='night':drive('night',[441.15,-39.57,math.pi,.01,.379,4.37],1,105)
    if name=='store':drive('store',[441.62,-42.97,math.pi*.5,.01,.145,3.46],1,103)
    if name=='lane':drive('lane',[442.512,-57.819,-1.577,0,.228,4.15],1,95,True)
    if name=='door':drive('door',[454.51,-52.77,.0,.0,.15,3.8],2,112)
