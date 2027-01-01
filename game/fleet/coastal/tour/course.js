import * as T from 'three'

// Store knots by *distance*, so the wake is unchanged at different update
// rates and the outer edge is not pulled sideways with the stern in a turn.
// Samples stay in the vessel parent's XZ plane. The parent may be translated
// or yawed. Pitch and heave belong on the sprung frame, not this root.
const step=.641,size=108
const wrap=v=>Math.atan2(Math.sin(v),Math.cos(v))
export function followWake(ship,wash){
 const rest=wash.geometry,positions=rest.getAttribute('position').array
 const strip=rest.getAttribute('finish').array
 const x=new Float64Array(size),z=x.slice(),yaw=x.slice()
 const localX=new Float64Array(size+1),localZ=localX.slice(),lateral=localX.slice(),forward=localX.slice()
 const l=positions.length/3
 const distance=new Float32Array(l)
 const pivot=new Float32Array(l)
 const W=wash.scale.x,L=wash.scale.z
 for(let i=0;i<l;i++){
  const u=positions[3*i+2]*L
  // Side ripples first follow the hull, propeller wash starts at the transom.
  pivot[i]=strip[2*i]<1.5?-4.726:-13.281
  distance[i]=Math.max(0,pivot[i]-u)
 }
 let current=null,initialized=false,head=0,n=0,left=0,bend=0,changed=false
 let prevX=0,prevZ=0,prevYaw=0
 function push(X,Z,Y){
  head=(head+1)%size
  x[head]=X;z[head]=Z;yaw[head]=Y
  n=Math.min(size,n+1)
 }
 function clean(){
  if(changed){
   const v=current.getAttribute('position')
   v.array.set(positions);v.needsUpdate=true;changed=false
  }
 }
 function clear(){
  initialized=false;head=0;n=0;left=0;bend=0
  clean()
 }
 function update(dt,speed){
  if(!wash.visible){clear();return}
  const X=ship.position.x,Z=ship.position.z,Y=ship.rotation.y+wash.rotation.y
  const dx=X-prevX,dz=Z-prevZ,stepYaw=wrap(Y-prevYaw)
  const delta=Math.hypot(dx,dz)
  if(!initialized||delta>Math.max(4.227,Math.abs(speed*dt)*2.5+.611)||Math.abs(stepYaw)>.872){
   clear();initialized=true;push(X,Z,Y)
   prevX=X;prevZ=Z;prevYaw=Y
   return
  }
  if(delta<.000001&&Math.abs(stepYaw)<.000002)return
  // A long straight needs no new vertex stream. Keep recording positions in
  // case a bend starts during the next frame.
  if(Math.abs(stepYaw)>.000063)bend=51
  else bend=Math.max(0,bend-delta)
  for(let d=step-left;d<=delta&&delta>1e-9;d+=step){
   const u=d/delta
   push(prevX+dx*u,prevZ+dz*u,prevYaw+stepYaw*u)
  }
  left=(left+delta)%step
  prevX=X;prevZ=Z;prevYaw=Y
  if(!bend){clean();return}
  if(!current){
   current=wash.geometry=rest.clone()
   current.name='BX 73 / course record'
   current.getAttribute('position').setUsage(T.DynamicDrawUsage)
   current.boundingSphere=new T.Sphere(new T.Vector3(0,.079,-5),57)
   current.boundingBox=new T.Box3(new T.Vector3(-57,-.12,-62),new T.Vector3(57,.25,52))
  }
  const C=Math.cos(Y),S=Math.sin(Y)
  // Convert each historical tangent once for all seven streamers.
  for(let i=0;i<=n;i++){
   let px=X,pz=Z,angle=Y
   if(i){
    const j=(head-i+1+size)%size
    px=x[j];pz=z[j];angle=yaw[j]
   }
   localX[i]=(px-X)*C-(pz-Z)*S
   localZ[i]=(px-X)*S+(pz-Z)*C
   lateral[i]=Math.cos(angle-Y)
   forward[i]=Math.sin(angle-Y)
  }
  const out=current.getAttribute('position')
  for(let i=0;i<l;i++){
   const d=distance[i]
   if(!d)continue
   const offset=(d-left)/step
   const a=offset<0?0:Math.min(n,Math.floor(offset)+1)
   const b=Math.min(a+1,n)
   const u=a===0?d/Math.max(.00001,left):a===n?0:offset+1-a
   const r=positions[3*i]*W,p=pivot[i]-Math.max(0,(offset+1-n)*step)
   const f=forward[a]+u*(forward[b]-forward[a])
   const g=lateral[a]+u*(lateral[b]-lateral[a])
   const pointX=localX[a]+u*(localX[b]-localX[a])
   const pointZ=localZ[a]+u*(localZ[b]-localZ[a])
   out.array[3*i]=(pointX+g*r+f*p)/W
   out.array[3*i+2]=(pointZ+g*p-f*r)/L
  }
  out.needsUpdate=true
  changed=true
 }
 return {update,dispose(){
  if(current){wash.geometry=rest;current.dispose();current=null}
 }}
}
