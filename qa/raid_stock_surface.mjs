// Independent narrow phase. Run with node --no-maglev qa/raid_stock_surface.mjs
// The gameplay rig, mesh and collision contracts stay untouched.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {Box3,Ray,Triangle} from 'three'
import {V,s,hero,step,equip,dispose} from '../output/wallmotion/harness.mjs'
import {base} from '../output/wallmotion/mesh.mjs'
import {shell} from '../output/wallmotion/hull.mjs'
import {switchSeconds} from '../game/tps/trigger.js'

const dir='output/raid10',first=10371,last=16071,epsilon=1e-8
const mm=n=>+(n*1000).toFixed(3),xyz=p=>p.toArray().map(mm)
const pct=(n,total)=>+(100*n/total).toFixed(3)
const ray=new Ray(),pt=V(),temp=V(),near=V(),delta=V(),bounds=new Box3()
const axes=[V(1),V(-1),V(0,1),V(0,-1),V(0,0,1),V(0,0,-1)]
const parityAxes=[V(1,.067,.153),V(.142,1,-.407),V(-.296,.188,1)].map(v=>v.normalize())
const samples=Array.from({length:48},(_,i)=>{
  const y=1-(i+.5)/24,r=Math.sqrt(1-y*y),az=i*2.399963229728653
  return V(Math.cos(az)*r,y,Math.sin(az)*r)
})

function bvh(items){
 const box=new Box3()
 for(const item of items)box.union(item.box)
 if(items.length<9)return {box,items}
 const size=box.getSize(V()),axis=size.x>size.y&&size.x>size.z?'x':size.y>size.z?'y':'z'
 items.sort((a,b)=>(a.box.min[axis]+a.box.max[axis])-(b.box.min[axis]+b.box.max[axis]))
 const mid=items.length>>1
 return {box,l:bvh(items.slice(0,mid)),r:bvh(items.slice(mid))}
}
function visit(node,test,accept){
 if(!test(node.box))return
 if(node.items){for(const x of node.items)if(test(x.box))accept(x)}
 else {visit(node.l,test,accept);visit(node.r,test,accept)}
}

