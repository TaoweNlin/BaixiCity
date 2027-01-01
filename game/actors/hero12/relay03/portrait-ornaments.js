import {smoothstep as ramp} from '@arcforge2/core'
import {Vector3} from 'three'

const vector=()=>new Vector3()
const tau=Math.PI*2
const yaw=.323,cs=Math.cos(yaw),sn=Math.sin(yaw)

function receiver(g,i){
 const {position:p,normal:n}=g.attributes
 const side=Math.sign(p.getX(i)),x=side*p.getX(i)*1e3-115,z=p.getZ(i)*1e3-5
 const nx=side*n.getX(i),nz=n.getZ(i)
 p.setXYZ(i,side*(106.8+cs*x*1.061-sn*z*1.122)*.001,1.636+(p.getY(i)-1.634)*1.086,(13.3+sn*x*1.061+cs*z*1.122)*.001)
 n.setXYZ(i,side*(cs*nx-sn*nz),n.getY(i),sn*nx+cs*nz)
}

// A polished stud is an oblate ellipsoid. Give the two terminal cuts
// a finite radius so the original sixteen-sided caps stay editable.
function stud(g,start,side){
 const {position:p,normal:n}=g.attributes
 const normal=vector(),rx=3.63,ry=3.946,rz=3.932
 for(let j=0;j<11;j++){
    const phi=(j/10-.5)*(Math.PI-.18)
    const y=Math.sin(phi),r=Math.cos(phi)
    for(let k=0;k<16;k++){
       const i=start+j*16+k,a=tau*k/16,x=r*Math.sin(a),z=r*Math.cos(a)
       p.setXYZ(i,(side*74.38+rx*x)*.001,1.59741+ry*y*.001,.04181+rz*z*.001)
       normal.set(x/rx,y/ry,z/rz).normalize()
       n.setXYZ(i,normal.x,normal.y,normal.z)
    }
 }
}
// Gold tassel on the receiver housing and a finer, shorter lobe drop.
// The small contrasting faces keep the bevel visible after tone mapping.
function drop(g,at,side,rows,sides){
 const {position:p,normal:n,color:c,finish}=g.attributes
 const unit=vector()
 for(let j=0;j<rows.length;j++){
   const [x,y,z,radius]=rows[j]
   const prev=rows[Math.max(0,j-1)],next=rows[Math.min(rows.length-1,j+1)]
   const slope=(next[3]-prev[3])/(next[1]-prev[1])
   for(let k=0;k<sides;k++){
     const i=at+j*sides+k,angle=tau*k/sides+.21
     const u=Math.cos(angle),v=Math.sin(angle)
     const power=(k+j%2)%3
     const light=power===0?1:power===1?.915:.64
     const shade=(j>rows.length-2?.64:j===1?.85:1)
     p.setXYZ(i,(side*x+radius*u)*.001,y*.001,(z+radius*v)*.001)
     unit.set(u,-slope,v).normalize()
     n.setXYZ(i,unit.x,unit.y,unit.z)
     c.setXYZ(i,light*1.12*shade,(.568+.24*(power===0))*light*shade,.08*light)
     finish.setXYZW(i,.067,.88,.76,.01)
   }
 }
}
const receiverGem=[[106,1613,17,2.1],[106,1609,16.5,3.3],[106,1604,16,2.7],[106,1600,15.5,1.89],
 [106,1597,15.2,2.7],[106,1575,14,2.96],[106,1571,13,.8]]
