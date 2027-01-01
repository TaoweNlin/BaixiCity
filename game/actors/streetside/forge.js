import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {streetMap,stampUV} from './lettering.js'
import {panelWriter} from './patina.js'

// Near assets bake to one reusable vertex-colour paint mesh, plus a shared
// translucent layer where needed. Author in metres. Angles use YXZ order.
export const pi=Math.PI,tau=2*pi,pm=[-1,1]
export const ink=0x182a3d,deep=0x11202f,rubber=0x202735,enamel=0xeff3ec,
  steel=0x79909d,chrome=0xb2c2c9,concrete=0xb7b4ad,wood=0xc08654,oak=0x945634,
  cream=0xffedce,orange=0xff623f,yellow=0xffba31,teal=0x168f94,mint=0x83ebd2,ice=0xb9f5fa,
  sky=0x6fbbe9,rose=0xec6462,red=0xcc3236,olive=0x3f775b
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),up=v(0,1)
const q=a=>a?.isQuaternion?a:new T.Quaternion().setFromEuler(new T.Euler(...(Array.isArray(a)?a:[0,a||0,0]),'YXZ'))
const abc=a=>Array.isArray(a)?v(...a):a
const mat=(x,y,z,w,h,d,e)=>new T.Matrix4().compose(v(x,y,z),q(e),v(w,h,d))
const tags={
  paint:[.41,.072,0,1],body:[.65,.018,0,1],metal:[.338,.483,0,2],alloy:[.248,.556,0,2],
  rubber:[.899,.01,0,3],wood:[.67,.016,0,4],stone:[.848,.025,0,5],canvas:[.822,.013,0,6],
  plant:[.698,.009,0,7],neon:[.49,.046,1.36,0],led:[.392,.04,.654,0],screen:[.25,.186,.061,0],
  glass:[.205,.264,.03,0],print:[.597,.033,.161,0],label:[.529,.031,.024,0]
}
let finish,pane,proxy
export function streetMaterial(glass=false,lod=0){
 if(lod>0&&!glass){
   if(!proxy){
     proxy=new T.MeshStandardMaterial({map:streetMap(),vertexColors:true,side:T.DoubleSide})
     proxy.name='streetside.plate'
   }
   return proxy
 }
 if(glass){
  if(!pane){
    pane=new T.MeshStandardMaterial({color:0xacc9da,vertexColors:true,transparent:true,opacity:.33,roughness:.152,metalness:.186,side:T.DoubleSide,depthWrite:false})
    pane.name='glass'
   }
  return pane
 }
 if(finish)return finish
 finish=new T.MeshStandardMaterial({color:0xffffff,map:streetMap(),vertexColors:true,side:T.DoubleSide})
 finish.name='streetside.enamel'
 return finish
}
class Batch{
 constructor(){this.p=[];this.n=[];this.c=[];this.uv=[];this.mat=[];this.panel=[];this.ix=[]}
 part(mesh,transform,color,finish,stamp){
   const {position,normal,uv}=mesh.attributes,n0=this.p.length/3
   const cc=new T.Color(color),p=v(),n=v(),mat3=new T.Matrix3().getNormalMatrix(transform)
   const id=mesh.index,fields=Array.isArray(finish)?finish:tags[finish]??tags.paint
   const rect=stamp?stampUV(stamp):null
   const writePanel=panelWriter(mesh,transform,this.panel)
   const e=transform.elements,offset=(e[12]*.713+e[13]*2.486+e[14]*1.679)%1
   const phase=fields[3]+.248*(offset<0?1+offset:offset)
   for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i).applyMatrix4(transform)
    n.fromBufferAttribute(normal,i).applyNormalMatrix(mat3)
    const bevel=1-Math.max(Math.abs(n.x),Math.abs(n.y),Math.abs(n.z))
    const dark=1-.287*Math.max(0,-n.y)-.303*Math.exp(-Math.max(p.y,0)*7.14)+bevel*.218
    this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);this.mat.push(fields[0],fields[1],fields[2],phase);writePanel(i)
    this.c.push(cc.r*dark,cc.g*dark,cc.b*dark)
    if(rect)this.uv.push(rect[0]+uv.getX(i)*rect[2],rect[1]+uv.getY(i)*rect[3])
    else this.uv.push(.03125,.97949)
   }
   const count=id?id.count:position.count
   for(let i=0;i<count;i++)this.ix.push(n0+(id?id.getX(i):i))
 }
 build(){
   if(!this.p.length)return null
   const g=new T.BufferGeometry()
   for(const [k,a,s] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['uv',this.uv,2],['faceFinish',this.mat,4],['panelUV',this.panel,4]]){
     g.setAttribute(k,new T.Float32BufferAttribute(a,s))
   }
   g.afRigid=true
   g.setIndex(this.ix);g.computeBoundingBox();g.computeBoundingSphere()
   return g
 }
}
const cube=new T.BoxGeometry(1,1,1),base=new T.PlaneGeometry(1,1)
const orb=new T.SphereGeometry(.5,9,6),leaf=new T.IcosahedronGeometry(.5,0)
const circles=new Map()
const cylinder=(n,r=1)=>{
 const key=n+'-'+r
 if(!circles.has(key))circles.set(key,new T.CylinderGeometry(r,1,1,n))
 return circles.get(key)
}
const profiles=new Map()
function round(w,h,d,r){
 r=Math.min(w*.47,h*.47,d*.47,r)
 const key=[w,h,d,r].join('/')
 if(!profiles.has(key))profiles.set(key,new RoundedBoxGeometry(w,h,d,1,r))
 return profiles.get(key)
}
export class Forge{
 constructor(coarse=false,variant=0,parent=null,xf=new T.Matrix4(),yaw=0){
  this.xf=xf;this.yaw=yaw;this.low=coarse;this.variant=variant
  this.colour=parent?.colour??new Batch()
  this.glass=parent?.glass??new Batch()
  this.solids=parent?.solids??[];this.occlusion=parent?.occlusion??[]
 }
 at(x=0,y=0,z=0,yaw=0){return new Forge(this.low,this.variant,this,this.xf.clone().multiply(mat(x,y,z,1,1,1,yaw)),this.yaw+yaw)}
 piece(g,x,y,z,w,h,d,c,tag='paint',rot=0,stamp){
  const glass=tag==='glass'&&!this.low
  const matrix=mat(x,y,z,w,h,d,rot).premultiply(this.xf)
  ;(glass?this.glass:this.colour).part(g,matrix,tag==='glass'&&this.low?0x62909c:c,tag,stamp)
  return this
 }
 box(x,y,z,w,h,d,c,tag='paint',r=0,rot=0){
   if(!this.low&&r>0)return this.piece(round(w,h,d,r),x,y,z,1,1,1,c,tag,rot)
   return this.piece(cube,x,y,z,w,h,d,c,tag,rot)
 }
 label(id,x,y,z,w,h,rot=0,tag='print',c=0xffffff){
  return this.piece(base,x,y,z,w,h,1,c,tag,rot,id)
 }
 shade(x,y,z,w,h,rot=0,opacity=.47,feather=.034,oval=0){
   if(this.low)return this
   this.glass.part(base,mat(x,y,z,w,h,1,rot).premultiply(this.xf),0xffffff,[feather,oval,opacity,8])
   return this
 }
 sheet(x,y,z,w,h,c,tag='paint',rot=0){return this.piece(base,x,y,z,w,h,1,c,tag,rot)}
 cylinder(x,y,z,r,h,c,tag='metal',rot=0,top=1,n=12){
   return this.piece(cylinder(this.low?5:n,top),x,y,z,r,h,r,c,tag,rot)
 }
 ball(x,y,z,w,h,d,c,tag='paint',rot=0,simple=false){return this.piece(simple||this.low?leaf:orb,x,y,z,w,h,d,c,tag,rot)}
 line(a,b,r,c,tag='metal',square=false){
   const start=abc(a),end=abc(b),delta=end.clone().sub(start),h=delta.length()
   if(h<.0001)return this
   const mid=start.add(end).multiplyScalar(.5),rot=new T.Quaternion().setFromUnitVectors(up,delta.normalize())
   return square||this.low?this.box(mid.x,mid.y,mid.z,2*r,h,2*r,c,tag,0,rot):this.cylinder(mid.x,mid.y,mid.z,r,h,c,tag,rot,1,8)
 }
 cable(points,r,c,tag='rubber',n=16,radial=6){
   if(this.low){
     for(let i=1;i<points.length;i++)this.line(points[i-1],points[i],r,c,tag)
     return this
   }
   return this.piece(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(abc)),n,r,radial,false),0,0,0,1,1,1,c,tag)
 }
 ring(x,y,z,r,t,c,tag='metal',rot=0,n=24,radial=6){
   return this.piece(new T.TorusGeometry(r,t,this.low?3:radial,this.low?8:n),x,y,z,1,1,1,c,tag,rot)
 }
 mesh(g,x,y,z,c,tag='paint',rot=0){return this.piece(g,x,y,z,1,1,1,c,tag,rot)}
 face(pts,c,tag='paint'){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3))
  if(pts.length===4)g.setIndex([0,1,2,0,2,3])
  g.computeVertexNormals();return this.mesh(g,0,0,0,c,tag)
 }
 solid(x,z,w,d,h,y=0,kind='body'){
   const p=v(x,y,z).applyMatrix4(this.xf)
   this.solids.push([p.x,p.z,w,d,h,p.y,kind,this.yaw]);return this
 }
 ao(x,z,w,d){
   const p=v(x,0,z).applyMatrix4(this.xf)
   this.occlusion.push([p.x,p.z,w,d,this.yaw]);return this
 }
 done(){return {main:this.colour.build(),pane:this.glass.build(),boxes:this.solids,shadows:this.occlusion}}
}
export const top=[-pi/2,0,0],X=[0,0,-pi/2],Z=[pi/2,0,0]