// Parity belongs to a single closed component. XORing all faces together
// incorrectly removes material where two solid parts overlap. Weld only
// for connectivity. All distance queries use unrounded triangle vertices.
function solidModel(prop){
 const solids=[],parts=[]
 for(const object of [prop.body,prop.mag]){
   const g=object.geometry,ix=g.index.array
   const points=Array.from({length:g.attributes.position.count},(_,i)=>V().fromBufferAttribute(g.attributes.position,i))
   for(const item of g.userData.parts){
     const name=item.name,vertices=new Map(),parent=[],polys=[],edges=new Map()
     function join(p){
       const key=p.toArray().map(v=>Math.round(v*1e6)).join(',')
       if(!vertices.has(key))vertices.set(key,vertices.size)
       return vertices.get(key)
     }
     const root=k=>parent[k]===k?k:parent[k]=root(parent[k])
     for(let i=item.start;i<item.start+item.count;i+=3){
       const t=new Triangle(points[ix[i]],points[ix[i+1]],points[ix[i+2]])
       const [a,b,c]=[join(t.a),join(t.b),join(t.c)]
       if(a===b||a===c||b===c||t.getArea()<1e-15)continue
       const node=polys.length
       parent.push(node)
       for(const [u,v] of [[a,b],[b,c],[c,a]]){
         const k=Math.min(u,v)*1e6+Math.max(u,v)
         if(!edges.has(k))edges.set(k,[])
         edges.get(k).push(node)
       }
       polys.push({t,name,node,index:i/3,box:new Box3().setFromPoints([t.a,t.b,t.c])})
     }
     // The authoring export keeps adjacent components in draw order. At
     // a shared seam pair neighbouring faces and verify the result below.
     for(const links of edges.values())for(let j=1;j<links.length;j+=2)
       parent[root(links[j-1])]=root(links[j])
     const groups=new Map()
     for(const face of polys){
       const id=root(face.node)
       if(!groups.has(id))groups.set(id,[])
       groups.get(id).push(face)
     }
     const seams=[...edges.values()].filter(v=>v.length!==2)
     const open=seams.filter(links=>{
       const pairs=new Map()
       for(const v of links)pairs.set(root(v),(pairs.get(root(v))||0)+1)
       return [...pairs.values()].some(v=>v!==2)
     }).length
     assert.equal(open,0,'Closed triangles required for volume measurement: '+name)
     parts.push({name,components:groups.size,triangles:polys.length,sharedSeams:seams.length,open})
     let n=0
     for(const faces of groups.values()){
       const tree=bvh(faces)
       solids.push({name,part:name+'#'+n++,tree,box:tree.box})
     }
   }
 }
 return {parts,tree:bvh(solids)}
}
const rayTest=b=>ray.intersectsBox(b)
function crossings(solid){
 const ts=[]
 visit(solid.tree,rayTest,({t})=>{
   if(ray.intersectTriangle(t.a,t.b,t.c,false,pt)){
     const d=pt.distanceTo(ray.origin)
     if(d>epsilon)ts.push(d)
   }
 })
 ts.sort((a,b)=>a-b)
 return ts.filter((v,i)=>!i||v-ts[i-1]>epsilon)
}
function contain(tree,p,status){
 const result=[]
 visit(tree,b=>b.containsPoint(p),solid=>{
   let hits=0
   for(const axis of parityAxes){
     ray.set(p,axis)
     hits+=crossings(solid).length%2
   }
   if(status&&hits&&hits<3)status.disputed++
   if(hits>=2)result.push(solid)
 })
 return result
}
function closest(tree,p){
 let d2=Infinity,face,position=V()
 function search(node){
   if(node.items){
     for(const f of node.items){
       if(f.box.clampPoint(p,temp).distanceToSquared(p)>=d2)continue
       f.t.closestPointToPoint(p,near)
       const d=p.distanceToSquared(near)
       if(d<d2){d2=d;position.copy(near);face=f}
     }
     return
   }
   const a=node.l.box.clampPoint(p,temp).distanceToSquared(p)
   const b=node.r.box.clampPoint(p,temp).distanceToSquared(p)
   if(a<=b){if(a<d2)search(node.l);if(b<d2)search(node.r)}
   else {if(b<d2)search(node.r);if(a<d2)search(node.l)}
 }
 search(tree)
 return {distance:Math.sqrt(d2),position,face}
}

// The deepest containing component is a lower bound on exit distance
// from a union. The first exterior point along ANY ray is an upper bound.
// Report the interval instead of silently calling an inner seam a surface.
function escape(tree,p,axis){
 ray.set(p,axis)
 const events=[]
 let count=0
 visit(tree,rayTest,solid=>{
   const times=crossings(solid)
   let inside=times.length%2
   count+=inside
   for(const t of times){events.push([t,inside?-1:1]);inside=1-inside}
 })
 events.sort((a,b)=>a[0]-b[0]||b[1]-a[1])
 if(!count)return Infinity
 for(const [t,step] of events)if((count+=step)===0)return t
 return Infinity
}
function intervals(tree,p){
 const axis=axes[0],start=tree.box.min.x-.01
 ray.set(V(start,p.y,p.z),axis)
 const all=[]
 visit(tree,rayTest,solid=>{
   const ts=crossings(solid)
   for(let i=1;i<ts.length;i+=2)all.push({from:ts[i-1]+start,to:ts[i]+start,part:solid.part})
 })
 all.sort((a,b)=>a.from-b.from)
 return all
}

