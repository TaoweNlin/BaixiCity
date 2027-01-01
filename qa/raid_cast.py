"""Inspect the production hero and the exact four battle rigs on one quay.
This is an art inspection camera. It never runs during the playable raid."""
from raid_route import *
def lineup(p,base='cast',angles=True):
 p.evaluate("""async()=>{
 const inspect=[['u0w0n0','guard',-2.13],['u1w0n2','elite',-1],['u2w0n0','boss',1.04],['u2w1n0','elite',2.21]]
 const roster=inspect.map(([id,rank,lateral])=>({id,rank,x:a.x,y:a.y,z:a.z+lateral,yaw:-Math.PI/2-.057*lateral,slot:0,tactic:'sentry'}))
 await rr.rig.prime(roster)
 for(const r of roster)rr.squad.spawn(r,0)
 for(let i=0;i<22;i++)rr.rig.tick(1/60,rr.people,i/60)
 for(const id of ['raidUi','hud','shade'])document.getElementById(id).style.visibility='hidden'
 const subject=rr.people[2]
 window.turntable=(x,z,y,cx,cz,cy,fov,n=8)=>{
   cam.position.set(x,y,z);cam.lookAt(cx,cy,cz);cam.fov=fov
   cam.userData.blur=0;cam.userData.run=0
   cam.updateMatrixWorld(true);cam.updateProjectionMatrix()
   for(let i=0;i<n;i++)qa.look.draw(g.city,hero,a,g.clock)
 }
 window.groupPose=(firing=0,step=23)=>{
  for(const m of rr.people) m.aim=firing
  for(let i=0;i<step;i++)rr.rig.tick(1/60,rr.people,.66+i/60)
 }
 window.centred=(index,offset,angle,fov,lift=.96,slide=0)=>{
  const m=index===-1?a:rr.people[index],x=m.x,z=m.z+slide,y=m.y+lift
  turntable(x-offset*Math.cos(angle),z+offset*Math.sin(angle),y+.069,x,z,y,fov)
 }
 window.portrait=(angle=0)=>{
  turntable(a.x-3.63*Math.cos(angle),a.z+3.63*Math.sin(angle),a.y+1.18,a.x,a.z,a.y+.979,40.6)
 }
 portrait()
}""")
 print('roster',p.evaluate("""rr.people.map(m=>({citizen:m.citizen,role:m.rank,id:m.id,height:m.head.y-a.y,gun:rr.rig.inspect(m).rig.rifle?.id}))"""),flush=True)
 shot(p,base+'-same')
 if angles:
  for label,script in [
    ('eyes',"turntable(a.x-3.18,a.z+.14,a.y+1.528,a.x,a.z+.074,a.y+1.49,24.18)"),
    ('mask',"centred(2,1.56,.429,28.1,1.74)"),
    ('boss',"centred(2,2.63,.52,51,.989)"),
    ('guard',"centred(0,2,-.48,34,1.217)"),
    ('front',"groupPose(1);portrait(-.118)"),
    ('aim',"centred(2,2.06,.67,32,1.426)"),
   ]:
   p.evaluate('()=>{'+script+'}');shot(p,base+'-'+label)
 print('gpu',p.evaluate('qa.look.native.errors.slice(0,2)'),flush=True)
 assert p.evaluate("!qa.look.native.errors.length")
 p.evaluate("""()=>{for(const id of ['raidUi','hud','shade'])document.getElementById(id).style.visibility='';
   rr.rig.clear();rr.people.length=0;g.draw(1/60)}""")
if __name__=='__main__':
 with check(sys.argv[1] if len(sys.argv)>1 else preview,size=(1880,860),suffix='#audit-raid') as p:
  boot(p)
  lineup(p,sys.argv[2] if len(sys.argv)>2 else 'cast')

