import * as T from 'three'

export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const Q=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
export const tau=2*Math.PI
export const sat=v=>Math.min(1,Math.max(v,0))
export const smooth=v=>sat(v)**2*(3-2*sat(v))
export const Y=V(0,1,0),Z=V(0,0,1),X=V(1,0,0),down=V(0,-1)
export const bones=['Hips','Spine','Chest','Head','Upper.R','Lower.R','Hand.R','Upper.L','Lower.L','Hand.L',
 'Thigh.R','Shin.R','Boot.R','Thigh.L','Shin.L','Boot.L','Weapon','Rotor','Cartridge','Overdrive','Capacitor','Break.R','Break.L','Charge','Rack',
 'Break.Chest','Instrument','Indicator','Shroud.R','Shroud.L']
export const colors={
 carbon:0x12172b,ink:0x080e1c,gum:0x252a3a,rubber:0x30364b,
 night:0x20283e,blue:0x2c3956,slate:0x465470,armor:0x344562,edge:0x667994,
 steel:0x8d9eae,silver:0xc6d5dc,white:0xe7eee7,snow:0xf6f5df,brass:0xd68e49,
 shade:0x84233a,red:0xc53047,coral:0xfe4a56,amber:0xff9265,gold:0xffbb64,glow:0xff3448,
 optic:0x160d25,reflect:0x72253e,ice:0x9bd7fc
}
export const profiles={
 guard:{weapon:.6821,gripR:[-.024,-.097,.023],gripL:[.025,-.089,.321],title:'突击手'},
 elite:{weapon:.714672,gripR:[-.025,-.091,.023],gripL:[.026,-.082,.306],title:'破阵卫士'},
 boss:{weapon:1.036,gripR:[-.03,-.099,-.003],gripL:[.181,.004,.219],title:'锚王'}
}