const earGem=[[74.38,1595,41.8,1.41],[74.8,1591,41.9,2.04],[75,1578,42.1,2.45],[75.3,1568,42.3,.3]]
// The orange and ivory clips use the two locks underneath as their mount.
// The backing changes depth across the forehead. Preserve the joined end
// rings of the inset and the enamel and the original draw section.
function pins(g){
 const {position:p,normal:n,skinIndex:idx,skinWeight:w,color:c,finish}=g.attributes
 const axis=new Vector3(.831,.293,.556).normalize()
 const normal=new Vector3(-.556,0,.831).normalize()
 const rise=vector().crossVectors(normal,axis).normalize()
 const base=58794,last=59050,ix=[],orig=g.index.array
 for(let k=0;k<orig.length;k+=3)if(orig[k]<base||orig[k]>=last)ix.push(orig[k],orig[k+1],orig[k+2])
 const profiles=[[-35,.41],[-33,.81],[-28.6,1],[-13,1],[3,1],[19,1],[26,.82],[28,.43]]
 const cuts=[[-19.4,-17.7,-15.2,-10.3,-8.66,-7.62,-4.9,-4.38],
    [-21.2,-20.6,-18.5,-13.2,-11.7,-11.15,-8.9,-7.28]]
 const coords=[[.69,1],[-.69,1],[-1,.49],[-1,-.53],[-.66,-1],[.66,-1],[1,-.53],[1,.49]]
 const face=(a,b,c,d)=>ix.push(a,b,c,a,c,d)
 for(let lo=0;lo<2;lo++)for(let layer=0;layer<2;layer++){
   const start=base+128*lo+64*layer
   for(let j=0;j<8;j++){
     const [x,r]=profiles[j],t=j/7
     const u=x*(layer?.98:1),dr=cuts[lo][j]
     const at=new Vector3(-102,1712.17-lo*19.74,128.32-1.21*lo).addScaledVector(axis,u)
     const d=dr+(layer?(lo?11.16:9.97):2.56)
     const padding=layer?3.94:(lo?6.95:6.11)
     for(let k=0;k<8;k++){
       const [y,z]=coords[k],i=start+j*8+k
       const radius=layer?6.03:6.91
       const offset=d+padding*z*(.76+.24*r)
       const v=at.clone().addScaledVector(rise,y*radius*r).addScaledVector(normal,offset)
       p.setXYZ(i,v.x*.001,v.y*.001,v.z*.001)
       const h=vector().addScaledVector(normal,z).addScaledVector(rise,y*.57)
       h.addScaledVector(axis,(j===0?-1:j===7?1:0)*.856-.17*z).normalize()
       n.setXYZ(i,h.x,h.y,h.z)
       const a=Math.round(lo?121+35*t:154-8*t),b=Math.round(lo?118-43*t:66-29*t)
       const cc=lo?Math.round(10-8*t):1
       idx.setXYZW(i,92,93,94,5)
       w.array.set([a,b,cc,255-a-b-cc],4*i)
       const color=layer?(lo?[.973,.918,1.032]:[1.11,.317,.031]):[.032,.028,.072]
       const L=(.93+.12*y+.06*z)*(.86+.14*r)
       c.setXYZ(i,color[0]*L,color[1]*L,color[2]*L)
       finish.setXYZW(i,.21,.47,.15,.08)
       if(j<7){
          const b=start+j*8+(k+1)%8
          face(i,b,b+8,i+8)
       }
     }
   }
   for(const f of [[0,1,2,3],[0,3,4,7],[4,5,6,7]]){
      face(...f.map(j=>j+start+56))
      face(...f.map(j=>j+start).reverse())
   }
 }
 g.setIndex(ix)
}

export function ornament(g,led){
 const {position:p,color:c}=g.attributes
 if(led){
   for(let i=852;i<1172;i++){
     receiver(g,i)
     p.setX(i,p.getX(i)+Math.sign(p.getX(i))*.00037)
   }
   return
 }
 for(let i=55216;i<57136;i++){
   receiver(g,i)
   c.setXYZ(i,c.getX(i)*1.18+.007,c.getY(i)*.98+.005,c.getZ(i)*1.11+.012)
 }

 for(const sign of [-1,1]){
   stud(g,57248+(sign>0?176:0),sign)
   drop(g,57136+(sign>0?56:0),sign,receiverGem,8)
   drop(g,57600+(sign>0?44:0),sign,earGem,11)
 }
 pins(g)
 binding(g)
 clasp(g,58218,-1)
 clasp(g,58410,1)
}

