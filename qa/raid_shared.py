"""An uninterrupted open-world patrol, including free/aim/free and live mission transitions."""
from raid_live import *
dest=out/'shared'
dest.mkdir(exist_ok=True)
capture=r"""()=>{
 const compare={motor:null,n:0,report:[],problems:[]}
 const query=()=>{
   const p=hero.pose,o=hero.stride,rig=o.motion?.motor
   const c={mode:a.mode,world:!rr.active,armed:eq.active,drill:rd.practice?.index,active:o.active,root:[a.x,a.y,a.z],speed:a.speed,
      upper:!!p.articulated,grip:p.humanTask?.lock??[0,0],load:hero.driver.stanceLoad,
      phase:hero.driver.stance?.phase,hips:p.base.toArray(),angles:p.hipsQ.toArray(),
      knees:[p.right.knee.y,p.left.knee.y],stance:p.right.ankle.distanceTo(p.left.ankle),
      touch:o.motion?.feet.map(f=>[f.held,f.gap]),arms:p.contacts.map(c=>c.centre.toArray()),fov:cam.fov,
      solver:rig?.rig.dims,cloth:o.cloth?.backend,clothPoints:o.cloth?.points,clothEdges:o.cloth?.edges,rootFrame:hero.root.position.toArray(),actor:hero.outfit}
   if(!o.active||!p.articulated||!rig?.rig)compare.problems.push({time:compare.n,...c})
   if(!compare.motor&&rig)compare.motor=rig
   c.same=rig===compare.motor
   return c
 }
 compare.clip=(n,input,label)=>{
    const data=[]
    for(let i=0;i<n;i++){go(1,input??undefined,false);compare.n++;data.push(query())}
    compare.report.push({label,data})
    return data.at(-1)
 }
 window.shared=compare
}"""
def run(p):
 boot(p)
 p.evaluate("cmd('raid.city')")
 until(p,"!rr.active&&!eq.active",34)
 step(p,54,False)
 p.evaluate(capture)
 def take(name,n,inp=None,shot=True):
    row=p.evaluate("([n,u,l])=>shared.clip(n,u,l)",[n,inp,name])
    if shot:
       p.evaluate("()=>{go(0,{},true);go(0,{},true);go(0,{},true)}")
       p.evaluate("qa.look.native.device.queue.onSubmittedWorkDone()")
       p.screenshot(path=dest/(name+'.jpg'),quality=94,type="jpeg",timeout=25000)
    print(name,row.get('mode'),row.get('active'),row.get('same'),row.get('armed'),row.get('solver'),round(row['stance'],4),round(row['speed'],2),flush=True)
    return row
 idle=take('idle',24)
 take('walk',38,dict(fwd=1,creep=True))
 take('settle',64,{},False)
 p.keyboard.press('Backquote')
 step(p,1,False)
 until(p,'eq.active&&!st.loading',28)
 armed=take('ready',85)
 p.mouse.down(button='right')
 take('aim',38)
 take('guard',28,dict(side=1))
 take('back',31,dict(side=-1))
 p.mouse.up(button='right')
 take('hold',54,{})
 p.keyboard.press('Backquote')
 coast=take('free',42)
 take('start',10,dict(fwd=1),False)
 take('run',48,dict(fwd=1))
 take('sprint',36,dict(fwd=1,sprint=True))
 take('vault',1,dict(fwd=1,sprint=True,jump=True),False)
 take('jump',13,dict(fwd=1,sprint=True))
 take('down',40,dict(fwd=1),False)
 take('stop',61,{})
 data=p.evaluate("()=>({report:shared.report,problems:shared.problems,errors:qa.look.native.errors})")
 (dest/'movement.json').write_text(json.dumps(data,ensure_ascii=False),encoding='utf8')
 assert not data['problems'] and not data['errors'],str(data['problems'][:1])[:400]
 rows=[r for c in data['report'] for r in c['data']]
 assert idle['same'] and not idle['armed'] and armed['armed'] and not coast['armed']
 assert all(r['same'] and r['solver']==50 for r in rows)
 assert {'idle','walk','run','sprint','jump'}<={r['mode'] for r in rows}
 assert armed['stance']>idle['stance']+.08
 print('verified',len(rows),'cloth',sorted(set((r.get('cloth'),r.get('clothPoints'),r.get('clothEdges')) for r in rows),key=str),flush=True)
if __name__=='__main__':
 with check(sys.argv[1] if len(sys.argv)>1 else release,size=(1440,810),suffix='#audit-raid') as p:run(p)