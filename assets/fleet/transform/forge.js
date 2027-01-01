// The side elevation is the assembly datum. Coordinates on the drawing are
// x aft, y down, z port. Convert once, before animating in metre space.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export const U=.00236,TAU=Math.PI*2,V=(x,y,z=0)=>new T.Vector3(x,-y,z),lerp=(x,y,t)=>x+(y-x)*t
export const D=(x,y,z=0)=>new T.Vector3(z,564-y,612-x).multiplyScalar(U)
export const sat=x=>Math.max(0,Math.min(1,x))
export const mix=(a,b,q)=>a.map((v,i)=>lerp(v,b[i],q))
export function soft(a,b,x){x=sat((x-a)/(b-a));return x*x*(3-2*x)}
export function group(g,name){let h=new T.Group;h.name=name;g?.add(h);return h}
export function joint(g,name,x,y,z=0){
 const pivot=group(g,name),slot=group(pivot,name+' · 基准')
 pivot.position.set(x,-y,z);slot.position.set(-x,y,-z)
 pivot.userData.channel=true
 return {pivot,slot}
}
export function bilateral(g,name,fn){
 return [1,-1].map(s=>{let h=group(g,name+(s>0?' L':' R'));h.scale.z=s;return fn(h,s)})
}
export function enamels(){
 const m={}
 function coat(key,name,c,r,f,e=0,b=0,opt={}){
   const spec={color:c,roughness:r,metalness:f,emissive:e,emissiveIntensity:b,side:T.DoubleSide,...opt}
   let p=m[key]=new T.MeshStandardMaterial(spec);p.name='ZX · '+name;p.userData.zx=key
   return p
 }
 coat('milk','霜瓷',0xe9ecff,.253,.23)
 coat('chalk','雾白',0xfffaff,.183,.115)
 coat('ash','暮银',0xa0a9c7,.323,.36)
 coat('sun','朱橙',0xff6509,.202,.22)
 coat('peel','蜜柑',0xff960d,.218,.22)
 coat('red','红橘',0xdf3807,.246,.32)
 coat('ink','深海蓝',0x19335e,.251,.52)
 coat('navy','靛青',0x224984,.24,.45)
 coat('lapis','群青',0x2159a8,.192,.4)
 coat('ocean','青蓝',0x007caa,.209,.51)
 coat('bay','碧水',0x10c6dc,.222,.43)
 coat('edge','切削高光',0xd6e2fa,.207,.78)
 coat('mach','抛丸钛',0x9498a9,.313,.72)
 coat('alu','锻铝',0xc4c5d2,.263,.64)
 coat('disc','刹车钢',0xaaa6aa,.328,.82)
 coat('brass','琥珀金',0xed920f,.26,.565)
 coat('gold','倒叉金',0xffbd30,.22,.62)
 coat('anod','煅青钢',0x404964,.284,.68)
 coat('bore','枪色',0x24293a,.334,.58)
 coat('spoke','拉丝石墨',0x292b39,.314,.72)
 coat('seal','碳纤',0x171b29,.466,.14)
 coat('black','消光内壁',0x0c0e17,.645,.04)
 coat('pneu','胎面',0x211e2a,.59,.06)
 coat('leather','鞍面',0x2d2938,.601,.065)
 coat('trim','缝线',0xec882a,.478,.09)
 coat('cyan','冷光',0x30f3ff,.15,.2,0x04dfff,2.3)
 coat('line','冰白灯芯',0xebffff,.156,.11,0x8effff,3.75)
 coat('ember','尾光',0xff3911,.161,.235,0xff3209,1.83)
 coat('bulb','热白灯芯',0xffc53c,.138,.21,0xff790d,3.35)
 coat('laser','指示蓝',0x18b5f5,.24,.289,0x00bce4,1.08)
 coat('tint','海绿夹膜',0x08728c,.132,.18,0x002f38,.42,{transparent:true,opacity:.56,depthWrite:false})
 coat('clear','晶蓝玻璃',0x32d8eb,.108,.35,0x006878,.42,{transparent:true,opacity:.42,depthWrite:false})
 coat('aqua','蓝晶侧翼',0xffffff,.196,.38,0,0,{vertexColors:true})
 return m
}
export function piece(g,m,geo,name){
 if(!m)throw new Error('finish missing: '+name)
 const h=new T.Mesh(geo,m);h.name=name||m.name
 h.castShadow=!m.transparent;h.receiveShadow=true;g.add(h)
 return h
}
const yAxis=new T.Vector3(0,1,0),zAxis=new T.Vector3(0,0,1)
export function link(g,m,a,b,r,R=r,n=20,open=false){
 let av=V(...a),bv=V(...b),d=bv.clone().sub(av)
 const h=piece(g,m,new T.CylinderGeometry(R,r,d.length(),n,1,open))
 h.position.lerpVectors(av,bv,.5);h.quaternion.setFromUnitVectors(yAxis,d.normalize());return h
}
export function pin(g,m,x,y,z,z2,r,R=r,n=24){return link(g,m,[x,y,z],[x,y,z2],r,R,n)}
export function ball(g,m,c,x,y=x,z=x,n=16){
 const h=piece(g,m,new T.SphereGeometry(1,n,Math.max(6,n>>1)));h.position.copy(V(...c));h.scale.set(x,y,z);return h
}
export function ring(g,m,pos,r,w,n=56,axis=[0,0,1],s=8){
 const h=piece(g,m,new T.TorusGeometry(r,w,s,n));h.position.copy(V(...pos))
 h.quaternion.setFromUnitVectors(zAxis,V(...axis).normalize());return h
}
export function tube(g,m,points,r,q=0,s=7){
 const path=new T.CatmullRomCurve3(points.map(p=>V(...p)))
 return piece(g,m,new T.TubeGeometry(path,q||Math.max(points.length*2,10),r,s,false))
}
export function hex(g,m,x,y,z,r=3,sub=m.bore){
 pin(g,sub,x,y,z-.4,z+.35,r*1.26,r*1.26,12)
 pin(g,m.mach,x,y,z+.35,z+r*.44,r,r*.82,10)
 pin(g,m.black,x,y,z+r*.44,z+r*.46,r*.45,r*.45,6)
}
export function bolt(g,m,p,axis,r=3){
 const u=V(...axis).normalize()
 const end=f=>[p[0]+r*u.x*f,p[1]-r*u.y*f,p[2]+r*u.z*f]
 link(g,m.bore,end(-.16),end(.06),r*1.32,r*1.27,14)
 link(g,m.alu,end(.06),end(.39),r,r*.91,10)
 link(g,m.black,end(.39),end(.42),r*.46,r*.42,6)
}
// A rounded polygon extruded through its datum. Holes pass through both caps.
// 'plane' changes the section from XY to XZ or ZY, preserving winding.
export function outline(p,r=0,hole=false){
 const a=hole?new T.Path():new T.Shape()
 for(let i=0;i<p.length;i++){
   let c=p[i],u=p[(i+p.length-1)%p.length],v=p[(i+1)%p.length]
   let q=b=>mix(c,b,Math.min(.46,(c[2]??r)/Math.max(.00001,Math.hypot(c[0]-b[0],c[1]-b[1]))))
   let [x,y]=q(u),[X,Y]=q(v)
   if(i)a.lineTo(x,-y);else a.moveTo(x,-y)
   if(c[2]??r)a.quadraticCurveTo(c[0],-c[1],X,-Y)
 }
 a.closePath();return a
}
export function sheet(g,m,p,z,d=2,b=.6,holes=[],r=0,plane='xy'){
 let shape=outline(p,r)
 for(let h of holes){
   if(typeof h[0]==='number'){let a=new T.Path();a.absarc(h[0],-h[1],h[2],0,TAU,false);shape.holes.push(a)}
   else shape.holes.push(outline(h,r,true))
 }
 const geo=new T.ExtrudeGeometry(shape,{depth:d,curveSegments:3,bevelEnabled:b>0,bevelSegments:b>.95?2:1,bevelThickness:b,bevelSize:b,steps:1})
 if(typeof z==='function'){
   const a=geo.attributes.position
   for(let i=0;i<a.count;i++)a.setZ(i,a.getZ(i)+z(a.getX(i),-a.getY(i)))
   geo.computeVertexNormals()
 }else geo.translate(0,0,z)
 if(plane==='xz'){geo.rotateX(-Math.PI/2)}
 if(plane==='zy'){geo.scale(-1,1,1);geo.rotateY(Math.PI/2);reverse(geo)}
 return piece(g,m,geo)
}
export function reverse(geo){
 if(!geo.index)geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i))
 const ind=geo.index.array
 for(let i=0;i<ind.length;i+=3){const a=ind[i+2];ind[i+2]=ind[i];ind[i]=a}
}
export function grid(g,m,nu,nv,evalP,back=false,clr=null){
 const a=[],idx=[],uv=[],colors=[]
 for(let i=0;i<=nu;i++){
   const u=i/nu
   for(let j=0;j<=nv;j++){
     const v=j/nv,pt=evalP(u,v,i,j),k=a.length/3
     a.push(pt[0],-pt[1],pt[2]);uv.push(u,v)
     if(clr)colors.push(...clr(u,v,pt).toArray())
     if(i&&j)idx.push(k-nv-2,k-1,k,k,k-nv-1,k-nv-2)
   }
 }
 let geo=new T.BufferGeometry
 geo.setAttribute('position',new T.Float32BufferAttribute(a,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 if(colors.length)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(idx)
 if(back)reverse(geo)
 geo.computeVertexNormals()
 return piece(g,m,geo)
}
export function quad(g,m,a,b,c,d,flip=false){return grid(g,m,1,1,(u,v)=>mix(mix(a,b,u),mix(d,c,u),v),flip)}
// Nonuniform control loops are addressed by knot number, not arc length:
// a seam shared by different surfaces passes precisely through the same points.
export function rail(p,t,tension=.47){
 let n=p.length-1,f=sat(t)*n,i=Math.min(n-1,Math.floor(f)),u=f-i
 const a=p[Math.max(i-1,0)],b=p[i],c=p[i+1],d=p[Math.min(n,i+2)]
 if(n===1||!tension)return mix(b,c,u)
 return b.map((x,j)=>x+(c[j]-x)*u*u*(3-2*u)+tension*u*(1-u)*((c[j]-a[j])*(1-u)-(d[j]-x)*u))
}
export function shell(g,m,p,turn=false,n=4,depth=0,fn=null,bow=0){
 // Sweep a shaped section across any number of editable guide curves.
 let rows=(Math.max(...p.map(t=>t.length))-1)*n,cols=(p.length-1)*(p.length>2?3:bow?5:1)
 const get=(u,v)=>{
   const h=rail(p.map(t=>rail(t,u)),v,.41)
   if(bow)h[2]+=bow*4*v*(1-v)
   return h
 }
 const h=grid(g,m,rows,cols,get,turn,fn)
 if(depth){
   const inset=p=>[p[0],p[1],p[2]-depth]
   grid(g,m,rows,cols,(u,v)=>inset(get(u,v)),!turn,fn)
   for(const s of [0,1]){
     grid(g,m,rows,1,(u,v)=>{let q=get(u,s);return mix(q,inset(q),v)},Boolean(turn)!==Boolean(s),fn)
     grid(g,m,1,cols,(u,v)=>{let q=get(s,v);return mix(q,inset(q),u)},Boolean(turn)!==Boolean(s),fn)
   }
 }
 return h
}
export function pod(g,m,p,n=4,k=24,sharp=.83){
 // Keel and spine cross sections [station,top,bottom,breadth,offset].
 const f=x=>Math.sign(x)*Math.pow(Math.abs(x),sharp)
 return grid(g,m,(p.length-1)*n,k,(u,v)=>{
   let [x,a,b,w,z=0]=rail(p,u,.365),theta=v*TAU
   return [x,(a+b)*.5+(a-b)*.5*f(Math.cos(theta)),z+Math.max(.025,w)*f(Math.sin(theta))]
 },true)
}
export function lathe(g,m,c,loops,n=64,axis=[0,0,1]){
 // The profile winds from the low end along the outside to the high end.
 const pts=loops.map(([z,r])=>new T.Vector2(r,z))
 const geo=new T.LatheGeometry(pts,n),h=piece(g,m,geo)
 h.position.copy(V(...c));h.quaternion.setFromUnitVectors(yAxis,V(...axis).normalize())
 return h
}
export function band(g,m,x,y,z,r,w,d,n=56,b=Math.min(1.1,w*.19,d*.18)){
 return lathe(g,m,[x,y,z],[[0,r-w+b],[0,r-b],[b,r],[d-b,r],[d,r-b],[d,r-w+b],[d-b,r-w],[b,r-w],[0,r-w+b]],n)
}
export function mapToMetres(g){
 const seen=new Set()
 g.traverse(o=>{
  o.position.multiplyScalar(U)
  if(o.isMesh&&!seen.has(o.geometry)){
   o.geometry.scale(U,U,U)
   seen.add(o.geometry)
  }
 })
}
export function bundle(root,byModule=false){
 // Bake only rigid islands. Mesh coordinates remain local to each driven joint.
 const pools=new Map
 root.updateWorldMatrix(true,true)
 function visit(o,base){
   if(o.userData.channel||(byModule&&o.userData.module))base=o
   if(o.isMesh){
     let p=pools.get(base)
     if(!p)pools.set(base,p=new Map)
     let a=p.get(o.material)
     if(!a)p.set(o.material,a=[])
     a.push(o)
   }
   for(const h of o.children)visit(h,base)
 }
 visit(root,root)
 for(let [base,p] of pools){
   const inv=base.matrixWorld.clone().invert()
   for(const [m,parts] of p){
     let geos=[]
     for(const o of parts){
       const mat=inv.clone().multiply(o.matrixWorld)
       const geo=o.geometry.clone().applyMatrix4(mat)
       if(mat.determinant()<0)reverse(geo)
       if(!geo.index)geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i))
       geo.clearGroups()
       geos.push(geo);o.removeFromParent()
     }
     const geom=geos.length===1?geos[0]:mergeGeometries(geos)
     const node=piece(base,m,geom,base.name+' / '+m.name)
     node.renderOrder=m.transparent?4:0
     geom.computeBoundingSphere()
   }
 }
 const prune=o=>{
   for(let c of [...o.children]){
     prune(c)
     if(!c.isMesh&&!c.children.length&&!c.userData.channel)o.remove(c)
   }
 };prune(root)
}
export function module(g,name){const o=group(g,name);o.userData.module=true;return o}