// Three nested rounded shells form a ribbon clasp. The axis leans back
// into the ponytail. Each bevel has a real cap and a softer edge normal.
function clasp(g,start,side){
 const {position:p,color:c,normal:n,finish}=g.attributes
 const high=side>0
 const A=new Vector3(side*.37,.87,-.445).normalize()
 const H=new Vector3().crossVectors(A,new Vector3(side*.87,-.22,.39)).normalize()
 const N=new Vector3().crossVectors(H,A)
 const anchor=high?new Vector3(57,1807,-59):new Vector3(-24,1765,-66)
 const P=vector(),R=vector()
 const span=high?35:18
 const parts=[
   [16.3,span,12.3,4.9,0,0,[1,.226,.015]],
   [16.8,10.1,12.76,4.1,span-12,0,[.024,.029,.078]],
   [13.6,6.2,1.53,3.2,span-12,12.3,[.051,.059,.139]]
 ]
 for(const [part,[w,h,d,rise,up,forward,base]] of parts.entries()){
    for(let j=0;j<4;j++){
      const top=j===3||j===0,inset=top?Math.min(1.9,d*.41):0
      const z=(j<2?-1:1)*(top?d:d-Math.min(d*.61,2.1))
      for(let k=0;k<16;k++){
         const i=start+64*part+j*16+k
         const theta=Math.floor(k/4)*Math.PI/2+(k%4)*Math.PI/6
         const x=Math.cos(theta),y=Math.sin(theta)
         const u=(k<4||k>11?1:-1)*(w-rise)+(rise-inset)*x
         const v=(k<8?1:-1)*(h-rise)+(rise-inset)*y
         P.copy(anchor).addScaledVector(H,u).addScaledVector(A,v+up).addScaledVector(N,z+forward)
         p.setXYZ(i,.001*P.x,.001*P.y,.001*P.z)
         R.copy(H).multiplyScalar(x).addScaledVector(A,y).addScaledVector(N,(j<2?-1:1)*(top?4:.26)).normalize()
         n.setXYZ(i,R.x,R.y,R.z)
         const light=(top?1:.84)+y*.073
         if(high)c.setXYZ(i,base[0]*light,base[1]*light,base[2]*light)
         else c.setXYZ(i,.96*light,.185*light,.017*light)
         finish.setXYZW(i,.26,.58,.38,.12)
      }
    }
 }
}
function binding(g){
 const {position:p,normal:n,skinIndex:idx,skinWeight:w,color:c,finish}=g.attributes
 const orig=g.index.array,ix=[]
 for(let i=0;i<orig.length;i+=3)if(orig[i]<58602||orig[i]>=58794)ix.push(orig[i],orig[i+1],orig[i+2])
 const path=[
    [14,48.1,-37.1,3.71,3.17],[19,49.6,-37.8,6.56,4.72],[24.1,52.72,-39.41,7.24,6.3],
    [29.2,57.47,-39.85,7.52,5.17],[34.56,62.15,-39.11,5.46,4.41],[40.59,68,-36.95,4.32,3.42],
    [45.82,73.1,-34.1,3.66,2.8],[50.2,79,-30.1,3.44,2.58],[54.4,84.62,-26.04,3.36,2.31],
    [58.52,90.2,-21.64,3.06,2.07],[59.6,94.34,-17.75,2.75,1.76],[57,99,-14.8,1.01,1.03]
 ]
 for(let side of [-1,1]){
   const start=58602+(side>0?96:0)
   const cols=path.map(([x,y,z])=>new Vector3(side*x,-y,z))
   const xyz=vector(),basis=vector(),normal=vector(),tangent=vector()
   const face=(a,b,c,d)=>ix.push(a,b,c,a,c,d)
   for(let j=0;j<12;j++){
     tangent.subVectors(cols[Math.min(j+1,11)],cols[Math.max(0,j-1)]).normalize()
     normal.set(side,.05,-.5)
     basis.crossVectors(normal,tangent).normalize()
     normal.crossVectors(tangent,basis).normalize()
     for(let k=0;k<8;k++){
       const a=Math.PI*k*.25+.3927,x=Math.cos(a),y=Math.sin(a)
       const i=start+j*8+k,R=path[j][3],D=path[j][4]
       xyz.copy(cols[j]).addScaledVector(basis,x*R).addScaledVector(normal,y*D)
       p.setXYZ(i,.001975*xyz.x,1.8885+.001975*xyz.y,.001975*xyz.z)
       xyz.copy(basis).multiplyScalar(x/R).addScaledVector(normal,y/D).normalize()
       n.setXYZ(i,xyz.x,xyz.y,xyz.z)
       const fill=.46+.49*Math.max(y,0)+.11*x+.127*Math.cos(j*.791)
       c.setXYZ(i,fill*1.09,fill*(.161+.10*Math.max(y,0)),fill*.021)
       finish.setXYZW(i,.56,.46,.11,.051)
       idx.setXYZW(i,5,0,0,0);w.array.set([255,0,0,0],4*i)
       if(j<11){const b=start+j*8+(k+1)%8;face(i,b,b+8,i+8)}
     }
   }
   for(const f of [[0,1,2,3],[0,3,4,7],[4,5,6,7]]){
      face(...f.map(j=>j+start+88))
      face(...f.map(j=>j+start).reverse())
   }
 }
 g.setIndex(ix)
}
