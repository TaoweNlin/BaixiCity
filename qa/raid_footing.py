"""Actual character mesh against the raid deck. World units are millimetres."""
from raid_drills import *
def report_feet(p,label):
 boot(p);drill(p,0);key(p,'Space',82)
 p.evaluate("""()=>{
   const cache=[]
   hero.root.traverseVisible(m=>{
     if(!m.isSkinnedMesh||!m.name.includes('paint'))return
     const bone=m.skeleton.bones.map(b=>b.name)
     const a=m.geometry.attributes
     const mask=[]
     for(let j=0;j<a.position.count;j++){
        const name=bone[a.skinIndex.getX(j)]
        if(/Foot|LowerLeg|KneeVolume|UpperLeg/.test(name)&&a.position.getY(j)<.676)mask.push([j,name.startsWith('Right')?0:1,name.endsWith('Foot')])
     }
     if(mask.length)cache.push({m,mask})
   })
   const pt=hero.pose.chest.clone(),mm=h=>Math.round(h*10000)*.1
   window.actualFeet=()=>{
     hero.root.updateMatrixWorld(true)
     const shapes=[{},{},{}],boot=[Infinity,Infinity],knee=[Infinity,Infinity],tip=[Infinity,Infinity],heel=[Infinity,Infinity]
     for(const {m,mask} of cache){
       m.skeleton.update()
       for(const [j,side,shoe] of mask){
         m.getVertexPosition(j,pt)
         pt.applyMatrix4(m.matrixWorld)
         const h=pt.y-a.y
         if(shoe){
           boot[side]=Math.min(boot[side],h)
           const dst=m.geometry.attributes.position.getZ(j)>.054?tip:heel
           dst[side]=Math.min(dst[side],h)
         }else if(m.geometry.attributes.position.getY(j)>.413)knee[side]=Math.min(knee[side],h)
       }
     }
     const ledge=st.cover
     const angle=[hero.pose.right,hero.pose.left].map(k=>+k.pitch.toFixed(2))
     const joint=[hero.pose.right.knee.y,hero.pose.left.knee.y].map(mm)
     return {y:a.y,root:hero.root.position.y,box:ledge?.box?.y,boot:boot.map(mm),heel:heel.map(mm),tip:tip.map(mm),knee:knee.map(mm),joint,angle,side:ledge?.facing,phase:ledge?.state,x:a.x,z:a.z}
   }
 }""")
 data=[]
 def take(name,count,slide=0):
  for i in range(count):
    o=p.evaluate("s=>{go(1,{side:s});return actualFeet()}",slide)
    data.append(dict(label=name,i=i+1,**o))
 take('start',6)
 turn_guard(p,0);take('pivot',61)
 turn_guard(p,0);take('other',60)
 take('along',85,1);take('rest',45)
 task(p,'routeTest.ads(true)');take('edge',53)
 task(p,'routeTest.ads(false)');take('hide',48)
 drill(p,1);key(p,'Space',83)
 take('tall',6);turn_guard(p,0);take('high',50)
 task(p,'routeTest.ads(true)');take('aim',75)
 cross_edge(p,0);take('across',120)
 (out/(label+'-plants.json')).write_text(json.dumps(data),encoding='utf8')
 for tag in dict.fromkeys(d['label'] for d in data):
  q=[d for d in data if d['label']==tag]
  print(tag, 'lowest',round(min(min(o['boot']) for o in q),2),'air',round(max(min(o['boot']) for o in q),2),'knee',round(min(min(o['knee']) for o in q),2),'heel',round(max(min(o['heel']) for o in q),1),flush=True)
 assertjs(p,"!qa.look.native.errors.length")
if __name__=='__main__':
 with check(sys.argv[1] if len(sys.argv)>1 else release,size=(900,756),suffix='#audit-raid') as p:
  report_feet(p,sys.argv[2] if len(sys.argv)>2 else 'real')
