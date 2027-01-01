"""Film the equipped weapons through normal slot inputs at both posts."""
from raid_drills import *
def film(p,tag,fast=False):
 folder=out/tag
 folder.mkdir(parents=True,exist_ok=True)
 boot(p)
 logs={}
 poses={}
 def shot_at(key,lens):
  p.evaluate("view=>{coach.watch(view);coach.watch(view)}",lens)
  shot(p,tag+'/'+key+'-'+lens,96)
  p.evaluate("coach.watch('play')")
 def sequence(k,ticks,lenses):
  elapsed=0
  chain=poses[k]=[]
  for i in ticks:
   while elapsed<i:
    if p.evaluate("st.loading"):until(p,'!st.loading',21)
    pose=p.evaluate("""()=>{
       go(1)
       const h=hero.pose
       return [h.base.y,h.chest.y,h.head.y,h.right.knee.y,h.left.knee.y,h.coverFit,st.swap,st.draw,+st.loading,st.id,st.forming]
    }""")
    chain.append(pose)
    elapsed+=1
   name=k+str(i).zfill(2)
   logs[name]=p.evaluate('()=>({...coach.info(),id:st.id,draw:st.draw,sw:st.swap,load:st.reload,hands:hero.pose.contacts?.map(h=>h.gap)})')
   if not fast:
    for lens in lenses:shot_at(name,lens)
  limits=[max(abs(a[j]-b[j]) for a,b in zip(chain,chain[1:])) for j in range(5)]
  print('motion',k,len(chain),[round(v,4) for v in limits],sum(q[8] for q in chain),flush=True)
  assert all(f[5] is not None and f[5]>.99 for f in chain),k
  if 'reload' not in k:
   assert any(abs(f[6]-.5)<.0001 for f in chain)
   assert limits[0]<.05 and limits[1]<.08 and limits[2]<.1,(k,limits)
 lens='standing'
 for j in [0,1]:
  drill(p,j)
  key(p,'Space',91)
  for n,(button,gun) in enumerate([('2','36'),('3','41'),('1','02')]):
   if n:turn_guard(p,58)
   mark=('l' if not j else 'h')+gun
   key(p,button,0)
   sequence(mark,[1,3,5,7,9,11,13,15,17,19,21,24,32,38,41,43,45,47,49,51,53,55,57,59,61,65,69],['guard' if not j else 'standing'])
   task(p,'go(21)')
   assertjs(p,"st.id==='"+gun+"'&&st.swap<0")
  task(p,'routeTest.ads(true);go(72);routeTest.fire(true);go(12);routeTest.fire(false);routeTest.ads(false);go(64)')
  key(p,'r',0)
  sequence(('l' if not j else 'h')+'reload',[1,6,11,15,18,23,28,35,42,47,51,56,61,66,70,76,80,84,88,92],['guard' if not j else 'waist'])
  task(p,'go(44)')
  assertjs(p,"!qa.look.native.errors.length")
 (folder/'skeleton.json').write_text(json.dumps(poses),encoding='utf8')
 (folder/'timeline.json').write_text(json.dumps(logs,ensure_ascii=False),encoding='utf8')
if __name__=='__main__':
 with check(sys.argv[1] if len(sys.argv)>1 else release,size=(818,804),suffix='#audit-raid') as p:
  film(p,sys.argv[2] if len(sys.argv)>2 else 'exchange','--fast' in sys.argv)
