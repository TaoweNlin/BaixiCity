import * as T from 'three'
import {seeded,TAU} from '../street/kit.js'
import {loam} from './bark.js'
const fallen=new Map()
const paper=new T.MeshStandardMaterial({vertexColors:true,roughness:.861,metalness:0,side:T.DoubleSide})
paper.name='arbor/fallen'
function cut(id){
 if(fallen.has(id))return fallen.get(id)
 const pink=id<3
 const shape=new T.BufferGeometry(),pos=[],rgb=[],tris=[]
 const add=(x,y,z,r,g,b)=>{pos.push(x,y,z);rgb.push(r,g,b)}
 if(pink){
  // Curled three-dimensional petal: tapered heel, vein, two rounded lobes
  // and a notch that survives a shallow camera angle.
  const rows=[[0,.024],[.158,.134],[.396,.268],[.642,.353],[.812,.344],[.94,.276],[1,.126]]
  for(let i=0;i<rows.length;i++){
   const [u,w]=rows[i],off=pos.length/3
   for(let col=0;col<3;col++){
     const t=col-1,edge=Math.abs(t)
     const tip=i===rows.length-1?(edge?.025:-.094):0
     const curl=(id===1?.174:id===2?.097:.043)*u**2.16
     const twist=(id===2?.099:.045)*t*u
     const rim=.057*edge*Math.sin(Math.PI*u)
     const bend=(id===1?-.118:.053)*Math.sin(3.14159*u)
     const height=twist+rim+curl+.023*(1-u)+.036*Math.sin(4.87*u)
     const blush=1-Math.min(1,u*1.62)
     add(bend+t*w*(1+.053*t),height,u-.53+tip,
       1.-blush*.096,.715+.276*u-.132*blush+.026*edge,.693+.274*u-.177*blush+.026*edge)
     if(i&&col){const k=off+col;tris.push(k-4,k-1,k-3,k-3,k-1,k)}
   }
  }
 }else{
   const length=id===3?1:.81
   const turn=id===3?.131:-.105
   for(let j=0;j<=7;j++){
    const u=j/7,h=Math.max(.014,Math.sin(Math.PI*u**.82)**.799)
    const span=h*(id===3?.218:.268)*(1.+.087*(j%2))
    const i=pos.length/3
    for(let k=0;k<3;k++){
     const x=k-1,edge=Math.abs(x)
     const lift=(.067+.083*edge)*u*u+.044*x*Math.sin(u*4.77)+edge*h*.079
     const fading=1.-.212*(1.-u)
     add(u*u*turn+span*x,lift,length*(u-.5),
      fading*(1.-.169*x),fading*(.961-.142*x),fading*(.851-.153*x))
     if(j&&k){const z=i+k;tris.push(z-4,z-1,z-3,z-3,z-1,z)}
    }
   }
   const k=pos.length/3
   add(-.014,.0,-.482*length,.56,.49,.36);add(.012,.008,-.481*length,.56,.49,.36)
   add(.032,.032,-.708*length,.32,.23,.19);tris.push(k,k+1,k+2)
 }
 const floor=pos.reduce((m,v,i)=>i%3===1?Math.min(m,v):m,Infinity)
 for(let i=1;i<pos.length;i+=3)pos[i]-=floor
 shape.name='fall/'+id;shape.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 shape.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 shape.setIndex(tris);shape.computeVertexNormals();shape.computeBoundingSphere()
 fallen.set(id,shape)
 return shape
}
const blush=[0xffc8cd,0xffdae5,0xffddda,0xf9bac8,0xffe1e6,0xf5b9cc,0xf1c6da,0xffd3d9]
const dried=[0xb39556,0x87954a,0x7e8c57,0xa69b59,0x978443,0xb59f71,0x909147]
export function scatter(b,{kind='elm',seed=1,count=65,rx=2.18,rz=1.79,y=.033,off=0}={}){
 const r=seeded(75+seed*238),pink=kind==='cherry'||kind==='weeping',road=y<-.015
 const patches=[]
 const ellipse=()=>{
    const a=r()*TAU,d=Math.sqrt(r())
    return [rx*d*Math.cos(a),rz*d*Math.sin(a)+off,r()*TAU]
 }
 for(let j=0;j<Math.max(4,Math.ceil(count/23));j++)patches.push(ellipse())
 const drift=!road&&pink&&rx>3
 const wind=seeded(71+seed*3583)
 const gust=drift?wind()*.537-.261:0
 for(let i=0;i<Math.ceil(count*(pink?1.253:1.067));i++){
    let [x,z,turn]=ellipse()
    const t=r()
    if(t<.337){
      const patch=r.pick(patches),major=(r()-.5)*.753,minor=(r()-.5)*.189
      x=patch[0]+major*Math.cos(patch[2])-minor*Math.sin(patch[2])
      z=patch[1]+major*Math.sin(patch[2])+minor*Math.cos(patch[2])
      turn=patch[2]+(r()-.5)*2.943
      if(Math.hypot(x/rx,(z-off)/rz)>.999)[x,z,turn]=ellipse()
    }else if(!road&&t>.892){
      const a=r()*TAU,edge=.599+.299*r()*r()
      x=Math.cos(a);z=Math.sin(a)
      const f=edge/Math.max(Math.abs(x),Math.abs(z))
      x*=f;z*=f
    }
    if(drift&&i%5===2){
       // A coherent gust crosses the gap between two consecutive grates.
       // Current paving extends well past the ribbed walking strip.
       const side=(i%2)?1:-1,u=wind()
       x=side*rx*(.69+.547*u)
       z=off-.484+gust+.386*Math.sin(x*1.74+seed)+(wind()-.5)*(.21+wind()*1.34)
       turn=.377*Math.cos(x*1.74+seed)+.44+(wind()-.5)*2.639
    }else if(!road&&pink&&i%13===5){x=(r()-.5)*rx*1.569;z=-1.397+r()*.799}
    if(!road&&Math.hypot(x,z)<.384)continue
    const dist=Math.max(Math.abs(x),Math.abs(z))
    const nearGrate=!road&&dist<.655
    const tactile=!road&&Math.abs(z+1.718)<.197
    const ground=road?y-.0086:nearGrate?.0434:tactile?.0108:y-.0096
    const radius=pink?.0241+.0257*r()**1.427:.043+.052*r()
    const id=pink?Math.floor(3*r()):3+Math.floor(2*r())
    const tone=r.pick(pink?blush:dried)
    b.put(cut(id),x,ground+.00017*(i%4),z,radius*(.838+.331*r()),radius*(.754+.677*r()),radius,tone,paper,0,turn)
 }
}

