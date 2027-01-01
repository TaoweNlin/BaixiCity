"""Resolve garment intersections at the production mesh, in screen space."""
from raid_drills import *
def check_pattern(p,tag):
 folder=out/tag
 folder.mkdir(exist_ok=True,parents=True)
 boot(p);drill(p,0)
 p.evaluate((root/'qa/raid_cover_lens.js').read_text(encoding='utf8').replace("  qa.look.draw", "  window.lensMatrix=cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse);qa.look.draw"))
 key(p,'Space',82)
 p.evaluate("""()=>{
   window.partAt=(sites)=>{
    const see=sites.map(([x,y])=>[x,y,2]),pt=hero.pose.head.clone()
    const layers=[]
    hero.root.updateMatrixWorld(true)
    hero.root.traverseVisible(m=>{
     if(m.name!=='relay.Q07.paint')return
     const part=layers.length
     layers.push(m.geometry.attributes.position.count)
     m.skeleton.update()
     const view=lensMatrix.clone().multiply(m.matrixWorld)
     const vals=[],attr=m.geometry.attributes,index=m.geometry.index.array
     for(let j=0;j<attr.position.count;j++){
        m.getVertexPosition(j,pt)
        pt.applyMatrix4(view)
        vals.push([414*(1+pt.x),420*(1-pt.y),pt.z])
     }
     for(let j=0;j<index.length;j+=3){
       const ia=index[j],ib=index[j+1],ic=index[j+2]
       const [x,y,z]=vals[ia],b=vals[ib],c=vals[ic]
       if(Math.min(y,b[1],c[1])>760||Math.max(y,b[1],c[1])<305)continue
       const a=b[0]-x,h=b[1]-y,d=c[0]-x,e=c[1]-y,w=a*e-h*d
       if(Math.abs(w)<.00001)continue
       for(const hit of see){
        const u=(hit[0]-x),v=(hit[1]-y)
        const s=(u*e-v*d)/w,t=(a*v-h*u)/w
        if(s<0||t<0||s+t>1)continue
        const dep=z+(b[2]-z)*s+(c[2]-z)*t
        if(dep>=hit[2])continue
        const bones=[]
        for(let k=0;k<4;k++)if(attr.skinWeight.getComponent(ia,k)>0)bones.push(m.skeleton.bones[attr.skinIndex.getComponent(ia,k)].name+':'+Math.round(attr.skinWeight.getComponent(ia,k)*255))
        hit.splice(2,99,dep,part,ia,Math.round(attr.position.getY(ia)*1000),bones)
       }
     }
    })
    return see.map(hit=>hit.slice(0,2).concat(hit.slice(3)))
   }
 }""")
 report={}
 def test(id,views,sites=()):
  for view in views:
   p.evaluate("v=>{coach.watch(v);coach.watch(v)}",view)
   shot(p,tag+'/'+id+'-'+view,96)
   if sites and view=='guard':
     result=p.evaluate("v=>partAt(v)",sites)
     print(id,result,flush=True)
     report[id]=result
  p.evaluate("coach.watch('play')")
 for j in range(2):
  name='rl'[j]
  test(name+'sit',['guard','bend','bside','high'])
  task(p,'routeTest.fire(true);go(28)')
  test(name+'blind',['guard','bend','bside','high','front','side'],[[432,603],[431,611],[438,613],[458,569],[415,618],[431,642],[408,652],[438,672],[454,676],[457,680],[403,570],[402,631],[510,565]])
  task(p,'routeTest.fire(false);go(63);routeTest.ads(true);go(10)')
  test(name+'rise',['guard','bend','bside','high'],[[437,608],[417,594],[443,561],[410,626],[438,615],[443,604],[418,577]])
  task(p,'routeTest.ads(false);go(63)')
  if not j:turn_guard(p,63)
 (folder/'surface.json').write_text(json.dumps(report),encoding='utf8')
 assertjs(p,"!qa.look.native.errors.length")
if __name__=='__main__':
 with check(sys.argv[1] if len(sys.argv)>1 else release,size=(828,840),suffix='#audit-raid') as p:check_pattern(p,sys.argv[2] if len(sys.argv)>2 else 'cloth')