// Strict transverse edge/triangle hits, in both directions. Surface-only
// touching and coplanar faces do not count as a crossing.
function crosses(a,b){
 function edge(u,v,f){
   delta.subVectors(v,u)
   const length=delta.length()
   if(length<epsilon)return false
   ray.set(u,delta.multiplyScalar(1/length))
   if(!ray.intersectTriangle(f.a,f.b,f.c,false,pt))return false
   const t=pt.distanceTo(u)
   return t>epsilon&&t<length-epsilon
 }
 return edge(a.a,a.b,b)||edge(a.b,a.c,b)||edge(a.c,a.a,b)||
   edge(b.a,b.b,a)||edge(b.b,b.c,a)||edge(b.c,b.a,a)
}
function sleeveSurface(){
 let mesh
 hero.root.traverseVisible(m=>{
   if(m.isSkinnedMesh&&m.name==='relay.Q07.paint'&&m.geometry.attributes.position.count>22000)mesh=m
 })
 assert.ok(mesh)
 const geometry=mesh.geometry,ix=geometry.index.array,faces=[]
 for(let i=0;i<ix.length;i+=3){
   const a=ix[i],b=ix[i+1],c=ix[i+2]
   if(Math.min(a,b,c)>=first&&Math.max(a,b,c)<last)faces.push([a-first,b-first,c-first])
 }
 assert.ok(faces.length>5000)
 function bodyPart(id){
   const a=geometry.attributes,k=id+first
   const skin=Array.from({length:4},(_,j)=>({
     bone:mesh.skeleton.bones[a.skinIndex.getComponent(k,j)].name,
     weight:+a.skinWeight.getComponent(k,j).toFixed(3)
   }))
   return skin.filter(v=>v.weight>0).sort((a,b)=>b.weight-a.weight)
 }
 function snapshot(prop){
   mesh.skeleton.update()
   const local=prop.root.matrixWorld.clone().invert().multiply(mesh.matrixWorld)
   return Array.from({length:last-first},(_,i)=>mesh.getVertexPosition(first+i,V()).applyMatrix4(local))
 }
 return {mesh,faces,snapshot,bodyPart}
}

