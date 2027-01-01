"""Headless desktop input at the airborne / ready transition."""
from raid_live import *
def trial(file):
 results=[]
 with check(file,size=(1440,810),suffix='#audit-raid') as p:
    boot(p)
    for option in ['tap','held','pause','select']:
       if p.evaluate('rr.playing'):p.keyboard.press('Escape')
       p.evaluate("cmd('raid.start')")
       until(p,"rr.playing&&!st.loading",35)
       step(p,76,False)
       p.keyboard.press('Space');step(p,70,False)
       assert p.evaluate("rr.cover.held?.mode==='post'&&rr.traversal.available")
       p.keyboard.press('v');step(p,17,False)
       assert p.evaluate("st.traversal?.kind==='vault'&&st.traversal.lock")
       p.mouse.down(button='left')
       step(p,2,False)
       assert p.evaluate("st.stamp===0&&!st.queuedShot")
       if option=='tap':p.mouse.up(button='left')
       if option=='pause':
          p.keyboard.press('Escape');step(p,2,False)
          assert p.evaluate("rd.mode==='pause'")
          p.mouse.up(button='left')
          p.keyboard.press('Enter')
       if option=='select':
          p.keyboard.press('3');p.keyboard.press('r');step(p,1,False)
          assert p.evaluate("st.id==='02'&&st.reload<0&&st.swap<0")
          p.mouse.up(button='left')
       state=p.evaluate("""()=>{
         let unlocked=null,first=null,landing=null,previous=st.stamp
         for(let i=1;i<=95&&rr.playing;i++){
           go(1,{},false)
           if(!a.grounded&&landing===null)landing=-1
           if(a.grounded&&landing===-1)landing=i
           if(!st.traversal?.lock&&unlocked===null)unlocked=i
           if(st.stamp>previous){
             if(st.traversal?.lock||!st.weaponAligned||!st.trigger.ready||st.blocked)throw Error('unsafe firing tick')
             if(!first)first=i
             previous=st.stamp
             if(first&&first+8<i)break
           }
         }
         go(0,{},true)
         return {first,unlocked,landing,shots:st.stamp,weapon:st.id,status:rd.mode,post:st.cover?.mode,where:[a.x,a.y,a.z]}
       }""")
       state['kind']=option
       if option=='held':p.mouse.up(button='left')
       step(p,22,False)
       print(state,flush=True)
       assert state['status']=='play' and state['weapon']=='02' and state['landing']>0
       if option=='held':assert state['first']>=max(state['landing'],state['unlocked']) and state['shots']>1
       else:assert not state['first'] and not state['shots']
       assert p.evaluate("!st.held&&!st.queuedShot&&!st.fireIntent&&st.stamp==="+str(state['shots']))
       results.append(state)
    assert not p.evaluate('qa.look.native.errors')
 (out/'landing-input.json').write_text(json.dumps(results,indent=2),encoding='utf8')
if __name__=='__main__':trial(sys.argv[1] if len(sys.argv)>1 else release)
