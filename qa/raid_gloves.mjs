// Actual glove vertices and actual receiver triangles. The surface
// narrow phase is an offline acceptance check, never a runtime collider.
import {V,s,hero,step,equip,dispose} from '../output/wallmotion/harness.mjs'
import {base} from '../output/wallmotion/mesh.mjs'
import {shell} from '../output/wallmotion/hull.mjs'
import {Triangle,Box3} from 'three'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const args=process.argv.slice(2)
const ids=args.filter(s=>/^\d\d$/.test(s))
// Run the same triangle, grip and penetration gates outside cover. The
// field batch has its own report so the four post orientations are retained.
const field=args.includes('field')
const cases=field?[
 {name:'ready',fireReserve:.7,aim:0,fire:0,sprint:0,speed:0},
 {name:'ads',fireReserve:1,aim:1,fire:1,sprint:0,speed:0},
 {name:'run',fireReserve:.36,aim:0,fire:0,sprint:1,speed:5.2}
]:[false,true].flatMap(low=>[-1,1].map(side=>({low,side})))
const out=[],inv=hero.root.matrixWorld.clone(),v=V(),hit=V()
const {min,max,abs,floor}=Math
const mm=v=>Math.round(1e4*v)/10
function nearby(prop,hands=null){
 const table=new Map()
 const key=(x,y,z)=>x+256*(y+256*z)
 const cell=x=>floor(x/.022)
 let total=0
 for(const item of hands||[prop.body,prop.mag]){
   const a=item.geometry.attributes.position,ix=item.geometry.index.array
   const cache=[]
   const vertex=i=>{
      const k=ix[i]
      if(cache[k])return cache[k]
      const v=V()
      if(hands)item.getVertexPosition(k,v).applyMatrix4(ordered)
      else v.fromBufferAttribute(a,k).add(item.position)
      return cache[k]=v
   }
   const ordered=hands?inv.clone().multiply(item.matrixWorld):null
   const box=new Box3()
   for(let j=0;j<ix.length;j+=3){
     if(hands&&!item.skeleton.bones[item.geometry.attributes.skinIndex.getX(ix[j])].name.match(/^Right(Hand|Thumb|Index|Middle|Ring|Little)/))continue
     const tri=new Triangle(vertex(j),vertex(j+1),vertex(j+2))
     if(tri.getArea()<1e-12)continue
     box.setFromPoints([tri.a,tri.b,tri.c])
     if(box.min.z>.46||box.max.z<-.144||box.min.y>.184)continue
     box.expandByScalar(.008)
     for(let x=cell(box.min.x);x<=cell(box.max.x);x++)
      for(let y=cell(box.min.y);y<=cell(box.max.y);y++)
       for(let z=cell(box.min.z);z<=cell(box.max.z);z++){
         const k=key(x,y,z)
         if(!table.has(k))table.set(k,[])
         table.get(k).push(tri)
       }
     total++
   }
 }
 return p=>{
   const A=table.get(key(cell(p.x),cell(p.y),cell(p.z)))
   let d=.008**2
   if(A)for(const t of A){
     t.closestPointToPoint(p,hit)
     d=min(d,p.distanceToSquared(hit))
   }
   return Math.sqrt(d)
 }
}
for(const id of ids.length?ids:['02','08','09','36','41']){
 await equip(id)
 const g=s.prop,distance=nearby(g),depth=shell(g),visible=[]
 hero.root.traverseVisible(mesh=>{
   if(!mesh.isSkinnedMesh||mesh.name.includes('edge'))return
   const ids=mesh.geometry.attributes.skinIndex
   const group=mesh.skeleton.bones.map(b=>b.name.match(/^(Right|Left)(Thumb|Index|Middle|Ring|Little|Hand)/))
   const rows=[]
   for(let i=0;i<ids.count;i++){
      const match=group[ids.getX(i)]
      if(match&&mesh.geometry.attributes.position.getY(i)<1.7)rows.push([i,match[1][0],match[2]])
   }
   if(rows.length)visible.push({mesh,rows})
 })
 assert(visible.length)
 for(const spec of cases){
   const {low,side}=spec
   step({cover:null,aim:0,fire:0},22)
   const q={...base,side,low,dist:low?.554:.476,height:low?1.063:2.28,edge:1.78,port:low?'top':'side'}
   const p=field?step({cover:null,...spec},48):step({cover:q},68)
   const row={id,low,side,pose:spec.name,R:{},L:{},glove:{}}
   inv.copy(g.root.matrixWorld).invert()
   for(const a of visible)a.mesh.skeleton.update()
   const touch=id==='41'?nearby(g,visible.map(g=>g.mesh)):null
   for(const {mesh,rows} of visible){
     mesh.skeleton.update()
     inv.copy(g.root.matrixWorld).invert().multiply(mesh.matrixWorld)
     for(const [i,tag,part] of rows){
        const rec=row[tag][part]??={count:0,gap:8,near:0,inside:0,maxDepth:0}
        mesh.getVertexPosition(i,v)
        v.applyMatrix4(inv)
        if(touch&&tag==='L'){
           const t=row.glove[part]??={gap:8,near:0}
           const h=touch(v)
           if(h<.0025)t.near++
           t.gap=min(t.gap,mm(h))
        }
        const d=distance(v),h=depth(v)
        rec.count++
        rec.gap=min(rec.gap,mm(d))
        if(h*1000>rec.maxDepth){rec.maxDepth=mm(h);rec.local=v.toArray().map(mm)}
        if(d<=.0025)rec.near++
        if(h>.003)rec.inside++
     }
   }
   const anchors=p.contacts.map(k=>mm(k.gap))
   row.socket=anchors
   row.trigger=mm(p.contacts[0].centre.distanceTo(g.root.position))
   out.push(row)
   const bits=E=>Object.values(E).map(p=>p.near).join(',')
   const totals=E=>Object.values(E).reduce((a,v)=>a+v.near,0)
   const letters=E=>Object.values(E).filter(p=>p.near>0).length
   if(args.includes('verbose'))console.log(id,spec.name??(low?'kneel':'stand'),side??'',anchors,'R',bits(row.R),totals(row.R),'L',bits(row.L),totals(row.L))
   if(args.includes('gate')){
     assert.ok(row.trigger<=.25)
     assert.ok(letters(row.R)>=4&&totals(row.R)>10)
     if(id!=='41')assert.ok(letters(row.L)>=4&&totals(row.L)>10)
     else assert.ok(letters(row.glove)>=2&&totals(row.glove)>10)
     for(const hand of [row.R,row.L])for(const part of Object.values(hand)){
       assert.ok(Number.isFinite(part.gap)&&part.maxDepth<10,JSON.stringify({id,side,low,pose:spec.name,part}))
     }
   }
 }
}
mkdirSync('output/raid10',{recursive:true})
writeFileSync('output/raid10/'+(args.find(k=>k.startsWith('tag='))?.slice(4)||(field?'grip-field':'grip-surface'))+'.json',JSON.stringify(out,null,1))
dispose()
