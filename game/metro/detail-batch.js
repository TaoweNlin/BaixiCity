import {balconyHedge} from './balcony-hedge.js'
import {fixedInstances} from '../pipeline/world-updates.js'
import * as T from 'three'
import {surface,linear} from './mesh.js'
import {cos,sin,hypot} from './region.js'
const shapes=[]
function make(id){
 if(id===5)return balconyHedge()
 const rectangular=id<2||id===4||id===6
 const g=rectangular?new T.BoxGeometry():new T.CylinderGeometry(.5,.5,1,12)
 g.clearGroups()
 const n=g.attributes.position.count
 const white=new Float32Array(n*3);white.fill(1)
 g.setAttribute('color',new T.BufferAttribute(white,3))
 const uv=g.attributes.uv
 if(rectangular){
   const uvBox=new T.BufferAttribute(new Float32Array(n*4),4)
   for(let k=0;k<n;k++)uvBox.setXYZW(k,uv.getX(k),uv.getY(k),-1,0)
   g.setAttribute('finish',uvBox)
 }
 for(let k=0;k<n;k++)uv.setXY(k,id===4||id===6?uv.getX(k):0,id===4?-1.131:id===6?-1.103:id%2?-2:-1)
 g.computeBoundingSphere()
 return g
}
// Rectangular elements under one draw key. Narrow tapered facades use an
// oblique Y axis, which keeps the posts on the skin on the sloped side.
export class DetailBatch{
 constructor(){this.lists=[[],[],[],[],[],[],[]];this.n=0}
 member(x,y,z,w,h,d,ux,uz,color,id=0,xUp=0,zUp=0){
    if(w<=.002||h<=.002||d<=.002)return
    const c=linear(color),a=this.lists[id]
    a.push(ux*w,0,uz*w,0,xUp,h,zUp,0,-uz*d,0,ux*d,0,x,y,z,1,c[0],c[1],c[2])
    this.n++
 }
 // Straight extrusion aligned to a surveyed front. Build the basis in
 // the wall plane so sloping strokes remain square on diagonal streets.
 stroke(p,q,nx,nz,width,depth,col,id=0){
    const x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2],L=hypot(x,y,z)
    if(L<.002)return
    const u=-nz*y,v=nz*x-nx*z,w=nx*y,d=width/Math.max(.001,hypot(u,v,w))
    const c=linear(col),m=1+.28*width/L
    this.lists[id].push(x*m,y*m,z*m,0,u*d,v*d,w*d,0,nx*depth,0,nz*depth,0,
       (p[0]+q[0])*.5,(p[1]+q[1])*.5,(p[2]+q[2])*.5,1,c[0],c[1],c[2])
    this.n++
 }
 box(x,y,z,w,h,d,col,yaw=0,id=0){this.member(x,y,z,w,h,d,cos(yaw),-sin(yaw),col,id)}
 line(p,q,r,col,id=0){
    const x=q[0]-p[0],z=q[2]-p[2],l=hypot(x,z)
    if(l>.03&&Math.abs(q[1]-p[1])<.01)this.member(p[0]+x*.5,p[1],p[2]+z*.5,l,r,r,x/l,z/l,col,id)
 }
 flush(name){
    const group=new T.Group();group.name=name;fixedInstances(group)
    let tris=0
    for(let j=0;j<this.lists.length;j++){
       const row=this.lists[j],count=row.length/19
       if(!count)continue
       const g=shapes[j]??=make(j)
       const item=new T.InstancedMesh(g,surface,count)
       item.name=name+' · '+j;item.userData.skipTide=true;item.userData.afTrim=true
       item.castShadow=!(j%2)||j===5;item.receiveShadow=true
       item.instanceColor=new T.InstancedBufferAttribute(new Float32Array(count*3),3)
       const a=item.instanceMatrix.array,c=item.instanceColor.array
       for(let i=0,k=0;i<row.length;i+=19,k++){
         for(let j=0;j<16;j++)a[k*16+j]=row[i+j]
         c[k*3]=row[i+16];c[k*3+1]=row[i+17];c[k*3+2]=row[i+18]
       }
       item.computeBoundingSphere()
       item.matrixAutoUpdate=false;group.add(item)
       tris+=count*g.index.count/3
    }
    group.userData.instances=this.n;group.userData.triangles=tris
    return group
 }
}
