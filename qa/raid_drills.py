"""Production drill stations, with the same code path as the campaign."""
from raid_cover_review import *
def drill(p,index):
 key(p,'F7',0)
 until(p,"rd.mode==='play'&&rd.practice?.index==="+str(index)+"&&!st.loading",26)
 step(p,82,False);prepare(p)
def examine(p,tag='lab',fast=False):
 data={}
 def note(id,*views):
  if not views:views=['play']
  d=p.evaluate('''()=>({...coach.info(),candidate:rr.cover.near?.box?.id,
    offer:rr.cover.offer?.kind,aim:st.aim,hit:rd.practice?.hits,bulls:rd.practice?.bulls,fire:st.fire,
    msg:rd.message?.text,blocked:st.obstruction,lab:rd.practice?.index})''')
  data[id]=d
  print(id, ' '.join(str(d.get(k,'-')) for k in ['held','state','port','side','ready','shots','hit','offer','blocked','msg']),flush=True)
  if not fast:
   for k in views:
    p.evaluate("k=>{for(let i=0;i<3;i++)coach.watch(k)}",k)
    shot(p,tag+'-'+id+'-'+k)
   p.evaluate('coach.watch("play")')
 def control(src):task(p,src)
 def aim(v=True):control("routeTest.ads("+str(v).lower()+");go(42)")
 def fire(n=14):control("routeTest.fire(true);go("+str(n)+");routeTest.fire(false);go(2)")
 def duck():key(p,'Space',82)
 drill(p,0);note('00near')
 duck();note('01low','play','side','opposite')
 key(p,'F8',6);note('02probe');key(p,'F8',3)
 aim();control('for(let i=0;i<16;i++){routeTest.reticle(rr.practice.targets[1].center);go(1)}')
 fire(6);note('03over','play','opposite');aim(False)
 fire(28);note('04blind','side','play');step(p,35,False)
 control('go(48,{side:1})');note('05along','opposite')
 control('go(57,{side:1});go(31)');note('06stop','opposite','play')
 aim();fire();note('07edge','opposite','back','play')
 aim(False);key(p,'e',19);note('08arc','deck')
 step(p,55,False);note('09turn','play','back')
 drill(p,1);duck();note('10high','play','side','back')
 aim();fire();note('11left','play','side')
 cross_edge(p,27);note('12switch','back')
 step(p,98,False);fire();note('13right','play','opposite')
 aim(False);fire(32);note('14blind','play','opposite');step(p,44,False)
 key(p,'e',77);note('15corner','play','deck')
 control('go(24,{side:1,sprint:true})');note('16break')
 drill(p,2);duck();note('17pair','play','side')
 control('go(66,{side:-1});go(22)');note('18case','play','back')
 key(p,'e',79);note('19corner')
 drill(p,0);duck()
 key(p,'e',47);note('20transfer','play','deck')
 step(p,177,False);note('21reach','play','side')
 key(p,'Escape');save(p,tag+'-pause')
 assertjs(p,"rd.mode==='pause'")
 task(p,"cmd('raid.brief')")
 until(p,"rd.mode==='brief'&&rd.ready",24)
 step(p,36,False);save(p,tag+'-return')
 assertjs(p,"!rd.practice&&!rr.game.run")
 (out/(tag+'-data.json')).write_text(json.dumps(data,ensure_ascii=False,indent=1),encoding='utf8')
 # All observations come from the same input sequence and mission map.
 assert data['01low']['low'] and data['01low']['head'][1] < 1
 assert data['03over']['ready'] and data['03over']['port']=='top' and data['03over']['hit']>0
 assert data['04blind']['shots']>data['03over']['shots'] and data['04blind']['head'][1]<1
 assert data['05along']['moving']>.4 and data['06stop']['moving']<.1
 assert data['06stop']['offer']=='corner' and data['07edge']['port']=='side'
 assert data['07edge']['head'][1]<1.12 and data['07edge']['ready']
 assert data['08arc']['controller']=='corner' and data['09turn']['controller']=='post'
 for k,side in [('11left',-1),('13right',1)]:
  assert data[k]['ready'] and not data[k]['bl'] and data[k]['side']==side
 assert data['12switch']['shots']==data['11left']['shots']
 assert data['14blind']['shots']>data['13right']['shots'] and not data['16break'].get('held')
 for src,dst in [('06stop','09turn'),('13right','15corner'),('18case','19corner')]:
  assert abs(math.cos(data[src]['yaw']-data[dst]['yaw']))<.04
 assert data['20transfer']['controller']=='rush' and data['21reach']['controller']=='post'
 assert data['21reach']['held']!=data['01low']['held']
 assertjs(p,"!qa.look.native.errors.length")
 return data
if __name__=='__main__':
 with check(sys.argv[1] if len(sys.argv)>1 else preview,size=(1344,756),suffix='#audit-raid-persist') as p:
  boot(p);step(p,50);shot(p,'workshop')
  examine(p,sys.argv[2] if len(sys.argv)>2 else 'lab')
