"""Play the production combat route with its own camera, capture samples and score."""
from raid_live import *
def take(file,tag,detail=False):
 d=out/'reels'/tag;d.mkdir(parents=True,exist_ok=True)
 with check(file,size=(1440,810),suffix='#audit-raid') as p:
    boot(p)
    p.evaluate((root/'qa/raid_route.js').read_text(encoding='utf8'))
    p.evaluate("""()=>{window.sfx=[]
    rr.onCue=(e,c)=>sfx.push([rd.now,'raid',e])
    st.onCue=(e,c)=>sfx.push([rd.now,'gun',e])
    }""")
    deploy(p)
    p.evaluate("routeTest.theatre(true)")
    previous=0;arr=[]
    targets=[64,103,128,175,217,239,272,320,368,453,557,615,664,706,767,828,885,944,969,1070,1282,1540,1630]
    if detail:targets=sorted(set(targets+list(range(237,273,3))+[311,359,482,741,953]))
    for n in targets:
      info=p.evaluate("""ticks=>{
        for(let i=0;i<ticks;i++){
           routeTest.frame()
           if(i>0&&i%6===0)go(0,{},true)
        }
        go(0,{},true)
        return {...routeTest.info(),played:snap().audio,armor:rr.health.last?.plated,broken:rr.health.last?.broken,kind:st.hitType}
      }""",n-previous)
      previous=n
      p.evaluate("qa.look.native.device.queue.onSubmittedWorkDone()")
      p.screenshot(path=d/(str(n).zfill(4)+'.jpg'),type='jpeg',quality=95)
      arr.append(info)
      print(n,round(info['t'],3),info['stage'],info.get('beat'),info.get('shots'),info.get('health'),info.get('kind'),info.get('broken'),flush=True)
      if info['mode']!='play':break
    data=p.evaluate("({events:routeTest.hist,sound:sfx,err:qa.look.native.errors,actual:snap()})")
    data['frames']=arr
    (d/'run.json').write_text(json.dumps(data,indent=1,ensure_ascii=False),encoding='utf8')
    assert not data['err'] and data['actual']['chapter']=='shed',str(data['events'][-6:])
if __name__=='__main__':take(sys.argv[1],sys.argv[2],'--detail' in sys.argv)
