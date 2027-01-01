// Only for cost attribution. All sweeps take place after the normal
// benchmark, in the captured game state. Values are not presented FPS.
async ()=>{
 const t=qa.look.native,f=t.frame, g=qa.game, c=t.streams, d=t.device
 await d.queue.onSubmittedWorkDone()
 const old=c.visitFrameFn
 const visitor=old.bind(c), no=()=>{},stats={}
 function profile(name,n,fn){
    let q=[]
    for(let i=0;i<4;i++)fn()
    for(let i=0;i<17;i++){
       const start=performance.now()
       for(let j=0;j<n;j++)fn()
       q.push((performance.now()-start)/n)
    }
    q.sort((a,b)=>a-b)
    stats[name]=[q[2],q[8],q[15]]
 }
 const visit=(scene=f.scene,accept=no,batch=no)=>visitor(scene,f.cam,accept,true,batch)
 const roots=f.scene.children,names={},items=[],frames=[],categories=new Map()
 function category(o){
   if(o.userData.afStationary)return 'fixed'
   if(o.isSkinnedMesh)return 'skin'
   if(o.isBone)return 'bone'
   if(o.isMesh)return 'prop'
   if(o===g.hero.root)return 'main'
   if(o.children.some(o=>o.isSkinnedMesh||o.children.some(v=>v.isSkinnedMesh)))return 'bodies'
   return 'group'
 }
 function walk(o,depth=0,q={}){
    if(!o.visible){q.hidden=(q.hidden||0)+1;return}
    const k=category(o)
    q[k]=(q[k]||0)+1
    if(o.userData.afStationary||o.isBone&&o.bxDrawJoints)return
    for(let child of o.children)walk(child,depth+1,q)
    return q
 }
 let traffic=0
 for(let o of roots){
   const k=category(o)
   let v=categories.get(k)
   if(!v)categories.set(k,v=[])
   v.push(o)
   if(o.visible&&!o.userData.afStationary&&o.children.length>5){
     let q=walk(o)
     frames.push([o.name||o.type,o.children.length,Object.values(q).reduce((n,v)=>n+v),q])
   }
 }
 profile('visit',7,()=>visit())
 stats.rootCount=roots.length
 stats.counts=walk(f.scene)
 stats.heavy=frames.sort((a,b)=>b[2]-a[2]).slice(0,22)
 for(let [k,v]of categories){
   f.scene.children=v
   try{profile('visit.'+k,7,()=>visit())}finally{f.scene.children=roots}
 }
 visit(f.scene,o=>items.push(o))
 profile('acceptOnly',12,()=>{
   let n=0,live=0
   for (const o of items){
      const light=o.userData?.headlights
      if(light&&(light.enabled||light.brake))n++
      if(!o.isMesh||!o.geometry.attributes.position?.count||o.count===0||!o.layers.test(f.cam.layers))continue
      if(o.isSkinnedMesh){
        if(c.actor.supports(o))live++
      }else n++
   }
   stats.sample=[n,live]
 })
 profile('static.update',7,()=>c.assets.begin(f))
 const oldState=f.eye
 const prior=c.resident
 const packs=prior.active
 profile('offsets',5,()=>{
   for(let p of packs){
     const v=p.additions
     for(let i=0;i<v.length;i+=2)prior.sums[v[i]]+=v[i+1]
   }
 })
 stats.dropped=c.maskErrors
 stats.batches=c.stats()
 stats.petals=g.petals.stats()
 stats.sources={cells:g.city.district.cells.cells.length,crew:g.people.stats()}
 return stats
}