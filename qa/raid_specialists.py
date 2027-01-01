"""Native in-game equipment review. The observer moves only between fixed ticks."""
from raid_live import *
view="""([i,offset,range,level,angle])=>{
 const m=rr.people[i],focus=m.chest.clone(),rot=m.yaw+offset,base=cam.clone()
 cam.position.set(focus.x+Math.sin(rot)*range,a.y+level,focus.z+Math.cos(rot)*range)
 cam.lookAt(focus.x,a.y+1.23,focus.z);cam.fov=angle
 cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
 qa.look.draw(g.city,hero,a,g.clock)
 cam.position.copy(base.position);cam.quaternion.copy(base.quaternion);cam.fov=base.fov
 cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
 return {time:rd.now,role:m.role,action:m.action,yaw:m.yaw,where:[m.x,m.z],kit:m.kit,phase:rr.squad.network.call?.phase}
}"""
def review(file,tag):
 folder=out/tag
 folder.mkdir(exist_ok=True,parents=True)
 with check(file,size=(1280,720),suffix='#audit-raid') as p:
    boot(p);deploy(p)
    p.evaluate("()=>{for(const id of ['raidUi','hud','shade'])document.getElementById(id).style.visibility='hidden'}")
    frames=[(90,'setup',0,.48,2.79,1.34,31),(126,'suppress',0,-.5,2.63,1.44,32),
      (178,'belt',0,.68,2.69,1.56,32),(232,'mid-belt',0,.74,2.63,1.44,32),(244,'reload',0,-.73,2.56,1.28,36),(253,'radio',2,.52,2.49,1.34,33),
      (269,'radio-back',2,2.05,2.36,1.43,33),(290,'flank',1,-.55,3.48,1.22,35)]
    prev=0;states={}
    for k,name,i,off,r,h,fov in frames:
       if prev<18:
         step(p,18,False);p.keyboard.press('Space');prev=18
       step(p,k-prev);prev=k
       data=p.evaluate(view,[i,off,r,h,fov])
       states[name]=data
       shot(p,tag+'/'+name)
       print(k,name,data['action'],data['phase'],flush=True)
    (folder/'review.json').write_text(json.dumps(states,ensure_ascii=False,indent=1),encoding='utf8')
if __name__=='__main__':review(sys.argv[1],sys.argv[2])
