import * as T from 'three'
const TAU=Math.PI*2
// Surface coordinates are longitudinal distance, then angle. A continuous
// grid and additive linear colours give a thin warm centre / diffuse halo
// without a clipped end cap. Both render paths consume the same geometry.
function membrane(m,n,sample){
 const p=[],rgb=[],uv=[],tri=[]
 for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
    const u=i/m,v=j/n,k=i*(n+1)+j
    const [x,y,z,r,g,b]=sample(u,v)
    p.push(x,y,z);rgb.push(r,g,b);uv.push(u,v)
    if(i*j)tri.push(k-n-2,k-1,k,k-n-2,k,k-n-1)
 }
 const g=new T.BufferGeometry()
 g.setIndex(tri);g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.computeVertexNormals();g.computeBoundingSphere()
 return g
}
function light(g,parent,name){
 const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,depthWrite:false,transparent:true,blending:T.AdditiveBlending})
 m.userData.dynamicColor=true;m.forceSinglePass=true
 const mesh=new T.Mesh(g,m)
 mesh.name=name;mesh.userData.skipTide=true;parent.add(mesh)
 return mesh
}
const amp=(m,n)=>m.material.color.setRGB(n,n,n)
function plume(core){
 return membrane(32,16,(u,v)=>{
   const theta=TAU*v
   const phase=TAU*(u*3.12-.093)
   const lobe=(.5+.5*Math.cos(phase))**3
   const radius=(core?.051:.086)*(1-u)**(core?.91:.646)*(1+(.042+.138*u)*Math.cos(phase)+.039*Math.sin(theta*3+u*3.8))
   const e=(core?1.8:.489)*(1-u)**1.24*(.561+.68*lobe)
   return [Math.cos(theta)*radius,-u,Math.sin(theta)*radius,e*(core?.699:.143),e*(core?1.52:1.08),e*1.913]
 })
}
const blue=plume(false),white=plume(true)
export function plasma(parent,side){
 const glow=light(blue,parent,'离子流 / 外焰'),jet=light(white,parent,'离子流 / 内焰')
 const haze=light(blue,parent,'离子流 / 扩散')
 for(const m of [glow,jet,haze])m.position.y=-.267
 return (power,t)=>{
   const flicker=.05*Math.sin(t*37.69+side)+.037*Math.sin(t*24.93+1.67*side)
   const l=.196+power*(1.15+flicker)
   for(const m of [glow,jet,haze])m.visible=power>.04
   glow.scale.set(1,l,1);jet.scale.set(.94,l*.85,.94);haze.scale.set(1.47,l*1.48,1.47)
   amp(glow,.889+.473*power);amp(jet,.818+.63*power);amp(haze,.262*power)
   return l
 }
}
