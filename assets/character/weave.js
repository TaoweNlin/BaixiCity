// Procedural pattern cutter. All stations and joint pivots are in metres.
// Skin weights can vary by ring, strip or individual vertex.
import * as T from 'three'
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const Q=(x=0,y=0,z=0,order='YXZ')=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,order))
export const TAU=Math.PI*2, up=V(0,1), right=V(1), forward=V(0,0,1)
export const pm=[-1,1]
export const blend=(a,b,f)=>new T.Color(a).lerp(new T.Color(b),f)
const sp=(x,k)=>Math.sign(x)*Math.abs(x)**k
const colors=new Map()
function color(c){
 if(c?.isColor)return c
 if(!colors.has(c))colors.set(c,new T.Color(c))
 return colors.get(c)
}
export const cloth=0,face=1,fiber=2,ink=3,metal=4,lens=5
export class Pattern{
 constructor(person,bones){
   this.p=person;this.bones=bones
   this.xyz=[];this.index=[];this.rgb=[];this.fx=[];this.j=[];this.w=[]
   this.level=person.detail?1:0
 }
 idx(key){let b=this.bones[key];if(!b)throw new Error('Missing joint: '+key);return b.i}
 vert(x,y,z,c,node,material=0,gloss=0,edge=1){
   const id=this.xyz.length/3,v=color(c)
   this.xyz.push(x,y,z);this.rgb.push(v.r,v.g,v.b);this.fx.push(material,gloss,edge)
   if(typeof node==='string'){this.j.push(this.idx(node),0,0,0);this.w.push(1,0,0,0)}
   else{
    const [a,b,k,d,e=0]=node
    this.j.push(this.idx(a),this.idx(b),d?this.idx(d):0,0);this.w.push(1-k-e,k,e,0)
   }
   return id
 }
 join(a,b,n,closed=true){
   for(let i=0;i<(closed?n:n-1);i++){
     const j=(i+1)%n
     this.index.push(a+i,a+j,b+i,a+j,b+j,b+i)
   }
 }
 // Ring notation [y,radiusX,radiusZ,x,z,weightOverride,colourOverride,shapeExponent].
 loft(node,c,rows,n=16,m=0,field=null){
   n=this.level?n:Math.max(5,Math.floor(n*.54))
   let prev
   for(let i=0;i<rows.length;i++){
    const [y,rx,rz,x=0,z=0,b=node,d=c,pow=1]=rows[i]
    const start=this.xyz.length/3
    for(let k=0;k<n;k++){
     const a=k*TAU/n,s=Math.sin(a),v=Math.cos(a)
     let px=x+sp(s,pow)*rx,py=y,pz=z+sp(v,pow)*rz
     const f=field?.(px,py,pz,i,s,v)
     if(f){px+=f.dx||0;py+=f.dy||0;pz+=f.dz||0}
     this.vert(px,py,pz,f?.c??d,f?.b??b,m,f?.g??0,f?.edge??1)
    }
    if(i)this.join(prev,start,n)
    prev=start
   }
 }
 // Rounded rectangles, buckle faces and textile pads share this squircle primitive.
 oval(node,c,pos,size,rot=null,m=0,pow=1,n=12,h=7,edge=1){
   n=this.level?n:Math.max(5,Math.round(n*.55))
   h=this.level?h:Math.max(3,Math.round(h*.6))
   const [x,y,z]=pos,[rx,ry,rz]=size
   const q=rot?.isQuaternion?rot:rot?Q(...rot):null
   let prev
   const pt=V()
   for(let i=0;i<=h;i++){
     const a=(i/h-.5)*Math.PI,s=sp(Math.cos(a),pow),v=sp(Math.sin(a),pow)
     const start=this.xyz.length/3
     for(let k=0;k<n;k++){
       const a=k*TAU/n
       pt.set(sp(Math.sin(a),pow)*s*rx,v*ry,sp(Math.cos(a),pow)*s*rz)
       if(q)pt.applyQuaternion(q)
       this.vert(x+pt.x,y+pt.y,z+pt.z,c,node,m,0,edge)
     }
     if(i)this.join(prev,start,n)
     prev=start
   }
 }
 box(node,c,pos,size,rot=null,m=0,pow=.31,n=9,h=4){this.oval(node,c,pos,size,rot,m,pow,n,h,.68)}
 // Tube knots [x,y,z,radius or half-width,depth,bone override,colour override].
 tube(node,c,knots,n=7,m=0,ref=null,power=1,edge=1){
   n=this.level?n:Math.max(4,Math.round(n*.67))
   let ex=ref?.clone(),prev,axis=V(),ey=V(),temp=V()
   for(let i=0;i<knots.length;i++){
     const row=knots[i],[x,y,z,rx,rz=rx,b=node,d=c]=row
     axis.fromArray(knots[Math.min(knots.length-1,i+1)]).sub(temp.fromArray(knots[Math.max(0,i-1)])).normalize()
     ex??=Math.abs(axis.x)<.85?right.clone():up.clone()
     ex.addScaledVector(axis,-ex.dot(axis))
     if(ex.lengthSq()<1e-6)ex.crossVectors(axis,Math.abs(axis.z)>.8?right:forward)
     ex.normalize();ey.crossVectors(ex,axis).normalize()
     const start=this.xyz.length/3
     for(let k=0;k<n;k++){
       const a=k*TAU/n,u=sp(Math.sin(a),power)*rx,v=sp(Math.cos(a),power)*rz
       this.vert(x+u*ex.x+v*ey.x,y+u*ex.y+v*ey.y,z+u*ex.z+v*ey.z,d,b,m,row[7]??0,edge)
     }
     if(i)this.join(prev,start,n)
     prev=start
   }
 }
 line(node,c,poly,r=.002,m=ink,n=5,edge=.05){
   const points=poly.map((v,i)=>[v[0],v[1],v[2],v[3]??r,v[3]??r,v[4]??node])
   this.tube(node,c,points,n,m,null,1,edge)
 }
 path(node,c,knots,r=.003,m=ink,count=12,res=5,taper=0){
   const curve=new T.CatmullRomCurve3(knots.map(x=>V(...x)))
   count=this.level?count:Math.max(3,Math.round(count*.45))
   this.line(node,c,curve.getPoints(count).map((v,i)=>[v.x,v.y,v.z,r*(1-taper*(1-Math.sin(Math.PI*i/count)))]),r,m,res)
 }
 // Bilinear patch, used for wrinkle inlays, eyes and lettering on cloth.
 patch(node,c,cols,rows,fn,m=ink,edge=0){
   let prev
   for(let j=0;j<=rows;j++){
    const start=this.xyz.length/3
    for(let i=0;i<=cols;i++){
      const [x,y,z,d=c,b=node,g=0]=fn(i/cols,j/rows)
      this.vert(x,y,z,d,b,m,g,edge)
    }
    if(j)this.join(prev,start,cols+1,false)
    prev=start
   }
 }
 geometry(){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
   g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
   g.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.j,4))
   g.setAttribute('skinWeight',new T.Float32BufferAttribute(this.w,4))
   g.setAttribute('weave',new T.Float32BufferAttribute(this.fx,3))
   g.setIndex(this.index);g.computeVertexNormals();g.computeBoundingSphere()
   return g
 }
}
export function cutMaterial(outline){
 const mat=new T.MeshBasicMaterial({color:outline?0x16162e:0xffffff,vertexColors:!outline,side:outline?T.BackSide:T.DoubleSide,toneMapped:false})
 mat.name=outline?'Harbour / ink':'Harbour / dye'
 return mat
}