// Armour panels, elliptical garment rings, and stamped insignia all go
// through the same skin streams. A rank's buffers are shared by its patrol.
const rgb=new Map()
function pigment(c){if(!rgb.has(c))rgb.set(c,new T.Color(c));return rgb.get(c)}
const pack=()=>({p:[],c:[],a:[],i:[],skin:[],w:[]})
const temp=V(),e0=V(),e1=V(),e2=V()
const sq=(x,p)=>Math.sign(x)*Math.pow(Math.abs(x),p)
export function forms(){
 const layers=[pack(),pack()]
 let dst=layers[0],joint=0,origin=V(),rot=Q(),dye=0
 function bone(i){joint=i}
 function frame(p,q,draw){
  const o=origin,r=rot
  origin=V(...p).applyQuaternion(r).add(o);rot=r.clone().multiply(q)
  draw();rot=r;origin=o
 }
 function neon(fn){
  const prev=dst;dst=layers[1];fn();dst=prev
 }
 function metal(fn){
   const old=dye;dye=4;fn();dye=old
 }
 function vert(x,y,z,c,ao=1){
  temp.set(x,y,z).applyQuaternion(rot).add(origin)
  const index=dst.p.length/3,t=pigment(c)
  dst.p.push(temp.x,temp.y,temp.z)
  dst.c.push(t.r*ao,t.g*ao,t.b*ao)
  dst.a.push(dye,0,0,0)
  dst.skin.push(joint,0,0,0);dst.w.push(1,0,0,0)
  return index
 }
 function tri(i,j,k){dst.i.push(i,j,k)}
 function rect(i,j,k,l){tri(i,j,k);tri(i,k,l)}
 // y, half width, half depth, z centre, optional x centre / tint / AO.
 function loft(rows,color,n=14,p=.83,variation=0,seed=0){
  let prev=0
  for(let r=0;r<rows.length;r++){
   const [h,w,d,z=0,x=0,c=color,v=1]=rows[r]
   const first=dst.p.length/3
   for(let i=0;i<n;i++){
     const t=tau*i/n,a=sq(Math.sin(t),p),b=sq(Math.cos(t),p)
     const f=variation*Math.sin(i*1.69+r*.79+seed)*Math.sin(Math.PI*r/(rows.length-1))
     vert(x+w*a*(1+f),h+f*w*.5,z+d*b*(1+f),c,v*(.97+.03*b))
     if(r){
       const j=(i+1)%n
       rect(prev+i,prev+j,first+j,first+i)
     }
   }
   if(!r||r===rows.length-1){
    const c0=vert(x,h,z,c,v*.88)
    for(let i=0;i<n;i++){
     const j=(i+1)%n
     if(r)tri(c0,first+i,first+j);else tri(c0,first+j,first+i)
    }
   }
   prev=first
  }
 }
 // Convex cutouts, counter-clockwise in XY, with a separate bevel for highlights.
 function plate(poly,z,d,c,bevel=.003,side=c,bright=c){
   if(!poly?.length)return
   let cx=0,cy=0,area=0
   for(let j=0;j<poly.length;j++){
    const [x,y]=poly[j],[X,Y]=poly[(j+1)%poly.length]
    cx+=x;cy+=y;area+=x*Y-X*y
   }
   const loop=area<0?poly.slice().reverse():poly,n=loop.length
   cx/=n;cy/=n
   const inset=loop.map(([x,y])=>{
    const dx=x-cx,dy=y-cy,l=Math.hypot(dx,dy)||1
    return [x-dx*bevel/l,y-dy*bevel/l]
   })
   const back=z-d*.5,front=z+d*.5,rim=front-Math.min(bevel,.44*d)
   function cap(p,u,t,sign){
    const a=dst.p.length/3
    for(const [x,y] of p)vert(x,y,u,t)
    for(let j=1;j<n-1;j++)if(sign)tri(a,a+j,a+j+1);else tri(a,a+j+1,a+j)
   }
   function band(surfaceA,surfaceB,h,H,t,v,high){
    for(let j=0;j<n;j++){
     const k=(j+1)%n
     rect(vert(...surfaceA[j],h,t,v),vert(...surfaceA[k],h,t,v),vert(...surfaceB[k],H,t,high),vert(...surfaceB[j],H,t,high))
    }
   }
   cap(loop,back,side,false);band(loop,loop,back,rim,side,.62,.96)
   if(bevel)band(loop,inset,rim,front,bright,.76,1)
   cap(inset,front,c,true)
 }
 function box(x,y,z,w,h,d,c,cut=0,bevel=0,edge=c){
  const l=x-w*.5,r=x+w*.5,b=y-h*.5,t=y+h*.5,v=Math.min(cut,w*.48,h*.48)
  const p=v?[[l+v,b],[r-v,b],[r,b+v],[r,t-v],[r-v,t],[l+v,t],[l,t-v],[l,b+v]]:[[l,b],[r,b],[r,t],[l,t]]
  plate(p,z,d,c,bevel,c,edge)
 }
 function tube(a,b,r,R,c,n=8){
   e0.set(...a);e1.set(...b)
   e2.subVectors(e1,e0);const h=e2.length()
   if(h<1e-7)return
   const axis=new T.Quaternion().setFromUnitVectors(Y,e2.normalize())
   frame(a,axis,()=>loft([[0,r,r],[h,R,R]],c,n,1))
 }
 function ell(x,y,z,a,b,d,c,n=12,rings=7,p=1){
   const rows=[]
   for(let i=0;i<=rings;i++){
    const q=Math.PI*(i/rings-.5),k=Math.max(.03,Math.cos(q))
    rows.push([y+Math.sin(q)*b,k*a,k*d,z,x,c,.84+.16*i/rings])
   }
   loft(rows,c,n,p)
 }
 function arc(x,y,z,r,width,c,start=0,span=tau,n=18){
   const f=dst.p.length/3
   for(let j=0;j<=n;j++){
    const a=start+span*j/n,X=Math.cos(a),Y=Math.sin(a)
    vert(x+X*(r-width),y+Y*(r-width),z,c)
    vert(x+X*r,y+Y*r,z,c)
    if(j)rect(f+j*2-2,f+j*2-1,f+j*2+1,f+j*2)
   }
 }
 // Each pair follows one side of the same hard-surface seam.
 function strip(rows,c){
   for(let i=1;i<rows.length;i++){
     const [a,b,A=c,u=1]=rows[i-1],[d,e,B=c,v=1]=rows[i]
     rect(vert(...a,A,u),vert(...d,B,v),vert(...e,B,v),vert(...b,A,u))
   }
 }
 function wire(points,r,c,n=6){
  for(let j=1;j<points.length;j++)tube(points[j-1],points[j],r,r,c,n)
 }
 function build(){
  return layers.map((b,layer)=>{
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(b.p,3))
   g.setAttribute('color',new T.Float32BufferAttribute(b.c,3))
   g.setAttribute('skinIndex',new T.Uint16BufferAttribute(b.skin,4))
   g.setAttribute('skinWeight',new T.Float32BufferAttribute(b.w,4))
   if(!layer)g.setAttribute('weave',new T.Float32BufferAttribute(b.a,4))
   g.setIndex(b.i);g.computeVertexNormals()
   const a=g.attributes.normal
   for(let i=0;i<a.count;i++)if(a.getX(i)**2+a.getY(i)**2+a.getZ(i)**2<.01)a.setXYZ(i,0,1,0)
   g.boundingSphere=new T.Sphere(V(0,.941,0),2.21)
   return g
  })
 }
 return {loft,box,tube,plate,ell,frame,bone,neon,metal,wire,arc,strip,build}
}
