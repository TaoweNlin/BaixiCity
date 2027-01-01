import * as T from 'three'
import {triangleIndex} from './core.js'
// Every solid section has independent source polygons. For the player
// a single vertex stream is shared by all pieces with the same shader.
const families={cloth:'paint',skin:'paint',hair:'hair',ink:'trim',face:'face',detail:'detail',metal:'metal'}
const sizes={finish:4,drapeZone:3,fiber:4,strandAxis:4,rootNormal:4,chart:4,comb:4}
export function bindChart(b){
 if(!b.chart)return new T.Matrix4()
 const {sx,sy,sz,oy,oz}=b.chart,{unit,floor}=b.spec
 return new T.Matrix4().makeScale(sx*unit,sy*unit,sz*unit).setPosition(0,(floor-oy-1.640*sy)*unit,-oz*unit)
}
export function influence(w,maps){
 if(typeof w==='string'){
   if(!maps[w])throw Error('Undefined joint '+w)
   return [maps[w].id,0,0,0,65535,0,0,0]
 }
 const slots=Object.entries(w).filter(pair=>pair[1]>1.e-8).sort((a,b)=>b[1]-a[1])
 if(!slots.length||slots.length>4)throw Error('Weight budget exceeded '+JSON.stringify(w))
 const out=[0,0,0,0,0,0,0,0]
 const sum=slots.reduce((n,p)=>n+p[1],0)
 for(let j=0;j<slots.length;j++){
   const [k,x]=slots[j]
   if(!maps[k]||!Number.isFinite(x))throw Error('Missing joint in bind '+k)
   out[j]=maps[k].id;out[j+4]=Math.round(x*65535/sum)
 }
 out[4]+=65535-(out[4]+out[5]+out[6]+out[7])
 for(let j=0;j<4;j++)if(out[j+4]===0)out[j]=0
 return out
}
export function groupMesh(kit,rig,type,parts){
 const g=new T.BufferGeometry(),count=parts.reduce((a,b)=>a+b.count,0)
 g.name='residents/cast/'+kit.spec.id+'/'+kit.lod+'/'+type
 const add=(key,n,Tp=Float32Array,norm=false)=>{
   const attr=new T.BufferAttribute(new Tp(n*count),n,norm)
   g.setAttribute(key,attr)
   return attr.array
 }
 const P=add('position',3),C=add('color',3),J=add('skinIndex',4,Uint8Array),W=add('skinWeight',4,Uint16Array,true)
 const etc=type==='hair'?['fiber','strandAxis','rootNormal','chart','comb']:['paint','metal','detail'].includes(type)?['finish','drapeZone']:[]
 const fields=Object.fromEntries(etc.map(n=>[n,add(n,sizes[n])]))
 const ix=[],ranges=[]
 const bind=bindChart(parts[0]),inv=bind.clone().invert()
 const xyz=new T.Vector3(),mul=kit.unit,F=kit.floor
 let at=0
 for(const b of parts){
    const from=at,local=b.exact||triangleIndex(b),tri=ix.length/3
    for(const t of local)ix.push(t+from)
    for(let a=0;a<b.count;a++,at++){
       const i=a*3,j=at*3,extra=b.extras[a]
       xyz.set(b.points[i]*mul,(F-b.points[i+1])*mul,b.points[i+2]*mul)
       if(b.chart)xyz.applyMatrix4(inv)
       xyz.toArray(P,j)
       const shade=b.colors
       C[j]=shade[i];C[j+1]=shade[i+1];C[j+2]=shade[i+2]
       const w=influence(b.weights[a],rig.map)
       for(let slot=0;slot<4;slot++){J[4*at+slot]=w[slot];W[4*at+slot]=w[slot+4]}
       if(fields.finish){
          const metal=b.material==='metal',skin=b.material==='skin'
          fields.finish.set(extra.finish??(metal?[.09,.68,.64,.04]:skin?[.27,.26,.03,0]:[.729,.167,.041,.029]),4*at)
          const zone=b.section==='lower'&&xyz.y<.18?3:skin?5:xyz.y>.953&&Math.abs(xyz.x)<.151?0:3
          fields.drapeZone.set([zone,0,0],3*at)
       }
       if(type==='hair'){
          const A=extra.strandAxis||[0,-1,0,0],B=extra.rootNormal||[0,1,0,.51]
          const fiber=extra.fiber||[0,0,1,0]
          fields.fiber.set(fiber,4*at)
          fields.strandAxis.set(A,4*at)
          fields.rootNormal.set(B,4*at)
          fields.chart.set(extra.chart||[(fiber[2]%1)*12,fiber[1],B[1],1-B[1]],4*at)
          fields.comb.set(extra.comb||[.026,.002,.051,.112],4*at)
       }
    }
    ranges.push({name:b.name,section:b.section,material:b.material,origin:b.origin,start:from,count:b.count,tri,faces:local.length/3})
    if(b.keys){
       if(parts.length!==1)throw Error('A morph surface needs a dedicated material')
       g.morphTargetsRelative=true
       const axes=[mul*inv.elements[0],-mul*inv.elements[5],mul*inv.elements[10]]
       g.morphAttributes.position=b.keys.map((key,m)=>{
         const data=Float32Array.from(key,(v,k)=>v*axes[k%3])
         const attr=new T.BufferAttribute(data,3)
         attr.name=['Lid_33','Lid_67','Lid_Closed','Turn_3Q_R','Turn_3Q_L','Profile'][m]
         return attr
       })
    }
 }
 g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere()
 return {g,bind,type,ranges}
}
export function assemble(kit,rig){
 const groups=new Map()
 for(const part of kit.parts){
    if(!part.count||!part.quads.length&&!part.triangles.length)continue
    const type=families[part.material]
    if(!type)throw Error('Missing surface '+part.material)
    if(!groups.has(type))groups.set(type,[])
    groups.get(type).push(part)
 }
 return Array.from(groups,([key,source])=>groupMesh(kit,rig,key,source))
}
