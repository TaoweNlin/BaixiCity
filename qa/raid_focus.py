"""Inspect a live input manoeuvre in TPS and two static observer angles."""
from raid_paths import *
observe="""([u,n,k,y,f])=>{
 const camera=cam.clone(),vis=hero.root.visible,yaw=a.yaw,nx=Math.sin(yaw),nz=Math.cos(yaw)
 hero.root.visible=true
 const floor=a.y-(st.traversal?.lift||0)
 cam.position.set(a.x-u*nz+n*nx,floor+k,a.z+u*nx+n*nz)
 cam.lookAt(a.x,floor+y,a.z)
 cam.fov=f;cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
 for(const id of ['hud','raidUi','shade'])document.getElementById(id).style.visibility='hidden'
 qa.look.draw(g.city,hero,a,g.clock)
 cam.position.copy(camera.position);cam.quaternion.copy(camera.quaternion);cam.fov=camera.fov
 cam.updateProjectionMatrix();cam.updateMatrixWorld(true);hero.root.visible=vis
}"""
def shots(p,tag,op,limit=600):
 folder=out/tag;folder.mkdir(exist_ok=True,parents=True)
 init(p,'center' if op.startswith('slide') else 'right')
 if op=='slide-ready':
   step(p,78);op='slide'
 seen=False;end=0;results=[]
 views={'shoulder':[-1.18,-3.48,3.35,1.17,37],'side':[-3.82,-.95,1.42,1.19,38]}
 if op=='evade':views={'side':[3.18,.94,1.54,1,41]}
 for i in range(0,limit,6):
   state=p.evaluate(stepper,[6,True])
   if state['mode']!='play':break
   if state.get('motion')==op:seen=True
   if not seen:continue
   marker=str(state['tick']).zfill(4)
   shot(p,tag+'/'+marker+'-tps')
   results.append(p.evaluate("()=>({...playTest.summary(),lens:cam.position,travel:st.traversal,field:cam.fov})"))
   for name,pose in views.items():
      p.evaluate(observe,pose);shot(p,tag+'/'+marker+'-'+name)
   p.evaluate("()=>{for(const id of ['hud','raidUi','shade'])document.getElementById(id).style.visibility=''}")
   if state.get('motion')!=op:
      end+=1
      if end>=2:break
 (folder/'states.json').write_text(json.dumps(results,ensure_ascii=False,indent=1),encoding='utf8')
 assert seen,op
if __name__=='__main__':
 with check(sys.argv[1],size=(1280,720),suffix='#audit-raid') as p:
   boot(p)
   for op in sys.argv[3:] or ['vault']:shots(p,sys.argv[2]+'-'+op,op)
