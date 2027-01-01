import {V,a,s,hero,props,step,log,equip,dispose} from './harness.mjs'
import {measure,modes,base} from './mesh.mjs'
import {PerspectiveCamera,Matrix4} from 'three'
import {shell} from './hull.mjs'
const {min,max,abs,round,sin,cos,ceil,floor}=Math
const W=720,H=405,N=W*H
const body=new Float32Array(N),metal=new Float32Array(N),section=new Uint8Array(N),occ=new Uint8Array(N)
const tmp=V(),mat=new Matrix4(),cam=new PerspectiveCamera(39,16/9,.037,100)
const mm=v=>Math.round(v*1000)
const fov={'02':39,'08':35,'09':42,'36':16,'41':37}
function triangle(x,y,z,l,u,b,c,kind,colour){
 let ax=x[l],ay=y[l],az=z[l],bx=x[u]-ax,by=y[u]-ay,bz=z[u]-az,cx=x[b]-ax,cy=y[b]-ay,cz=z[b]-az
 const det=bx*cy-cx*by
 if(abs(det)<1e-6)return
 const lo=max(0,ceil(min(ax,x[u],x[b]))),hi=min(W-1,floor(max(ax,x[u],x[b])))
 const low=max(0,ceil(min(ay,y[u],y[b]))),high=min(H-1,floor(max(ay,y[u],y[b])))
 for(let iy=low;iy<=high;iy++)for(let ix=lo;ix<=hi;ix++){
   const px=ix-ax,py=iy-ay
   const r=(px*cy-py*cx)/det,t=(bx*py-by*px)/det
   if(r<0||t<0||r+t>1)continue
   const d=az+r*bz+t*cz,p=iy*W+ix
   if(d<c[p]){c[p]=d;kind[p]=colour}
 }
}
function coverage(side,yaw,pitch,id,low=false){
 body.fill(4);metal.fill(4);section.fill(0);occ.fill(0)
 const aim=id==='36'?.85:1
 const axis=V(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)),right=V(-cos(yaw),0,sin(yaw))
 cam.fov=56+(fov[id]-56)*aim
 cam.position.copy(axis).multiplyScalar(-1.97+.704*aim).addScaledVector(right,(low?.582:.854)*side)
 cam.position.y+=low?1.562:1.58
 cam.lookAt(cam.position.clone().add(axis));cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
 const mvp=new Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
 function cast(m,g){
  const geom=m.geometry,A=geom.attributes,P=A.position,count=P.count,index=geom.index?.array
  const x=new Float32Array(count),y=new Float32Array(count),z=new Float32Array(count)
  const mask=new Uint8Array(count)
  mat.multiplyMatrices(mvp,m.matrixWorld)
  if(!g)m.skeleton.update()
  const limit=s.prop.muzzle.z*(id==='41'?.34:.52)
  for(let i=0;i<count;i++){
   tmp.fromBufferAttribute(P,i)
   if(!g)m.applyBoneTransform(i,tmp)
   mask[i]=g?(tmp.z>=limit?2:1):(m.name.includes('hair')||m.name.includes('face')?2:1)
   tmp.applyMatrix4(mat)
   x[i]=(tmp.x+1)*W*.5;y[i]=(1-tmp.y)*H*.5;z[i]=tmp.z
  }
  if(index)for(let i=0;i<index.length;i+=3)triangle(x,y,z,index[i],index[i+1],index[i+2],g?metal:body,g?section:occ,mask[index[i]])
  else for(let i=0;i<count;i+=3)triangle(x,y,z,i,i+1,i+2,g?metal:body,g?section:occ,mask[i])
 }
 hero.root.traverseVisible(m=>{if(m.isSkinnedMesh&&!m.name.includes('edge'))cast(m,false)})
 cast(s.prop.body,true);cast(s.prop.mag,true)
 let housing=0,barrel=0,count=0,hair=0,visible=0,tip=0
 for(let i=0;i<N;i++)if(section[i]){
   count++
   if(section[i]===2)tip++
   if(metal[i]<body[i]){
      visible++
      if(section[i]===2)barrel++
      else housing++
   }else if(occ[i]===2)hair++
 }
 return {seen:round(100*visible/count),barrel:round(100*barrel/tip),case:round(100*housing/(count-tip)),hair:round(100*hair/count),area:visible}
}
const argv=process.argv.slice(2),ids=argv.filter(x=>x.length===2)
const angles=argv.includes('--angles')?[[-.3,0],[-.15,0],[0,0],[.3,0],[.65,0],[.81,0],[0,-.33],[0,.33],[0,.629],[0,-.63]]:[[0,-.022]]
for(const id of ids.length?ids:Object.keys(fov)){
 await equip(id)
 const sample=shell(s.prop)
 for(const low of argv.includes('--low')?[true]:[false]){
 for(const side of argv.includes('--left')?[-1]:[-1,1])for(const [yaw,pitch] of angles){
   const q={...base,low,side,peek:1,dist:low?.515:.462,edge:.032}
   const p=step({cover:q,aim:1,fire:0,yaw:yaw*(-side),pitch},27)
   const d=measure({stride:angles.length>1?11:3,contact:sample,edge:q.edge})
   const hit=Object.entries(d.bump).filter(([k,v])=>!/Digit|Hand|Forearm/.test(k)&&v>2).map(([k,v])=>k+'='+v).join(',')
   const {seen,barrel,case:casePct,hair,area}=coverage(side,s.yaw,pitch,id,low)
   console.log(id,side<0?'L':'R',yaw,pitch,s.coverBreach?'block':'ok','x',mm(p.head.x),mm(s.coverLine.muzzle.x),'gun',seen,'tip',barrel,'body',casePct,'hair',hair,'px',area,'gap',...p.contacts.map(c=>mm(c.gap)),'wall',JSON.stringify(d.wall),'hits',hit||'-')
 }
 }
}
dispose()