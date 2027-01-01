"""Real-input acceptance for trigger edges, ADS camera, support and high-wall controls."""
from raid_live import *
from raid_showcase import practice,gohome
from statistics import median
from hashlib import sha256
probes=r"""()=>{
 const sample=()=>{
   const t=st.trigger,gun=st.prop.root
   gun.updateWorldMatrix(true,false)
   const axis=eq.lens.axis.clone().set(0,0,1).transformDirection(gun.matrixWorld)
   return {id:st.id,shots:st.stats.shots,phase:t.phase,reason:t.reason,blocked:st.blocked,
      tick:st.clock,aim:st.aim,pending:t.pending,buffered:t.buffered,
      reload:st.reload,swap:st.swap,draw:st.draw,expose:st.cover?.exposure,wall:st.wallStop,ob:st.obstruction,out:st.outsideArc,target:st.distance,
      bore:axis.angleTo(eq.lens.axis)*180/Math.PI,ready:st.cover?.ready}
 }
 const run=n=>{const rows=[];for(let j=0;j<n;j++){go(1);rows.push(sample())}return rows}
 const align=i=>{
   const world=rr.practice.targets[i].center
   for(let j=0;j<30;j++){routeTest.reticle(world);go(1)}
 }
 const view=i=>{
   for(let j=0;j<3;j++)go(0,{},true)
   const target=rr.practice.targets[i].center.clone().project(cam)
   return {offset:[.5*innerWidth*target.x,-.5*innerHeight*target.y],
     phase:st.trigger.phase,style:document.querySelector('.tps-dot').dataset.phase,
     cover:st.cover?.state,side:st.cover?.side,sh:st.shoulder,
     blocked:st.blocked,shots:st.stats.shots,position:[a.x,a.z]}
 }
 const sole=()=>{
   const sk=hero.rig.skeleton,idx=sk.bones.findIndex(b=>b.name==='RightFoot')
   const point=hero.pose.base.clone(),seen=new Set(),markers=[]
   hero.root.traverseVisible(m=>{
      if(!m.isSkinnedMesh||m.skeleton!==sk||seen.has(m.geometry))return
      seen.add(m.geometry)
      const {position,skinIndex:j,skinWeight:w}=m.geometry.attributes
      if(!j||!w)return
      for(let i=0;i<j.count;i++){
         if(position.getY(i)>.143)continue
         for(let k=0;k<4;k++)if(j.getComponent(i,k)===idx&&w.getComponent(i,k)>.72){markers.push([m,i]);break}
      }
   })
   function read(){
      hero.root.updateMatrixWorld(true);sk.update()
      let y=Infinity
      const positions=markers.map(([mesh,index])=>{
         mesh.getVertexPosition(index,point).applyMatrix4(mesh.matrixWorld)
         y=Math.min(y,point.y)
         return point.toArray()
      })
      const ids=positions.map((p,i)=>p[1]<=y+.004?i:-1).filter(i=>i>=0)
      return {positions,ids,mm:1000*(y-a.y),base:[a.x,a.z],motion:hero.stride.motion.feet.map(f=>f.held)}
   }
   go(3)
   const one=read()
   go(1)
   const two=read()
   go(1)
   const three=read()
   const ids=one.ids.filter(i=>two.ids.includes(i))
   const displacement=ids.map(i=>Math.hypot(one.positions[i][0]-two.positions[i][0],one.positions[i][2]-two.positions[i][2])*1000)
   return {count:markers.length,ids:ids.length,displacement,clearance:[one.mm,two.mm,three.mm],
      support:[one.motion,two.motion,three.motion],base:1000*Math.hypot(one.base[0]-two.base[0],one.base[1]-two.base[1])}
 }
 window.inspect08={sample,run,align,view,sole}
}"""
def fromCenter(v):return math.hypot(*v['offset'])
def verify(p,log):
 boot(p)
 p.evaluate((root/'qa/raid_route.js').read_text('utf8'));p.evaluate(probes)
 def advance(n):p.evaluate('n=>go(n)',n)
 def view(i=1):return p.evaluate('inspect08.view',i)
 practice(p,0,102)
 for i in (1,0,2):
   p.evaluate("inspect08.align",i)
   before=view(i)
   p.mouse.down(button='right');advance(33)
   after=view(i);p.evaluate("inspect08.align",i)
   q0=view(i)
   p.keyboard.press('q');advance(53);q1=view(i)
   p.keyboard.press('q');advance(58)
   p.mouse.up(button='right');advance(80)
   rec=dict(index=i,initial=fromCenter(before),adsPx=fromCenter(after),shoulderPx=fromCenter(q1),initialQ=fromCenter(q0))
   print('aim',rec,flush=True);log['camera'].append(rec)
   assert rec['adsPx']<5 and rec['shoulderPx']<1 and not after['blocked']
 for ticks in (75,103,141):
   for i in (1,2,0):practice(p,i,4 if i else 90)
   p.keyboard.press('Space');advance(ticks);p.keyboard.press('e')
   r=p.evaluate('inspect08.sole()')
   r['medianMM']=median(r.pop('displacement'));r['rest']=ticks
   log['support'].append(r)
   print('foot',r,flush=True)
   assert r['ids']>=25 and r['medianMM']<20 and max(map(abs,r['clearance'][:2]))<4
   assert r['support'][0][0] and r['support'][1][0] and r['support'][2][1] and not r['support'][2][0]
 practice(p,1)
 p.keyboard.press('Space');advance(82)
 p.mouse.down(button='right')
 reveal=p.evaluate('inspect08.run',1);first=view()
 reveal+=p.evaluate('inspect08.run',59);left=view()
 p.keyboard.press('q');advance(48);other=view()
 p.mouse.down();advance(26);p.mouse.up();stop=view()
 p.keyboard.down('q');advance(13);intent=view();advance(10);p.keyboard.up('q')
 advance(104);right=view()
 r=dict(distance=math.dist(left['position'],other['position']),travel=math.dist(right['position'],left['position']),
    previewMoved=math.dist(left['position'],intent['position']),blocked=other['blocked'],fired=stop['shots']-left['shots'],
    phases=[x['phase'] for x in reveal],first=first,left=left,inside=other,arrive=right)
 log['shoulder']=r
 print('cover',r['distance'],r['travel'],r['fired'],[x['phase'] for x in [first,left,other,right]],flush=True)
 assert r['distance']<.001 and r['travel']>2.7 and r['previewMoved']<.001 and r['blocked'] and r['fired']==0
 assert left['side']==other['side'] and left['sh']!=other['sh'] and right['side']==-left['side']
 assert first['phase'] in ['wait','blocked'] and left['phase']==right['phase']=='ready' and other['phase']=='blocked'
 assert all(v['style']==v['phase'] for v in [first,left,other,right])
 p.mouse.up(button='right')
 gohome(p)
 def tap(mode):
    init=p.evaluate('inspect08.sample()')
    p.mouse.down();rows=p.evaluate('inspect08.run',1);p.mouse.up()
    rows+=p.evaluate('inspect08.run',30)
    first=next((i+1 for i,r in enumerate(rows) if r['shots']>init['shots']),None)
    n=rows[-1]['shots']-init['shots']
    id=init['id'];burst=3 if id=='08' else 1
    release=next((i+1 for i,v in enumerate(rows) if v['reload']<0 and v['swap']<0),None)
    r=dict(id=id,mode=mode,first=first,unlock=release,shots=n,buffered=rows[0]['buffered'],boreDeg=rows[first-1]['bore'] if first else None,entry=rows[0]['phase'])
    print('gun',r,flush=True);log['weapons'].append(r)
    if not first or n!=burst or r['boreDeg']>2.5:
       log['failure']=[init,*rows];print('edge failed',rows[:8],flush=True)
    assert first and n==burst and r['boreDeg']<=2.5
    if mode=='hip' and id=='02':assert first<=4
    if mode=='ads':assert first==1
    if mode.endswith('Late'):assert r['buffered'] and first>=release and first-release<=6
 def inspect():
    tap('hip');advance(115)
    p.mouse.down(button='right');advance(36);tap('ads');p.mouse.up(button='right');advance(112)
    p.keyboard.press('r');advance(p.evaluate('Math.ceil(st.weapon.cycle*60-.0001)')-5);tap('reloadLate')
 def switch(key,id):
    p.keyboard.press(key)
    p.evaluate("id=>{for(let i=0;i<48&&!st.loading&&st.id!==id;i++)go(1)}",id)
    until(p,'!st.loading',32)
    p.evaluate("()=>{for(let i=0;i<48&&st.swap>=0&&st.swap<.913;i++)go(1)}")
    assert p.evaluate('st.id')==id
    tap('swapLate');advance(92)
 practice(p,0,160);inspect()
 switch('2','36');inspect();switch('3','41');inspect();switch('1','02')
 gohome(p)
 p.evaluate("()=>{cmd('raid.slot.0');cmd('raid.weapon.08');cmd('raid.slot.1');cmd('raid.weapon.09')}")
 practice(p,0,160);inspect();switch('2','09');inspect();switch('1','08')
 assert not p.evaluate('qa.look.native.errors.length')
 assert len(log['weapons'])==20
if __name__=='__main__':
 file=sys.argv[1] if len(sys.argv)>1 else release
 suffix=sys.argv[2] if len(sys.argv)>2 else 'feel'
 log=dict(file=file,sha256=sha256((root/'dist'/file).read_bytes()).hexdigest(),camera=[],support=[],weapons=[],passed=False)
 try:
    with check(file,size=(1440,810),suffix='#audit-raid') as p:verify(p,log)
    log['passed']=True
 finally:(out/(suffix+'.json')).write_text(json.dumps(log,ensure_ascii=False,indent=1),encoding='utf8')