function measure(model,sleeve,frame){
 const {points,wide,...row}=frame,{tree}=model
 const hitList=[],parts=new Map(),stats={disputed:0},sleeveFaces=new Set()
 const records=Array(points.length),gunFaces=new Set()
 function part(name){
   if(!parts.has(name))parts.set(name,{name,inside:0,crossingPairs:0})
   return parts.get(name)
 }
 let wideCount=0,bboxCount=0,hollow=0,gridOnly=0,wideOnly=0,missed=0
 let fullIndex=0,originalIndex=0
 for(const [j,p] of points.entries()){
   const broad=wide[j]
   if(broad>wide[fullIndex])fullIndex=j
   if(!(j%13)&&broad>wide[originalIndex])originalIndex=j
   const components=contain(tree,p,stats)
   const inside=components.length>0
   if(tree.box.containsPoint(p))bboxCount++
   if(broad>0){
     wideCount++
     if(!inside){
       wideOnly++
       const spans=intervals(tree,p)
       if(spans.some(d=>d.to<p.x)&&spans.some(d=>d.from>p.x))hollow++
       else gridOnly++
     }
   }else if(inside)missed++
   records[j]={inside}
   if(!inside)continue
   for(const name of new Set(components.map(c=>c.name)))part(name).inside++
   const distances=components.map(c=>({...closest(c.tree,p),component:c.part}))
      .sort((a,b)=>b.distance-a.distance)
   const {distance,position}=distances[0]
   const n=position.clone().sub(p).normalize()
   const upper=escape(tree,p,n)
   const hit={j,distances,lower:distance,upper}
   records[j].hit=hit
   hitList.push(hit)
 }
 hitList.sort((a,b)=>b.lower-a.lower)
 const deepest=hitList[0]?.lower??0
 for(const hit of hitList){
   if(hit.upper<=deepest+.00005&&hit.j!==originalIndex&&hit.j!==fullIndex)continue
   if(hit.upper-hit.lower>.00005){
     for(const d of [...axes,...samples]){
       hit.upper=Math.min(hit.upper,escape(tree,points[hit.j],d))
       if(hit.upper<=Math.max(deepest,hit.lower)+.00005)break
     }
   }
   assert.ok(Number.isFinite(hit.upper)&&hit.upper>=hit.lower-2e-6,'invalid component interval')
 }
 function locate(index){
   if(index==null)return null
   const p=points[index],result=records[index].hit
   const spans=intervals(tree,p)
   return {
     vertex:first+index,localMM:xyz(p),skin:sleeve.bodyPart(index),envelopeMM:mm(wide[index]),
     penetrationMM:result?[mm(result.lower),mm(result.upper)]:[0,0],
     inside:result?.distances.map(v=>({part:v.component,triangle:v.face.index,
       depthMM:mm(v.distance),nearestMM:xyz(v.position)}))??[],
     transverseMM:spans.map(v=>[mm(v.from),mm(v.to),v.part])
   }
 }
 // Fully contained sleeve triangles contribute their exact deformed area.
 // For straddling ones, bound the area and estimate it by four equal-area
 // centroid samples. The percentage is surface area, never pixel coverage.
 let total=0,contained=0,border=0,estimated=0,pairs=0
 const centre=V(),sample=V()
 for(const [num,[a,b,c]] of sleeve.faces.entries()){
   const t=new Triangle(points[a],points[b],points[c]),area=t.getArea()
   if(area<1e-14)continue
   total+=area
   bounds.setFromPoints([t.a,t.b,t.c])
   if(!tree.box.intersectsBox(bounds))continue
   const near=b=>b.intersectsBox(bounds)
   visit(tree,near,solid=>visit(solid.tree,near,f=>{
     if(!crosses(t,f.t))return
     pairs++
     part(f.name).crossingPairs++
     sleeveFaces.add(num);gunFaces.add(f.name+'#'+f.index)
   }))
   const inside=Number(records[a].inside)+Number(records[b].inside)+Number(records[c].inside)
   if(sleeveFaces.has(num)||inside===1||inside===2){
     border+=area
     t.getMidpoint(centre)
     let count=Number(contain(tree,centre).length>0)
     for(const vertex of [t.a,t.b,t.c]){
        sample.lerpVectors(centre,vertex,.5)
        if(contain(tree,sample).length)count++
     }
     estimated+=area*count*.25
   }else if(inside===3){contained+=area;estimated+=area}
 }
 const maximumUpper=hitList.reduce((d,h)=>Math.max(d,h.upper),0)
 return {...row,
   vertices:{count:points.length,globalAabb:bboxCount,envelope:wideCount,solid:hitList.length,
      envelopeOnly:wideOnly,inHollow:hollow,gridOnly,missedByEnvelope:missed,disputed:stats.disputed},
   intersections:{pairs,sleeveFaces:sleeveFaces.size,weaponFaces:gunFaces.size,sleeveTriangles:sleeve.faces.length},
   sleeveArea:{totalCM2:+(total*1e4).toFixed(2),insideCM2:+(estimated*1e4).toFixed(2),
      insidePercent:pct(estimated,total),rangePercent:[pct(contained,total),pct(contained+border,total)]},
   deepestSampleMM:[mm(deepest),mm(maximumUpper)],
   legacySample:locate(originalIndex),envelopePeak:locate(fullIndex),solidPeak:locate(hitList[0]?.j),
   components:[...parts.values()].sort((a,b)=>b.inside-a.inside)
 }
}

