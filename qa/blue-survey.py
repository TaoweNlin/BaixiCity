# Sample object distribution to pick optimizations without reducing rendering.
import json
probe="""()=>{
 const stream=qa.look.native.streams
 const cats={},names={},roots={},frozen={},pages={}
 const objects=stream.objects
 function add(c,k,n=1){c[k]=(c[k]||0)+n}
 const first=objects.find(o=>Object.getOwnPropertySymbols(o).some(s=>o[s]?.bank===stream.entries))
 const key=Object.getOwnPropertySymbols(first).find(s=>first[s]?.bank===stream.entries)
 let runs=0,prev
 const station=new Set()
 for(const m of objects){
    const r=m[key]
    add(cats,'all');if(r?.frozen){add(cats,'survey');add(frozen,m.parent.name);if(!prev?.[key]?.frozen)runs++}
    if(r?.repeat)add(cats,'repeat')
    if(m.isInstancedMesh)add(cats,'instanced')
    if(m.parent?.afPlacementEpoch){add(cats,'fixed');station.add(m.parent)}
    if(r?.unit)add(cats,'identity')
    if(m.geometry.afSlices)add(cats,'sliced')
    if(m.userData.afForest)add(cats,'trees')
    if(m.matrixAutoUpdate)add(cats,'auto')
    if(m.userData.afTransit?.weight)add(cats,'transition')
    if(!r?.frozen)add(names,m.parent?.name||m.name||'unnamed')
    let q=m
    while(q.parent&&q.parent!==qa.look.scene)q=q.parent
    add(roots,q.name||'root#'+q.id)
    prev=m
 }
 for(const m of station){
    let survey=true,plain=true
    for(const c of m.children){
       if(!c.isInstancedMesh||c.userData.headlights||c.isSkinnedMesh)plain=false
       if(!c[key]?.frozen)survey=false
    }
    add(pages,[survey,plain].join(),m.children.length)
 }
 const top=c=>Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,12)
 return {cats,runs,pages,groups:station.size,main:top(roots),frozen:top(frozen),dynamic:top(names),draws:qa.look.stats().geometric}
}"""
show()
step(12)
for i in range(7):show()
data0=run(probe)
print('counts',str(data0)[:850],flush=True)
(dest/'inventory.json').write_text(json.dumps(data0,ensure_ascii=False,indent=1),'utf8')
