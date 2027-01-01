/* Local coordinates: front is +Z, up is +Y. Geometry can be authored once, then
 * placed at any yaw and instanced by shape/material. The descriptor is useful
 * to gameplay too: each placement carries blocking volumes and named sockets. */
import * as T from 'three'
import {propMaterial} from '../surfaces/surfaces.js'
export const PI=Math.PI,TAU=PI*2,Y=new T.Vector3(0,1,0)
export function seeded(s){
 let v=(s??1)>>>0
 const r=()=>((v=Math.imul(v,1664525)+1013904223>>>0)/4294967296)
 r.pick=a=>a[Math.floor(r()*a.length)]
 return r
}
const geometries={
 box:new T.BoxGeometry(1,1,1), plane:new T.PlaneGeometry(1,1),
 rod:new T.CylinderGeometry(.5,.5,1,10), drum:new T.CylinderGeometry(.5,.5,1,24),
 ball:new T.SphereGeometry(.5,10,7), globe:new T.IcosahedronGeometry(.5,0), frond:new T.IcosahedronGeometry(.5,1),
 ring:new T.TorusGeometry(.47,.03,7,36)
}
// Reference canonical primitives when a compiled group is rehydrated. Creating
// a second set would split the native geometry/instance caches at a block edge.
export const streetPrimitives=Object.freeze(geometries)
export function nameBatch(mesh,shadows=true){
 const mat=mesh.material,fast=mat.isMeshBasicMaterial||mat.bxNativeSurface
 mesh.receiveShadow=shadows&&!fast
 mesh.castShadow=shadows&&(!fast||mat.name==='glass.curtain')&&mat.name!=='glass'&&mat.name!=='green'
 mesh.name='batch/'+(mat.name||mat.type)
}
// Unit box chart. Physical edge lengths come from the instance matrix.
{
 const g=geometries.box,u=g.attributes.uv
 const edge=new T.BufferAttribute(new Float32Array(4*u.count),4)
 for(let j=0;j<u.count;j++)edge.setXYZW(j,u.getX(j),u.getY(j),-1,0)
 g.setAttribute('finish',edge)
}
let _v=new T.Vector3(),_s=new T.Vector3(),_q=new T.Quaternion(),_e=new T.Euler()
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
function xform(x,y,z,a=0){
 return new T.Matrix4().makeRotationY(a).setPosition(x,y,z)
}
export function atPoint(x,y,z,yaw,p){
 const c=Math.cos(yaw),s=Math.sin(yaw)
 return {x:x+c*p.x+s*p.z,y:y+(p.y??0),z:z+c*p.z-s*p.x,yaw:yaw+(p.yaw??0)}
}
const stagingMatrix=new T.Matrix4()
export class Build {
 // Use a compact staging buffer for street cells with thousands of fittings.
 // Authoring callers can still inspect and edit individual Matrix4 objects.
 static buffered(){
    const build=new Build()
    build.packed=true
    return build
 }
 constructor(root=new T.Group(),parent=null,xf=new T.Matrix4()){
  this.root=root;this.xf=xf;this.batches=parent?.batches||new Map()
  this.boxes=parent?.boxes||[];this.points=parent?.points||[];this.overlays=parent?.overlays||[]
  this.yaw=0;this.packed=parent?.packed??false
 }
 at(x=0,y=0,z=0,a=0){
  const b=new Build(this.root,this,this.xf.clone().multiply(xform(x,y,z,a)));b.yaw=this.yaw+a;return b
 }
 put(shape,x,y,z,w,h,d,tint,kind='solid',rx=0,ry=0,rz=0){
  const mat=typeof kind==='string'?propMaterial(kind):kind
  const geo=typeof shape==='string'?geometries[shape]:shape
  const k=geo.id+':'+mat.id
  let b=this.batches.get(k)
  if(!b){b={geo,mat,m:[],c:[],rows:null};this.batches.set(k,b)}
  const rotate=rx?.isQuaternion?rx:_q.setFromEuler(_e.set(rx,ry,rz,'YXZ'))
  const mx=(this.packed?stagingMatrix:new T.Matrix4()).compose(_v.set(x,y,z),rotate,_s.set(w,h,d)).premultiply(this.xf)
  if(this.packed){
     const offset=b.c.length*16
     if(!b.rows)b.rows=new Float32Array(64)
     else if(offset>=b.rows.length){
        const rows=new Float32Array(offset*2)
        rows.set(b.rows);b.rows=rows
     }
     mx.toArray(b.rows,offset)
  }else b.m.push(mx)
  b.c.push(tint??0xffffff);return this
 }
 box(x,y,z,w,h,d,tint,kind,ry=0,rz=0,rx=0){return this.put('box',x,y,z,w,h,d,tint,kind,rx,ry,rz)}
 plane(x,y,z,w,h,c,mat,a=0,r=0){return this.put('plane',x,y,z,w,h,1,c,mat,r,a)}
 rod(x,y,z,r,h,c,mat='coat',rx=0,rz=0,round=false){return this.put(round?'drum':'rod',x,y,z,2*r,h,2*r,c,mat,rx,0,rz)}
 line(a,b,r,c,kind='coat',square=false){
  const d=v(...b).sub(v(...a)),l=d.length();if(l<.001)return this
  const q=new T.Quaternion().setFromUnitVectors(Y,d.normalize())
  return this.put(square?'box':'rod',(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,2*r,l,2*r,c,kind,q)
 }
 plant(x,y,z,w,h,d,c,r=0){return this.put('frond',x,y,z,w,h,d,c,'green',0,r,.28*Math.sin(x+z))}
 solid(x,z,w,d,h=3,y=0,id='body',yaw=0){
  const p=v(x,y,z).applyMatrix4(this.xf)
  this.boxes.push({x:p.x,y:p.y,z:p.z,w,h,d,yaw:yaw+this.yaw,id})
  return this
 }
 anchor(name,x,y,z,yaw=0,extra={}){
  const p=v(x,y,z).applyMatrix4(this.xf);this.points.push({name,x:p.x,y:p.y,z:p.z,yaw:this.yaw+yaw,...extra});return this
 }
 attach(node,x=0,y=0,z=0,yaw=0){
  node.applyMatrix4(this.xf.clone().multiply(xform(x,y,z,yaw)));this.root.add(node);return node
 }
 finish(options){
  const iter=this.finishSteps(options)
  let step
  do{step=iter.next()}while(!step.done)
  return step.value
 }
 // Keep the group private while preparing batches. Activation, shadows and
 // physics happen against the same completed object as the synchronous path.
 *finishSteps({shadows=true,name=''}={}){
  let work=0
  if(name)this.root.name=name
  const cc=new T.Color()
  for(const b of this.batches.values()){
   const count=b.rows?b.c.length:b.m.length
   const mesh=new T.InstancedMesh(b.geo,b.mat,count)
   nameBatch(mesh,shadows)
   if(b.rows){
      mesh.instanceMatrix.array.set(b.rows.subarray(0,count*16))
      b.rows=null
      for(let i=0;i<count;i++)mesh.setColorAt(i,cc.set(b.c[i]))
   }else for(let i=0;i<count;i++){mesh.setMatrixAt(i,b.m[i]);mesh.setColorAt(i,cc.set(b.c[i]))}
   mesh.computeBoundingSphere()
   this.root.add(mesh)
   work+=count+28
   if(work>=448){work=0;yield}
  }
  this.batches.clear()
  this.root.userData.colliders=this.boxes;this.root.userData.anchors=this.points
  return {root:this.root,colliders:this.boxes,anchors:this.points}
 }
}
export function disposeBuilt(group){group.traverse(m=>{if(m.isInstancedMesh)m.dispose()});group.removeFromParent()}
export function canvasMap(w,h,paint,{transparent=false,bright=1,unlit=true,name='sign',readback=false}={}){
 // Authoring can inspect shapes and sockets in Node without a DOM. Only the
 // browser creates the actual procedural canvas and GPU-facing material.
 if(typeof document==='undefined'){
  const proto=unlit?new T.MeshBasicMaterial():new T.MeshStandardMaterial()
  proto.name=name;proto.transparent=transparent;proto.depthWrite=!transparent
  return proto
 }
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 paint(c.getContext('2d',readback?{willReadFrequently:true}:undefined),w,h)
 const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;m.anisotropy=4
 const opt={map:m,transparent,depthWrite:!transparent,color:new T.Color().setScalar(bright)}
 let mat=unlit?new T.MeshBasicMaterial(opt):new T.MeshStandardMaterial(opt);mat.name=name;return mat
}
const cache=new Map()
export function drawOnce(name,w,h,fn,opt={}){
 if(!cache.has(name))cache.set(name,canvasMap(w,h,fn,{...opt,name}));return cache.get(name)
}
export function decalText(g,str,x,y,size,color,max,weight=800,font='Microsoft YaHei',align='center'){
 g.save();g.fillStyle=color;g.font=weight+' '+size+'px "'+font+'","Microsoft YaHei",sans-serif';g.textAlign=align;g.textBaseline='middle'
 g.fillText(str,x,y,max);g.restore()
}
export function shadowPatch(){
 return drawOnce('soft.occlusion',128,128,(g,w,h)=>{
 const f=g.createRadialGradient(64,64,0,64,64,64)
 f.addColorStop(0,'rgba(4,9,20,.67)');f.addColorStop(.45,'rgba(10,16,33,.37)');f.addColorStop(1,'rgba(10,18,24,0)')
 g.fillStyle=f;g.fillRect(0,0,w,h)
 },{transparent:true})
}
export function foot(b,x,z,w,d,alpha=1,y=.019){
 b.plane(x,y,z,w,d,0xffffff,shadowPatch(),0,-Math.PI/2)
}