const sleeve=sleeveSurface()
const report={version:1,definitions:{
 localMM:'Weapon-local millimetres. Origin is the grip, +Z towards muzzle.',
 legacySample:'Original right sleeve sample stride 13. The baseline excludes the detachable magazine.',
 broad:'Global AABB and envelope are separate. In-hollow vertices lie between disjoint intervals of actual material.',
 volume:'Majority of three independent ray parities on each closed component. Use union across components.',
 depth:'Largest sampled inner distance to a closed component, then an upper bound from ray exits of their union. Not the mesh-wide translation needed to separate the objects.',
 area:'Fraction of indexed right-sleeve surface, not image pixels. Mixed triangles estimated using four equal-area cells. Range places all unclassified boundary area outside or inside.',
 time:'legacy is the original 28-interval QA stow sweep. stow and receive use 60 Hz game timing. Frame 0 is the beginning of that stage.'
},weapons:{},cases:[]}
const jobs=new Map()
function stage(low,side){return {...base,low,side,dist:low?.554:.476,height:low?1.063:2.28,edge:1.786,port:low?'top':'side'}}
function save(list,prop,legacy,index,draw,phase,post){
 assert.ok(prop.mag.position.length()<1e-6&&Math.abs(prop.mag.quaternion.w)>1-1e-7)
 const points=sleeve.snapshot(prop)
 const wide=points.map(p=>Math.abs(p.x)<.094&&Math.abs(p.y)<.234&&p.z>-.342&&p.z<1?legacy(p):0)
 const peak=wide.reduce((a,b,i)=>i%13?a:Math.max(a,b),0)
 list.push({points,wide,peak,frame:index,draw:+draw.toFixed(6),phase,post,id:prop.id})
}
function select(frames,extra=[]){
 const peak=frames.reduce((a,b)=>b.peak>a.peak?b:a)
 const chosen=new Set([peak.frame-1,peak.frame,peak.frame+1,...extra])
 for(const f of frames)if(chosen.has(f.frame)&&f.draw>0){
   const {peak,...entry}=f
   jobs.get(f.id).frames.push(entry)
 }
}
function envelope(prop){
 const mag=prop.mag.clone()
 mag.position.set(10,100,0)
 return shell({body:prop.body,mag})
}
function capture(id,reportId){
 const {frames,prop}=jobs.get(id)
 const model=solidModel(prop)
 report.weapons[reportId]={parts:model.parts,sleeveVertices:last-first,sleeveTriangles:sleeve.faces.length}
 for(const frame of frames){
   const r=measure(model,sleeve,frame)
   report.cases.push(r)
   console.log(id,r.post,r.phase,r.frame,'old',r.legacySample.envelopeMM,'at same vertex',r.legacySample.penetrationMM,
     'deepest',r.deepestSampleMM,'area',r.sleeveArea.insidePercent+'%','hits',r.intersections.pairs,'peak',r.solidPeak?.inside[0]?.part)
 }
}
try{
 // Preserve the same advancing gait clock and settle history as the
 // original report, including the two intermediate weapons.
 for(const id of ['02','08','09','36']){
   await equip(id)
   const prop=s.prop,selected=id==='02'||id==='36'
   if(selected)jobs.set(id,{prop,frames:[],probe:envelope(prop)})
   for(const low of [true,false])for(const side of [1,-1]){
     const q=stage(low,side),post=(low?'low':'high')+(side>0?'R':'L')
     step({cover:q,draw:1,reload:-1},57)
     for(let i=0;i<=72;i++)step({draw:1,reload:i/72})
     step({draw:1,reload:-1},48)
     const frames=[]
     for(let i=0;i<=28;i++){
       const draw=1-i/28
       step({draw,reload:-1})
       if(selected&&(post==='highL'||post==='lowR'))save(frames,prop,jobs.get(id).probe,i,draw,'legacy',post)
     }
     if(frames.length)select(frames,post==='highL'?[11,12,22,23,24]:[])
     step({draw:1,reload:-1},48)
   }
 }
 for(const id of ['36','02']){
   await equip(id)
   const job=jobs.get(id),dt=1/60
   assert.equal(job.prop,s.prop)
   for(const low of [false,true]){
     const q=stage(low,low?1:-1),post=low?'lowR':'highL'
     step({cover:q,draw:1,reload:-1},57)
     const out=[],incoming=[]
     for(let i=0;i<=24;i++){
       const draw=1-i/24
       step({draw})
       save(out,s.prop,job.probe,i,draw,'stow',post)
     }
     step({draw:0},Math.round(.1*switchSeconds/dt))
     for(let i=0;i<=Math.ceil(.5*switchSeconds/dt);i++){
       const draw=Math.min(1,Math.max(0,(.5+i*dt/switchSeconds-.6)/.4))
       step({draw})
       if(draw>0)save(incoming,s.prop,job.probe,i,draw,'receive',post)
     }
     select(out)
     select(incoming)
   }
   capture(id,id)
   mkdirSync(dir,{recursive:true})
   writeFileSync(dir+'/stock-surface.json',JSON.stringify(report,null,1))
 }
 assert.ok(report.cases.some(r=>r.id==='36'&&r.phase==='legacy'&&r.post==='highL'&&r.frame===24))
}finally{dispose()}