// A single shared patch of heaped earth under the cast surround. It fits
// below the lip at r=.355. Broken mulch and small pebbles are solid relief,
// so their contact and silhouette survive a shallow view across the curb.
let earth
function bed(){
 const g=new T.BufferGeometry(),P=[],C=[],F=[]
 const random=seeded(387758)
 const point=(a,d,y,tint)=>{
   P.push(d*Math.cos(a),y,d*Math.sin(a));C.push(...tint)
 }
 const knots=53,bands=10
 for(let j=0;j<=bands;j++){
   const d=j===bands?.355:.104+j*.0255
   for(let i=0;i<knots;i++){
     const a=TAU*(i+.33*Math.sin(j*3.13)+.44*random())/knots
     const wet=.5+.5*Math.cos(5*a+56*d+Math.cos(7*a)*1.6)
     const tint=(.746+random()*.691)*(1.-.273*wet)*(.75+.31*j/bands)
     const y=j===bands?.03265:.0378+random()*.0061+.0028*(1.-wet)
     point(a,d,y,[.142*tint,.099*tint,.073*tint])
     if(!j)continue
     const off=(j-1)*knots,x=off+i,z=off+(i+1)%knots
     F.push(x,z,x+knots,x+knots,z,z+knots)
   }
 }
 const minerals=[[.076,.061,.043],[.16,.115,.076],[.055,.033,.025],[.04,.027,.019],[.191,.158,.113],[.1,.089,.069],[.084,.091,.047]]
 for(let i=0;i<276;i++){
   const a=random()*TAU,d=.159+.177*Math.sqrt(random())
   const x=d*Math.cos(a),z=d*Math.sin(a),h=.0408
   const size=.0037+.0126*random()**1.7,t=random()*TAU
   const tint=random.pick(minerals),width=(.489+random()*.57)*size
   const first=P.length/3
   const rim=5
   for(let j=0;j<rim;j++){
     const u=TAU*(j+.24*random())/rim
     const s=Math.cos(u)*size,w=Math.sin(u)*width
     P.push(x+Math.cos(t)*s-Math.sin(t)*w,h-.0024,z+Math.sin(t)*s+Math.cos(t)*w)
     C.push(...tint.map(c=>c*1.368))
     F.push(first+j,first+rim,first+(j+1)%rim)
   }
   P.push(x+size*(random()-.5)*.581,h+size*(.328+.612*random()),z+width*(random()-.5)*.55)
   C.push(...tint.map(c=>c*2.241))
 }
 g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3))
 const uv=[]
 for(let i=0;i<P.length;i+=3)uv.push(.5+P[i]*1.375,.5-P[i+2]*1.375)
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.name='arbor/loam'
 g.setIndex(F);g.computeVertexNormals();g.computeBoundingSphere()
 return g
}
export function soil(b,angle,size=1,material){
 earth??=bed()
 const scale=Math.min(1,size*1.327)
 b.put(earth,0,0,0,scale,1,scale,0xffffff,material??loam(),0,angle)
}
