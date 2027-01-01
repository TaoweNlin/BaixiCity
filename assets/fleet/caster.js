import * as T from 'three'

// A caster is generated from transverse cuts through the low-detail shell.
// Support planes retain the real front and rear overhangs, wheel positions,
// rake of the glasshouse, and roof height. The support polygon is deliberately
// coarser around small ornamental trim. All source coordinates remain metric.
const masks=new Set([0,1,2,14,17,18,20,21,22,30,32])
const gamma=(x)=>Math.max(-1,Math.min(1,x))
// Cut indexed edges instead of projecting a whole slab onto one plane.
// Otherwise a wheel can extend its contact patch into the next station.
export function castHull(geometry,dimensions,count=29,sides=16,loose=false){
 const p=geometry.attributes.position.array,index=geometry.index.array
 const finish=geometry.attributes.partKind?.array
 const top=dimensions.h+.095,half=dimensions.w*.5+.012
 const directions=Array.from({length:sides},(_,j)=>{
  const a=j*(Math.PI*2/sides)
  return [Math.cos(a),Math.sin(a)]
 })
 const C=Math.sin(2*Math.PI/sides)
 const minimum=geometry.boundingBox.min.z,maximum=geometry.boundingBox.max.z
 const length=maximum-minimum
 const stops=Array.from({length:count},(_,j)=>{
  const t=j/(count-1)
  return minimum+length*(.004+.992*(.57*t+.43*(.5-.5*Math.cos(t*Math.PI))))
 })
 const rings=stops.map(()=>new Float32Array(sides).fill(-Infinity))
 const touch=(a,b)=>{
  const z0=p[a+2],z1=p[b+2]
  if(Math.abs(z0-z1)<.00001)return
  const lo=Math.min(z0,z1),hi=Math.max(z0,z1)
  let l=0,h=count
  while(l<h){
   const mid=(l+h)>>1
   if(stops[mid]<lo)l=mid+1
   else h=mid
  }
  for(let j=l;j<count&&stops[j]<=hi;j++){
   const t=(stops[j]-z0)/(z1-z0)
   const x=p[a]+(p[b]-p[a])*t,y=p[a+1]+(p[b+1]-p[a+1])*t
   if(!loose&&(Math.abs(x)>half||y>top))continue
   const support=rings[j]
   for(let k=0;k<sides;k++){
    const d=directions[k],q=x*d[0]+y*d[1]
    if(q>support[k])support[k]=q
   }
  }
 }
 for(let i=0;i<index.length;i+=3){
  if(finish&&!masks.has(finish[index[i]]))continue
  const a=3*index[i],b=3*index[i+1],c=3*index[i+2]
  touch(a,b);touch(b,c);touch(c,a)
 }
 const pos=[],tri=[]
 for(let j=0;j<count;j++){
  const heights=rings[j]
  if(!Number.isFinite(heights[0]))continue
  const base=pos.length/3
  for(let k=0;k<sides;k++){
   const m=(k+1)%sides
   const a=directions[k],b=directions[m],u=heights[k],v=heights[m]
   let x=(u*b[1]-v*a[1])/C,y=(a[0]*v-b[0]*u)/C
   if(!loose){
    // Cardinal support directions bound the true roof line. Keep the
    // grain of the hull inside visible paint to prevent false self-shadow.
    const dx=Math.min(.049,.048*dimensions.w)
    x=(half-dx)*gamma(x/half)
    y=Math.max(-.002,Math.min(top,y)-Math.min(.058,Math.max(0,y)*.14))
   }
   pos.push(x,y,loose?stops[j]:stops[j]*(1-Math.min(.013,.072/dimensions.l)))
   if(base){
    const start=base-sides
    tri.push(start+k,start+m,base+m,start+k,base+m,base+k)
   }
  }
 }
 const last=pos.length/3-sides
 if(last<=0)return null
 for(let k=1;k<sides-1;k++)tri.push(0,k+1,k,last,last+k,last+k+1)
 // Adjacent support planes can meet at the exact same section vertex.
 const filtered=[]
 for(let j=0;j<tri.length;j+=3){
  const a=3*tri[j],b=3*tri[j+1],c=3*tri[j+2]
  const ax=pos[b]-pos[a],ay=pos[b+1]-pos[a+1],az=pos[b+2]-pos[a+2]
  const bx=pos[c]-pos[a],by=pos[c+1]-pos[a+1],bz=pos[c+2]-pos[a+2]
  if((ay*bz-az*by)**2+(az*bx-ax*bz)**2+(ax*by-ay*bx)**2>1.e-14)filtered.push(tri[j],tri[j+1],tri[j+2])
 }
 const g=new T.BufferGeometry()
 g.name='BX shadow hull'
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setIndex(filtered)
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 return g
}

const shadowSurface=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide})
shadowSurface.name='BX projected hull'
export function casterParts(parts,size){
 const source=parts.low.find(o=>o.type==='base')
 if(!source)return null
 const body=castHull(source.geo,size,size.l>7?38:27)
 const leaf=parts.parts.find(o=>o.type==='driverDoor')
 const door=leaf?castHull(leaf.geo,size,9,8,true):null
 return body?{body,door}:null
}
export function bindCaster(frame,lod,shared,chassis,driverDoor,mirrors){
 if(!shared.caster)return
 const make=geo=>{
  const mesh=new T.Mesh(geo,shadowSurface)
  mesh.name=geo.name
  mesh.userData.shadowOnly=true;mesh.userData.gi=false
  mesh.receiveShadow=false;mesh.castShadow=true
  return mesh
 }
 const body=make(shared.caster.body)
 frame.add(body)
 mirrors.push([chassis,body])
 let door=null
 if(shared.caster.door&&driverDoor){
  door=make(shared.caster.door);body.add(door)
  mirrors.push([driverDoor,door])
 }
 // Rigid shadow meshes share the animated chassis and door transforms.
 // Only their reduced silhouettes enter the shadow cascades.
 lod.traverse(o=>{if(o.isMesh)o.castShadow=false})
 return door
}
