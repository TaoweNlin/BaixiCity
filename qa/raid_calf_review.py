"""True skinned rings of both shins at the moving drill, at production draw time."""
from raid_drills import *
def run(p,tag):
 folder=out/tag
 folder.mkdir(exist_ok=True,parents=True)
 boot(p);step(p,50);drill(p,0)
 p.evaluate((root/'qa/raid_cover_lens.js').read_text(encoding='utf8').replace("  qa.look.draw", "  window.lensMatrix=cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse);qa.look.draw").replace("     side:[", "     close:[3.22,-1.83,1.37,.337,10.56],shin:[-.15,-2.35,.32,.34,15],side:["))
 key(p,'Space',82);key(p,'F8',6);key(p,'F8',3)
 task(p,'routeTest.ads(true);go(42);for(let i=0;i<16;i++){routeTest.reticle(rr.practice.targets[1].center);go(1)};routeTest.fire(true);go(6);routeTest.fire(false);go(2);routeTest.ads(false);go(42);routeTest.fire(true);go(28);routeTest.fire(false);go(2)')
 step(p,35,False)
 p.evaluate("""()=>{
    window.projectShin=()=>{
      const pt=hero.pose.head.clone(),obj={state:coach.info(),legs:[]}
      hero.root.updateMatrixWorld(true)
      hero.root.traverseVisible(m=>{
        if(m.name!=='relay.Q07.paint'||m.geometry.attributes.position.count!==5680)return
        const pose=hero.pose,r=obj.legs.length,attr=m.geometry.attributes
        const chain=r?pose.left:pose.right,q=pose.frames['shin'+(r?'L':'R')].clone().invert()
        const view=lensMatrix.clone().multiply(m.matrixWorld)
        m.skeleton.update()
        const rows=[],v=pt.clone(),round=n=>Math.round(n*1000)*.001
        for(let i=0;i<attr.position.count;i+=40){
          const y=attr.position.getY(i)
          if(y<.121||y>.737)continue
          const row=[],bones={}
          for(let l=0;l<4;l++){
            const b=attr.skinIndex.getComponent(i,l),w=attr.skinWeight.getComponent(i,l)
            if(w>0)bones[m.skeleton.bones[b].name]=Math.round(w*255)
          }
          for(let j=0;j<40;j++){
           m.getVertexPosition(i+j,pt)
           v.copy(pt).sub(chain.knee).applyQuaternion(q).multiplyScalar(1000)
           pt.applyMatrix4(view)
           row.push([round((1+pt.x)*672),round((1-pt.y)*378),...v.toArray().map(round)])
          }
          rows.push([round(y*1000),bones,row])
        }
        obj.legs.push({rows,weights:[...m.morphTargetInfluences]})
      })
      return obj
    }
 }""")
 task(p,"go(32,{side:1})")
 for i in range(34,65,2):
  task(p,"go(2,{side:1})")
  for view in ['opposite','close','shin'] if i in (38,44,48,52,58) else ['close']:
   p.evaluate("v=>{coach.watch(v);coach.watch(v)}",view)
   if view=='opposite':
     data=p.evaluate("projectShin()")
     (folder/('ring-%02d.json'%i)).write_text(json.dumps(data),encoding='utf8')
     print(i,data['state']['r'],data['state']['kneeR'],flush=True)
   shot(p,tag+('/%02d-'%i)+view,97)
  p.evaluate("coach.watch('play')")
 assertjs(p,"!qa.look.native.errors.length")
if __name__=='__main__':
 with check(sys.argv[1] if len(sys.argv)>1 else release,size=(1344,756),suffix='#audit-raid-persist') as p:run(p,sys.argv[2] if len(sys.argv)>2 else 'calf')