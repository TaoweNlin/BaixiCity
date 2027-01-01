async()=>{
 const s=qa.look.native.streams,l=s.objects,x=s.living
 const walk=o=>{
    const list=[]
    while(o){list.push(o);o=o.parent}
    return list.reverse()
 }
 const items={}
 function add(path,kind='') {
   const id=path[path.length-1].id
   const entry=s.entries.get(id)
   for(let j=0;j<path.length;j++){
     const u=path[j],o=path.at(-1)
     const key=u.id
     let g=items[key]??={key,name:u.name,type:u.type,n:0,same:0,dormant:0,skip:0,chunk:0,ground:0,unit:0,still:0,dynamic:0,tier:0,live:0,top:u.userData?.afStationary??false,chains:u.children.length,children:u.children.slice(0,8).map(f=>f.id),label:Object.keys(u.userData||{}),sample:[],owner:u.parent?.id||0}
     g.n++;if(u===o)g.self=true
     if(g.sample.length<3)g.sample.push(o.name||o.geometry.name||o.material?.name)
     if(kind==='actor'){g.live++;continue}
     if(entry?.tier)g.tier++
     if(entry?.unit)g.unit++
     if(entry?.repeat)g.same++
     if(entry?.frozen)g.dormant++
     if(!entry?.repeat&&!entry?.tier)g.skip++
     if(entry?.validBake)g.still++;else g.dynamic++
     if(o.isInstancedMesh)g.chunk++;if(o.isMesh&&o.afHLOD)g.ground++
   }
 }
 for(const o of l)add(walk(o))
 for(const o of x)add(walk(o),'actor')
 const list=Object.values(items).filter(o=>o.n>6).sort((a,b)=>b.n-a.n).slice(0,180)
 const root=list[0]
 const compact=g=>[g.key,g.owner,g.name,g.n,g.dynamic,g.still,g.chunk,g.tier,g.same,g.live,g.chains]
 return {summary:{meshes:l.length,live:x.length,serial:s.serial,roots:list.filter(o=>o.owner===root.key).slice(0,12).map(compact)},list}
}