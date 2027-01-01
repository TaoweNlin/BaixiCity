import * as T from 'three'
// Wind deformation reads the frame clock in the shared mesh vertex stage.
const sails=new Map(),fabric=new Map()
function sailMesh(kind,lod){
 const key=kind+'/'+lod
 if(sails.has(key))return sails.get(key)
 const p=[],uv=[],flags=[],idx=[]
 function panel(rows,n,type,at){
  const first=flags.length
  for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
   const u=i/n,v=j/rows,a=first+j*(n+1)+i
   p.push(...at(u,v));uv.push(u,v);flags.push(type)
   if(i&&j)idx.push(a-n-2,a-n-1,a,a-n-2,a,a-1)
  }
 }
 const n=lod===2?4:lod?10:24,m=lod===2?5:lod?12:29
 if(kind==='sail'){
  panel(m,n,0,(u,v)=>{
   // The true curved leech is cut wider in the upper third of the mainsail.
   const w=1-v,h=3.01+8.919*v+.147*w*u
   const line=4.081*w**.875+.457*Math.sin(Math.PI*v)
   const draft=Math.sin(Math.PI*u)*w*(.483+.139*Math.sin(Math.PI*v))
   return [-.027-.487*u*w-draft,h,.611-u*(line+.031)-.119*v]
  })
  panel(m,n,1,(u,v)=>{
   const w=1-v,h=1.725+9.488*v+.742*u*w
   return [-.036-.873*u*w-.423*Math.sin(Math.PI*u)*w,h,
    4.142-3.597*v-3.216*u*w-.164*w*Math.sin(Math.PI*v)]
  })
  panel(lod?2:4,lod?4:9,2,(u,v)=>[.053*u,12.123+.224*v-.118*u+.028*u*v,.527-.852*u])
 }else{
  for(const s of [-1,1])panel(lod?3:5,lod?5:13,2,(u,v)=>[s*1.613+.083*u,6.321+.611*v-.237*u,-.792-u*1.767])
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('panel',new T.Float32BufferAttribute(flags,1));g.setAttribute('finish',g.getAttribute('panel'));g.setIndex(idx)
 g.computeVertexNormals();g.computeBoundingSphere();g.boundingSphere.radius+=.394
 sails.set(key,g);return g
}
function canvas(kind){
 if(fabric.has(kind))return fabric.get(kind)
 const m=new T.MeshStandardMaterial({roughness:.814,metalness:.013,side:T.DoubleSide})
 m.name='Coastal / woven wind panels';m.shadowSide=T.DoubleSide
 fabric.set(kind,m);return m
}
export function rig(b,kind,lod){
 if(kind==='catamaran'&&lod===2)return
 b.put(sailMesh(kind,lod),0,0,0,1,1,1,0xffffff,canvas(kind))
}
